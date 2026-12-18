// The in-game leaderboards (the two big boards in the Starting Place): Most Strength and Most Money
// (cash earned a second). Every player's latest numbers, kept from their saves, ranked across all the
// rooms on this server, and written to DATA_DIR/leaderboard.json so they survive a restart.
// (The Boxity leaderboards on the game page are reported separately: see leaderboardReporter.js.)

import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = process.env.DATA_DIR || './data';
const FILE = path.join(DATA_DIR, 'leaderboard.json');
const KEEP = 500;               // players kept per board

const scores = new Map();       // key -> { name, strength, money, at }
let dirty = false;

try {
  const saved = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  for (const [k, v] of Object.entries(saved || {})) if (v && typeof v === 'object') scores.set(k, v);
} catch { /* no board saved yet */ }

const num = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };

// a player's latest numbers (from their save)
export function recordScore(key, name, { strength, income }) {
  if (!key) return;
  const prev = scores.get(key);
  const next = { name: String(name || 'Player').slice(0, 24), strength: num(strength), money: num(income), at: Date.now() };
  if (prev && prev.name === next.name && prev.strength === next.strength && prev.money === next.money) return;
  scores.set(key, next);
  dirty = true;
}

const sorted = (field) => [...scores.entries()].filter(([, v]) => v[field] > 0).sort((a, b) => b[1][field] - a[1][field]);

// The top rows of both boards, and where one player stands on each.
export function boards(key) {
  const out = {};
  for (const field of ['strength', 'money']) {
    const list = sorted(field);
    const at = list.findIndex(([k]) => k === key);
    out[field] = {
      top: list.slice(0, 10).map(([k, v]) => ({ name: v.name, value: v[field], me: k === key })),
      you: { rank: at >= 0 ? at + 1 : 0, value: at >= 0 ? list[at][1][field] : 0 },
    };
  }
  return out;
}

function trimAndSave() {
  if (!dirty) return;
  dirty = false;
  // keep the best players of each board
  const keep = new Set();
  for (const field of ['strength', 'money']) sorted(field).slice(0, KEEP).forEach(([k]) => keep.add(k));
  for (const k of [...scores.keys()]) if (!keep.has(k)) scores.delete(k);
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(Object.fromEntries(scores)));
  } catch (err) {
    console.warn('[leaderboard] save failed:', err?.message || err);
  }
}
setInterval(trimAndSave, 30_000).unref();
