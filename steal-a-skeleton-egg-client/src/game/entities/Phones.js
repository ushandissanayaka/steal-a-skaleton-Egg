// The phones that hatch out of the eggs. Every egg gives a different one: its type, its brand and
// model, its colours, its rarity and its size are all rolled (rollPhone). Each is a little character:
// a phone body with a happy face on its screen, tiny arms, and tiny legs in sneakers, that hops about
// its owner's frame.
//
//   slab    an everyday touch phone: punch-hole camera, a square camera block
//   pro     a premium touch phone: pill cutout, three lenses in a triangle
//   ultra   a squared-off flagship: a column of floating lenses
//   mini    a small, round-cornered touch phone
//   gaming  a gaming phone: glowing stripes, shoulder triggers
//   fold    a book-style foldable, open: a wide screen with a crease
//   button  a candybar keypad phone with a little green screen
//   flip    a clamshell, flipped open: keypad below, screen above
//   brick   a huge old brick phone with a long antenna
//
// The brand names are lookalikes on purpose (PHONE_MODELS), not the real companies' names.
//
// buildPhone(r) gives a group standing on y = 0, r.height tall, with userData.height / back (for the
// label), userData.update(dt) (idle: breathing, waving) and userData.hop(k) (k 0..1 through a jump).


// ------------------------------------------------------------------ the catalogue

export const PHONE_TIERS = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'];
// how much more a phone earns, by its rarity
export const PHONE_MULT = { Common: 1, Uncommon: 1.5, Rare: 2.5, Epic: 4, Legendary: 7, Mythic: 12, Secret: 25, Eternal: 50, Divine: 100 };
const TIER_WEIGHT = [50, 28, 14, 6, 1.6, 0.4];

// [type, brand, model, rarity]
export const PHONE_MODELS = [
  ['button', '', 'Script Kid', 'Common'], ['slab', '', 'Hoodie Hank', 'Common'], ['mini', '', 'Tiny Tapper', 'Common'],
  ['button', '', 'Byte Buddy', 'Common'], ['slab', '', 'Login Larry', 'Common'], ['button', '', 'Pixel Pete', 'Common'],
  ['flip', '', 'Punk Proxy', 'Uncommon'], ['slab', '', 'Glitch Gus', 'Uncommon'], ['mini', '', 'Captcha Kid', 'Uncommon'],
  ['flip', '', 'Spike Socket', 'Uncommon'], ['brick', '', 'Brick Firewall', 'Uncommon'],
  ['pro', '', 'Agent Admin', 'Rare'], ['slab', '', 'Shadow Coder', 'Rare'], ['flip', '', 'Neon Rebel', 'Rare'], ['gaming', '', 'Lag Slayer', 'Rare'],
  ['ultra', '', 'Cyber Sentinel', 'Epic'], ['pro', '', 'Mr. Mainframe', 'Epic'], ['fold', '', 'Code Wizard', 'Epic'], ['gaming', '', 'Pro Streamer', 'Epic'],
  ['pro', '', 'Golden Agent', 'Legendary'], ['fold', '', 'Data Sorcerer', 'Legendary'], ['ultra', '', 'Mecha Coder', 'Legendary'],
  ['pro', '', 'Diamond Boss', 'Mythic'], ['fold', '', 'Arcane Archmage', 'Mythic'], ['brick', '', 'Titan Builder', 'Mythic'],
];

// Every brand comes in its own real-life colours, [body, screen accent]: what that kind of phone
// really sells in (the brand names are lookalikes, the colours are the real ones).
export const BRAND_COLORS = {
  Pear: [ // titanium pros, bright everyday colours
    ['#bfb9ae', '#6a8ac8'], ['#c9a989', '#e8b07a'], ['#3b3b3d', '#4a6aa8'], ['#eeece6', '#9ab8e8'], ['#e8702a', '#ffb06a'],
    ['#2d3a56', '#5a8ae8'], ['#f3c9d1', '#ff8ab0'], ['#5ab4b0', '#9ae8e0'], ['#4a5ae8', '#8a9aff'], ['#1c2230', '#3a5ab8'],
    ['#f0e8d8', '#e8c890'], ['#c8102e', '#ff6a7a'], ['#a8c8e8', '#ffffff'], ['#b8c8a8', '#e8f0d8'], ['#c8b8e0', '#f0e0ff'],
  ],
  Samsong: [ // galaxy blacks, silverblue, icy blue, mint, lavender, cream
    ['#a9b8c9', '#2a6aff'], ['#2a2a2e', '#5a7aff'], ['#8a8a8e', '#5ac8ff'], ['#e8e8ec', '#7a9aff'], ['#b8d8f0', '#2a8aff'],
    ['#b8e8d0', '#3ac88a'], ['#2a3a5a', '#5a8aff'], ['#f0e8d0', '#ffb06a'], ['#c8b8e8', '#8a5ae0'], ['#f0e070', '#ffa01a'],
    ['#ff8a7a', '#ffd0c0'], ['#3a5a4a', '#7affc8'],
  ],
  Pixol: [ // obsidian, porcelain, hazel, rose, peony, bay, aloe, lemongrass
    ['#2a2a2c', '#7ab0ff'], ['#f0eae0', '#e8a07a'], ['#8a9a80', '#c8e0b0'], ['#f0c8c8', '#ff8aa0'], ['#f0a0c8', '#ff5aa8'],
    ['#8ab8e8', '#2a6ad8'], ['#b8e0a8', '#3a9a5a'], ['#e0e890', '#9ab82a'], ['#5a6a8a', '#b8c8ff'],
  ],
  Nokio: [ // the classic tough phones: navy, red, grey, cyan, yellow, black, white
    ['#1a3a8a', '#7ad8ff'], ['#c8202a', '#ffd0a0'], ['#7a7e86', '#c8ff7a'], ['#1a1a1e', '#9aff7a'], ['#3ab0d8', '#e8ffff'],
    ['#f0d020', '#2a2a2a'], ['#f4f4f0', '#2a6aff'], ['#e86aa8', '#ffe0f0'],
  ],
  Motoro: [ // flip phones: magenta, peach, spring green, hot pink, black, gold
    ['#b0305a', '#ff8ab0'], ['#f8b898', '#ffe0c8'], ['#9ae070', '#2a5a2a'], ['#ff4aa8', '#ffd0e8'], ['#1a1a1e', '#ff5a5a'],
    ['#d8b060', '#fff0c0'], ['#2a4a8a', '#8ac8ff'],
  ],
  OnePlas: [ // emerald, silky black, sandstone, arctic dawn, flowy red
    ['#2a6a5a', '#7affc8'], ['#18181c', '#ff3a3a'], ['#c8b898', '#ffe8c8'], ['#d8e8f0', '#5ab8ff'], ['#a8202a', '#ff9a8a'],
    ['#3a4a6a', '#8ab8ff'],
  ],
  Xiaomo: [ // black, white, green, ocean blue, chrome, lavender, orange
    ['#1a1a1e', '#ff8a2a'], ['#f4f4f4', '#ff6a1a'], ['#5a8a6a', '#c8ffd8'], ['#2a6ac8', '#8ad8ff'], ['#c8ccd4', '#5a7aff'],
    ['#b8a8e0', '#e0d0ff'], ['#ff7a1a', '#ffe0c0'],
  ],
  Alcatul: [['#3a3e46', '#5ab8ff'], ['#2a5ac8', '#a8d8ff'], ['#c82a3a', '#ffc8c8'], ['#e8e8ec', '#5a8aff']],
  RedMagix: [['#141418', '#ff2a3a'], ['#c8ccd4', '#ff3ad8'], ['#2a2a3a', '#5affff'], ['#e8e8ec', '#ff5a1a']],
  Rogue: [['#141418', '#ff2a4a'], ['#e8e8ec', '#2ae8ff'], ['#2a2a32', '#b05aff'], ['#3a3a3e', '#ffb01a']],
};
export const brandLook = (brand, rand = Math.random) => {
  const list = BRAND_COLORS[brand];
  return list ? list[Math.floor(rand() * list.length)] : null;
};

// colours: [body, accent]
const PALETTE = [
  ['#1c1c22', '#4a8aff'], ['#f4f4f8', '#ff7ab8'], ['#2a5ad8', '#7ad8ff'], ['#e8742a', '#ffd23a'], ['#3ab86a', '#c8ff7a'],
  ['#8a5ae0', '#ff9af0'], ['#e8283a', '#ffb0a0'], ['#ffd8e8', '#ff5aa8'], ['#2a8a8a', '#7affe8'], ['#f2c84a', '#ff7a2a'],
  ['#5a5e6a', '#b4bcff'], ['#bfe8ff', '#2a8aff'],
];
const SPECIAL = { Legendary: [['#d8a020', '#fff0a8'], ['#20202a', '#ffd23a']], Mythic: [['#bff4ff', '#ff5ad8'], ['#ffd23a', '#ffffff']] };
const TYPE_SCALE = { mini: 0.78, button: 0.86, flip: 0.9, brick: 1.25, fold: 1.0, slab: 1, pro: 1.04, ultra: 1.06, gaming: 1.05 };

// Every phone is big, from stage 1 on (taller than the egg it hatched from), and a little bigger each
// stage. A phone from the big (titan) egg is twice that, so it always towers over every normal phone.
export const PHONE_BASE = (zoneId) => 15 + zoneId * 0.6;
export function phoneHeight(zoneId, variant, k = 0.5, titan = false) {
  const base = PHONE_BASE(zoneId);
  if (titan) return base * 2.1 * (0.95 + k * 0.15) * (variant === 'brick' ? 1.08 : 1);
  return Math.max(base * 0.75, base * (TYPE_SCALE[variant] || 1) * (0.7 + k * 0.8)); // each one its own size: 70% to 150% (always at least twice the player)
}
// A phone saved while phones were still small: bring it up to the new size.
export function bigPhone(r, titan = false) {
  if (!r || r.kind !== 'phone' || r.big || ['angel', 'demon'].includes(r.variant)) return r;
  const min = PHONE_BASE(1) * (titan ? 2.1 : 0.8);
  return { ...r, big: true, height: Math.max(r.height || 0, min * (1 + Math.random() * 0.15)) };
}

// What an egg from this stage hatches into: { kind: 'phone', variant, brand, model, name, rarity,
// color, body (the accent), rgb, height (world), mult }.
export function rollPhone(zoneId = 1, rand = Math.random, { titan = false } = {}) {
  // later stages lean towards the rarer phones; a titan egg even more so
  const lean = (zoneId - 1) * 0.35 + (titan ? 2 : 0);
  const w = TIER_WEIGHT.map((x, i) => x * (1 + lean * i * 0.25));
  let r = rand() * w.reduce((a, b) => a + b, 0), tier = 0;
  while (tier < w.length - 1 && r > w[tier]) { r -= w[tier]; tier++; }
  const rarity = PHONE_TIERS[tier];
  const pool = PHONE_MODELS.filter((m) => m[3] === rarity);
  const [variant, brand, model] = pool[Math.floor(rand() * pool.length)];
  const cols = SPECIAL[rarity] || BRAND_COLORS[brand] || PALETTE;
  const [color, body] = cols[Math.floor(rand() * cols.length)];
  const height = phoneHeight(zoneId, variant, rand(), titan);
  return { kind: 'phone', variant, brand, model, name: model, rarity, color, body, rgb: variant === 'gaming', height, big: true, mult: PHONE_MULT[rarity] };
}

// ------------------------------------------------------------------ the 3D model

// Every hatched one is a blocky Bloxity character now (Hackers.js), in its own clothes and colours.
// what hatches out of an egg: a protector-like character in colours of its own (BlockStage.js)
export { buildHatchedKeeper as buildPhone } from './BlockStage.js';
