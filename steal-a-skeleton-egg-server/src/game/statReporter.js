// Game stats on each signed-in player's Boxity profile (Stats > this game): Speed, cash, income, eggs
// stolen and hatched, hackers found, achievements and time played. The current values, reported
// every ~60 s and once more on shutdown. Guests are left out. Values above Boxity's per-type ceiling
// are rejected (not clamped) there, so they are clamped here.
// Without BLOXITY_REPORT_TOKEN (local dev) it does nothing.

import { BLOXITY, GAME_ID } from '../env.js';

const CEIL = { number: 1e9, seconds: 31536000000, currency: 1e12, percent: 100 };
export const STATS = [
  { key: 'speed', label: 'Speed', type: 'number', sortOrder: 1 },
  { key: 'cash', label: 'Cash', type: 'currency', sortOrder: 2 },
  { key: 'income', label: 'Cash per second', type: 'currency', sortOrder: 3 },
  { key: 'eggs_stolen', label: 'Eggs stolen', type: 'number', sortOrder: 4 },
  { key: 'eggs_hatched', label: 'Eggs hatched', type: 'number', sortOrder: 5 },
  { key: 'hackers_found', label: 'Hackers found', type: 'number', sortOrder: 6 },
  { key: 'achievements', label: 'Achievements', type: 'number', sortOrder: 7 },
  { key: 'time_played', label: 'Time played', type: 'seconds', sortOrder: 8 },
];
const TYPE = Object.fromEntries(STATS.map((s) => [s.key, s.type]));
const pending = new Map(); // userId -> values

const clamp = (k, v) => { const n = Number(v); return Number.isFinite(n) ? Math.min(CEIL[TYPE[k]], Math.max(0, Math.floor(n))) : 0; };

// a player's latest save (signed-in players only)
export function recordStats(key, save) {
  if (typeof key !== 'string' || !key.startsWith('legion_') || !save) return;
  const life = save.life || {};
  const values = {
    speed: save.strength, cash: save.cash, income: save.income,
    eggs_stolen: life.steal, eggs_hatched: life.open, hackers_found: Object.keys(save.dex || {}).length,
    achievements: Object.keys(save.ach || {}).length, time_played: (life.play || 0) * 60,
  };
  pending.set(key.split('#')[0], Object.fromEntries(Object.entries(values).map(([k, v]) => [k, clamp(k, v)])));
}

async function flush() {
  const token = process.env.BLOXITY_REPORT_TOKEN;
  if (!token || !pending.size) return;
  const players = [...pending].slice(0, 200).map(([userId, values]) => ({ userId, values }));
  players.forEach((p) => pending.delete(p.userId));
  try {
    const res = await fetch(`${BLOXITY.apiUrl}/v1/games/${encodeURIComponent(GAME_ID)}/stats`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ definitions: STATS, players }),
      signal: AbortSignal.timeout(10000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) console.warn('[stats] report failed: HTTP', res.status);
    else if (data?.dropped && Object.values(data.dropped).some(Boolean)) console.log('[stats] dropped:', JSON.stringify(data.dropped));
  } catch (err) {
    console.warn('[stats] report failed:', err?.message || err);
  }
}

setInterval(() => flush().catch(() => {}), 60000).unref();
export const flushStats = async () => { for (let i = 0; i < 10 && pending.size; i++) await flush(); };
