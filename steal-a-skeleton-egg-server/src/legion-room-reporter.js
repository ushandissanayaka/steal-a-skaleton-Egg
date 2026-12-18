// Tells Boxity which rooms this pod holds and how many players are in them, every ~2 s. Boxity's game
// page builds "Playing now" and the "Open Rooms" list (with its Join buttons) from these reports, so
// without it the page shows 0 players however many are playing.
//
// Boxity hosting injects MATCHMAKER_REPORT_URL, BLOXITY_REPORT_TOKEN and BLOXITY_GAME_ID into every
// pod. Without them (local development) this does nothing.

import colyseus from 'colyseus';

const { matchMaker } = colyseus;
const EVERY_MS = 2000;

export function installRoomReporter() {
  const base = (process.env.MATCHMAKER_REPORT_URL || '').replace(/\/+$/, '');
  const token = process.env.BLOXITY_REPORT_TOKEN || '';
  const gameId = process.env.BLOXITY_GAME_ID || '';
  if (!base || !token || !gameId) {
    // on Boxity hosting the token is always there: a missing URL there means no player counts at all
    if (token) console.warn('[rooms] MATCHMAKER_REPORT_URL is not set: Boxity will not see the players in this pod');
    else console.log('[rooms] not on Boxity hosting: room reporting is off');
    return () => {};
  }
  const url = `${base}/${encodeURIComponent(gameId)}/rooms`;
  const podName = process.env.POD_NAME || process.env.HOSTNAME || '';
  let failing = false;

  async function tick() {
    try {
      const listings = await matchMaker.query({});
      const rooms = listings.map((r) => ({
        colyseusRoomId: r.roomId,
        name: r.name,
        clients: r.clients || 0,
        maxClients: r.maxClients || 0,
        locked: !!r.locked,
        private: !!r.private,
        started: !!r.metadata?.started,
        metadata: r.metadata || {},
      }));
      const players = rooms.reduce((n, r) => n + r.clients, 0);
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ podName, players, rooms }),
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok && !failing) console.warn(`[rooms] report refused: HTTP ${res.status}`);
      else if (res.ok && failing) console.log('[rooms] reporting again');
      failing = !res.ok;
    } catch (err) {
      // best effort: Boxity's directory tolerates gaps
      if (!failing) console.warn('[rooms] report failed:', err?.message || err);
      failing = true;
    }
  }

  tick();
  const timer = setInterval(tick, EVERY_MS);
  timer.unref();
  console.log(`[rooms] reporting live rooms to Boxity every ${EVERY_MS / 1000}s`);
  return () => clearInterval(timer);
}
