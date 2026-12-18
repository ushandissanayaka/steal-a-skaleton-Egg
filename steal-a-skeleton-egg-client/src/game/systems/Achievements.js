// The achievements, added to BoxHunt (installAchievements(BoxHunt) puts these methods on it).
//
// Lifetime counters (eggs stolen, hatched, placed, things bought, time played...) are kept in the save
// (life). The list and the rules are shared with the server (shared/achievements.js). The SERVER decides
// what a player has unlocked and saves it with their progress, so achievements stay with the account
// on every device, and a signed-in player also gets each one as a Boxity Game Ribbon on their profile.
// The game checks the same rules itself every second, so an unlock shows at once (and offline); the
// server's word ('ach' from the room) is merged in when it comes.

import { ACHIEVEMENTS, ACHIEVEMENT_BY_KEY, LIFE_KEYS, newlyUnlocked, achievementProgress } from '../../shared/achievements.js';
import { sound } from './Sound.js';

const CHECK_EVERY = 1; // seconds

const methods = {
  achInit() {
    this.life = Object.fromEntries(LIFE_KEYS.map((k) => [k, 0]));
    this.ach = {};     // key -> when it was unlocked
    this.achT = 0;
  },

  achSnapshot() {
    // ach goes into this browser's own save (the server never takes it from a client: it keeps its own)
    return { life: { ...this.life }, ach: { ...this.ach } };
  },

  achLoad(d) {
    this.life = Object.fromEntries(LIFE_KEYS.map((k) => [k, Math.max(0, Number(d.life?.[k]) || 0)]));
    this.ach = {};
    for (const [k, t] of Object.entries(d.ach || {})) if (ACHIEVEMENT_BY_KEY[k]) this.ach[k] = t;
    this.achSync();
  },

  // one more of something (called by questAdd, caught, claimQuest)
  lifeAdd(id, amount = 1) {
    if (!amount || !(id in this.life)) return;
    this.life[id] += amount;
  },

  achFacts() {
    return {
      strength: this.stats.strength, income: this.stats.income,
      penLevel: this.game.levels.pen[this.penIndex] || 1, dex: this.dex, life: this.life,
    };
  },

  achTick(dt) {
    this.achT -= dt;
    if (this.achT > 0) return;
    this.achT = CHECK_EVERY;
    const fresh = newlyUnlocked(this.achFacts(), this.ach);
    if (fresh.length) {
      const now = Date.now();
      for (const k of fresh) this.ach[k] = now;
      this.achCelebrate(fresh);
      this.game.net?.save?.(); // the server checks it too, saves it and gives the Boxity badge
    }
    this.achSync();
  },

  // what the server unlocked (and saved): anything we had not shown yet is celebrated now
  serverAch(ach, fresh) {
    const shown = (fresh || []).filter((k) => ACHIEVEMENT_BY_KEY[k] && !this.ach[k]);
    for (const [k, t] of Object.entries(ach || {})) if (ACHIEVEMENT_BY_KEY[k]) this.ach[k] = this.ach[k] || t;
    if (shown.length) this.achCelebrate(shown);
    this.achSync();
  },

  achCelebrate(keys) {
    const a = ACHIEVEMENT_BY_KEY[keys[keys.length - 1]];
    if (!a) return;
    try { sound.coins?.(8); } catch {}
    this.push({ achPop: { key: a.key, more: keys.length - 1, at: performance.now() } });
  },

  // the Achievements window: every achievement with its progress, and how many are unlocked
  achSync() {
    const list = achievementProgress(this.achFacts(), this.ach);
    const sig = list.map((r) => `${r.got ? 1 : 0}${Math.floor((r.have / r.need) * 100)}`).join('');
    if (sig === this.achSig) return; // nothing new to show
    this.achSig = sig;
    this.push({ achievements: { list, got: Object.keys(this.ach).length, total: ACHIEVEMENTS.length } });
  },
};

export function installAchievements(Cls) {
  for (const [k, f] of Object.entries(methods)) Cls.prototype[k] = f;
}
