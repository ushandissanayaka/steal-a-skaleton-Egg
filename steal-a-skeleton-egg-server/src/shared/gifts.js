// SHARED with the server (steal-a-skeleton-egg-server/src/shared/gifts.js keeps an identical copy).
//
// Gift boxes from the sky: at every change of day and night, while the wall is down across the start of
// the track, gift boxes fall onto the middle of the track, spread out along every stage. When the wall
// lifts they are lying there; walk into one to collect it ($10, or +10 Speed). Every player sees the
// same boxes (they come from the clock), and each one can be collected once, by whoever gets there first
// (the server decides).

import { WORLD, ZONE_DEPTHS } from './gameData.js';

export const GIFT_PER_ZONE = 3;   // boxes on each stage
export const GIFT_CASH = 10;      // a red box: $10
export const GIFT_SPEED = 10;     // a blue box: +10 Speed
export const GIFT_SPEED_SHARE = 0.35;
export const GIFT_REACH = 7;      // how close you walk to collect one
export const GIFT_COUNTDOWN = 10; // the seconds the wall is down before a change (DayNight's COUNT)

// the day and night clock (DayNight.js): 5 minutes of each
const DAY = 300, CYCLE = 600;

// a small seeded random (the same numbers on every screen and on the server)
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Which drop is lying on the track at this time (by the clock, in seconds): the one that fell at the
// last change, or (during the countdown before a change) the one falling now.
export function giftRound(now) {
  const t = ((now % CYCLE) + CYCLE) % CYCLE;
  const isDay = t < DAY;
  const id = Math.floor((now + (isDay ? CYCLE - DAY : 0)) / CYCLE) * 2 + (isDay ? 0 : 1);
  const left = isDay ? DAY - t : CYCLE - t;
  return left <= GIFT_COUNTDOWN ? id : id - 1;
}

// The boxes of one drop: where each lands (x, z), what is in it, and when in the countdown it falls (0..1).
const cache = new Map();
export function giftsFor(round) {
  if (cache.has(round)) return cache.get(round);
  const r = rng(Math.imul(round | 0, 2654435761) ^ 0x51ed27);
  const out = [];
  let z0 = WORLD.lineZ;
  ZONE_DEPTHS.forEach((depth, zi) => {
    for (let k = 0; k < GIFT_PER_ZONE; k++) {
      // spread out along the stage (each in its own third), near the middle of the track
      const z = z0 - depth * (0.12 + 0.76 * (k + r()) / GIFT_PER_ZONE);
      const x = (r() - 0.5) * WORLD.halfX * 0.9;
      const kind = r() < GIFT_SPEED_SHARE ? 'speed' : 'cash';
      out.push({ i: out.length, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, kind, zone: zi + 1, at: r() });
    }
    z0 -= depth;
  });
  cache.set(round, out);
  if (cache.size > 6) cache.delete(cache.keys().next().value);
  return out;
}
