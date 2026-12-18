// SHARED with the client (steal-a-skeleton-egg-client/src/shared/achievements.js keeps an identical copy).
//
// The achievements. Each one is worked out from a player's save ("facts"):
//   strength (Speed), income ($/s), penLevel (base level 1-6), dex (Hacker Index: key -> { count }),
//   life (lifetime counters: steal, open, place, buy, spin, speed, earn, play (minutes), caught, quests),
//   achCount (how many achievements they already have)
// The server decides what a player has unlocked and saves it with their progress (profile.ach); a
// signed-in player also gets each one as a Boxity Game Ribbon (badge) on their Boxity profile.
//
// key: permanent (a Boxity badge key): never rename or reuse one. At most 50 (Boxity's badge limit).

const life = (f, k) => Number(f?.life?.[k]) || 0;
const dexCount = (f) => Object.keys(f?.dex || {}).length;

export const ACHIEVEMENTS = [
  // stealing
  { key: 'first_heist', name: 'First Heist', icon: '🥚', rarity: 'common', need: 1, value: (f) => life(f, 'steal'), desc: 'Steal your first egg and get it home' },
  { key: 'egg_snatcher', name: 'Egg Snatcher', icon: '🧺', rarity: 'uncommon', need: 25, value: (f) => life(f, 'steal'), desc: 'Steal 25 eggs' },
  { key: 'master_thief', name: 'Master Thief', icon: '🦹', rarity: 'rare', need: 250, value: (f) => life(f, 'steal'), desc: 'Steal 250 eggs' },
  { key: 'legendary_thief', name: 'Legendary Thief', icon: '💎', rarity: 'epic', need: 1000, value: (f) => life(f, 'steal'), desc: 'Steal 1,000 eggs' },
  { key: 'busted', name: 'Busted!', icon: '🚨', rarity: 'common', need: 10, value: (f) => life(f, 'caught'), desc: 'Get caught by the protectors 10 times' },

  // hatching and placing
  { key: 'first_hatch', name: 'It Hatched!', icon: '🐣', rarity: 'common', need: 1, value: (f) => life(f, 'open'), desc: 'Hatch your first egg' },
  { key: 'hatchery', name: 'Hatchery', icon: '🪺', rarity: 'uncommon', need: 50, value: (f) => life(f, 'open'), desc: 'Hatch 50 eggs' },
  { key: 'egg_factory', name: 'Egg Factory', icon: '🏭', rarity: 'epic', need: 500, value: (f) => life(f, 'open'), desc: 'Hatch 500 eggs' },
  { key: 'home_decor', name: 'Home Sweet Home', icon: '🏠', rarity: 'common', need: 10, value: (f) => life(f, 'place'), desc: 'Place 10 eggs in your base' },

  // the Hacker Index (88 hackers)
  { key: 'collector', name: 'Collector', icon: '📱', rarity: 'common', need: 10, value: dexCount, desc: 'Find 10 different hackers' },
  { key: 'hacker_hunter', name: 'Hacker Hunter', icon: '🔍', rarity: 'rare', need: 40, value: dexCount, desc: 'Find 40 different hackers' },
  { key: 'full_index', name: 'Complete Index', icon: '📚', rarity: 'legendary', need: 88, value: dexCount, desc: 'Find all 88 hackers' },

  // Speed
  { key: 'speedy', name: 'Speedy', icon: '👟', rarity: 'common', need: 10_000, value: (f) => Number(f?.strength) || 0, desc: 'Reach 10K Speed' },
  { key: 'speed_demon', name: 'Speed Demon', icon: '⚡', rarity: 'uncommon', need: 1_000_000, value: (f) => Number(f?.strength) || 0, desc: 'Reach 1M Speed' },
  { key: 'lightspeed', name: 'Lightspeed', icon: '🚀', rarity: 'epic', need: 1_000_000_000, value: (f) => Number(f?.strength) || 0, desc: 'Reach 1B Speed' },

  // money
  { key: 'first_million', name: 'Millionaire', icon: '💵', rarity: 'uncommon', need: 1_000_000, value: (f) => life(f, 'earn'), desc: 'Earn $1M from your hackers' },
  { key: 'billionaire', name: 'Billionaire', icon: '💰', rarity: 'rare', need: 1_000_000_000, value: (f) => life(f, 'earn'), desc: 'Earn $1B from your hackers' },
  { key: 'tycoon', name: 'Tycoon', icon: '🏦', rarity: 'legendary', need: 1_000_000_000_000, value: (f) => life(f, 'earn'), desc: 'Earn $1T from your hackers' },
  { key: 'cash_flow', name: 'Cash Flow', icon: '📈', rarity: 'uncommon', need: 1_000, value: (f) => Number(f?.income) || 0, desc: 'Earn $1K every second' },

  // the shop, the base, the event, time
  { key: 'shopper', name: 'Big Shopper', icon: '🛒', rarity: 'common', need: 10, value: (f) => life(f, 'buy'), desc: 'Buy 10 things in the Shop' },
  { key: 'gambler', name: 'Lucky Spinner', icon: '🎰', rarity: 'uncommon', need: 25, value: (f) => life(f, 'spin'), desc: 'Spin the Random Hacker 25 times' },
  { key: 'fortress', name: 'Fortress', icon: '🏰', rarity: 'rare', need: 6, value: (f) => Number(f?.penLevel) || 1, desc: 'Upgrade your base to the top level' },
  { key: 'christmas_spirit', name: 'Christmas Spirit', icon: '🍪', rarity: 'uncommon', need: 10, value: (f) => life(f, 'quests'), desc: 'Finish 10 Christmas quests' },
  { key: 'regular', name: 'Regular', icon: '⏰', rarity: 'common', need: 60, value: (f) => life(f, 'play'), desc: 'Play for 1 hour' },
  { key: 'no_life', name: 'Dedicated', icon: '🎖️', rarity: 'rare', need: 600, value: (f) => life(f, 'play'), desc: 'Play for 10 hours' },

  // all of them
  { key: 'egg_legend', name: 'Egg Legend', icon: '👑', rarity: 'legendary', need: 20, value: (f) => Number(f?.achCount) || 0, desc: 'Unlock 20 achievements' },
];

export const ACHIEVEMENT_BY_KEY = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.key, a]));

// The lifetime counters a save may carry (anything else is dropped).
export const LIFE_KEYS = ['steal', 'open', 'place', 'buy', 'spin', 'speed', 'earn', 'play', 'caught', 'quests'];

// The keys newly unlocked by these facts, given what is already unlocked (have: key -> time).
// Runs twice so "unlock 20 achievements" counts the ones unlocked in the same pass.
export function newlyUnlocked(facts, have = {}) {
  const got = { ...have };
  const fresh = [];
  for (let pass = 0; pass < 2; pass++) {
    const f = { ...facts, achCount: Object.keys(got).length };
    for (const a of ACHIEVEMENTS) {
      if (got[a.key]) continue;
      let v = 0;
      try { v = a.value(f); } catch { v = 0; }
      if (v >= a.need) { got[a.key] = Date.now(); fresh.push(a.key); }
    }
  }
  return fresh;
}

// Every achievement with its progress, for the Achievements window: { key, have, need, got }.
export function achievementProgress(facts, have = {}) {
  const f = { ...facts, achCount: Object.keys(have).length };
  return ACHIEVEMENTS.map((a) => {
    let v = 0;
    try { v = a.value(f); } catch { v = 0; }
    return { key: a.key, have: Math.min(a.need, Math.max(0, v)), need: a.need, got: !!have[a.key] };
  });
}
