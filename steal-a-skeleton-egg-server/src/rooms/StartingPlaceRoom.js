// One Starting Place: up to MAX_CLIENTS players, one frame each. The server checks who each player is
// (Boxity token), gives them a free frame, sends them their saved progress and keeps saving it, and
// shares everyone's position, look and the boxes and PCs in their frame with the others.

import colyseus from 'colyseus';

const { Room } = colyseus;
import { MAX_CLIENTS } from '../shared/gameData.js';
import { RoomState, PlayerState } from './schema.js';
import { verifyPlayer } from '../auth/legionAuth.js';
import { knobValues, liveEvents, onKnobsChange } from '../game/events.js';
import { loadForPlayer, saveProfile, cleanSave, flushProfiles } from '../game/profiles.js';
import { reportScores } from '../game/leaderboardReporter.js';
import { recordScore, boards } from '../game/leaderboard.js';
import { newlyUnlocked } from '../shared/achievements.js';
import { awardBadges, playerJoined } from '../game/badges.js';
import { recordStats } from '../game/statReporter.js';
import { giftsFor, giftRound } from '../shared/gifts.js';

// a Boxity emote's catalogue id
const EMOTE_ID = /^[a-zA-Z0-9_-]{1,40}$/;

const BOARD_EVERY = 60; // seconds between leaderboard updates (the boards count down to it)
// A player whose connection drops (a weak signal, the tab asleep, a network switch) keeps their seat
// and their frame this long: the client reconnects into them, nothing is reset and nobody else can
// take the frame. Only after this are they really gone.
const RECONNECT_SECONDS = 60;
// A player who comes back to this room later gets the frame they had, if it is still free.
const PLOT_MEMORY_MS = 30 * 60 * 1000;
// ...and nobody else is given it for this long after they dropped out (unless the room is full)
const PLOT_RESERVE_MS = 5 * 60 * 1000;

const short = (v, n) => String(v ?? '').slice(0, n);
// a player's look (JSON of their Boxity equipped ids) with the outfit key Boxity verified for them
function withOutfit(look, outfitKey) {
  if (!outfitKey) return look;
  try { return short(JSON.stringify({ ...JSON.parse(look || '{}'), outfitKey }), 2000); } catch { return look; }
}
const fin = (v) => { try { const n = Number(v); return Number.isFinite(n) ? n : 0; } catch { return 0; } };

export class StartingPlaceRoom extends Room {
  maxClients = MAX_CLIENTS;

  onCreate() {
    // Boxity events: everyone in the room gets the new live values when they change
    this.stopKnobs = onKnobsChange(() => this.broadcast('knobs', { knobs: knobValues(), events: liveEvents() }));
    this.setState(new RoomState());
    this.setPatchRate(66);
    this.who = new Map(); // sessionId -> { key, account }

    // The gift boxes on the track (shared/gifts.js): each one goes to whoever reaches it first. The
    // box must be in the drop lying on the track now (a round either side, for a clock a little off)
    // and the player must be standing by it.
    this.giftTaken = new Map(); // round -> Set of box numbers
    this.onMessage('giftTake', (client, m) => {
      const round = Math.floor(Number(m?.round)), i = Math.floor(Number(m?.i));
      const no = () => client.send('giftNo', { round: Number.isFinite(round) ? round : 0, i: Number.isFinite(i) ? i : -1 });
      if (!Number.isFinite(round) || !Number.isFinite(i) || Math.abs(round - giftRound(Date.now() / 1000)) > 1) return no();
      const g = giftsFor(round)[i], p = this.state.players.get(client.sessionId);
      if (!g || !p || Math.hypot(p.x - g.x, p.z - g.z) > 30) return no();
      let taken = this.giftTaken.get(round);
      if (!taken) {
        this.giftTaken.set(round, (taken = new Set()));
        for (const k of [...this.giftTaken.keys()]) if (k < round - 2) this.giftTaken.delete(k);
      }
      if (taken.has(i)) return no();
      taken.add(i);
      client.send('giftOk', { round, i });
      this.broadcast('giftGone', { round, i }, { except: client });
    });

    // back in a held seat (a dropped connection, or a reloaded page): who and where you are, again
    this.onMessage('again', (client) => {
      const w = this.who.get(client.sessionId);
      if (!w || Date.now() - (w.againAt || 0) < 3000) return;
      w.againAt = Date.now();
      this.welcomeAgain(client).catch((e) => console.warn('[room] welcome again failed:', e?.message || e));
    });

    this.onMessage('move', (client, m) => {
      const p = this.state.players.get(client.sessionId);
      if (!p || !m) return;
      p.x = fin(m.x); p.y = fin(m.y); p.z = fin(m.z); p.ry = fin(m.ry); p.anim = short(m.anim, 12);
    });
    this.onMessage('show', (client, m) => {
      const p = this.state.players.get(client.sessionId);
      if (!p || !m) return;
      if ('pets' in m) p.pets = short(m.pets, 9000); // the boxes and PCs in their frame
      if ('look' in m) p.look = short(m.look, 2000);
      if ('name' in m && !this.who.get(client.sessionId)?.account) p.name = short(m.name, 24); // guests pick their shown name
      if ('pfp' in m) p.pfp = short(m.pfp, 400);
      if ('penLevel' in m) p.penLevel = Math.max(1, Math.min(6, Math.floor(Number(m.penLevel)) || 1));
      if ('gear' in m) p.gear = short(m.gear, 48);
      if ('bell' in m) p.bell = Math.max(0, Math.min(11, Math.floor(Number(m.bell)) || 0));
      if ('carry' in m) p.carry = short(m.carry, 120);   // the egg over their head: [style, id, colour]
      if ('traps' in m) p.traps = short(m.traps, 400);   // the traps they put down: [[x, y, z, id, sprung]]
      if ('trapped' in m) p.trapped = m.trapped ? 1 : 0; // caught in someone's trap
    });
    // the leaderboards: every player gets the top 10 of both boards and their own place, every minute
    this.boardAt = Date.now();
    this.clock.setInterval(() => {
      this.boardAt = Date.now();
      for (const c of this.clients) this.sendBoards(c);
    }, BOARD_EVERY * 1000);

    // A Shop tool hit on another player (the Freeze Gun, the Ban Hammer, the bat): passed on to them,
    // and shown to everyone else. One hit a second at most from each player.
    this.zapAt = new Map();
    this.onMessage('zap', (client, m) => {
      const kind = m?.kind;
      if (!['freeze', 'ban', 'bonk', 'fart', 'banana', 'freeze5', 'tiny', 'fling', 'jumpscare'].includes(kind) || typeof m?.to !== 'string' || m.to === client.sessionId) return;
      const now = Date.now();
      if (now - (this.zapAt.get(client.sessionId) || 0) < (kind === 'bonk' ? 300 : 1000)) return;
      this.zapAt.set(client.sessionId, now);
      const target = this.clients.find((c) => c.sessionId === m.to);
      if (!target) return;
      const by = this.state.players.get(client.sessionId)?.name || 'A rival';
      if (kind === 'bonk') this.lastBonk.set(m.to, { by: client.sessionId, at: now });
      target.send('zapped', { kind, by, byId: client.sessionId });
      for (const c of this.clients) if (c !== target && c !== client) c.send('zapfx', { id: m.to, kind });
    });

    // The bat: a player who was just bonked hands the eggs over their head to whoever hit them (only
    // to the player who bonked them in the last few seconds).
    this.lastBonk = new Map(); // victim sessionId -> { by, at }
    this.onMessage('give', (client, m) => {
      const b = this.lastBonk.get(client.sessionId);
      if (!b || Date.now() - b.at > 5000 || typeof m?.items !== 'string' || m.items.length > 8000) return;
      this.lastBonk.delete(client.sessionId);
      const hitter = this.clients.find((c) => c.sessionId === b.by);
      const from = this.state.players.get(client.sessionId)?.name || 'A rival';
      hitter?.send('gotEgg', { items: m.items, from, fromId: client.sessionId });
    });
    // A player stepped in someone's trap: its owner is told who (they get red arrows to them).
    this.trapAt = new Map();
    this.onMessage('trapped', (client, m) => {
      if (typeof m?.owner !== 'string' || m.owner === client.sessionId) return;
      const now = Date.now();
      if (now - (this.trapAt.get(client.sessionId) || 0) < 2000) return;
      this.trapAt.set(client.sessionId, now);
      const owner = this.clients.find((c) => c.sessionId === m.owner);
      const name = this.state.players.get(client.sessionId)?.name || 'A player';
      owner?.send('caughtSomeone', { id: client.sessionId, name, trap: Math.floor(Number(m.trap)) || 0, egg: !!m.egg });
    });

    // The Admin Panel: a server event (everyone else in the room starts it too) and a message
    // everyone sees. One of each every few seconds at most from each player.
    const ADMIN_EVENTS = ['bloodmoon', 'goldrush', 'rainbow', 'ancient', 'crab', 'bonestorm', 'taco', 'hugeeggs', 'luck3'];
    this.adminAt = new Map();
    const adminOk = (client) => {
      const now = Date.now();
      if (now - (this.adminAt.get(client.sessionId) || 0) < 3000) return false;
      this.adminAt.set(client.sessionId, now);
      return true;
    };
    this.onMessage('adminEvent', (client, id) => {
      if (!ADMIN_EVENTS.includes(id) || !adminOk(client)) return;
      const by = this.state.players.get(client.sessionId)?.name || 'A player';
      this.broadcast('adminEvent', { id, by }, { except: client });
    });
    this.onMessage('adminSay', (client, text) => {
      if (typeof text !== 'string' || !adminOk(client)) return;
      const t = text.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
      if (!t) return;
      const by = this.state.players.get(client.sessionId)?.name || 'A player';
      this.broadcast('adminSay', { text: t, by }, { except: client });
    });

    // Signed in mid-game: the player becomes their account right here, in the same room and the same
    // frame (they never leave and join again). The server verifies the token itself.
    this.onMessage('auth', async (client, m) => {
      try {
        const now = this.who.get(client.sessionId);
        const who = await verifyPlayer({ token: m?.token, guestKey: m?.guestKey }, client.sessionId);
        const p = this.state.players.get(client.sessionId);
        if (!p || !who.account || who.key === now?.key) return;
        this.who.set(client.sessionId, who);
        p.name = who.name || p.name;
        if (who.outfitKey) p.look = withOutfit(p.look, who.outfitKey);
        let profile = null;
        try { profile = await loadForPlayer(who); } catch (err) { console.warn('[room] could not load a save:', err?.message || err); }
        if (!this.state.players.has(client.sessionId)) return;
        who.ach = { ...(profile?.ach || {}) };
        p.uid = who.key.replace(/^legion_/, '').split('#')[0];
        client.send('welcome', { plot: p.plot, profile, account: true, name: p.name, switched: true });
        playerJoined(who.key, who.ach);
        if (profile) recordScore(who.key, p.name, profile);
        this.sendBoards(client);
      } catch (err) { console.warn('[room] auth switch failed:', err?.message || err); }
    });

    // a Boxity emote the player plays: shown on their character for everyone else (2 a second at most)
    this.emoteAt = new Map();
    this.onMessage('emote', (client, id) => {
      if (typeof id !== 'string' || !EMOTE_ID.test(id)) return;
      const now = Date.now();
      if (now - (this.emoteAt.get(client.sessionId) || 0) < 500) return;
      this.emoteAt.set(client.sessionId, now);
      this.broadcast('emote', { id: client.sessionId, emote: id }, { except: client });
    });

    // ping: sent straight back, so the client can measure its round trip (its signal)
    this.onMessage('ping', (client, t) => { if (typeof t === 'number') client.send('pong', t); });
    this.onMessage('save', (client, data) => {
      try {
        const who = this.who.get(client.sessionId);
        const clean = cleanSave(data);
        if (!who || !clean) return;
        // the achievements are the server's: worked out here from the save, never taken from the client
        who.ach ??= {};
        const fresh = newlyUnlocked(clean, who.ach);
        const now = Date.now();
        for (const k of fresh) who.ach[k] = now;
        clean.ach = { ...who.ach };
        if (fresh.length) {
          client.send('ach', { ach: clean.ach, fresh });
          awardBadges(who.key, fresh);
        }
        recordStats(who.key, clean);
        saveProfile(who.key, clean);
        reportScores(who.key, clean);
        recordScore(who.key, this.state.players.get(client.sessionId)?.name, clean);
      } catch (err) {
        console.warn('[room] bad save from', client.sessionId, err?.message || err); // one bad message never stops the server
      }
    });
  }

  async onAuth(client, options) {
    return verifyPlayer(options || {}, client.sessionId);
  }

  async onJoin(client, options, who) {
    // the same player still holding a seat here that they never got back into (their page reloaded and
    // came in fresh): that old seat goes, and its frame is theirs again, so nobody is shown twice
    for (const [sid, w] of [...this.who]) {
      if (w.key !== who.key || sid === client.sessionId || this.clients.some((c) => c.sessionId === sid)) continue;
      const old = this.state.players.get(sid);
      if (old) (this.plotOf ??= new Map()).set(who.key, { plot: old.plot, at: Date.now() });
      this.dropSession(sid);
    }
    this.who.set(client.sessionId, who);
    // their frame from before (back in the same room), else the first free one
    const taken = new Set([...this.state.players.values()].map((p) => p.plot));
    const had = this.plotOf?.get(who.key);
    let plot = 0;
    const want = Number.isInteger(options?.wantPlot) && options.wantPlot >= 0 && options.wantPlot < MAX_CLIENTS ? options.wantPlot : -1;
    if (had && Date.now() - had.at < PLOT_MEMORY_MS && !taken.has(had.plot)) plot = had.plot;
    else if (want >= 0 && !taken.has(want)) plot = want; // coming from another room (a server restart): the same spot
    else {
      // a frame whose player dropped out a short while ago is kept for them (they are on their way
      // back): a newcomer gets it only when every other frame is taken
      const now = Date.now();
      const kept = new Set([...(this.plotOf || new Map())].filter(([k, v]) => k !== who.key && now - v.at < PLOT_RESERVE_MS).map(([, v]) => v.plot));
      plot = -1;
      for (let i = 0; i < MAX_CLIENTS; i++) if (!taken.has(i) && !kept.has(i)) { plot = i; break; }
      if (plot < 0) { plot = 0; while (taken.has(plot)) plot++; }
    }
    const p = new PlayerState();
    p.plot = plot;
    p.name = who.name || short(options?.name, 24) || 'Player';
    p.pfp = short(options?.pfp, 400);
    p.look = withOutfit(short(options?.look, 2000), who.outfitKey); // the verified outfit key wins
    // their Boxity account id (Boxity chat names a message's sender by it); '' for a guest
    p.uid = who.account ? who.key.replace(/^legion_/, '').split('#')[0] : '';
    this.state.players.set(client.sessionId, p);
    // a database hiccup must not throw here: an error in onJoin closes the player's connection
    let profile = null;
    try { profile = await loadForPlayer(who); } catch (err) { console.warn('[room] could not load a save:', err?.message || err); }
    if (!this.state.players.has(client.sessionId)) return; // they left while it loaded
    who.ach = { ...(profile?.ach || {}) };
    client.send('welcome', { plot, profile, account: who.account, name: p.name });
    this.sendGifts(client);
    playerJoined(who.key, who.ach); // Boxity badges: counted, and any it is missing awarded
    client.send('knobs', { knobs: knobValues(), events: liveEvents() });
    if (profile) recordScore(who.key, p.name, profile);
    this.sendBoards(client);
  }

  sendBoards(client) {
    const who = this.who.get(client.sessionId);
    const next = Math.max(1, Math.round(BOARD_EVERY - (Date.now() - this.boardAt) / 1000));
    client.send('leaders', { ...boards(who?.key), next });
  }

  onDispose() { this.stopKnobs?.(); }

  async onLeave(client, consented) {
    // dropped (not a chosen leave): hold the seat and the frame while they reconnect
    if (!consented) {
      try {
        await this.allowReconnection(client, RECONNECT_SECONDS);
        // (the client asks for its welcome again with 'again' once its handlers are set up: anything
        // sent from here could arrive before that and be dropped)
        return; // back in the same seat, same frame, same everything
      } catch { /* they did not come back in time */ }
    }
    const p = this.state.players.get(client.sessionId), who = this.who.get(client.sessionId);
    if (p && who) (this.plotOf ??= new Map()).set(who.key, { plot: p.plot, at: Date.now() });
    this.dropSession(client.sessionId);
    flushProfiles().catch((e) => console.error('[profiles] save failed:', e)); // in the database now, for whichever pod they join next
  }

  // the gift boxes already taken (joining, or back in the seat)
  sendGifts(client) {
    for (const [round, s] of this.giftTaken || []) if (s.size) client.send('giftTaken', { round, list: [...s] });
  }

  dropSession(sid) {
    this.state.players.delete(sid);
    this.who.delete(sid);
    this.zapAt.delete(sid);
    this.lastBonk?.delete(sid);
    this.trapAt?.delete(sid);
    this.adminAt?.delete(sid);
    this.emoteAt.delete(sid);
  }

  async welcomeAgain(client) {
    const p = this.state.players.get(client.sessionId), who = this.who.get(client.sessionId);
    if (!p || !who) return;
    let profile = null;
    try { profile = await loadForPlayer(who); } catch (err) { console.warn('[room] could not load a save:', err?.message || err); }
    if (profile) profile = { ...profile, ach: { ...(who.ach || {}) } };
    if (!this.state.players.has(client.sessionId)) return;
    client.send('knobs', { knobs: knobValues(), events: liveEvents() });
    client.send('welcome', { plot: p.plot, profile, account: who.account, name: p.name, again: true });
    this.sendGifts(client);
    this.sendBoards(client);
  }
}
