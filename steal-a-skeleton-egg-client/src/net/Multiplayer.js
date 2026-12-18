// The game online: joins a Starting Place room, gets your frame and your saved progress, keeps saving
// it, and shows everyone else: their character walking about, their name on their frame and the boxes
// and PCs in it. Protectors are not shared: each player only ever sees their own protector chasing them.
// Without a server it falls back to saving in this browser, so the game always keeps your progress.

import * as THREE from 'three';
import { joinGame, rejoinRoom, reconnectSeat, useEndpoint, lastEndpoint } from './connection.js';
import { bloxity } from '../bloxity/bloxity.js';
import { BloxityAvatar } from '../game/entities/BloxityAvatar.js';
import { createNameTag } from '../game/entities/NameTag.js';
import { buildReward } from '../game/entities/Rewards.js';
import { skelCode, skelParse, SkelBrain } from '../game/entities/Skeletons.js';
import { penSpotOf } from '../game/entities/PlayerBase.js';
import { buildLootBox, BOX_H } from '../game/entities/BlockStage.js';
import { makeTextPlane } from '../game/util/canvasText.js';
import { AuraFx } from '../game/entities/Aura.js';
import { HAMMER_BY_ID, AURA_BY_ID } from '../game/systems/shopData.js';
import { makeChatBubble, disposeChatBubble } from '../game/entities/ChatBubble.js';

const BUBBLE_Y = 6.7; // a chat bubble's tail: just above the name tag (5.9)

const LOCAL_SAVE = 'sase_save_v1';
// this tab's seat (room, pod, frame, reconnection token): a reload goes back into it, never a new room
const SEAT_KEY = 'sase_seat_v1';
const SEAT_HELD_MS = 55 * 1000;       // the server holds a dropped seat 60 s
const ROOM_MEMORY_MS = 30 * 60 * 1000; // ...and remembers the player's frame 30 min
const SEND_EVERY = 0.1, SAVE_EVERY = 10;
const SNAP_DIST = 30; // a player further than this from where we show them (a teleport) jumps there
const tmp = new THREE.Vector3();

// another player's look from the room: their equipped ids, proportions and outfit key (never URLs)
function lookOf(str) {
  let look = {};
  try { look = JSON.parse(str || '{}') || {}; } catch {}
  const { proportions = {}, outfitKey = null, ...equipped } = look;
  return { equipped, proportions, outfitKey, skinUrl: bloxity.skinTextureUrlFor(equipped) };
}
// whose progress the save in this browser is: the signed-in account, or this browser's guest
const owner = () => bloxity.user?._id || 'guest';

export class Multiplayer {
  constructor(game) {
    this.game = game;
    this.others = new Map(); // sessionId -> remote
    this.room = null;
    this.sendT = 0;
    this.saveT = SAVE_EVERY;
    this.lastShow = {};
    this.lastMove = '';
    this.ready = false; // progress is loaded (from this browser or the server) and being played
    this.localAt = 0;   // when the progress being played was last saved
    // signing in mid-game: the server makes us that account right where we are (same room, same frame;
    // nobody leaves or joins again)
    bloxity.onUser((u) => {
      const id = u?._id || 'guest';
      if (this.userKey === undefined) { this.userKey = id; return; }
      if (id === this.userKey) return;
      this.userKey = id;
      if (u) this.signIn();
    });
    window.addEventListener('beforeunload', () => { this.save(); this.keepSeat(); });
    window.addEventListener('pagehide', () => this.keepSeat());
    // Boxity chat: each player's latest message over their head (Boxity draws the chat box itself)
    this.bubbles = new Map(); // root -> { sprite, t }
    this.chatOn = true;
    bloxity.onChat((m) => this.chat(m));
    bloxity.onSettings((s) => {
      this.chatOn = s.enable_chat !== 'false';
      if (!this.chatOn) for (const root of [...this.bubbles.keys()]) this.dropBubble(root);
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.save(); this.keepSeat(); } });
  }

  // Remember this tab's seat (sessionStorage: this tab only, gone when the tab is closed).
  keepSeat() {
    const room = this.room;
    if (!room || !lastEndpoint) return;
    const plot = this.welcomed ? this.game.hunt?.penIndex : undefined;
    try {
      sessionStorage.setItem(SEAT_KEY, JSON.stringify({ ep: lastEndpoint, roomId: room.roomId, token: room.reconnectionToken, plot, owner: owner(), at: Date.now() }));
    } catch {}
  }

  // After a reload: the very same seat if the server still holds it (same room, same frame, nothing
  // reset), else the same room by id with our frame asked for, else null (normal matchmaking).
  async resumeSeat() {
    let s = null;
    try { s = JSON.parse(sessionStorage.getItem(SEAT_KEY) || 'null'); } catch {}
    if (!s || s.owner !== owner() || !s.ep || !s.roomId) return null;
    const invite = new URLSearchParams(location.search).get('roomId');
    if (invite && invite !== s.roomId) return null; // a friend's invite wins
    const age = Date.now() - (s.at || 0);
    if (age > ROOM_MEMORY_MS) return null;
    if (Number.isInteger(s.plot)) this.wantPlot = s.plot;
    useEndpoint(s.ep);
    let room = null;
    if (age < SEAT_HELD_MS) room = await reconnectSeat(s.token);
    if (room) this.reseated = true;
    else room = await rejoinRoom(s.roomId, this.joinOptions());
    return room;
  }

  async start() {
    // play on with what this browser saved while the server is found (a cold start or a weak signal
    // can take a while), instead of an empty game whose steals and sales are lost when it arrives
    if (!this.ready) this.loadLocal();
    try {
      const room = (await this.resumeSeat()) || (await joinGame(this.joinOptions()));
      this.attach(room);
    } catch (err) {
      console.warn('[net] playing offline:', err?.message || err);
      this.offline();
    }
  }

  joinOptions() {
    // our frame (or, before the server has told us, the one this tab had before a reload)
    const pen = this.welcomed ? this.game.hunt?.penIndex : this.wantPlot;
    return {
      token: bloxity.token(), guestKey: bloxity.guestKey(), name: bloxity.displayName(), pfp: bloxity.pfp(), look: bloxity.lookPayload(),
      ...(Number.isInteger(pen) ? { wantPlot: pen } : {}), // keep our frame's spot in a new room when it is free
    };
  }

  signIn() {
    if (!this.room) return; // not in a room yet: the join itself carries the token
    this.save(); // what was played so far is saved first (as a guest it moves into the account)
    this.localAt = 0; // the account's own progress (if it has some) wins over what was being played
    try { this.room.send('auth', { token: bloxity.token(), guestKey: bloxity.guestKey() }); } catch {}
  }

  // The connection dropped (not a leave we chose): back into the same seat first (the server keeps it
  // and our frame for a minute), quietly, while the game plays on; only if that seat is gone, the
  // same room by id, and only if that room is gone too, any room.
  async recover(roomId, token) {
    if (this.recovering) return;
    this.recovering = true;
    this.game.hunt?.toast?.('Connection lost. Reconnecting...', '#ffd23a');
    const started = Date.now();
    let room = null, delay = 1000;
    while (!room && Date.now() - started < 55000) {
      room = await reconnectSeat(token);
      if (room) this.reseated = true;
      if (!room) { await new Promise((r) => setTimeout(r, delay)); delay = Math.min(5000, delay * 1.5); }
    }
    if (!room) room = await rejoinRoom(roomId, this.joinOptions());
    if (!room) { try { room = await joinGame(this.joinOptions()); } catch (err) { console.warn('[net] playing offline:', err?.message || err); } }
    this.recovering = false;
    if (!room) { this.offline(); return; }
    this.attach(room);
    this.save();
    this.game.hunt?.toast?.('Reconnected!', '#8cff5a');
  }

  readLocal() {
    try {
      const d = JSON.parse(localStorage.getItem(LOCAL_SAVE) || 'null');
      // a save from before saves had an owner is a guest's; another account's save is never used
      return d && (d.owner || 'guest') === owner() ? d : null;
    } catch { return null; }
  }

  // this browser's save, if it is this player's
  loadLocal() {
    const d = this.readLocal();
    if (!d) return false;
    this.game.hunt.loadProfile(d);
    this.ready = true;
    this.localAt = d.savedAt || 0;
    return true;
  }

  offline() {
    if (!this.ready) this.loadLocal();
    this.ready = true;
  }

  attach(room) {
    this.room = room;
    bloxity.updateRoom(room.roomId);
    // the leaderboards: the top 10 of each board and your place, every minute
    room.onMessage('leaders', (m) => { if (m) { this.game.leaders = m; this.game.leadersAt = performance.now(); this.game.refreshLeaderboards(true); } });
    room.onMessage('pong', (t) => { if (typeof t === 'number') this.game.quality?.setPing(performance.now() - t); });
    // a rival hit you with a Shop tool (the Freeze Gun, the Ban Hammer, the bat)
    // Boxity events: the live knob values (the look, the rules and the reward multipliers)
    room.onMessage('knobs', (m) => this.game.applyKnobs?.(m?.knobs || {}, m?.events || []));
    // the achievements the server unlocked and saved for us (it gives the Boxity badges too)
    room.onMessage('ach', (m) => { if (m?.ach) this.game.hunt?.serverAch(m.ach, m.fresh); });
    // another player played a Boxity emote
    room.onMessage('emote', (m) => { if (m && typeof m.emote === 'string') this.others.get(m.id)?.avatar.playEmote(m.emote); });
    // the Admin Panel: a server event someone started, and a message everyone sees
    room.onMessage('adminEvent', (m) => { if (m && typeof m.id === 'string') this.game.hunt?.startAdminEvent?.(m); });
    room.onMessage('adminSay', (m) => { if (m && typeof m.text === 'string') this.game.hunt?.push?.({ adminSay: { text: m.text.slice(0, 80), by: String(m.by || 'Admin').slice(0, 30), at: Date.now() } }); });
    // the gift boxes on the track: ours (the server said yes), not ours, and the ones others took
    room.onMessage('giftOk', (m) => { if (m && Number.isInteger(m.round) && Number.isInteger(m.i)) this.game.gifts?.granted(m.round, m.i); });
    room.onMessage('giftNo', (m) => { if (m && Number.isInteger(m.i)) this.game.gifts?.refused(m.round, m.i); });
    room.onMessage('giftGone', (m) => { if (m && Number.isInteger(m.round) && Number.isInteger(m.i)) this.game.gifts?.markTaken(m.round, [m.i]); });
    room.onMessage('giftTaken', (m) => { if (m && Number.isInteger(m.round) && Array.isArray(m.list)) this.game.gifts?.markTaken(m.round, m.list.filter(Number.isInteger)); });
    room.onMessage('zapped', (m) => { if (m && typeof m.kind === 'string') this.game.hunt?.zapped(m); });
    // the bat: the eggs of the player you hit are yours now; and someone stepped in your trap
    room.onMessage('gotEgg', (m) => { if (m && typeof m.items === 'string') this.game.hunt?.gotEgg?.(m); });
    room.onMessage('caughtSomeone', (m) => { if (m && typeof m.id === 'string') this.game.hunt?.trapCaught?.(m); });
    // someone else was hit: show it on them (the ice, the stars, the bonk)
    room.onMessage('zapfx', (m) => {
      const o = m && this.others.get(m.id);
      if (o) this.game.hunt?.zapFx(o.root, m.kind);
    });
    room.onMessage('welcome', ({ plot, profile, switched, again }) => {
      if (switched && !profile) { this.save(); return; } // signed in, a new account: keep playing what we have
      const hunt = this.game.hunt;
      // (back in our own seat after a dropped connection: the frame is already ours, nothing to redo)
      if (!(again && this.welcomed && hunt.penIndex === plot)) hunt.setPen(plot);
      this.welcomed = true;
      // The server's copy is used only when it is newer than what is being played. A reconnect (a weak
      // signal drops the socket) never rolls the game back to a save up to 10 s old: PCs just sold
      // stayed sold, PCs just placed stay placed.
      if (profile && (!this.ready || (profile.savedAt || 0) > this.localAt)) {
        hunt.loadProfile(profile);
        this.localAt = profile.savedAt || Date.now();
      } else if (!this.ready) this.offline(); // a new player here: anything saved in this browser comes along
      if (profile?.ach) hunt.serverAch(profile.ach, []); // the achievements the server keeps for us
      this.ready = true;
      // players already here were shown before we knew which frame is ours: show their frames again
      for (const o of this.others.values()) { o.plot = -2; o.pets = null; }
      this.save(); // the server has what is being played from now on
      this.keepSeat();
    });
    room.onLeave((code) => {
      if (this.room !== room) return; // an old room
      this.room = null;
      // dropped: get our seat back (same room, same frame); the others stay shown meanwhile
      if (code > 1000) this.recover(room.roomId, room.reconnectionToken);
      else for (const id of [...this.others.keys()]) this.remove(id);
    });
    // back in our held seat: every handler is set up now, so ask for our frame and save again
    if (this.reseated) { this.reseated = false; try { room.send('again'); } catch {} }
  }

  save() {
    if (!this.ready) return; // nothing loaded yet: never write an empty game over a real save
    const data = this.game.hunt?.snapshot();
    if (!data) return;
    this.localAt = data.savedAt;
    try { localStorage.setItem(LOCAL_SAVE, JSON.stringify({ ...data, owner: owner() })); } catch {}
    try { this.room?.send('save', data); } catch {}
  }


  // hit a rival with a Shop tool: the server passes it on to them (and shows it to everyone else)
  adminEvent(id) { try { this.room?.send('adminEvent', id); } catch {} }
  adminSay(text) { try { this.room?.send('adminSay', text); } catch {} }
  myName() { return bloxity.displayName(); }

  zap(to, kind) {
    try { this.room?.send('zap', { to, kind }); } catch {}
  }
  // the bat hit us: the eggs on our head go to whoever hit us (the server knows who)
  give(items) { try { this.room?.send('give', { items }); } catch {} }
  // we stepped in someone's trap: its owner gets red arrows to us
  trapped(owner, trap, egg) { try { this.room?.send('trapped', { owner, trap, egg }); } catch {} }

  // what others see of you, sent only when it changes
  show(patch) {
    const changed = Object.entries(patch).filter(([k, v]) => this.lastShow[k] !== v);
    if (!changed.length || !this.room) return;
    changed.forEach(([k, v]) => { this.lastShow[k] = v; });
    this.room.send('show', Object.fromEntries(changed));
  }

  // a chat message: shown over the sender's head (our own too) for Boxity's bubbleSeconds
  chat(m) {
    if (!m || !this.chatOn) return;
    let root = null;
    if (m.isLocalPlayer) root = this.game.player?.root;
    else {
      const uid = String(m.userId || '').replace(/^legion_/, '');
      for (const o of this.others.values()) if ((uid && o.uid === uid) || (!uid && o.name === m.username)) { root = o.root; break; }
    }
    if (!root) return;
    this.dropBubble(root);
    const sprite = makeChatBubble(bloxity.chatBubbleText(m));
    sprite.position.y = BUBBLE_Y;
    root.add(sprite);
    this.bubbles.set(root, { sprite, t: bloxity.chatBubbleSeconds() });
  }

  dropBubble(root) {
    const b = this.bubbles.get(root);
    if (b) { disposeChatBubble(b.sprite); this.bubbles.delete(root); }
  }

  // a Boxity emote we play: everyone else in the room sees it on our character
  emote(id) {
    try { this.room?.send('emote', id); } catch {}
  }

  update(dt) {
    for (const [root, b] of this.bubbles) {
      b.t -= dt;
      b.sprite.material.opacity = Math.min(1, b.t / 0.4);
      if (b.t <= 0) this.dropBubble(root);
    }
    this.saveT -= dt;
    if (this.saveT <= 0) { this.saveT = SAVE_EVERY; this.save(); }
    const room = this.room;
    if (!room) return;
    const hunt = this.game.hunt, me = this.game.player;
    // the ping to the server tells the quality manager how good the signal is
    this.pingT = (this.pingT || 0) - dt;
    if (this.pingT <= 0) { this.pingT = 2; room.send('ping', performance.now()); }
    this.sendT -= dt;
    if (this.sendT <= 0) {
      this.sendT = (this.game.quality?.signal() ?? 2) === 0 ? SEND_EVERY * 2 : SEND_EVERY; // a weak signal sends less often
      const p = me.root.position;
      const move = { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), ry: +me.ry.toFixed(2), anim: me.avatar.anim };
      const key = `${move.x}|${move.y}|${move.z}|${move.ry}|${move.anim}`;
      // standing still sends nothing: less for everyone in the room to download on a weak signal
      if (key !== this.lastMove) { this.lastMove = key; room.send('move', move); }
      this.show({
        // the boxes and PCs in your frame: a closed box [style, id, colour], or what came out of one
        // [kind, variant, colour, body, rgb, height, rarity], and where it stands
        pets: JSON.stringify(hunt.placed.filter((q) => q.box).map((q) => ({
          b: q.opened ? null : [q.box.style, q.box.id, q.box.color || ''],
          r: q.opened && q.reward ? [q.reward.kind, q.reward.variant || '', q.reward.color || '', q.reward.body || '', q.reward.rgb ? 1 : 0, Math.round(q.reward.height), q.reward.rarity || "", skelCode(q.reward.skel)] : null,
          // (a skeleton moves about on its own on every screen: only where it hatched is sent)
          ...(() => { const s = q.reward?.skel && q.opened ? (q.home ??= { x: q.mesh.position.x, z: q.mesh.position.z }) : q.mesh.position; return { x: Math.round(s.x), z: Math.round(s.z) }; })(),
        }))),
        look: bloxity.lookPayload(), // equipped ids, proportions and outfit key (never URLs)
        name: bloxity.displayName(), pfp: bloxity.pfp(),
        penLevel: this.game.levels.pen[hunt.penIndex] || 1, bell: hunt.dumbbell,
        gear: `${hunt.hammer}|${hunt.aura}`, // the hammer in your hand and the aura you wear
        carry: hunt.carryShow?.() ?? '', traps: hunt.trapShow?.() ?? '', trapped: hunt.trappedShow?.() ?? 0, // the egg on your head, your traps
      });
    }
    // everyone else: on a weak signal their updates come further apart, so they glide more slowly
    // between them instead of jerking from one to the next
    this.follow = [5, 8, 12][this.game.quality?.signal() ?? 2];
    const seen = new Set();
    // players already here when we arrive are 'in the room'; anyone after that 'joined'
    const arriving = this.syncedRoom !== room;
    room.state.players?.forEach((st, id) => {
      if (id === room.sessionId) return;
      seen.add(id);
      let o = this.others.get(id);
      if (!o) o = this.add(id, st, arriving);
      this.sync(o, st, dt);
    });
    this.syncedRoom = room;
    for (const id of [...this.others.keys()]) if (!seen.has(id)) this.remove(id);
  }

  add(id, st, already = true) {
    const scene = this.game.scene;
    const avatar = new BloxityAvatar(lookOf(st.look));
    const root = new THREE.Group();
    root.add(avatar.root);
    root.position.set(st.x, st.y, st.z);
    const tag = createNameTag(st.name || 'Player');
    tag.position.y = 5.9;
    root.add(tag);
    scene.add(root);
    const o = { id, root, avatar, tag, name: st.name, pets: '', petMeshes: [], plot: -1, penLabel: null, look: st.look };
    this.others.set(id, o);
    if (already) bloxity.playerInRoom(st.name); else bloxity.playerJoined(st.name);
    return o;
  }

  sync(o, st, dt) {
    const scene = this.game.scene;
    // glide to where they are
    const k = 1 - Math.exp(-dt * (this.follow || 12));
    const pos = o.root.position;
    // A little ahead of their last update, along the way they were moving: updates come further apart
    // (and in bursts) on a weak signal, and without this they would stop at each one and then jump.
    // Never more than a few tenths of a second ahead, and not at all once they stand still.
    const now = performance.now();
    if (st.x !== o.sx || st.y !== o.sy || st.z !== o.sz) {
      const gap = o.sAt ? (now - o.sAt) / 1000 : 0;
      if (gap > 0.03 && gap < 1) {
        let vx = (st.x - o.sx) / gap, vz = (st.z - o.sz) / gap;
        const v = Math.hypot(vx, vz);
        if (v > 60) { vx *= 60 / v; vz *= 60 / v; }
        o.vx = vx; o.vz = vz;
      } else { o.vx = 0; o.vz = 0; }
      o.sx = st.x; o.sy = st.y; o.sz = st.z; o.sAt = now;
    }
    const sig = this.game.quality?.signal() ?? 2;
    const moving = st.anim && st.anim !== 'idle' && (o.vx || o.vz);
    const ahead = moving ? Math.min((now - (o.sAt || now)) / 1000, [0.3, 0.2, 0.12][sig]) : 0;
    tmp.set(st.x + (o.vx || 0) * ahead, st.y, st.z + (o.vz || 0) * ahead);
    const prevX = pos.x, prevZ = pos.z;
    if (pos.distanceTo(tmp) > SNAP_DIST) pos.copy(tmp); // a teleport (or a respawn): jump, don't slide across the map
    else pos.lerp(tmp, k);
    let d = st.ry - o.root.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    o.root.rotation.y += d * k;
    const speed = Math.min(60, Math.hypot(pos.x - prevX, pos.z - prevZ) / Math.max(dt, 1e-3));
    if (st.look !== o.look) { o.look = st.look; o.avatar.setLook(lookOf(st.look)); } // they changed their look
    o.uid = st.uid || ''; // their Boxity account id (chat messages name their sender by it)
    o.avatar.anim = st.anim || 'idle';
    o.avatar.speed = speed;
    o.avatar.toolOut = true;
    // far away they cost less: past the draw distance they are not drawn at all; out of the near
    // ring they animate every third frame (their time saved up, so they never move slowly) and
    // their name tag hides. Close by, they are always full detail.
    const q = this.game.quality, dist = pos.distanceTo(this.game.camera.position);
    const near = q?.lodNear?.() ?? 300;
    o.root.visible = dist < (q?.settings.far ?? 3000);
    o.animDt = (o.animDt || 0) + dt;
    o.animTick = (o.animTick || 0) + 1;
    if (o.root.visible && (dist < near || o.animTick % 3 === 0)) { o.avatar.update(o.animDt); o.animDt = 0; }
    if (o.tag) o.tag.visible = dist < near * 1.5;
    if (st.pfp !== o.pfp) { o.pfp = st.pfp; this.pinFor(o); }
    // their hammer and aura
    if (st.gear !== o.gear) {
      o.gear = st.gear;
      const [, aid = ''] = String(st.gear || '').split('|');
      o.avatar.setTool(null); // nobody carries a hammer
      if (o.aura) { o.aura.dispose(); o.aura = null; }
      if (AURA_BY_ID[aid]) { o.aura = new AuraFx(AURA_BY_ID[aid].colors); o.root.add(o.aura.root); }
    }
    o.aura?.update(dt);
    // the egg over their head (the bat can take it), their traps, and whether they are caught in one
    if ((st.carry || '') !== (o.carryStr || '')) this.showCarry(o, st.carry || '');
    if ((st.traps || '') !== (o.trapsStr || '')) {
      o.trapsStr = st.traps || '';
      let list = [];
      try { list = JSON.parse(o.trapsStr || '[]'); } catch {}
      o.trapList = (Array.isArray(list) ? list : []).slice(0, 4).filter((t) => Array.isArray(t) && t.slice(0, 3).every(Number.isFinite))
        .map(([x, y, z, id, sprung]) => ({ x, y, z, id: Math.floor(Number(id)) || 0, sprung: !!sprung }));
    }
    o.trapped = !!st.trapped;
    if (st.name !== o.name) {
      o.name = st.name;
      this.pinFor(o);
      o.root.remove(o.tag);
      o.tag = createNameTag(st.name || 'Player');
      o.tag.position.y = o.tagY || 5.9;
      o.root.add(o.tag);
    }
    // their frame: their name on it, and their pets standing in it
    if (st.plot !== o.plot) {
      this.resetPen(o);
      o.plot = st.plot;
      this.penName(o);
      o.penLevel = o.bell = -1;
    }
    // their frame's level (how high it stands) and their dumbbell
    const pens = this.game.world.pens;
    const theirs = o.plot >= 0 && o.plot !== this.game.hunt.penIndex;
    if (theirs && st.penLevel !== o.penLevel) {
      o.penLevel = st.penLevel;
      pens.setLevel(o.plot, st.penLevel || 1);
      o.pets = null; // stand their pets on the new floor
    }
    if (theirs && st.bell !== o.bell) { o.bell = st.bell; pens.setTreadmill(o.plot, st.bell || 0); }
    if (st.pets !== o.pets) {
      o.pets = st.pets;
      let list = [];
      try { list = JSON.parse(st.pets || '[]'); } catch {}
      // Only what changed is built again: a PC is a big model, and building every PC in their frame
      // each time they put one down made the game hitch whenever anyone placed or opened something.
      const pool = new Map(); // what each mesh shows -> the meshes showing it
      for (const m of o.petMeshes) {
        const k = m.userData.netKey;
        if (!pool.has(k)) pool.set(k, []);
        pool.get(k).push(m);
      }
      const facing = pens.pens[o.plot]?.facing;
      const next = [];
      for (const q of list.slice(0, 60)) {
        const k = JSON.stringify([q.b, q.r]);
        let m = pool.get(k)?.pop() || null;
        if (!m) {
          try {
            if (q.r) m = buildReward({ kind: q.r[0], variant: q.r[1], color: q.r[2], body: q.r[3], rgb: !!q.r[4], height: Math.min(80, q.r[5] || 10), rarity: q.r[6] || undefined, skel: skelParse(q.r[7]) });
            else if (q.b) { m = buildLootBox(q.b[0], { id: q.b[1], color: q.b[2] }); m.scale.setScalar(13 / BOX_H); m.rotation.y = Math.random() * Math.PI * 2; }
          } catch { m = null; }
          if (!m) continue;
          m.userData.netKey = k;
          scene.add(m);
          m.position.set(q.x, pens.heightOf(o.plot), q.z);
          if (q.r && facing != null) m.rotation.y = facing;
          // their skeletons walk and climb in their frame here too, on their own
          if (m.userData.skel) new SkelBrain(m, { floor: () => pens.heightOf(o.plot), tower: () => pens.pens[o.plot]?.tower || null, spot: () => penSpotOf(pens.pens[o.plot]?.plot || pens.pens[0].plot) });
        }
        if (!m.userData.brain) {
          m.position.set(q.x, pens.heightOf(o.plot), q.z);
          if (q.r && facing != null) m.rotation.y = facing; // their PCs face their frame's door too
        }
        next.push(m);
      }
      for (const left of pool.values()) left.forEach((m) => scene.remove(m));
      o.petMeshes = next;
    }
    // their skeletons walk and climb; far off, on a device that has to save, a little less often (their
    // time saved up, so they never move slowly)
    const every = this.game.quality?.settings.farAnimEvery || 1;
    const farPen = o.petMeshes.length && o.petMeshes[0].position.distanceTo(this.game.camera.position) > (this.game.quality?.lodNear?.() ?? 300);
    o.brainDt = (o.brainDt || 0) + dt;
    if (!farPen || every <= 1 || (o.animTick || 0) % every === 0) {
      const bdt = Math.min(o.brainDt, 0.1);
      for (const m of o.petMeshes) m.userData.brain?.update(bdt);
      o.brainDt = 0;
    }
  }

  // the egg over another player's head: [style, id, colour, eggs, in their base]
  showCarry(o, str) {
    o.carryStr = str;
    if (o.carryMesh) { o.root.remove(o.carryMesh); o.carryMesh = null; }
    o.carryInfo = null;
    let c = null;
    try { c = str ? JSON.parse(str) : null; } catch {}
    if (Array.isArray(c) && typeof c[0] === 'string') {
      o.carryInfo = { home: !!c[4], eggs: c[3] || 1 };
      try {
        const m = buildLootBox(c[0], { id: c[1], color: c[2] || undefined });
        m.scale.setScalar(0.5);
        m.position.y = 6.1;
        o.root.add(m);
        o.carryMesh = m;
      } catch {}
    }
    o.avatar.carryUp = !!o.carryInfo;
    o.tagY = o.carryInfo ? 10.4 : 5.9; // their name over the egg
    if (o.tag) o.tag.position.y = o.tagY;
  }

  // their location pin over their frame
  pinFor(o) {
    if (o.plot < 0 || o.plot === this.game.hunt.penIndex) return;
    this.game.world.pens.setOwner(o.plot, { name: o.name || 'Player', pfp: o.pfp || '', mine: false });
  }

  penName(o) {
    this.pinFor(o);
    const pens = this.game.world.pens.pens;
    if (o.penLabel) { o.penLabel.parent?.remove(o.penLabel); o.penLabel = null; }
    const pen = pens[o.plot];
    if (!pen || o.plot === this.game.hunt.penIndex) return;
    o.penLabel = makeTextPlane([{ text: `${o.name}'s Base`, size: 64, fill: '#ffffff', stroke: 'rgba(0,0,0,0.45)' }], 5);
    o.penLabel.rotation.copy(pen.label.rotation);
    o.penLabel.position.copy(pen.label.position);
    pen.label.parent.add(o.penLabel);
    pen.label.visible = false;
  }

  // a frame its owner left goes back to the plain level-1 frame
  resetPen(o) {
    if (o.plot < 0 || o.plot === this.game.hunt.penIndex) return;
    this.game.world.pens.setOwner(o.plot, null);
    this.game.world.pens.setLevel(o.plot, 1);
    this.game.world.pens.setTreadmill(o.plot, 0);
  }

  remove(id) {
    const o = this.others.get(id);
    if (!o) return;
    this.resetPen(o);
    const scene = this.game.scene;
    scene.remove(o.root);
    o.petMeshes.forEach((m) => scene.remove(m));
    if (o.penLabel) {
      o.penLabel.parent?.remove(o.penLabel);
      const pen = this.game.world.pens.pens[o.plot];
      if (pen && o.plot !== this.game.hunt.penIndex) pen.label.visible = true;
    }
    this.dropBubble(o.root);
    o.avatar.dispose?.();
    this.others.delete(id);
  }
}
