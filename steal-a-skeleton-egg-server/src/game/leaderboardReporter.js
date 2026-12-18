// Submits the leaderboard scores from the server (signed-in players only), batched every 20 s, to
// Boxity hosting's report endpoint. Same boards as the client declares. Without BLOXITY_REPORT_TOKEN
// (local dev) it does nothing.

import { BLOXITY, GAME_ID } from '../env.js';

export const BOARDS = [
  { id: 'most_strength', label: 'Most Strength', order: 'desc', mode: 'best', format: 'compact', reset: 'none' },
  { id: 'most_money', label: 'Most Money', order: 'desc', mode: 'best', format: 'compact', reset: 'none' },
];
const pending = new Map(); // "board|userId" -> score

export function reportScores(key, { strength, cash }) {
  if (!key.startsWith('legion_')) return; // guests' scores are not reported from here
  const userId = key.split('#')[0];
  pending.set(`most_strength|${userId}`, Math.floor(strength || 0));
  pending.set(`most_money|${userId}`, Math.floor(cash || 0));
}

async function flush() {
  const token = process.env.BLOXITY_REPORT_TOKEN, gameId = GAME_ID;
  if (!token || !gameId || !pending.size) return;
  const scores = [...pending].slice(0, 200).map(([k, score]) => { const [board, userId] = k.split('|'); return { board, userId, score }; });
  scores.forEach((s) => pending.delete(`${s.board}|${s.userId}`));
  try {
    const res = await fetch(`${BLOXITY.apiUrl}/v1/leaderboards/hosted/${encodeURIComponent(gameId)}/report`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ boards: BOARDS, scores }),
    });
    const data = await res.json().catch(() => ({}));
    if (data?.dropped) console.log('[leaderboard] dropped:', JSON.stringify(data.dropped));
  } catch (err) {
    console.warn('[leaderboard] report failed:', err?.message || err);
  }
}

setInterval(flush, 20000).unref();
export const flushScores = flush;
