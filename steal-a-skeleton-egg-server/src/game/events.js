// Boxity events (docs.bloxity.io, "Events"): Boxity runs events on the game by itself (Double Cash
// weekends, snow, low gravity...). On start the server declares the knobs events may turn, each with
// a safe range; then it asks for the live values every pollSeconds and hands them to the rooms, which
// send them to every player ('knobs'). The client applies the look (weather, light) and the rules
// (move speed, jump, gravity) and multiplies the cash and Speed it earns.
//
// Without BLOXITY_REPORT_TOKEN / BLOXITY_GAME_ID (local dev) nothing is declared or asked: every knob
// stays at its default.

import { BLOXITY, GAME_ID, GAME_SLUG } from '../env.js';

export const KNOBS = [
  { key: 'coinsMultiplier', kind: 'multiplier', group: 'reward', role: 'coins', label: 'Cash', describe: 'Cash earned from hackers, steals and sales', min: 1, max: 3, step: 0.5, default: 1, tags: ['generous', 'weekend'] },
  { key: 'speedMultiplier', kind: 'multiplier', group: 'reward', label: 'Speed gain', describe: 'Speed gained on treadmills', min: 1, max: 3, step: 0.5, default: 1, tags: ['generous', 'weekend'] },
  { key: 'weather', kind: 'choice', group: 'look', role: 'weather', label: 'Weather', describe: 'Falling snow, rain, leaves, confetti, petals or embers', choices: ['none', 'snow', 'rain', 'leaves', 'confetti', 'petals', 'embers'], default: 'none', tags: ['cozy', 'festive', 'any'] },
  { key: 'lightIntensity', kind: 'number', group: 'look', role: 'lightIntensity', label: 'Brightness', describe: 'How bright the world is lit', min: 0.4, max: 1.4, step: 0.1, default: 1, tags: ['spooky', 'cozy', 'any'] },
  { key: 'moveSpeed', kind: 'number', group: 'rules', role: 'moveSpeed', label: 'Walk speed', describe: 'How fast players walk', min: 0.8, max: 1.5, step: 0.1, default: 1, tags: ['chaotic', 'easier', 'any'] },
  { key: 'jumpPower', kind: 'number', group: 'rules', role: 'jumpPower', label: 'Jump power', describe: 'How high players jump', min: 0.8, max: 1.5, step: 0.1, default: 1, tags: ['chaotic', 'any'] },
  { key: 'gravity', kind: 'number', group: 'rules', role: 'gravity', label: 'Gravity', describe: 'Lower gravity: floatier jumps', min: 0.5, max: 1, step: 0.1, default: 1, tags: ['chaotic', 'any'] },
];
const DEFAULTS = Object.fromEntries(KNOBS.map((k) => [k.key, k.default]));

let values = { ...DEFAULTS };
let events = [];
let version = '';
const listeners = new Set();

const token = () => process.env.BLOXITY_REPORT_TOKEN;
const configured = () => !!(token() && GAME_ID && BLOXITY.apiUrl);
const base = () => `${BLOXITY.apiUrl}/v1/game-events/hosted/${encodeURIComponent(GAME_ID)}`;
const headers = () => ({ Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' });

// a live value, kept inside its knob's range (never trust anything outside it)
function clean(knob, v) {
  if (v === undefined || v === null) return knob.default;
  if (knob.kind === 'choice') return knob.choices.includes(v) ? v : knob.default;
  if (knob.kind === 'toggle') return !!v;
  if (knob.kind === 'color') return /^#[0-9a-f]{6}$/i.test(v) ? v : knob.default;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(knob.max, Math.max(knob.min, n)) : knob.default;
}

export const knobValues = () => ({ ...values });
export const liveEvents = () => events.map((e) => ({ id: e.id, name: e.name, emoji: e.emoji, endsAt: e.endsAt }));
export const knob = (key) => values[key] ?? DEFAULTS[key];
export function onKnobsChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// Every reward the server itself gives goes through here (store purchases are never multiplied).
export function reward(target, field, base) {
  const amount = Math.max(base, Math.round(base * (knob(`${field}Multiplier`) ?? 1)));
  target[field] = (target[field] || 0) + amount;
  return amount;
}

async function declare() {
  for (;;) {
    try {
      const res = await fetch(`${base()}/declare`, { method: 'POST', headers: headers(), body: JSON.stringify({ gameSlug: GAME_SLUG, knobs: KNOBS }), signal: AbortSignal.timeout(10000) });
      if (res.status === 401 || res.status === 403) { console.warn(`[events] declare refused (${res.status}); events are off`); return false; }
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data?.rejected?.length) console.warn('[events] rejected knobs:', JSON.stringify(data.rejected));
        console.log('[events] knobs declared:', (data?.active || []).join(', '));
        return true;
      }
      console.warn('[events] declare failed:', res.status);
    } catch (err) { console.warn('[events] declare failed:', err?.message || err); }
    await new Promise((r) => setTimeout(r, 30000));
  }
}

async function poll() {
  let wait = 60;
  try {
    const res = await fetch(`${base()}/active?gameSlug=${encodeURIComponent(GAME_SLUG)}`, { headers: headers(), signal: AbortSignal.timeout(10000) });
    if (res.ok) {
      const data = await res.json();
      wait = Math.max(15, Number(data?.pollSeconds) || 60);
      const next = Object.fromEntries(KNOBS.map((k) => [k.key, clean(k, data?.knobs?.[k.key])]));
      const nextEvents = Array.isArray(data?.events) ? data.events : [];
      const changed = JSON.stringify(next) !== JSON.stringify(values) || JSON.stringify(nextEvents) !== JSON.stringify(events) || data?.version !== version;
      values = next; events = nextEvents; version = data?.version || '';
      if (changed) listeners.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
    }
  } catch (err) { console.warn('[events] poll failed:', err?.message || err); }
  setTimeout(poll, wait * 1000).unref();
}

export async function startEvents() {
  if (!configured()) { console.log('[events] no BLOXITY_REPORT_TOKEN: events off (local dev)'); return; }
  if (await declare()) poll();
}
