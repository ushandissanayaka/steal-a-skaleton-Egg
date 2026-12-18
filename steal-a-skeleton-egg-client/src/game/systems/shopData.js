// What the Shop sells, laid out like the reference game's Shop, but paid for with the cash you earn in
// the game instead of real money. Money Packs can't be bought with money, so they cost Strength: you
// trade some of your strength for cash.
//
// Prices are set against what the game pays: Stage 1's pets earn about $10-$50/s each, so the
// cheapest things cost a few minutes of a full Stage 1 frame, and the dearest need the later stages.

// Everything in the Shop is paid for with the dollars you earn in the game (Money packs cost Speed).
//
// Passes: VIP (x2 money, x2 treadmill speed and a VIP title), x2 Unbox Speed (boxes open twice as
// fast) and x2 Money (what your PCs earn).
//   VIP: 1.5x cash, 1.5x egg opening, a VIP crown tag and a [VIP] chat tag, forever.
//   x2 Egg Opening: eggs grow (and hatch) twice as fast.  x2 Money: hackers earn twice as much.
//   Double Carry: carry 2 eggs at once.  Auto Train: Speed comes in by itself, about a step a second.
export const PASSES = [
  { id: 'vip', title: 'VIP MEMBERSHIP', price: 750_000 },
  { id: 'unbox', title: 'x2 Egg Opening', line: ['Eggs open', 'faster!'], price: 400_000, theme: 'rainbow' },
  { id: 'cash', title: 'x2 Money', line: ['2x cash from', 'every hacker!'], price: 1_000_000, theme: 'gold' },
  { id: 'carry', title: 'Double Carry', line: ['Carry 2 eggs', 'at once!'], price: 150_000, theme: 'purple' },
  { id: 'autotrain', title: 'Auto Train', line: ['Speed comes in', 'by itself!'], price: 300_000, theme: 'sky' },
];

// Gear: kept forever. The Mega Treadmill gives 4x the Speed of your best treadmill; the Blocky
// Bat bonks a guardian (it stops for a moment) or a rival (they drop the egg they carry); the Ban
// Hammer smashes a rival so they can't steal for 15s; the Freeze Gun freezes one in ice for 15s.
export const GEAR = [
  { id: 'megatread', title: 'Mega Treadmill', line: ['4x the Speed of', 'your best treadmill'], price: 2_000_000, theme: 'pink', section: 'gear' },
  { id: 'bat', title: 'Blocky Bat', line: ['An unbreakable', 'bat, yours forever'], price: 300_000, theme: 'blue', section: 'gear', tool: true, range: 11, cool: 0.45 },
  { id: 'combo', title: 'Special Combo', line: ['Ban Hammer +', 'Freeze Gun, 2 in 1!'], price: 500_000, theme: 'rainbow', section: 'passes', gives: ['ban', 'freeze'] },
  { id: 'ban', title: 'Ban Hammer', line: ['Smash a thief: they', "can't steal for 15s!"], price: 400_000, theme: 'red', section: 'passes', tool: true, range: 11, cool: 20 },
  { id: 'freeze', title: 'Freeze Gun', line: ['Freeze a rival', 'in ice for 15s!'], price: 200_000, theme: 'ice', section: 'passes', tool: true, range: 45, cool: 20 },
];
export const GEAR_BY_ID = Object.fromEntries(GEAR.map((g) => [g.id, g]));
export const ZAP_SECONDS = 15;

// Boosts that run for a while. Luck: rarer hackers out of every egg you steal or buy (15 minutes).
export const LUCK_BOOST = { price: 50_000, minutes: 15, mult: 2 };
export const MORE_CASH = { potion: 'cash', price: 50_000 };      // x2 cash for 15 minutes (the Cash potion)
export const MORE_SPEED = { potion: 'strength', price: 40_000 }; // x2 treadmill Speed for 15 minutes
// Opening Eggs: a free x2 egg speed for a few minutes, again after a while
export const FREE_EGG_BOOST = { minutes: 5, every: 30 * 60 * 1000 };

// The Index: what finding each hacker pays, and what a whole stage's 8 pay
export const dexReward = (p) => ({ cash: Math.round(Math.max(4_000, p.money * 100)), speed: Math.max(500, Math.round(p.money * 2)) });
export const dexZoneReward = (z) => Math.round(50_000 * Math.pow(4, z - 1));

// ---------------------------------------------------------------- the Christmas Event
// Quests pay cookies; the event's shop sells for cookies. Daily quests change every day (or at once,
// for RESTOCK_PRICE), weekly ones every Monday. need(stage, speedPerStep, income) sizes a quest to
// how far along you are.
const fmtN = (n) => (n >= 1e9 ? `${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${+(n / 1e3).toFixed(1)}K` : String(n));
export const EVENT = { name: 'Christmas Event', currency: 'Cookies' };
export const RESTOCK_PRICE = 25_000;
export const QUESTS = [
  { id: 'steal', icon: 'egg', text: (n) => `Steal ${n} eggs`, need: () => 5, cookies: 15 },
  { id: 'speed', icon: 'shoe', text: (n) => `Gain ${fmtN(n)} Speed on treadmills`, need: (z, s) => Math.max(4_200, Math.round((s * 400) / 100) * 100), cookies: 15 },
  { id: 'open', icon: 'gift', text: (n) => `Hatch ${n} eggs`, need: () => 4, cookies: 15 },
  { id: 'earn', icon: 'cash', text: (n) => `Earn $${fmtN(n)} from your hackers`, need: (z, s, inc) => Math.max(4_800, Math.round((inc * 600) / 100) * 100), cookies: 15 },
  { id: 'play', icon: 'tree', text: (n) => `Play for ${n} minutes`, need: () => 20, cookies: 10 },
  { id: 'place', icon: 'egg', text: (n) => `Place ${n} eggs in your base`, need: () => 6, cookies: 10 },
  { id: 'spin', icon: 'egg', text: (n) => `Spin the Random Hacker ${n} times`, need: () => 2, cookies: 20 },
  { id: 'buy', icon: 'cash', text: (n) => `Buy ${n} things in the Shop`, need: () => 2, cookies: 15 },
];
// presents come in thousands (the Christmas Shop's prices): quests pay, and the event shop costs, x100
for (const q of QUESTS) q.cookies *= 100;
export const QUEST_BY_ID = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
export const WEEKLY = [
  { id: 'steal', mult: 12, cookies: 60 }, { id: 'open', mult: 10, cookies: 60 }, { id: 'earn', mult: 15, cookies: 70 },
  { id: 'play', mult: 9, cookies: 50 }, { id: 'speed', mult: 15, cookies: 60 },
];
for (const w of WEEKLY) w.cookies *= 100;
export const EVENT_SHOP = [
  { id: 'e_ginger', kind: 'phone', cost: 60 },
  { id: 'e_candy', kind: 'phone', cost: 150 },
  { id: 'e_santa', kind: 'phone', cost: 400 },
  { id: 'luck', kind: 'luck', cost: 25, title: 'x2 Luck', sub: '15 minutes' },
  { id: 'cash', kind: 'cash', cost: 30, amount: 100_000, title: '+$100K', sub: 'Cash' },
  { id: 'speed', kind: 'speed', cost: 30, amount: 25_000, title: '+25K Speed', sub: 'Speed' },
];

for (const e of EVENT_SHOP) e.cost *= 100;

// ---------------------------------------------------------------- the Christmas Shop (the Starting Place's Christmas stall)
// Paid with presents. kind trail: the Christmas Trail; bat: a skin for the bat (it gives you the bat
// too); decor: built onto your base's fence. Bought ones are kept and can be switched on and off.
export const XMAS_SHOP = [
  { id: 'xtrail', kind: 'trail', name: 'Christmas Trail', price: 10_000, icon: 'xmastrail' },
  { id: 'candy', kind: 'bat', name: 'Candy Cane Bat', price: 2_000, icon: 'bat_candy' },
  { id: 'icicle', kind: 'bat', name: 'Icicle Bat', price: 3_000, icon: 'bat_icicle' },
  { id: 'ginger', kind: 'bat', name: 'Gingerbread Bat', price: 4_000, icon: 'bat_ginger' },
  { id: 'lights', kind: 'decor', name: 'Christmas Lights', price: 1_500, icon: 'lightsfence', line: "Lights on your base's fence" },
  { id: 'canes', kind: 'decor', name: 'Candy Cane Fence', price: 3_000, icon: 'canefence', line: 'Candy cane posts on your base' },
];
export const XMAS_BY_ID = Object.fromEntries(XMAS_SHOP.map((x) => [x.id, x]));

// The Hacker Crate: a limited-time crate of PCs (it changes every day). chance in %, money in $/s.
export const HACKER_CRATE = {
  title: 'HACKER CRATE',
  pcs: [
    { id: 'frost', name: 'Frost Hacker', chance: 40, money: 150, body: '#e8ecf2', glow: '#d8e4f4', tier: 'Common' },
    { id: 'ice', name: 'Ice Hacker', chance: 25, money: 260, body: '#eef4f8', glow: '#19e6ff', tier: 'Uncommon' },
    { id: 'midas', name: 'Midas Hacker', chance: 11, money: 900, body: '#17171d', glow: '#ffd23a', tier: 'Epic' },
    { id: 'inferno', name: 'Inferno Hacker', chance: 5.5, money: 2_600, body: '#c81e24', glow: '#ff2a3c', tier: 'Legendary' },
    { id: 'hacker', name: 'Neon Hacker', chance: 18, money: 480, body: '#15181c', glow: '#39ff6a', tier: 'Rare' },
    { id: 'divine', name: 'Divine Hacker', chance: 0.5, money: 30_000, body: '#15161c', glow: '#ff2bd6', tier: 'Divine', rgb: true },
  ],
  deals: [
    { n: 50, price: 1_000_000, was: 1_250_000, rainbow: true },
    { n: 10, price: 220_000 },
    { n: 3, price: 70_000 },
    { n: 1, price: 25_000 },
  ],
};
export const CRATE_PC = Object.fromEntries(HACKER_CRATE.pcs.map((p) => [p.id, p]));

// Limited items: special hackers, only so many of them in stock.
export const LIMITED = [
  { id: 'demon', name: 'Demon Skeleton', money: 6_000, price: 2_500_000, stock: 1_229, tag: 'MOST SELLING!', theme: 'demon', tier: 'Mythic' },
  { id: 'angel', name: 'Admin Skeleton', money: 60_000, price: 40_000_000, stock: 380, tag: 'BEST VALUE!', theme: 'angel', tier: 'Divine' },
];

// Double Your Speed: each level doubles the Speed you get from the treadmill (x1 > x2 > x4 ...).
export const SPEED_DOUBLE = [100_000, 2_000_000, 40_000_000, 800_000_000, 16e9];

// The treadmill: the basic one and 5 upgrades, each with its own look. Each level adds this much Speed for every step you run
// on it ("perRep"), grows the treadmill bigger and brings its own surroundings (Treadmill.js):
// magic walls of glowing runes in its colour, grander every level.
export const TREADMILLS = [
  { name: 'Bone Boat', perRep: 1, price: 0, plates: '#e6def2', bar: '#b48aff' },
  { name: 'Neon Bone Boat', perRep: 10, price: 5_000, plates: '#8a8fa4', bar: '#5aff6a' },
  { name: 'Frost Glow Boat', perRep: 100, price: 250_000, plates: '#4a5a8c', bar: '#3ae0ff' },
  { name: 'Phantom Boat', perRep: 1_000, price: 25_000_000, plates: '#3a2a5c', bar: '#ff4ad8' },
  { name: 'Golden Skull Boat', perRep: 10_000, price: 2.5e9, plates: '#2a2a32', bar: '#ffb21a' },
  { name: 'Rainbow King Boat', perRep: 100_000, price: 250e9, plates: '#16121c', bar: '#ff3a5a' },
];
// the saves and the server still call the treadmill level "dumbbell"
export const DUMBBELLS = TREADMILLS;

// Speed packs (Speed is the "strength" stat): a shoe, two, a heap, a box, a chest, a magic chest.
export const STRENGTH_PACKS = [
  { id: 's1', amount: 5_200, price: 25_000, art: 'one' },
  { id: 's2', amount: 37_000, price: 150_000, art: 'two', tag: 'MOST POPULAR' },
  { id: 's3', amount: 270_000, price: 900_000, art: 'three' },
  { id: 's4', amount: 1_900_000, price: 6_000_000, art: 'box' },
  { id: 's5', amount: 14_000_000, price: 40_000_000, art: 'chest' },
  { id: 's6', amount: 100_000_000, price: 250_000_000, art: 'magic', tag: 'BEST DEAL' },
];
export const SPEED_PACKS = STRENGTH_PACKS;

// Money packs: paid in Speed (trade some of your Speed for dollars)
export const MONEY_PACKS = [
  { id: 'm1', amount: 210_000, strength: 90_000, art: 'stack' },
  { id: 'm2', amount: 3_100_000, strength: 1_200_000, art: 'stacks', tag: 'MOST POPULAR' },
  { id: 'm3', amount: 46_000_000, strength: 16_000_000, art: 'heap' },
  { id: 'm4', amount: 680_000_000, strength: 210_000_000, art: 'chest', wide: true },
  { id: 'm5', amount: 10e9, strength: 2.8e9, art: 'chest', wide: true, tag: 'BEST DEAL' },
];

export const POTION_MINUTES = 15;
export const POTIONS = [
  { id: 'speed', mult: '1.25', label: 'WalkSpeed', price: 20_000, theme: 'blue' },
  { id: 'cash', mult: '2', label: 'Cash', price: 50_000, theme: 'green' },
  { id: 'strength', mult: '2', label: 'Treadmill Speed', price: 40_000, theme: 'red' },
];

// Codes: each works once.
export const CODES = {
  SMASH: { cash: 10_000, text: '+$10K!' },
  STEAL: { strength: 500, text: '+500 Strength!' },
  BOXES: { potion: 'strength', minutes: 5, text: 'x2 Treadmill Speed for 5 minutes!' },
};

// Your frame: how many pets it holds at first, and what one more slot costs (each one dearer).
export const START_SLOTS = 5;

// Frame upgrades: the price of going from level n to n+1 (index n). Level 6 is the top.
export const FRAME_PRICES = [0, 2_500, 30_000, 400_000, 8_000_000, 120_000_000];
export const slotPrice = (bought) => Math.round(25_000 * Math.pow(3, bought));

// Playtime Gifts: unlocked by minutes played today (at, in seconds), each worth this much cash.
export const PLAYTIME_GIFTS = [
  [5, 2_800, 'pink'], [10, 4_200, 'pink'], [15, 5_600, 'pink'], [20, 8_400, 'orange'],
  [30, 11_200, 'orange'], [40, 16_900, 'orange'], [50, 22_500, 'orange'], [60, 28_200, 'red'],
  [90, 39_400, 'red'], [120, 56_400, 'red'], [165, 67_600, 'gold'], [210, 84_600, 'gold'],
].map(([min, cash, color]) => ({ at: min * 60, cash, color }));

// ---------------------------------------------------------------- the Hammer Shop (by the Starting Place's left stall)
// (kept for old saves: nothing is hit with a hammer in this game)
// bg: the card's colours; the 3D model is built in entities/Hammer.js.
export const HAMMER_SHOP = [
  { id: 'starter', name: 'Starter Hammer', rarity: 'Common', damage: 5, price: 0, bg: ['#7ad83a', '#2f9a2a'] },
  { id: 'tiki', name: 'Tiki Hammer', rarity: 'Uncommon', damage: 50, price: 2_500, bg: ['#3ad8a0', '#1a7a5a'] },
  { id: 'gorilla', name: 'Gorilla Fist Hammer', rarity: 'Uncommon', damage: 225, price: 155_000, bg: ['#c8a83a', '#3a8a3a'] },
  { id: 'scarab', name: 'Scarab Hammer', rarity: 'Rare', damage: 4_500, price: 7_500_000, bg: ['#3ab8c8', '#e8b83a'] },
  { id: 'frost', name: 'Frost Hammer', rarity: 'Epic', damage: 20_500, price: 36_000_000, bg: ['#8ad0ff', '#2a6ad8'] },
  { id: 'narwhal', name: 'Narwhal Hammer', rarity: 'Epic', damage: 92_300, price: 110_000_000, bg: ['#c8f4ff', '#3ab8d8'] },
  { id: 'coral', name: 'Coral Hammer', rarity: 'Legendary', damage: 415_000, price: 470_000_000, bg: ['#3a8af0', '#1a3aa8'] },
  { id: 'megalodon', name: 'Megalodon Hammer', rarity: 'Legendary', damage: 1_800_000, price: 1_500_000_000, bg: ['#e8f4ff', '#2a5ad8'] },
  { id: 'fossil', name: 'Fossil Hammer', rarity: 'Mythic', damage: 8_400_000, price: 6_300_000_000, bg: ['#ffa83a', '#e83a4a'] },
  { id: 'magma', name: 'Magma Hammer', rarity: 'Cosmic', damage: 38_000_000, price: 27e9, bg: ['#ff6a1a', '#8a1a0a'] },
  { id: 'hellfire', name: 'Hellfire Hammer', rarity: 'Secret', damage: 170_000_000, price: 120e9, bg: ['#8a0a1a', '#1a0a10'] },
  { id: 'blossom', name: 'Blossom Hammer', rarity: 'Eternal', damage: 760_000_000, price: 520e9, bg: ['#ffb0d8', '#e85aa0'] },
  { id: 'halo', name: 'Halo Hammer', rarity: 'Divine', damage: 3.4e9, price: 2.3e12, bg: ['#fff4c0', '#ffc23a'] },
  { id: 'candy', name: 'Candy Hammer', rarity: 'Divine', damage: 15e9, price: 10e12, bg: ['#ff8ad0', '#5ac8ff'] },
  { id: 'galaxy', name: 'Galaxy Hammer', rarity: 'Divine', damage: 68e9, price: 45e12, bg: ['#6a3ad8', '#1a0a4a'] },
  { id: 'crystal', name: 'Crystal Hammer', rarity: 'Divine', damage: 300e9, price: 200e12, bg: ['#c8b8ff', '#5ae8ff'] },
];
export const HAMMER_BY_ID = Object.fromEntries(HAMMER_SHOP.map((h) => [h.id, h]));


// ---------------------------------------------------------------- the Aura Shop (by the right stall)
// mult: every bit of Strength you gain (lifting and hitting) is multiplied by it. colors: its flames.
export const AURA_SHOP = [
  { id: 'meadow', name: 'Meadow Aura', rarity: 'Common', mult: 1.5, price: 5_000, bg: ['#7ad83a', '#2f9a2a'], colors: ['#8aff5a', '#d8ff9a', '#3fd83a'] },
  { id: 'jungle', name: 'Jungle Aura', rarity: 'Uncommon', mult: 2, price: 300_000, bg: ['#3ad8a0', '#1a7a5a'], colors: ['#3ae8a8', '#a8ffe0', '#1fb878'] },
  { id: 'pharaoh', name: 'Pharaoh Aura', rarity: 'Rare', mult: 2.5, price: 4_400_000, bg: ['#ffd23a', '#e89a1a'], colors: ['#ffd23a', '#fff2a8', '#ffae1a'] },
  { id: 'frost', name: 'Frost Aura', rarity: 'Epic', mult: 3, price: 57_000_000, bg: ['#a8dcff', '#3a8ae8'], colors: ['#ffffff', '#bfe8ff', '#7ad0ff'] },
  { id: 'tidal', name: 'Tidal Aura', rarity: 'Legendary', mult: 3.5, price: 830_000_000, bg: ['#3ab0ff', '#1a4ab8'], colors: ['#5ae0ff', '#2a9aff', '#d8f8ff'] },
  { id: 'primal', name: 'Primal Aura', rarity: 'Mythic', mult: 4, price: 11e9, bg: ['#ff9a2a', '#d8641a'], colors: ['#ff9a2a', '#ffd23a', '#ff5a1a'] },
  { id: 'magma', name: 'Magma Aura', rarity: 'Cosmic', mult: 5, price: 170e9, bg: ['#ff3a2a', '#8a0a0a'], colors: ['#ff3a1a', '#ff8a1a', '#ffd23a'] },
  { id: 'hellfire', name: 'Hellfire Aura', rarity: 'Secret', mult: 7, price: 2.2e12, bg: ['#6a0a14', '#1a0408'], colors: ['#ff1a3a', '#ff5a6a', '#8a0a1a'] },
  { id: 'sakura', name: 'Sakura Aura', rarity: 'Eternal', mult: 10, price: 28e12, bg: ['#ff8ac8', '#e84a98'], colors: ['#ffffff', '#ffc0e0', '#ff7ab8'] },
  { id: 'heaven', name: 'Heaven Aura', rarity: 'Divine', mult: 14, price: 360e12, bg: ['#fff8d8', '#ffc83a'], colors: ['#fff4c0', '#ffffff', '#ffd23a'] },
  { id: 'candy', name: 'Candy Aura', rarity: 'Divine', mult: 20, price: 4.6e15, bg: ['#ff8ad0', '#5ac8ff'], colors: ['#ff5aa8', '#5ac8ff', '#ffd23a'] },
  { id: 'galaxy', name: 'Galaxy Aura', rarity: 'Divine', mult: 28, price: 60e15, bg: ['#5a2ab8', '#120830'], colors: ['#8a5aff', '#5ae0ff', '#ff5ad8'] },
  { id: 'crystal', name: 'Crystal Aura', rarity: 'Divine', mult: 40, price: 800e15, bg: ['#d8c8ff', '#5ae8ff'], colors: ['#c8b8ff', '#5ae8ff', '#ffffff'] },
];
export const AURA_BY_ID = Object.fromEntries(AURA_SHOP.map((a) => [a.id, a]));

// ---------------------------------------------------------------- the Trails stall
// A trail streams behind you as you run, and multiplies the Speed you gain on treadmills.
export const TRAILS = [
  { id: 'cloud', name: 'Bluetooth Puff', rarity: 'Common', mult: 1.2, price: 500, color: '#e8f0ff', bg: '#eef2f8' },
  { id: 'lime', name: 'WiFi Streak', rarity: 'Common', mult: 1.5, price: 25_000, color: '#5aff3a', bg: '#c8f05a' },
  { id: 'ocean', name: 'Signal Wave', rarity: 'Uncommon', mult: 2, price: 1e6, color: '#2a8aff', bg: '#4a7ae8' },
  { id: 'blaze', name: '5G Blaze', rarity: 'Uncommon', mult: 2.5, price: 50e6, color: '#ff8a1a', bg: '#f0904a' },
  { id: 'galaxy', name: 'Satellite', rarity: 'Rare', mult: 3, price: 2.5e9, color: '#a83aff', bg: '#b070e8' },
  { id: 'sunbeam', name: 'Fast Charge', rarity: 'Epic', mult: 5, price: 100e9, color: '#ffd21a', bg: '#f8d84a' },
  { id: 'frostbite', name: 'Cooling Fan', rarity: 'Epic', mult: 6.5, price: 1e12, color: '#3ac8ff', bg: '#a8e4f4' },
  { id: 'inferno', name: 'Overclock', rarity: 'Legendary', mult: 8, price: 10e12, color: '#ff2a2a', bg: '#f06a6a' },
  { id: 'plasma', name: 'Quantum Chip', rarity: 'Mythic', mult: 13.5, price: 75e12, color: '#ff3ab8', bg: '#f080c8' },
];
// the Christmas Shop's trail (paid with presents, not sold at the Trails stall): x1.6 Speed, or your
// best other trail +10% if that is more (BoxHunt.trailMult)
export const XMAS_TRAIL = { id: 'xmas', name: 'Christmas Trail', rarity: 'Limited', mult: 1.6, color: '#ff2a3a', bg: '#ffffff', xmas: true };
export const TRAIL_BY_ID = Object.fromEntries([...TRAILS, XMAS_TRAIL].map((t) => [t.id, t]));

// The Free Chest: once a day, cash and x2 money and x2 speed for a while.
export const FREE_CHEST = { cash: 1_000, minutes: 10, every: 24 * 3600 * 1000 };

// The Lucky Wheel in the plaza (walk up to it: its window opens). A free spin every 15 minutes, or
// pay to spin again sooner (the price grows with what you earn). Its 8 slices, in the order they go
// round the wheel (clockwise from the top, the same as on the wheel in the plaza); the amounts grow
// with your income and Speed so a prize is always worth having. weight: how often it comes up.
export const LUCKY_WHEEL = {
  every: 15 * 60 * 1000,
  spinMs: 4600,                                                  // how long the wheel turns
  price: (income) => Math.max(5_000, Math.round((income * 90) / 1000) * 1000),
  slices: [
    { id: 'cash', label: '$', name: 'Cash', color: '#ff3a3a', weight: 22, cash: (inc) => Math.max(1_000, Math.round(inc * 60)) },
    { id: 'money2', label: 'x2', name: 'x2 Money · 10 min', color: '#ffd23a', weight: 14, potion: 'cash', minutes: 10 },
    { id: 'speed', label: '♦', name: 'Speed', color: '#3ac85a', weight: 18, speed: (str) => Math.max(200, Math.round(str * 0.08)) },
    { id: 'cash2', label: '$$', name: 'Big Cash', color: '#2d8bff', weight: 10, cash: (inc) => Math.max(5_000, Math.round(inc * 300)) },
    { id: 'egg', label: 'EGG', name: 'Free Glitch Egg', color: '#ff8a1a', weight: 6, egg: true },
    { id: 'luck', label: 'LUCK', name: 'x2 Luck · 15 min', color: '#c04bff', weight: 9, potion: 'luck', minutes: 15 },
    { id: 'speed2', label: '♦♦', name: 'Big Speed', color: '#19d3ff', weight: 8, speed: (str) => Math.max(1_000, Math.round(str * 0.25)) },
    { id: 'jackpot', label: '$$$', name: 'JACKPOT', color: '#ff5ab8', weight: 3, cash: (inc) => Math.max(25_000, Math.round(inc * 1200)) },
  ],
};

// The Sell stall pays this many seconds of what a thing earns.
export const SELL_SECONDS = { pc: 60, box: 40 };

// ---------------------------------------------------------------- the Admin Panel (the HUD's rainbow Admin button)
// Trolls: one hit on a random other player in your server (sent through the server like the Freeze Gun).
// Events: a server event for everyone in your server, EVENT_MINUTES long. Say: a message everyone sees.
// Paid with the game's own dollars.
export const ADMIN_TROLLS = [
  { id: 'fart', title: 'FART', line: 'Farts + drops egg!', price: 90_000, icon: 'fart' },
  { id: 'banana', title: 'BANANA', line: 'Slip & drop egg!', price: 190_000, icon: 'banana' },
  { id: 'freeze', title: 'FREEZE', line: 'Frozen for 5 sec!', price: 250_000, icon: 'ice' },
  { id: 'tiny', title: 'TINY', line: 'Tiny for 20 sec!', price: 290_000, icon: 'potion' },
  { id: 'fling', title: 'FLING', line: 'Fly across the map!', price: 290_000, icon: 'rocket' },
  { id: 'jumpscare', title: 'JUMPSCARE', line: 'Goofy skull pops up!', price: 150_000, icon: 'scare' },
];
export const TROLL_BY_ID = Object.fromEntries(ADMIN_TROLLS.map((t) => [t.id, t]));
export const EVENT_MINUTES = 5;
//   kind: what it boosts while it runs (cash, speed, luck, eggs = egg growing, walk), by mult
export const ADMIN_EVENTS = [
  { id: 'bloodmoon', title: 'BLOOD MOON', line: 'x3 money from skeletons!', price: 990_000, icon: 'bloodmoon', kind: 'cash', mult: 3, tone: 'blue' },
  { id: 'goldrush', title: 'GOLDEN RUSH', line: 'x2 money for everyone!', price: 490_000, icon: 'goldpile', kind: 'cash', mult: 2, tone: 'blue' },
  { id: 'rainbow', title: 'RAINBOW RAIN', line: 'x2 luck from every egg!', price: 790_000, icon: 'rainbowrain', kind: 'luck', mult: 2, tone: 'blue' },
  { id: 'ancient', title: 'ANCIENT HUNT', line: 'x5 luck: ancient skeletons!', price: 1_990_000, icon: 'ancient', kind: 'luck', mult: 5, tone: 'rainbow', tag: 'OP! BEST EGG' },
  { id: 'crab', title: 'CRAB RAVE', line: 'Everyone runs x1.5 faster!', price: 990_000, icon: 'crab', kind: 'walk', mult: 1.5, tone: 'blue' },
  { id: 'bonestorm', title: 'BONE STORM', line: 'x5 treadmill speed!', price: 990_000, icon: 'bonestorm', kind: 'speed', mult: 5, tone: 'blue' },
  { id: 'taco', title: 'TACO PARTY', line: 'x2 treadmill speed!', price: 490_000, icon: 'taco', kind: 'speed', mult: 2, tone: 'blue' },
  { id: 'hugeeggs', title: 'HUGE EGGS', line: 'Eggs grow x5 faster!', price: 1_990_000, icon: 'hugeegg', kind: 'eggs', mult: 5, tone: 'rainbow', tag: 'REALLY OP!' },
  { id: 'luck3', title: 'x3 LUCK', line: 'x3 luck for everyone!', price: 990_000, icon: 'clover', kind: 'luck', mult: 3, tone: 'blue' },
];
export const ADMIN_EVENT_BY_ID = Object.fromEntries(ADMIN_EVENTS.map((e) => [e.id, e]));
export const ADMIN_SAY = { server: 490_000, all: 1_990_000, max: 80 };

// Presents (the red gift under your Speed): the Christmas Event's currency, also sold here.
export const PRESENT_PACKS = [
  { id: 'p1', amount: 2_500, price: 300_000 },
  { id: 'p2', amount: 6_000, price: 600_000 },
  { id: 'p3', amount: 12_000, price: 1_000_000, tag: 'POPULAR!' },
  { id: 'p4', amount: 25_000, price: 1_800_000, tag: 'BEST VALUE!' },
];

// Free Gifts: 9 a day, unlocked by minutes played today ("better gifts up to 60 minutes").
//   kind cash / speed: that many seconds of your income (or treadmill speed), at least min
//   kind egg: an egg of that stage (0 = the farthest stage you have reached) that hatches a skeleton
export const FREE_GIFTS = [
  { name: 'Speed Boost', icon: 'wingshoe', at: 1, kind: 'speed', secs: 120, min: 500 },
  { name: 'Cash Pile', icon: 'cashpile', at: 3, kind: 'cash', secs: 120, min: 2_000 },
  { name: 'Jungle Egg', icon: 'jungleegg', at: 7, kind: 'egg', zone: 1, style: 'leaf', color: '#8ad84a' },
  { name: 'Mega Cash', icon: 'megacash', at: 12, kind: 'cash', secs: 400, min: 8_000 },
  { name: 'Frost Egg', icon: 'frostegg', at: 17, kind: 'egg', zone: 5, style: 'ice', color: '#e8f2ff' },
  { name: 'Mega Speed', icon: 'megaspeed', at: 27, kind: 'speed', secs: 600, min: 5_000 },
  { name: 'Demon Egg', icon: 'demonegg', at: 37, kind: 'egg', zone: 6, style: 'lava', color: '#2a2228' },
  { name: 'Huge Cash', icon: 'hugecash', at: 47, kind: 'cash', secs: 1_200, min: 40_000 },
  { name: 'Mystery Egg', icon: 'mysteryegg', at: 57, kind: 'egg', zone: 0, style: 'glitch', color: '#2a2440' },
].map((g) => ({ ...g, at: g.at * 60 }));
