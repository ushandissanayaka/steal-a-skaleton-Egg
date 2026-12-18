// Joining a game server. On Boxity (VITE_BLOXITY_HOSTING_ID set) every connect resolves an endpoint
// through Legion.SDK.net.resolveEndpoint and builds a NEW Client for it (never <id>.host.bloxity.io);
// locally it uses VITE_SERVER_URL. ?roomId= (Boxity's Join button, friend invites) joins that room,
// and falls back to normal matchmaking if it is gone or full. A failed resolve or join is retried
// with a backoff for up to a minute (a cold start can take ~45 s).

import { Client } from 'colyseus.js';
import { ROOM_NAME } from '../shared/gameData.js';
import { bloxity } from '../bloxity/bloxity.js';

const HOSTING_ID = import.meta.env.VITE_BLOXITY_HOSTING_ID || '';
const LOCAL_URL = import.meta.env.VITE_SERVER_URL || 'ws://localhost:2567';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// the endpoint of the room we are in (each endpoint is pinned to one pod): signing in mid-game
// rejoins that same room through it
export let lastEndpoint = null;
// a reloaded page goes back to the endpoint (pod) it was on
export function useEndpoint(ep) { if (ep) lastEndpoint = ep; }

// Back into the seat we lost when the connection dropped (the server holds it ~60 s): same room,
// same pod, same frame. null if the seat is gone.
export async function reconnectSeat(reconnectionToken) {
  if (!lastEndpoint || !reconnectionToken) return null;
  try { return await new Client(lastEndpoint).reconnect(reconnectionToken); } catch { return null; }
}

// Back into a room by its id (after signing in): a NEW Client on the room's own endpoint, so we land
// on the same pod and stay with our friends. null if the room is gone.
export async function rejoinRoom(roomId, options) {
  if (!lastEndpoint || !roomId) return null;
  try { return await new Client(lastEndpoint).joinById(roomId, options); } catch { return null; }
}

async function endpoint() {
  if (HOSTING_ID) return bloxity.resolveEndpoint(HOSTING_ID);
  return LOCAL_URL;
}

export async function joinGame(options) {
  const roomId = new URLSearchParams(location.search).get('roomId');
  const started = Date.now();
  let delay = 1000;
  for (;;) {
    try {
      const ep = await endpoint();
      const client = new Client(ep);
      let room = null;
      if (roomId) {
        try { room = await client.joinById(roomId, options); } catch { /* gone or full: matchmake below */ }
      }
      room ??= await client.joinOrCreate(ROOM_NAME, options);
      lastEndpoint = ep;
      return room;
    } catch (err) {
      if (Date.now() - started > 60000) throw err;
      console.warn('[net] join failed, retrying:', err?.message || err);
      await wait(delay);
      delay = Math.min(8000, delay * 1.7);
    }
  }
}
