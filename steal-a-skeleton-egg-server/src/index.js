// The game server: Express (GET /health for Boxity, nothing else public) + Colyseus. Every player's
// progress is saved on the way out (SIGTERM: a redeploy or scale-down).

import 'dotenv/config';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import colyseus from 'colyseus';
import wsTransport from '@colyseus/ws-transport';

const { Server } = colyseus;
const { WebSocketTransport } = wsTransport;
import { ROOM_NAME } from './shared/gameData.js';
import { StartingPlaceRoom } from './rooms/StartingPlaceRoom.js';
import { initProfiles, flushProfiles } from './game/profiles.js';
import { flushScores } from './game/leaderboardReporter.js';
import { installRoomReporter } from './legion-room-reporter.js';
import { startEvents } from './game/events.js';
import { startBadges, flushBadges } from './game/badges.js';
import { flushStats } from './game/statReporter.js';

const PORT = Number(process.env.PORT || 2567);
const origins = (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);

const app = express();
app.use(cors(origins.length ? { origin: origins } : undefined));
app.get('/health', (req, res) => res.json({ ok: true, version: process.env.APP_VERSION || 'dev' }));

await initProfiles();
const server = http.createServer(app);
// maxPayload: the biggest message a player may send. The transport's default is 4 KB, and a player's
// save (every PC they own) or the PCs in their frame pass that after a few PCs: the socket was then
// closed ("message too big") about 10 s after joining, and the player rejoined to an old save.
const MAX_MESSAGE = 512 * 1024;
const gameServer = new Server({ transport: new WebSocketTransport({ server, maxPayload: MAX_MESSAGE }) });
gameServer.define(ROOM_NAME, StartingPlaceRoom);
await gameServer.listen(PORT);
console.log(`[server] listening on ${PORT}`);
const stopReporting = installRoomReporter(); // "Playing now" and Open Rooms on the game page
startEvents(); // Boxity events: declare the knobs, then keep the live values (sent to every room)
const stopBadges = startBadges(); // the achievements as Boxity Game Ribbons (badges)

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  stopReporting();
  stopBadges();
  console.log('[server] saving everything before stopping');
  try { await flushProfiles(); await flushScores(); await flushStats(); await flushBadges(); } catch (e) { console.error(e); }
  try { await gameServer.gracefullyShutdown(false); } catch {}
  process.exit(0);
}
process.on('uncaughtException', (err) => console.error('[server] uncaught:', err)); // keep serving everyone else
process.on('unhandledRejection', (err) => console.error('[server] unhandled:', err));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
