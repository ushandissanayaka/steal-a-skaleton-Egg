// The achievements as Boxity Game Ribbons (badges), shown on a signed-in player's Boxity profile.
// Browsers can never award a badge: the server declares them once when it starts (and every 30 s until
// that works), tells Boxity who is playing (owned, on join), and awards each one a player unlocks,
// batched. Sending an award twice is harmless. Guests (no 'legion_' id) are left out: they keep their
// achievements in their save and get the badges when they sign in.
// Without BLOXITY_REPORT_TOKEN (local dev) it does nothing.

import { BLOXITY, GAME_ID, GAME_SLUG } from '../env.js';
import { ACHIEVEMENTS } from '../shared/achievements.js';

const token = () => process.env.BLOXITY_REPORT_TOKEN || '';
const base = () => `${BLOXITY.apiUrl}/v1/game-badges/hosted/${encodeURIComponent(GAME_ID)}`;
const AWARD_BATCH = 20;

let declared = false;
const queue = new Map(); // "userId|key" -> { userId, key }

async function post(path, body) {
  const res = await fetch(`${base()}/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`HTTP ${res.status} ${JSON.stringify(data).slice(0, 200)}`);
  return data;
}

async function declare() {
  if (declared || !token()) return;
  try {
    await post('declare', {
      gameSlug: GAME_SLUG,
      badges: ACHIEVEMENTS.map((a) => ({ key: a.key, name: a.name, description: a.desc, icon: a.icon, rarity: a.rarity })),
    });
    declared = true;
    console.log(`[badges] declared ${ACHIEVEMENTS.length}`);
  } catch (err) {
    console.warn('[badges] declare failed, retrying in 30 s:', err?.message || err);
  }
}

// a Boxity account id from our save key ('legion_<id>', any '#m...' mode suffix stripped), or null
const accountOf = (key) => (typeof key === 'string' && key.startsWith('legion_') ? key.split('#')[0] : null);

// a player unlocked these: award them on Boxity (signed-in players only)
export function awardBadges(key, keys) {
  const userId = accountOf(key);
  if (!userId || !token()) return;
  for (const k of keys || []) queue.set(`${userId}|${k}`, { userId, key: k });
}

// a signed-in player joined: Boxity counts them (for each badge's "owned by x%"), and every
// achievement in their save that Boxity does not have yet (earned as a guest, or while it was down)
// is awarded now
export async function playerJoined(key, have = {}) {
  const userId = accountOf(key);
  if (!userId || !token()) return;
  try {
    const data = await post('owned', { userIds: [userId] });
    const owned = new Set((data?.owned?.[userId] || data?.owned?.[userId.replace(/^legion_/, '')] || []).map((b) => (typeof b === 'string' ? b : b?.key)));
    awardBadges(key, Object.keys(have).filter((k) => !owned.has(k)));
  } catch (err) {
    console.warn('[badges] owned failed:', err?.message || err);
    awardBadges(key, Object.keys(have)); // awarding twice is harmless
  }
}

async function flush() {
  if (!token() || !queue.size) return;
  if (!declared) { await declare(); if (!declared) return; }
  const awards = [...queue.values()].slice(0, AWARD_BATCH);
  awards.forEach((a) => queue.delete(`${a.userId}|${a.key}`));
  try {
    const data = await post('award', { awards });
    const r = data?.rejected;
    if (r && Object.values(r).some((v) => (Array.isArray(v) ? v.length : v))) console.log('[badges] rejected:', JSON.stringify(r));
  } catch (err) {
    console.warn('[badges] award failed, will retry:', err?.message || err);
    for (const a of awards) queue.set(`${a.userId}|${a.key}`, a);
  }
}

export function startBadges() {
  if (!token()) { console.log('[badges] no BLOXITY_REPORT_TOKEN: badges are not sent (local dev)'); return () => {}; }
  declare();
  const d = setInterval(() => { if (!declared) declare(); }, 30000);
  const f = setInterval(() => flush().catch(() => {}), 5000);
  d.unref(); f.unref();
  return () => { clearInterval(d); clearInterval(f); };
}
export const flushBadges = async () => { for (let i = 0; i < 10 && queue.size; i++) await flush(); };
