// Every hacker the game knows (blocky Bloxity characters; the code still calls them "phones"), by where
// it comes from:
//
//   ZONE_PHONES   the 8 hackers each stage's eggs hatch into (the Index shows them, a page a stage)
//   GUARDIAN_EGG  the Shop's Limited Guardian Egg: 1 of 8 hackers, each with its own $/s
//   PROMAX_EGG    the Shop's Pro Max Egg: 1 of 6 hackers
//   RANDOM_PHONE  the Random Hacker spin: 1 of 20, a Secret or better guaranteed every few spins
//   PACKS         the Starter and Luxury packs (once per player)
//   EVENT_PHONES  the Christmas Event shop's hackers, bought with cookies
//
// A catalogue entry is { key, variant (its outfit), brand (''), model (its name), rarity, color (its
// clothes), body (the accent), rgb?, money? (a fixed $/s) }. makePhone(entry) turns one into a reward
// the game can build and place (Hackers.js buildHacker).

import { ZONES, ZONE_BOXES } from '../../shared/gameData.js';
import { PHONE_MULT, phoneHeight, BRAND_COLORS } from './Phones.js';

export const DEX_TIERS = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Secret', 'Eternal', 'Divine'];

// the card behind a phone of each rarity (top colour, bottom colour), as in the Index and the Shop
export const TIER_BG = {
  Common: ['#e4e8ee', '#8d96a2'], Uncommon: ['#7df56a', '#1f9a2a'], Rare: ['#4a9cff', '#1238b8'],
  Epic: ['#ff6ae8', '#a01ab8'], Legendary: ['#ffe14a', '#e8901a'], Mythic: ['#ff4a4a', '#a0101a'],
  Secret: ['#9a5aff', '#3a0a8a'], Eternal: ['#ffffff', '#9ab0c4'], Divine: ['#ffe14a', '#ff5ad8'],
};

// how likely each of a stage's 8 phones is, from the first (most common) to the last
export const SLOT_CHANCE = [32, 24, 18, 12, 8, 4, 1.6, 0.4];

// the rarities of each stage's 8 phones: later stages hold rarer ones
const ZONE_TIERS = {
  1: 'C C U R E E E L', 2: 'C C U R E E L M', 3: 'C U R L M M M S', 4: 'R R L L M M M T', 5: 'R E L M M S T D',
  6: 'R L L L M S T D', 7: 'E L L M M S T D', 8: 'L L M M S S T D', 9: 'L M M S S T T D', 10: 'M M S S T T D D',
  11: 'M S S T T D D D',
};
const TIER_CODE = { C: 'Common', U: 'Uncommon', R: 'Rare', E: 'Epic', L: 'Legendary', M: 'Mythic', S: 'Secret', T: 'Eternal', D: 'Divine' };

// the phones, cheapest first: [type, brand, model]
const MODELS = {
  Common: [['button', '', 'Script Kid'], ['slab', '', 'Hoodie Hank'], ['mini', '', 'Tiny Tapper'], ['button', '', 'Byte Buddy'], ['slab', '', 'Login Larry'], ['button', '', 'Pixel Pete']],
  Uncommon: [['flip', '', 'Punk Proxy'], ['slab', '', 'Glitch Gus'], ['mini', '', 'Captcha Kid'], ['slab', '', 'Ping Pal'], ['flip', '', 'Spike Socket'], ['brick', '', 'Brick Firewall']],
  Rare: [['pro', '', 'Agent Admin'], ['slab', '', 'Shadow Coder'], ['flip', '', 'Neon Rebel'], ['gaming', '', 'Lag Slayer'], ['mini', '', 'Root Rider']],
  Epic: [['ultra', '', 'Cyber Sentinel'], ['pro', '', 'Mr. Mainframe'], ['fold', '', 'Code Wizard'], ['gaming', '', 'Pro Streamer']],
  Legendary: [['pro', '', 'Golden Agent'], ['fold', '', 'Data Sorcerer'], ['ultra', '', 'Mecha Coder'], ['gaming', '', 'Esports King']],
  Mythic: [['pro', '', 'Diamond Boss'], ['fold', '', 'Arcane Archmage'], ['brick', '', 'Titan Builder'], ['ultra', '', 'Ruby Cyborg']],
  Secret: [['pro', '', 'Void Phantom'], ['ultra', '', 'Shadow Overlord'], ['fold', '', 'Night Warlock']],
  Eternal: [['pro', '', 'Frost Monarch'], ['ultra', '', 'Crystal Android'], ['fold', '', 'Halo Sage']],
  Divine: [['pro', '', 'Celestial Hacker'], ['ultra', '', 'Star Guardian'], ['fold', '', 'Heaven Oracle']],
};

// each stage's edition: a word for its name and its colours [body, accent]
const EDITION = {
  1: ['Forest', '#3a9a3a', '#c8ff7a'], 2: ['Rocky', '#2a6a3a', '#8ef06a'], 3: ['Sandy', '#e8742a', '#ffd23a'],
  4: ['Jungle', '#d8b878', '#fff0c0'], 5: ['Snowy', '#2a8a5a', '#ff9ad8'], 6: ['Lava', '#e8f4ff', '#5ac8ff'],
  7: ['Desert', '#2a1a1a', '#ff5a1a'], 8: ['Ocean', '#1a8a5a', '#7affc8'], 9: ['Blossom', '#ff8a6a', '#ffe8c8'],
  10: ['Swamp', '#4a3a8a', '#d8b8ff'], 11: ['Glitch', '#d8901a', '#fff0a8'], 12: ['Candy', '#ff6ab4', '#ffffff'],
};
// the clothes an everyday hacker comes in, [clothes, accent]
const CLOTHES = [
  ['#2a6aff', '#ffd23a'], ['#e8283a', '#ffffff'], ['#3ac85a', '#1a1a22'], ['#8a3aff', '#5affc8'], ['#ff8a1a', '#2a3a6a'],
  ['#14b8c8', '#ff5ad8'], ['#f4f4f8', '#e8283a'], ['#1a1a22', '#7dff3a'], ['#ff7ad8', '#ffffff'], ['#ffd23a', '#2a6aff'],
  ['#6a7a8a', '#ff9a1a'], ['#2a3a6a', '#5ad8ff'],
];
// rare hackers keep a look of their own, whatever their stage
const TIER_LOOK = {
  Legendary: ['#d8a020', '#fff0a8'], Mythic: ['#c81e2a', '#ffd23a'], Secret: ['#141018', '#b06aff'],
  Eternal: ['#f4f8ff', '#5ae8ff'], Divine: ['#ffd23a', '#ffffff'],
};

// $/s of a stage's phones before their rarity: about what its eggs earn
const zoneBase = (z) => {
  const l = ZONE_BOXES[z] || ZONE_BOXES[1];
  return (l.reduce((a, k) => a + k.money, 0) / l.length) * 1.6;
};

export const ZONE_PHONES = Object.fromEntries(Object.keys(ZONE_TIERS).map((zs) => {
  const z = Number(zs);
  const tiers = ZONE_TIERS[z].split(' ').map((c) => TIER_CODE[c]);
  const seen = {}, used = new Set();
  const [word, c1, c2] = EDITION[z];
  return [z, tiers.map((rarity, i) => {
    const list = MODELS[rarity];
    let n = seen[rarity] = (seen[rarity] ?? (z + i) % list.length);
    // a stage's 8 phones come in as many different shapes as they can (a button phone, a flip, a
    // fold…), so its eggs never keep hatching the same kind of phone
    for (let k = 0; k < list.length; k++) { const m = (n + k) % list.length; if (!used.has(list[m][0])) { n = m; break; } }
    seen[rarity] = (n + 1) % list.length;
    const [variant, brand, model] = list[n];
    used.add(variant);
    // an everyday phone shows in one of its brand's real colours; a rare one keeps its own famous look
    const own = CLOTHES;
    const [color, body] = TIER_LOOK[rarity] || (own ? own[(z * 3 + i) % own.length] : (i % 2 ? [c2, c1] : [c1, c2]));
    return {
      key: `z${z}_${i}`, zone: z, slot: i, variant, brand, model: `${word} ${model}`, rarity, color, body,
      rgb: rarity === 'Divine' || variant === 'gaming', money: Math.round(zoneBase(z) * PHONE_MULT[rarity]), chance: SLOT_CHANCE[i],
    };
  })];
}));
export const ZONE_PHONE_BY_KEY = Object.fromEntries(Object.values(ZONE_PHONES).flat().map((p) => [p.key, p]));

// The Phone Shop stall in the Starting Place: 6 phones on sale, a new stock every 5 minutes (the same
// for everyone, from the clock), each costing PHONE_SHOP.secs seconds of what it earns. The lower
// stages' phones come up more often; the cheaper ones have more in stock.
export const PHONE_SHOP = { every: 5 * 60 * 1000, slots: 6, secs: 150, stock: [3, 3, 2, 2, 1, 1] };
const seeded = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const phoneShopSlot = (now = Date.now()) => Math.floor(now / PHONE_SHOP.every);
export function phoneStock(slot = phoneShopSlot()) {
  const rand = seeded(slot * 7919 + 17);
  const zones = Object.keys(ZONE_PHONES).map(Number);
  const out = [], seen = new Set();
  for (let tries = 0; out.length < PHONE_SHOP.slots && tries < 60; tries++) {
    const z = zones[Math.min(zones.length - 1, Math.floor(rand() ** 1.7 * zones.length))];
    const def = pickByChance(ZONE_PHONES[z], rand);
    if (seen.has(def.key)) continue;
    seen.add(def.key);
    out.push({ def, price: Math.max(100, Math.round(def.money * PHONE_SHOP.secs)) });
  }
  return out.sort((a, b) => a.price - b.price).map((s, i) => ({ ...s, stock: PHONE_SHOP.stock[i] }));
}

// A catalogue entry as a phone reward. zone sets its size; titan makes it a giant.
export function makePhone(def, { zone = 1, titan = false, rand = Math.random, vary = false } = {}) {
  const h = phoneHeight(zone, def.variant, rand(), titan) * (def.scale || 1);
  const [color, body] = vary ? colorway(def, rand) : [def.color, def.body];
  return {
    kind: 'phone', key: def.key, variant: def.variant, brand: def.brand, model: def.model, name: def.model, hacker: true,
    rarity: def.rarity, color, body, rgb: !!def.rgb, height: h, big: true, mult: PHONE_MULT[def.rarity] || 1,
    ...(def.fixed ? { money: def.money } : {}),
  };
}

// The colours a phone from a track egg comes in, [body, accent]: every egg gives a new look, never
// the same colourway twice in a row. The everyday phones (Common to Legendary) come in one of their
// brand's real colours (a Pear in titanium or pink, a Samsong in silverblue or mint, a Nokio in navy
// or red…); the rarest keep their own famous body colour (ruby, shadow…) with a different accent.
const COLORWAYS = [
  ['#2a6aff', '#bfe0ff'], ['#ff3a6a', '#ffd0e0'], ['#1a1a22', '#5affc8'], ['#f4f4f8', '#ff8a3a'], ['#8a3aff', '#e0c8ff'],
  ['#3ac85a', '#e8ffb0'], ['#ffb01a', '#fff0c0'], ['#14b8c8', '#c8fff8'], ['#e8282a', '#ffe14a'], ['#6a7a8a', '#e8eef4'],
  ['#ff7ad8', '#ffffff'], ['#2a3a6a', '#ffd23a'], ['#c87a3a', '#ffe8c8'], ['#3a1a5a', '#ff5ad8'], ['#9ae83a', '#1a3a1a'],
  ['#ffffff', '#2a8aff'], ['#ff8a1a', '#2a1a0a'], ['#5ad8ff', '#1a2a6a'],
];
const RARE_ACCENTS = {
  Legendary: ['#fff0a8', '#ffffff', '#ff9a3a', '#5affc8'], Mythic: ['#ffd23a', '#ffffff', '#ff9a9a', '#1a1a22'],
  Secret: ['#b06aff', '#5affc8', '#ff3ad8', '#ffd23a'], Eternal: ['#5ae8ff', '#ffd23a', '#c8b8ff', '#ff9ad8'],
  Divine: ['#ffffff', '#ff9ad8', '#7affff', '#b0ff7a'],
};
let lastLook = '';
function colorway(def, rand) {
  for (let i = 0; i < 6; i++) {
    const own = BRAND_COLORS[def.brand];
    const everyday = !['Mythic', 'Secret', 'Eternal', 'Divine'].includes(def.rarity);
    const acc = RARE_ACCENTS[def.rarity];
    // a Legendary sometimes still comes in its gold
    const look = everyday && own && !(def.rarity === 'Legendary' && rand() < 0.25) ? own[Math.floor(rand() * own.length)]
      : acc ? [def.color, acc[Math.floor(rand() * acc.length)]] : COLORWAYS[Math.floor(rand() * COLORWAYS.length)];
    if (look.join() !== lastLook) { lastLook = look.join(); return look; }
  }
  return [def.color, def.body];
}

// pick one of a list by its chances (in %); lean > 1 makes the rarer (later) ones likelier
export function pickByChance(list, rand = Math.random, lean = 1) {
  const w = list.map((p, i) => p.chance * (1 + (lean - 1) * (i / Math.max(1, list.length - 1)) * 3));
  let r = rand() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) { if (r < w[i]) return list[i]; r -= w[i]; }
  return list[list.length - 1];
}

// What an egg from this stage hatches into. A titan (the big egg) leans hard towards the rarer phones,
// and so does the x2 Luck boost. avoid: the phones you got lately (newest first), so eggs keep giving
// different phones instead of the most common one again and again. Every phone
// also comes in its own colours and size (see colorway, phoneHeight).
export function rollZonePhone(zoneId = 1, rand = Math.random, { titan = false, luck = 1, avoid = [] } = {}) {
  const z = ZONE_PHONES[zoneId] ? zoneId : 1;
  const list = ZONE_PHONES[z], lean = luck * (titan ? 2.5 : 1);
  // each phone's chance (the % the Index shows, leaning rarer with luck)
  let p = list.map((x, i) => x.chance * (1 + (lean - 1) * (i / Math.max(1, list.length - 1)) * 3));
  const sum = p.reduce((a, b) => a + b, 0);
  p = p.map((x) => x / sum);
  // never the same phone twice in a row, and the odds stay exactly as shown: the next phone is drawn
  // from weights w (without the last one) chosen so that, over many eggs, each phone still comes up
  // with its own chance. (Drawing w_j / (1 - w_last) has the long-run share w_i (1 - w_i), normalised;
  // so w is solved from w_i (1 - w_i) = k p_i.)
  let w = p;
  const last = list.findIndex((x) => x.key === avoid[0]);
  if (last >= 0) {
    w = noRepeatWeights(p);
    w = w.map((x, i) => (i === last ? 0 : x));
  }
  let r = rand() * w.reduce((a, b) => a + b, 0), i = 0;
  for (; i < w.length - 1; i++) { if (r < w[i]) break; r -= w[i]; }
  return makePhone(list[i], { zone: z, titan, rand, vary: true });
}

// weights w (summing to 1) with w_i (1 - w_i) proportional to p_i (see rollZonePhone); found by
// bisection on k. Possible while no phone has half the chance or more (true for every stage).
function noRepeatWeights(p) {
  const pm = Math.max(...p);
  if (pm >= 0.5) return p;
  const at = (k) => p.map((x) => (1 - Math.sqrt(Math.max(0, 1 - 4 * k * x))) / 2);
  let lo = 0, hi = 1 / (4 * pm);
  if (at(hi).reduce((a, b) => a + b, 0) < 1) return p;
  for (let n = 0; n < 50; n++) { const mid = (lo + hi) / 2; if (at(mid).reduce((a, b) => a + b, 0) < 1) lo = mid; else hi = mid; }
  return at(hi);
}

// ------------------------------------------------------------------ the Shop's hackers

// what each of the Shop's hackers is called (by its key)
const HACKER_NAMES = {
  g_j2: 'Rookie Guard', g_p10: 'Pink Patrol', g_3310: 'Blue Bouncer', g_flip7: 'Purple Sentry', g_s25: 'Ice Warden',
  g_duo: 'Twin Keeper', g_17pm: 'Sunset Guardian', g_18pm: 'Ruby Guardian',
  p_negro: 'Midnight Pro', p_diamond: 'Diamond Pro', p_glacier: 'Glacier Pro', p_duo: 'Duo Master', p_legend: 'Legend Pro', p_17pm: 'Pro Max Prime',
  r_a15: 'Noob Coder', r_se: 'Sweet Script', r_nokio: 'Blue Byte', r_flipz: 'Red Rebel', r_8a: 'Green Glitch', r_16p: 'Grey Agent',
  r_nord: 'Teal Tracer', r_9pro: 'Red Gamer', r_fold: 'Snow Wizard', r_s25: 'Sky Cyborg', r_rog: 'Neon Streamer', r_z7: 'Gold Sorcerer',
  r_brick: 'Golden Builder', r_ruby: 'Ruby Mech', r_duo: 'Twin Phantom', r_void: 'Void Mage', r_frost: 'Frost Bot', r_halo: 'Halo Mage',
  r_17pm: 'Solar Boss', r_18pm: 'Crimson King',
  k_16e: 'Starter Sam', k_s9: 'Starter Sky', k_s22: 'Starter Rose', k_18pm: 'Luxury Lord', k_diamond: 'Diamond Duke', k_sapphire: 'Sapphire Spy',
  e_ginger: 'Gingerbread Guy', e_candy: 'Candy Cane Coder', e_santa: 'Santa Hacker',
};

const shop = (key, variant, brand, model, rarity, money, chance, color, body, extra = {}) =>
  ({ key, variant, brand: '', model: HACKER_NAMES[key] || model, rarity, money, chance, color, body, fixed: true, rgb: rarity === 'Divine', ...extra });

export const GUARDIAN_EGG = {
  id: 'guardian', title: 'LIMITED GUARDIAN EGG', style: 'glass', eggColor: '#2a3448',
  line: 'Each guardian earns its own cash: $40/s up to $120K/s',
  pity: { n: 10, from: 4, text: 'Ice Warden+ guaranteed in 10 eggs' },
  phones: [
    shop('g_j2', 'slab', 'Samsong', 'J2 Prime', 'Common', 40, 32, '#6a3ad8', '#c8a8ff'),
    shop('g_p10', 'pro', 'Pear', 'Phone 10', 'Uncommon', 120, 24, '#ff5aa8', '#ffe0f0'),
    shop('g_3310', 'button', 'Nokio', '3310', 'Rare', 400, 18, '#1a3a8a', '#7ad8ff'),
    shop('g_flip7', 'flip', 'Samsong', 'Z Flip 7', 'Epic', 1_200, 12, '#3a1a5a', '#b06aff'),
    shop('g_s25', 'ultra', 'Samsong', 'S25 Ultra', 'Legendary', 4_000, 8, '#bfe8ff', '#2a8aff'),
    shop('g_duo', 'fold', 'Pear', 'Phone Duo', 'Mythic', 12_000, 4, '#f4f4f8', '#ffd23a'),
    shop('g_17pm', 'pro', 'Pear', '17 Pro Max', 'Secret', 40_000, 1.6, '#e8742a', '#ffd23a'),
    shop('g_18pm', 'pro', 'Pear', '18 Pro Max', 'Divine', 120_000, 0.4, '#8a1020', '#ffd23a'),
  ],
  deals: [{ n: 50, price: 5_500_000, was: 7_500_000, rainbow: true }, { n: 10, price: 1_200_000 }, { n: 3, price: 400_000 }, { n: 1, price: 150_000 }],
};

export const PROMAX_EGG = {
  id: 'promax', title: 'PRO MAX EGG', style: 'lava', eggColor: '#e8742a',
  pity: { n: 10, from: 2, text: 'Glacier Pro+ guaranteed in 10 eggs' },
  phones: [
    shop('p_negro', 'pro', 'Pear', '18 Pro Negro', 'Rare', 300, 52, '#141418', '#5a5e6a'),
    shop('p_diamond', 'pro', 'Pear', 'Phone Diamond', 'Epic', 800, 30, '#2ad8d8', '#e8ffff'),
    shop('p_glacier', 'pro', 'Pear', '18 Pro Glacier', 'Legendary', 2_500, 12, '#bfe0f0', '#ffffff'),
    shop('p_duo', 'fold', 'Pear', 'Phone Duo', 'Mythic', 8_000, 4.5, '#f4f4f8', '#8a5ae0'),
    shop('p_legend', 'pro', 'Pear', 'Legendary Pro', 'Secret', 25_000, 1.3, '#3a1a6a', '#ffd23a'),
    shop('p_17pm', 'pro', 'Pear', '17 Pro Max', 'Divine', 90_000, 0.2, '#e8742a', '#ffd23a'),
  ],
  deals: [{ n: 50, price: 3_800_000, was: 4_500_000, rainbow: true }, { n: 10, price: 800_000 }, { n: 3, price: 250_000 }, { n: 1, price: 90_000 }],
};
export const SHOP_EGGS = { guardian: GUARDIAN_EGG, promax: PROMAX_EGG };

// The Random Phone: 1 of 20, a Secret, Eternal or Divine phone at least every PITY spins.
export const RANDOM_PHONE = {
  price: 40_000, pity: 6,
  phones: [
    shop('r_a15', 'slab', 'Samsong', 'Galaxo A15', 'Common', 60, 14, '#1c1c22', '#4a8aff'),
    shop('r_se', 'mini', 'Pear', 'Phone SE', 'Common', 70, 12, '#f4f4f8', '#ff7ab8'),
    shop('r_nokio', 'button', 'Nokio', '3310 Blue', 'Uncommon', 120, 28, '#1a3a8a', '#7ad8ff'),
    shop('r_flipz', 'flip', 'Motoro', 'Flipz', 'Uncommon', 150, 10, '#e8283a', '#ffb0a0'),
    shop('r_8a', 'slab', 'Pixol', 'Pixol 8a', 'Rare', 300, 8, '#3ab86a', '#c8ff7a'),
    shop('r_16p', 'pro', 'Pear', '16 Pro', 'Rare', 350, 7, '#5a5e6a', '#b4bcff'),
    shop('r_nord', 'slab', 'OnePlas', 'Nord 4', 'Rare', 380, 5, '#2a8a8a', '#7affe8'),
    shop('r_9pro', 'gaming', 'RedMagix', '9 Pro', 'Epic', 900, 4, '#1c1c22', '#ff3a3a'),
    shop('r_fold', 'fold', 'Pixol', 'Pixol Fold', 'Epic', 1_000, 3.5, '#f4f4f8', '#4a8aff'),
    shop('r_s25', 'ultra', 'Samsong', 'S25 Ultra', 'Epic', 1_100, 3, '#bfe8ff', '#2a8aff'),
    shop('r_rog', 'gaming', 'Rogue', 'Phone X', 'Legendary', 3_000, 1.6, '#141418', '#ff2bd6'),
    shop('r_z7', 'fold', 'Samsong', 'Z Fold 7', 'Legendary', 3_500, 1.2, '#20202a', '#ffd23a'),
    shop('r_brick', 'brick', 'Motoro', 'Golden Brick', 'Mythic', 9_000, 0.8, '#ffd23a', '#ffffff'),
    shop('r_ruby', 'ultra', 'Samsong', 'S25 Ruby', 'Mythic', 10_000, 0.6, '#c81e2a', '#ffd23a'),
    shop('r_duo', 'fold', 'Pear', 'Phone Duo', 'Secret', 30_000, 0.9, '#f4f4f8', '#8a5ae0'),
    shop('r_void', 'fold', 'Pixol', 'Void Fold', 'Secret', 32_000, 0.3, '#141018', '#b06aff'),
    shop('r_frost', 'ultra', 'Xiaomo', 'Frost Ultra', 'Eternal', 70_000, 0.15, '#f4f8ff', '#5ae8ff'),
    shop('r_halo', 'fold', 'Samsong', 'Halo Fold', 'Eternal', 80_000, 0.1, '#ffffff', '#ffd23a'),
    shop('r_17pm', 'pro', 'Pear', '17 Pro Max', 'Divine', 150_000, 0.07, '#e8742a', '#ffd23a'),
    shop('r_18pm', 'pro', 'Pear', '18 Pro Max', 'Divine', 200_000, 0.03, '#8a1020', '#ffd23a'),
  ],
};
export const SECRET_PLUS = new Set(['Secret', 'Eternal', 'Divine']);

// Packs: once per player. A few phones and a pile of cash.
export const PACKS = [
  {
    id: 'starter', title: 'STARTER', price: 60_000, cash: 25_000, theme: 'teal',
    phones: [
      shop('k_16e', 'slab', 'Pear', 'Phone 16e', 'Epic', 300, 0, '#141418', '#4a8aff'),
      shop('k_s9', 'slab', 'Samsong', 'Galaxo S9', 'Rare', 200, 0, '#1a3ad8', '#7ad8ff'),
      shop('k_s22', 'ultra', 'Samsong', 'Galaxo S22', 'Rare', 250, 0, '#141418', '#ff5aa8'),
    ],
  },
  {
    id: 'luxury', title: 'PRO', price: 20_000_000, cash: 15_000_000, theme: 'wine',
    phones: [
      shop('k_18pm', 'pro', 'Pear', '18 Pro Max', 'Mythic', 20_000, 0, '#8a1020', '#ffd23a'),
      shop('k_diamond', 'pro', 'Pear', 'Phone Diamond', 'Legendary', 12_000, 0, '#2ad8d8', '#e8ffff'),
      shop('k_sapphire', 'pro', 'Pear', 'Phone Sapphire', 'Legendary', 10_000, 0, '#1a3ad8', '#7ab8ff'),
    ],
  },
  {
    id: 'god', title: 'GOD', price: 2_500_000_000, cash: 2_500_000_000, theme: 'rainbow',
    phones: [
      shop('k_rainbow', 'gaming', 'Pear', 'Rainbow Nightmare', 'Divine', 400_000, 0, '#16121c', '#ff3ad8'),
      shop('k_grave', 'fold', 'Samsong', 'Rainbow Grave', 'Secret', 150_000, 0, '#3a1a6a', '#5affd8'),
    ],
  },
];

// The Christmas Event shop's phones (cookies)
export const EVENT_PHONES = [
  shop('e_ginger', 'slab', 'Pear', 'Gingerbread', 'Epic', 2_000, 0, '#a8642a', '#ffffff'),
  shop('e_candy', 'pro', 'Samsong', 'Candy Cane', 'Legendary', 6_000, 0, '#ffffff', '#e8283a'),
  shop('e_santa', 'ultra', 'Pear', 'Santa Max', 'Mythic', 15_000, 0, '#d81e2a', '#ffffff'),
];

export const ALL_SHOP_PHONES = Object.fromEntries([
  ...GUARDIAN_EGG.phones, ...PROMAX_EGG.phones, ...RANDOM_PHONE.phones, ...PACKS.flatMap((p) => p.phones), ...EVENT_PHONES,
].map((p) => [p.key, p]));

// the size a shop phone stands at: rarer ones a little bigger
export const tierZone = (rarity) => Math.max(1, DEX_TIERS.indexOf(rarity) + 1);
export const ZONE_NAME = (z) => ZONES[z - 1]?.name || `Stage ${z}`;

// A hacker from an old save, from when they were phones: give it its hacker's name (by its catalogue
// key, or else one of the names for its outfit and rarity).
export function hackerize(r) {
  if (!r || r.kind !== 'phone' || r.hacker) return r;
  const def = ZONE_PHONE_BY_KEY[r.key] || ALL_SHOP_PHONES[r.key];
  let model = def?.model;
  if (!model) {
    const name = r.name || '';
    if (name === 'Hacker Phone') model = 'Neon Hacker';
    else if (/ Phone$/.test(name)) model = name.replace(/ Phone$/, ' Hacker');      // the Demon, Angel and crate ones
    else if (name && !r.brand) model = name;                                       // already a hacker's name
    else {
      const list = MODELS[r.rarity] || MODELS.Common;
      model = (list.find((m) => m[0] === r.variant) || list[0])[2];
    }
  }
  return { ...r, brand: '', model, name: model, hacker: true };
}
