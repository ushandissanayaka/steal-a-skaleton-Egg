// Everything the new Shop, the Phone Index, the Christmas Event and the side panels need, added to
// BoxHunt (installExtras(BoxHunt) puts these methods on it). Paid for with the cash you earn in game.
//
//   eggs         the Limited Guardian Egg and the Pro Max Egg: bought eggs go to your slots; place
//                them in your base, they grow, and hatch into the phone rolled when you bought them
//                (a pity counter guarantees a rare one every 10 eggs)
//   spin         the Random Phone: 1 of 20, a Secret or better at least every 6 spins
//   packs        Starter and Luxury, once per player
//   gear         Mega Treadmill (x4 Speed), Button Phone Bat, Ban Hammer, Freeze Gun (tools in the hotbar)
//   luck         x2 Luck for 15 minutes: rarer phones out of every egg
//   passes       x2 Egg Opening, Double Carry, Auto Train (the rest live in BoxHunt.buy)
//   dex          the Phone Index: each stage's 8 phones, found when one hatches
//   event        the Christmas Event: daily and weekly quests paying cookies, and its shop
//   panels       Opening Eggs (eggs growing in your base) and Active phones (what is placed)

import * as THREE from 'three';
import { skeletonOf } from '../entities/Skeletons.js';
import { makeBatGlow } from './BatTrap.js';
import { formatMoney } from '../../shared/gameData.js';
import { rollPet } from '../entities/Pets.js';
import {
  SHOP_EGGS, RANDOM_PHONE, PACKS, EVENT_PHONES, ALL_SHOP_PHONES, ZONE_PHONES, ZONE_PHONE_BY_KEY, SECRET_PLUS,
  makePhone, pickByChance, tierZone, phoneStock, phoneShopSlot,
} from '../entities/PhoneCatalog.js';
import {
  GEAR, GEAR_BY_ID, ZAP_SECONDS, LUCK_BOOST, FREE_EGG_BOOST, dexReward, dexZoneReward, QUESTS, QUEST_BY_ID, WEEKLY,
  RESTOCK_PRICE, EVENT_SHOP, DUMBBELLS, LUCKY_WHEEL, TROLL_BY_ID, ADMIN_EVENT_BY_ID, EVENT_MINUTES, ADMIN_SAY, PRESENT_PACKS, FREE_GIFTS, XMAS_BY_ID,
} from './shopData.js';
import { buildGear } from '../entities/GearModels.js';
import { CrabParty } from '../entities/CrabParty.js';
import { sound } from './Sound.js';
import { GROW_SECS } from './BoxHunt.js';
import { TUTORIAL_DONE } from './Guide.js';

const DAY = 24 * 3600 * 1000;
// the free Glitch Egg (the HUD's EXCLUSIVE FREE button): one of the Guardian Egg's phones, after 30 minutes
export const FREE_GLITCH_EGG = { id: 'freeglitch', name: 'Glitch Egg', style: 'glitch', eggColor: '#ff3ad8', secs: 30 * 60, phones: SHOP_EGGS.guardian.phones };
const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const weekKey = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayKey(d.getTime()); };
const untilMidnight = () => { const e = new Date(); e.setHours(24, 0, 0, 0); return e - Date.now(); };
const short = (n) => formatMoney(n).slice(1);


const methods = {
  // ------------------------------------------------------------------ state, saving

  extrasInit() {
    this.gear = new Set();       // gear you own (ids from GEAR)
    this.tool = '';              // the gear tool in your hand ('' = none)
    this.toolCool = {};          // id -> seconds until it can be used again
    this.dex = {};               // the Phone Index: phone key -> { count, claimed }
    this.dexZones = {};          // stage -> true once its 8 were claimed
    this.eggPity = {};           // shop egg id -> eggs bought since its last rare one
    this.spinPity = 0;           // Random Phone spins since the last Secret+
    this.packs = {};             // packs bought
    this.freeEggAt = 0;          // when the free x2 egg speed was last taken
    this.wheelAt = 0;            // when the Lucky Wheel's free spin was last used
    this.event = { cookies: 0, day: '', daily: [], week: '', weekly: [], bought: {} };
    this.bannedUntil = 0;        // a Ban Hammer hit: no stealing until then
    this.icedUntil = 0;          // a Freeze Gun hit: frozen until then
    this.autoT = 0;
    this.xmas = { owned: [], bat: '', lights: false, canes: false }; // the Christmas Shop: bought, and what is on
    this.freeEggT = 0;           // seconds played this visit: the free Glitch Egg (not saved, it resets if you leave)
  },

  extrasSnapshot() {
    return {
      gear: [...this.gear], dex: JSON.parse(JSON.stringify(this.dex)), dexZones: { ...this.dexZones },
      eggPity: { ...this.eggPity }, spinPity: this.spinPity, packs: { ...this.packs }, freeEggAt: this.freeEggAt, wheelAt: this.wheelAt,
      event: JSON.parse(JSON.stringify(this.event)), xmas: JSON.parse(JSON.stringify(this.xmas)),
    };
  },

  extrasLoad(d) {
    this.gear = new Set((d.gear || []).filter((id) => GEAR_BY_ID[id]));
    this.dex = {};
    for (const [k, r] of Object.entries(d.dex || {})) if (ZONE_PHONE_BY_KEY[k]) this.dex[k] = { count: r.count || 1, claimed: !!r.claimed };
    this.dexZones = { ...(d.dexZones || {}) };
    this.eggPity = { ...(d.eggPity || {}) };
    this.spinPity = d.spinPity || 0;
    this.packs = { ...(d.packs || {}) };
    this.freeEggAt = d.freeEggAt || 0;
    this.wheelAt = Math.min(d.wheelAt || 0, Date.now());
    const e = d.event || {};
    this.event = { cookies: e.cookies || 0, day: e.day || '', daily: e.daily || [], week: e.week || '', weekly: e.weekly || [], bought: e.bought || {} };
    const x = d.xmas || {};
    const owned = (x.owned || []).filter((id) => XMAS_BY_ID[id]);
    this.xmas = { owned, bat: owned.includes(x.bat) ? x.bat : '', lights: !!x.lights && owned.includes('lights'), canes: !!x.canes && owned.includes('canes') };
    this.xmasPen = null; // (the decorations go up again on the next tick)
    this.ensureQuests();
    if (this.tool && !this.gear.has(this.tool)) this.tool = '';
    this.syncExtras();
  },

  // what the Shop, the Index, the Event and the panels show (pushed with the rest of econ)
  extrasEcon() {
    const dexUnclaimed = Object.values(this.dex).filter((r) => !r.claimed).length;
    return {
      gear: [...this.gear], tool: this.tool, dex: JSON.parse(JSON.stringify(this.dex)), dexZones: { ...this.dexZones }, dexUnclaimed,
      eggPity: { ...this.eggPity }, spinPity: this.spinPity, packs: { ...this.packs },
      luckLeft: Math.ceil(this.potions.luck || 0), eggBoostLeft: Math.ceil(this.potions.eggs || 0),
      freeEggIn: Math.max(0, this.freeEggAt + FREE_EGG_BOOST.every - Date.now()),
      wheelAt: this.wheelAt, wheelPrice: this.wheelPrice(),
      eggSpeed: this.eggSpeed(), treadName: DUMBBELLS[this.dumbbell]?.name, treadLevel: this.dumbbell,
      stockLeft: this.stockLeft(), stockSlot: this.stockSlot,
      freeEggLeft: Math.max(0, Math.ceil(FREE_GLITCH_EGG.secs - (this.freeEggT || 0))),
      xmas: JSON.parse(JSON.stringify(this.xmas)), trailMult: this.trailMult(),
    };
  },

  syncExtras() {
    this.syncShop();
    this.syncEvent();
  },

  // ------------------------------------------------------------------ multipliers

  luckMult() { return (this.potions.luck > 0 ? LUCK_BOOST.mult : 1) * this.evMult('luck'); },
  // how fast eggs in your base grow: x2 Egg Opening, VIP (1.5x) and the free / bought x2 egg speed
  eggSpeed() { return (this.passes.unbox ? 2 : 1) * (this.passes.vip ? 1.5 : 1) * (this.potions.eggs > 0 ? 2 : 1) * this.evMult('eggs'); },
  gearSpeedMult() { return this.gear.has('megatread') ? 4 : 1; },

  // ------------------------------------------------------------------ the Shop's eggs

  // An egg from the Shop, closed, waiting in your slots: it hatches into the phone rolled now.
  shopEgg(egg, def) {
    return {
      uid: this.nextUid(), pet: rollPet(1), scale: 1, titan: false, money: def.money, weight: 1,
      box: { style: egg.style, id: egg.id, name: egg.name || (egg.id === 'guardian' ? 'Guardian Egg' : 'Pro Max Egg'), color: egg.eggColor },
      reward: skeletonOf(makePhone(def, { zone: tierZone(def.rarity) })), opened: false,
    };
  },

  // a phone from the Shop, out already, waiting in your slots
  shopPhone(def) {
    return {
      uid: this.nextUid(), pet: rollPet(1), scale: 1, titan: false, money: def.money, weight: 1,
      box: { style: 'shop', id: def.key, name: def.model },
      reward: skeletonOf(makePhone(def, { zone: tierZone(def.rarity) })), opened: true, tier: def.rarity,
    };
  },

  buyEgg(eggId, n) {
    const egg = SHOP_EGGS[eggId];
    const deal = egg?.deals.find((d) => d.n === n);
    if (!deal || !this.pay(deal.price)) return;
    const pity = egg.pity;
    const won = [];
    for (let i = 0; i < n; i++) {
      let def = pickByChance(egg.phones, Math.random, this.luckMult());
      const idx = egg.phones.indexOf(def);
      this.eggPity[eggId] = (this.eggPity[eggId] || 0) + 1;
      // the pity: a rare one (from pity.from up) at least every pity.n eggs
      if (idx < pity.from && this.eggPity[eggId] >= pity.n) def = pickByChance(egg.phones.slice(pity.from));
      if (egg.phones.indexOf(def) >= pity.from) this.eggPity[eggId] = 0;
      won.push(def.key);
      this.bag.push(this.shopEgg(egg, def));
    }
    sound.coins(10);
    this.questAdd('buy', 1);
    this.push({ eggWin: { egg: eggId, n, at: Date.now() } });
    this.toast(`You got ${n} ${egg.id === 'guardian' ? 'Guardian' : 'Pro Max'} Egg${n > 1 ? 's' : ''}! Place them in your base to hatch them.`, '#8cff5a');
    this.afterBuy();
  },

  // ------------------------------------------------------------------ the Lucky Wheel

  wheelPrice() { return LUCKY_WHEEL.price(this.stats.income || 0); },

  // A spin: free once every 15 minutes, else paid for. The slice is picked now (by weight), the
  // window turns the wheel onto it, and the prize is given as it lands.
  spinWheel() {
    if (this.wheelSpin && Date.now() - this.wheelSpin < LUCKY_WHEEL.spinMs + 300) return; // one spin at a time
    const free = Date.now() >= this.wheelAt + LUCKY_WHEEL.every;
    if (!free && !this.pay(this.wheelPrice())) return;
    if (free) this.wheelAt = Date.now();
    const slices = LUCKY_WHEEL.slices;
    let r = Math.random() * slices.reduce((a, s) => a + s.weight, 0), i = 0;
    while (i < slices.length - 1 && r >= slices[i].weight) { r -= slices[i].weight; i++; }
    const s = slices[i];
    const cash = s.cash ? s.cash(this.stats.income || 0) : 0;
    const speed = s.speed ? s.speed(this.stats.strength || 0) : 0;
    const text = cash ? `+${formatMoney(cash)}` : speed ? `+${short(speed)} Speed` : s.name;
    const at = Date.now();
    this.wheelSpin = at;
    this.questAdd('spin', 1);
    sound.coins(3);
    this.push({ wheelSpin: { i, at, text, name: s.name, landed: false } });
    this.syncShop();
    this.game.net?.save?.();
    setTimeout(() => {
      if (cash) { this.stats.cash += cash; this.push({ cashPop: { amount: cash, at: performance.now() } }); }
      if (speed) this.stats.strength += speed;
      if (s.potion) this.potions[s.potion] = Math.max(0, this.potions[s.potion] || 0) + s.minutes * 60;
      if (s.egg) this.bag.push(this.shopEgg(FREE_GLITCH_EGG, pickByChance(FREE_GLITCH_EGG.phones, Math.random, this.luckMult())));
      sound.coins(s.id === 'jackpot' ? 16 : 10);
      this.toast(`Lucky Wheel: ${s.name}${cash || speed ? ` ${text}` : ''}!${s.egg ? ' Place it in your base to hatch it.' : ''}`, '#ffd23a');
      this.push({ wheelSpin: { i, at, text, name: s.name, landed: true }, stats: { ...this.stats } });
      this.afterBuy();
    }, LUCKY_WHEEL.spinMs);
  },

  // ------------------------------------------------------------------ the Random Phone

  spinPhone() {
    if (this.spinning && Date.now() - this.spinning < 3500) return; // one spin at a time
    if (!this.pay(RANDOM_PHONE.price)) return;
    this.spinPity += 1;
    let def = pickByChance(RANDOM_PHONE.phones, Math.random, this.luckMult());
    if (!SECRET_PLUS.has(def.rarity) && this.spinPity >= RANDOM_PHONE.pity) def = pickByChance(RANDOM_PHONE.phones.filter((p) => SECRET_PLUS.has(p.rarity)));
    if (SECRET_PLUS.has(def.rarity)) this.spinPity = 0;
    this.spinning = Date.now();
    this.bag.push(this.shopPhone(def));
    this.questAdd('spin', 1);
    this.questAdd('buy', 1);
    sound.coins(4);
    this.push({ spin: { key: def.key, at: Date.now() } });
    // the reel lands, then the phone is shown and announced
    setTimeout(() => {
      this.toast(`You got the ${def.model} (${def.rarity})! +${formatMoney(def.money)}/s`, '#8cff5a');
      sound.coins(10);
    }, 3200);
    this.afterBuy();
  },

  // ------------------------------------------------------------------ the Phone Shop stall

  // what you have bought from this stock (a new stock every 5 minutes starts again)
  stockLeft() {
    const slot = phoneShopSlot();
    if (this.stockSlot !== slot) { this.stockSlot = slot; this.stockBought = {}; }
    return Object.fromEntries(phoneStock(slot).map((s) => [s.def.key, Math.max(0, s.stock - (this.stockBought[s.def.key] || 0))]));
  },

  buyStockPhone(key) {
    const left = this.stockLeft();
    const it = phoneStock(this.stockSlot).find((s) => s.def.key === key);
    if (!it) { this.toast('That hacker is gone. New stock is in!', '#ff6a5a'); this.syncExtras(); return; }
    if (!left[key]) { this.toast('Sold out! New stock soon.', '#ff6a5a'); return; }
    if (!this.pay(it.price)) return;
    this.stockBought[key] = (this.stockBought[key] || 0) + 1;
    const item = this.shopPhone(it.def);
    this.bag.push(item);
    this.dexAdd(item.reward);
    this.questAdd('buy', 1);
    sound.coins(8);
    this.push({ gotPhones: { title: 'HACKER SHOP', keys: [key], cash: 0, at: Date.now() } });
    this.toast(`You bought the ${it.def.model}! +${formatMoney(it.def.money)}/s`, '#8cff5a');
    this.syncExtras();
    this.afterBuy();
  },

  // ------------------------------------------------------------------ packs

  buyPack(id) {
    const p = PACKS.find((x) => x.id === id);
    if (!p) return;
    if (this.packs[id]) { this.toast('You already have this pack (1 per player)!', '#ffd23a'); return; }
    if (!this.pay(p.price)) return;
    this.packs[id] = true;
    this.stats.cash += p.cash;
    for (const def of p.phones) this.bag.push(this.shopPhone(def));
    sound.coins(10);
    this.questAdd('buy', 1);
    this.push({ gotPhones: { title: `${p.title} PACK`, keys: p.phones.map((d) => d.key), cash: p.cash, at: Date.now() }, cashPop: { amount: p.cash, at: performance.now() } });
    this.toast(`${p.title} Pack! +${formatMoney(p.cash)} and ${p.phones.length} skeletons in your slots.`, '#8cff5a');
    this.afterBuy();
  },

  // ------------------------------------------------------------------ gear

  buyGear(id) {
    const g = GEAR_BY_ID[id];
    if (!g) return;
    const all = [id, ...(g.gives || [])];
    if (all.every((x) => this.gear.has(x))) { this.toast('You already have it!', '#ffd23a'); return; }
    if (!this.pay(g.price)) return;
    for (const x of all) this.gear.add(x);
    sound.coins(10);
    this.questAdd('buy', 1);
    this.toast(g.tool || g.gives ? `${g.title} is yours! Tap it in your hotbar, then click (or press F) to use it.` : `${g.title}! ${g.line.join(' ')}.`, '#8cff5a');
    if (g.tool) this.equipTool(id);
    this.afterBuy();
  },

  // tap a tool in the hotbar: it goes in your hand (tap again: put away)
  equipTool(id) {
    if (id && !this.gear.has(id)) return;
    this.tool = this.tool === id ? '' : id;
    if (this.tool && this.held) { this.dropHeld(); this.push({ heldUid: null }); }
    const mesh = this.tool ? buildGear(this.tool) : null;
    if (mesh) mesh.scale.setScalar(this.tool === 'freeze' ? 1.1 : 0.9);
    this.player.avatar.setTool(mesh);
    this.player.avatar.batUp = this.tool === 'bat'; // the bat is held up high, ready to swing on a click
    this.batGlow = this.tool === 'bat' && mesh ? makeBatGlow(mesh) : null;
    this.syncShop();
  },

  // Use the tool in your hand on the nearest rival in its reach (the bat also bonks the guardian
  // chasing you, stopping it for a moment).
  useTool() {
    const id = this.tool, g = GEAR_BY_ID[id];
    if (!g || this.player.deadT > 0) return false;
    if ((this.toolCool[id] || 0) > 0) {
      if (id === 'bat') { if (this.bt) this.bt.batQueued = true; return true; }   // (the bat: swings the moment it can)
      this.toast(`${g.title} is recharging: ${Math.ceil(this.toolCool[id])}s`, '#ffd23a'); return true;
    }
    this.player.avatar.punch?.();
    const p = this.pos;
    if (id === 'bat' && this.chase) {
      const gd = this.chase.g;
      if (Math.hypot(gd.pos.x - p.x, gd.pos.z - p.z) < g.range + 6 * (gd.root.scale.x || 1)) {
        this.chase.stun = 2.5;
        this.talk?.say(gd, 'bonk', { force: true });
        this.chase.attackT = 0;
        this.toolCool[id] = g.cool;
        sound.smash();
        this.floatText('BONK!', gd.pos.x, gd.pos.y + 12, gd.pos.z, '#ffd23a', 5);
        return true;
      }
    }
    // the nearest rival in reach
    let best = null, bd = g.range;
    if (id === 'bat') best = this.batTarget(g.range);
    else for (const o of this.game.net?.others?.values?.() || []) {
      const q = o.root.position, d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < bd && Math.abs(q.y - p.y) < 8) { bd = d; best = o; }
    }
    if (!best) { this.toast(id === 'freeze' ? 'No rival in range! Get closer.' : 'Nobody to hit! Get next to a rival (your bat shines when one is in reach).', '#ffd23a'); this.toolCool[id] = id === 'bat' ? 0.2 : 0.6; return true; }
    const kind = id === 'bat' ? 'bonk' : id;
    this.game.net?.zap?.(best.id, kind);
    this.toolCool[id] = g.cool;
    this.zapFx(best.root, kind);
    sound.smash();
    this.toast(kind === 'freeze' ? `You froze ${best.name || 'a rival'}!` : kind === 'ban' ? `You smashed ${best.name || 'a rival'}! They can't steal for ${ZAP_SECONDS}s.` : best.carryInfo && !best.carryInfo.home ? `BONK! You knocked the egg off ${best.name || 'the rival'}!` : best.carryInfo ? `BONK! ${best.name || 'The rival'} is in their base: their egg is safe there.` : `BONK! ${best.name || 'The rival'} went flying!`, '#5ad8ff');
    return true;
  },

  // hit by a rival's tool (sent by the server)
  zapped({ kind, by, byId }) {
    const who = by || 'A rival';
    if (kind === 'freeze') {
      this.icedUntil = Date.now() + ZAP_SECONDS * 1000;
      this.player.iced = true;
      this.zapFx(this.player.root, 'freeze');
      this.toast(`${who} froze you in ice for ${ZAP_SECONDS}s!`, '#5ad8ff');
    } else if (kind === 'ban') {
      this.bannedUntil = Date.now() + ZAP_SECONDS * 1000;
      this.zapFx(this.player.root, 'ban');
      this.toast(`${who} smashed you with the Ban Hammer! No stealing for ${ZAP_SECONDS}s.`, '#ff6a5a');
    } else if (this.trolled(kind, who)) {
      // (a troll from the Admin Panel: handled in trolled())
    } else if (kind === 'bonk') {
      // the bat: you go flying, and the egg on your head goes to whoever hit you (BatTrap.js)
      this.zapFx(this.player.root, 'bonk');
      this.batHit(who, byId);
    }
    sound.hit?.();
  },

  // what a hit looks like on whoever it hit: a block of ice, spinning stars, or a puff
  zapFx(root, kind) {
    if (kind === 'freeze') {
      const ice = new THREE.Mesh(new THREE.BoxGeometry(4.2, 7, 4.2), new THREE.MeshStandardMaterial({ color: '#bfefff', transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.1, emissive: '#3ab8ff', emissiveIntensity: 0.25 }));
      ice.position.y = 3.3;
      root.add(ice);
      this.zapFxs = this.zapFxs || [];
      this.zapFxs.push({ m: ice, root, until: Date.now() + ZAP_SECONDS * 1000 });
    } else if (kind === 'ban') {
      const ring = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffd23a' : '#ff5a5a', toneMapped: false }));
        const a = (i / 5) * Math.PI * 2;
        s.position.set(Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4);
        ring.add(s);
      }
      ring.position.y = 6.6;
      root.add(ring);
      this.zapFxs = this.zapFxs || [];
      this.zapFxs.push({ m: ring, root, until: Date.now() + ZAP_SECONDS * 1000, spin: true });
    } else {
      const w = new THREE.Vector3();
      root.getWorldPosition(w);
      this.poof({ x: w.x, y: w.y, z: w.z }, 0.9);
      const word = { fart: ['FART!', '#9ae04a'], banana: ['SLIP!', '#ffe14a'], tiny: ['TINY!', '#c87aff'], fling: ['FLING!', '#ff6a3a'], jumpscare: ['BOO!', '#ffffff'], freeze5: ['FROZEN!', '#8ad8ff'] }[kind] || ['BONK!', '#ffd23a'];
      this.floatText(word[0], w.x, w.y + 8, w.z, word[1], 3.6);
    }
  },

  updateZaps(dt) {
    for (const k of Object.keys(this.toolCool)) this.toolCool[k] = Math.max(0, this.toolCool[k] - dt);
    if (this.player.iced && Date.now() > this.icedUntil) { this.player.iced = false; this.toast('The ice melted. Run!', '#8cff5a'); }
    this.zapFxs = (this.zapFxs || []).filter((f) => {
      if (f.spin) f.m.rotation.y += dt * 4;
      if (Date.now() < f.until && f.m.parent) return true;
      f.m.parent?.remove(f.m);
      return false;
    });
    if (this.tinyUntil && Date.now() > this.tinyUntil) { this.tinyUntil = 0; this.player.root.scale.setScalar(1); this.toast('You are back to your normal size!', '#8cff5a'); }
    // F uses the tool in your hand
    const f = this.game.input?.keys.has('KeyF');
    if (f && !this.wasF && this.tool) this.useTool();
    this.wasF = f;
  },

  canSteal() {
    const left = this.bannedUntil - Date.now();
    if (left <= 0) return true;
    this.toast(`You're banned from stealing for ${Math.ceil(left / 1000)}s!`, '#ff6a5a');
    return false;
  },

  // ------------------------------------------------------------------ Double Carry

  // the eggs over your head go away: caught, bonked, or the day changing. One already home safe is
  // never lost: it goes into the slots at the bottom of the screen instead.
  dropCarry() {
    const c = this.carry;
    if (!c) return;
    let kept = 0;
    for (const x of [c, ...(c.extra || [])]) { x.mesh.parent?.remove(x.mesh); if (x.safe) { this.bag.push(x.item); kept++; } }
    if (kept) this.syncBag();
    this.carry = null;
    this.player.avatar.carryUp = false;
    this.poof({ x: this.pos.x, z: this.pos.z }, 0.8);
  },

  // with Double Carry, a second egg goes on top of the first
  liftSecond({ e, sp, zone }, item, mesh) {
    const c = this.carry;
    c.extra = c.extra || [];
    mesh.position.set(0, 6.1 + 3.9, 0);
    this.player.root.add(mesh);
    c.extra.push({ item, mesh });
    this.toast(`2 eggs! Run back to the Safe Zone!`, '#8cff5a');
  },

  // ------------------------------------------------------------------ luck, boosts

  buyLuck() {
    if (!this.pay(LUCK_BOOST.price)) return;
    this.potions.luck = Math.max(0, this.potions.luck || 0) + LUCK_BOOST.minutes * 60;
    sound.coins(8);
    this.questAdd('buy', 1);
    this.toast(`x2 Luck for ${LUCK_BOOST.minutes} minutes! Rarer hackers out of every egg.`, '#8cff5a');
    this.afterBuy();
  },

  // The free Glitch Egg: ready after 30 minutes of play in one visit; it opens into one of the
  // Guardian Egg's phones. Leaving the game starts the count again.
  claimFreeEgg() {
    const left = FREE_GLITCH_EGG.secs - (this.freeEggT || 0);
    if (left > 0) { this.toast(`Your free egg is ready in ${Math.floor(left / 60)}m ${Math.ceil(left % 60)}s!`, '#ffd23a'); return; }
    this.freeEggT = 0;
    const def = pickByChance(FREE_GLITCH_EGG.phones, Math.random, this.luckMult());
    this.bag.push(this.shopEgg(FREE_GLITCH_EGG, def));
    sound.coins(10);
    this.push({ popup: null, freeEggLeft: FREE_GLITCH_EGG.secs });
    this.toast('You got a free Glitch Egg! Place it in your base to hatch it.', '#ff7ae8');
    this.afterBuy();
  },

  freeEggBoost() {
    const wait = this.freeEggAt + FREE_EGG_BOOST.every - Date.now();
    if (wait > 0) { this.toast(`Free x2 again in ${Math.ceil(wait / 60000)} min!`, '#ffd23a'); return; }
    this.freeEggAt = Date.now();
    this.potions.eggs = Math.max(0, this.potions.eggs || 0) + FREE_EGG_BOOST.minutes * 60;
    sound.coins(6);
    this.toast(`Eggs grow x2 faster for ${FREE_EGG_BOOST.minutes} minutes!`, '#8cff5a');
    this.afterBuy();
  },

  unequipAll() {
    for (const p of [...this.placed]) if (!p.opening) this.unequip(p.uid);
  },

  afterBuy() {
    this.push({ stats: { ...this.stats } });
    this.syncBag();
    this.syncEvent();
    this.game.net?.save?.();
  },

  // ------------------------------------------------------------------ the Phone Index

  dexAdd(reward) {
    const def = ZONE_PHONE_BY_KEY[reward?.key];
    if (!def) return;
    const r = this.dex[def.key] || (this.dex[def.key] = { count: 0, claimed: false });
    r.count += 1;
    if (r.count === 1) this.toast(`New in your Index: ${def.model}!`, '#5ad8ff');
    this.syncShop();
  },

  claimDex(key) {
    const r = this.dex[key], def = ZONE_PHONE_BY_KEY[key];
    if (!r || r.claimed || !def) return;
    r.claimed = true;
    const rw = dexReward(def);
    this.stats.cash += rw.cash;
    this.stats.strength += rw.speed;
    this.toast(`${def.model}: +${formatMoney(rw.cash)} and +${short(rw.speed)} Speed!`, '#8cff5a');
    this.push({ stats: { ...this.stats }, cashPop: { amount: rw.cash, at: performance.now() } });
    this.syncShop();
  },

  claimAllDex() {
    for (const k of Object.keys(this.dex)) this.claimDex(k);
    for (const z of Object.keys(ZONE_PHONES)) this.claimDexZone(Number(z), true);
  },

  claimDexZone(z, quiet = false) {
    const all = ZONE_PHONES[z] || [];
    if (this.dexZones[z] || !all.every((p) => this.dex[p.key])) { if (!quiet) this.toast('Hatch all 8 hackers of this stage first!', '#ffd23a'); return; }
    this.dexZones[z] = true;
    this.stats.cash += dexZoneReward(z);
    this.toast(`Stage ${z} Index complete! +${formatMoney(dexZoneReward(z))}`, '#ffd23a');
    this.push({ stats: { ...this.stats } });
    this.syncShop();
  },

  // ------------------------------------------------------------------ the Christmas Event

  questScale() {
    const z = Math.max(1, ...Object.keys(this.dex).map((k) => ZONE_PHONE_BY_KEY[k]?.zone || 1));
    const perStep = Math.round((DUMBBELLS[this.dumbbell]?.perRep || 1) * this.speedMult());
    return [z, perStep, this.stats.income || 0];
  },

  makeQuest(id, mult = 1, cookies) {
    const q = QUEST_BY_ID[id];
    return { id, n: Math.max(1, Math.round(q.need(...this.questScale()) * mult)), have: 0, claimed: false, cookies: cookies ?? q.cookies };
  },

  newDaily(keep = []) {
    const ids = keep.map((q) => q.id);
    const pool = QUESTS.map((q) => q.id).filter((id) => !ids.includes(id)).sort(() => Math.random() - 0.5);
    while (ids.length < 5 && pool.length) ids.push(pool.pop());
    return ids.map((id) => keep.find((q) => q.id === id) || this.makeQuest(id));
  },

  ensureQuests() {
    const e = this.event;
    if (e.day !== dayKey() || !e.daily.length) { e.day = dayKey(); e.daily = this.newDaily(); }
    if (e.week !== weekKey() || !e.weekly.length) { e.week = weekKey(); e.weekly = WEEKLY.map((w) => this.makeQuest(w.id, w.mult, w.cookies)); }
  },

  questAdd(id, amount) {
    if (!amount) return;
    this.lifeAdd(id, amount); // the lifetime counters behind the achievements
    let changed = false;
    for (const q of [...this.event.daily, ...this.event.weekly]) {
      if (q.id !== id || q.claimed || q.have >= q.n) continue;
      const was = q.have >= q.n;
      q.have = Math.min(q.n, q.have + amount);
      changed = true;
      if (!was && q.have >= q.n) this.toast(`Christmas quest complete! Claim your Cookies!`, '#ffd23a');
    }
    if (changed) this.eventDirty = true;
  },

  claimQuest(list, i) {
    const q = this.event[list]?.[i];
    if (!q || q.claimed || q.have < q.n) return;
    q.claimed = true;
    this.lifeAdd('quests', 1);
    this.event.cookies += q.cookies;
    sound.coins(6);
    this.toast(`+${q.cookies} Cookies!`, '#ffb45a');
    this.syncEvent();
    this.game.net?.save?.();
  },

  // a brand-new daily set now: finished quests are collected first, progress on the others is lost
  restockQuests() {
    if (!this.pay(RESTOCK_PRICE)) return;
    const e = this.event;
    for (let i = 0; i < e.daily.length; i++) if (!e.daily[i].claimed && e.daily[i].have >= e.daily[i].n) this.claimQuest('daily', i);
    e.daily = this.newDaily();
    this.toast('New daily quests!', '#8cff5a');
    this.push({ stats: { ...this.stats } });
    this.syncEvent();
  },

  buyEventItem(id) {
    const it = EVENT_SHOP.find((x) => x.id === id);
    if (!it) return;
    if (this.event.cookies < it.cost) { this.toast('Not enough Cookies! Finish quests to get more.', '#ff6a5a'); return; }
    this.event.cookies -= it.cost;
    this.event.bought[id] = (this.event.bought[id] || 0) + 1;
    if (it.kind === 'phone') {
      const def = EVENT_PHONES.find((p) => p.key === id);
      this.bag.push(this.shopPhone(def));
      this.push({ gotPhones: { title: 'CHRISTMAS SHOP', keys: [def.key], at: Date.now() } });
    } else if (it.kind === 'luck') this.potions.luck = Math.max(0, this.potions.luck || 0) + LUCK_BOOST.minutes * 60;
    else if (it.kind === 'cash') { this.stats.cash += it.amount; this.push({ cashPop: { amount: it.amount, at: performance.now() } }); }
    else if (it.kind === 'speed') this.stats.strength += it.amount;
    sound.coins(8);
    this.toast(`Bought with Cookies: ${it.title || ALL_SHOP_PHONES[id]?.model}!`, '#8cff5a');
    this.afterBuy();
  },

  syncEvent() {
    this.ensureQuests();
    const e = this.event;
    const ready = [...e.daily, ...e.weekly].filter((q) => !q.claimed && q.have >= q.n).length;
    this.push({ event: { ...JSON.parse(JSON.stringify(e)), ready, resetIn: untilMidnight() } });
  },


  // ------------------------------------------------------------------ the Admin Panel

  // a server event running now (started by anyone in the server) boosts this kind by its mult
  evMult(kind) {
    const e = this.adminEv;
    if (!e || Date.now() > e.until) return 1;
    const d = ADMIN_EVENT_BY_ID[e.id];
    return d && d.kind === kind ? d.mult : 1;
  },

  // the other players in your server (the Trading window lists them)
  playerList() {
    const list = [...(this.game.net?.others?.values?.() || [])].map((o) => ({ id: o.id, name: o.name || 'Player', pfp: o.pfp || '' }));
    const key = list.map((p) => p.id + p.name).join('|');
    if (key !== this.playersKey) { this.playersKey = key; this.playersCache = list; }
    return this.playersCache || [];
  },

  // a troll on a random other player in the server
  adminTroll(id) {
    const t = TROLL_BY_ID[id];
    if (!t) return;
    const others = [...(this.game.net?.others?.values?.() || [])];
    if (!others.length) { this.toast('Nobody else is in this server to troll!', '#ffd23a'); return; }
    if (!this.pay(t.price)) return;
    const o = others[Math.floor(Math.random() * others.length)];
    const kind = id === 'freeze' ? 'freeze5' : id;
    this.game.net?.zap?.(o.id, kind);
    this.zapFx(o.root, kind);
    sound.coins(8);
    this.toast(`${t.title}! You trolled ${o.name || 'a player'}!`, '#ff9a2a');
    this.questAdd('buy', 1);
    this.afterBuy();
  },

  // a troll that hit you: true if kind was one of the Admin Panel trolls
  trolled(kind, who) {
    const p = this.player;
    if (kind === 'fart' || kind === 'banana') {
      this.zapFx(p.root, kind);
      if (kind === 'banana') { p.body.vel.y = 18; p.body.grounded = false; }
      if (this.carry && !this.carry.safe) { this.dropCarry(); this.endChase(); }
      this.toast(kind === 'fart' ? `${who} farted on you! You dropped your egg!` : `${who} made you slip on a banana!`, '#9ae04a');
    } else if (kind === 'freeze5') {
      this.icedUntil = Date.now() + 5000;
      p.iced = true;
      this.zapFx(p.root, 'freeze');
      this.zapFxs[this.zapFxs.length - 1].until = this.icedUntil;
      this.toast(`${who} froze you for 5 seconds!`, '#5ad8ff');
    } else if (kind === 'tiny') {
      this.tinyUntil = Date.now() + 20_000;
      p.root.scale.setScalar(0.45);
      this.toast(`${who} made you TINY for 20 seconds!`, '#c87aff');
    } else if (kind === 'fling') {
      const a = Math.random() * Math.PI * 2;
      p.body.vel.set(Math.cos(a) * 70, 46, Math.sin(a) * 70);
      p.body.grounded = false;
      if (this.carry && !this.carry.safe) { this.dropCarry(); this.endChase(); }
      this.toast(`${who} FLUNG you across the map!`, '#ff6a3a');
    } else if (kind === 'jumpscare') {
      this.push({ jumpscare: { at: Date.now(), by: who } });
      sound.roar?.(1);
    } else return false;
    return true;
  },

  // start a server event: everyone in the server gets it (the server passes it on)
  adminEvent(id) {
    const d = ADMIN_EVENT_BY_ID[id];
    if (!d) return;
    if (this.adminEv && this.adminEv.until > Date.now()) { this.toast(`${ADMIN_EVENT_BY_ID[this.adminEv.id]?.title || 'An event'} is still running!`, '#ffd23a'); return; }
    if (!this.pay(d.price)) return;
    this.game.net?.adminEvent?.(id);
    this.startAdminEvent({ id, by: 'You' });
    sound.coins(10);
    this.questAdd('buy', 1);
    this.afterBuy();
  },

  startAdminEvent({ id, by }) {
    const d = ADMIN_EVENT_BY_ID[id];
    if (!d) return;
    this.adminEv = { id, by, until: Date.now() + EVENT_MINUTES * 60_000 };
    this.push({ adminSay: { text: `${d.title} started! ${d.line}`, by: by || 'Admin', at: Date.now(), event: true } });
    this.toast(`${by} started ${d.title}: ${d.line} (${EVENT_MINUTES} min)`, '#ff7ae8');
  },

  // a message everyone in the server sees, big at the top of the screen
  adminSay(text, all = false) {
    const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, ADMIN_SAY.max);
    if (!t) { this.toast('Type a message first!', '#ffd23a'); return; }
    if (!this.pay(all ? ADMIN_SAY.all : ADMIN_SAY.server)) return;
    this.game.net?.adminSay?.(t);
    this.push({ adminSay: { text: t, by: this.game.net?.myName?.() || 'You', at: Date.now() } });
    sound.coins(8);
    this.afterBuy();
  },

  // ------------------------------------------------------------------ the Christmas Shop

  // buy with presents, or (bought already) switch it on or off
  buyXmas(id) {
    const it = XMAS_BY_ID[id];
    if (!it) return;
    const x = this.xmas;
    if (!x.owned.includes(id)) {
      if ((this.event.cookies || 0) < it.price) { this.toast(`Not enough presents! You need ${short(it.price)}.`, '#ff6a5a'); return; }
      this.event.cookies -= it.price;
      x.owned.push(id);
      if (it.kind === 'trail') this.trails.add('xmas');
      if (it.kind === 'bat') this.gear.add('bat');
      sound.coins(10);
      this.questAdd('buy', 1);
      this.toast(`You got the ${it.name}!`, '#8cff5a');
      this.xmasOn(it, true);
    } else this.xmasOn(it, !this.xmasIsOn(it));
    this.xmasPen = null;
    this.afterBuy();
    this.syncShop();
  },

  xmasIsOn(it) {
    const x = this.xmas;
    return it.kind === 'trail' ? this.trail === 'xmas' : it.kind === 'bat' ? x.bat === it.id : !!x[it.id];
  },

  xmasOn(it, on) {
    const x = this.xmas;
    if (it.kind === 'trail') { if ((this.trail === 'xmas') !== on) this.equipTrail('xmas'); }
    else if (it.kind === 'bat') { x.bat = on ? it.id : ''; if (on) this.toast(`${it.name} on! Hold your bat from the hotbar.`, '#8cff5a'); }
    else x[it.id] = on;
  },

  // the Trading window's Trade! button (trades between players are not built yet)
  tradeAsk() { this.toast('Trading is coming soon! You will swap skeletons with players here.', '#ffd23a'); },

  // the tutorial banner's Skip Tutorial button
  skipTutorial() { if (this.tutorial < TUTORIAL_DONE) this.guide.step = TUTORIAL_DONE; },

  // ------------------------------------------------------------------ Presents (the event currency)

  buyPresents(id) {
    const p = PRESENT_PACKS.find((x) => x.id === id);
    if (!p || !this.pay(p.price)) return;
    this.event.cookies += p.amount;
    sound.coins(8);
    this.questAdd('buy', 1);
    this.toast(`+${p.amount} Presents!`, '#ff6a7a');
    this.afterBuy();
  },

  // ------------------------------------------------------------------ Free Gifts

  // 9 gifts a day, unlocked by minutes played today: speed, cash or an egg that hatches a skeleton
  claimGift(i) {
    const g = FREE_GIFTS[i];
    if (!g || this.gifts.claimed.includes(i)) return;
    if (this.gifts.secs < g.at) { const l = Math.ceil(g.at - this.gifts.secs); this.toast(`${g.name} unlocks in ${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}!`, '#ffd23a'); return; }
    this.gifts.claimed.push(i);
    if (g.kind === 'cash') {
      const n = Math.max(g.min, Math.round((this.stats.income || 0) * g.secs));
      this.stats.cash += n;
      this.push({ cashPop: { amount: n, at: performance.now() } });
      this.toast(`${g.name}: +${formatMoney(n)}!`, '#8cff5a');
    } else if (g.kind === 'speed') {
      const n = Math.max(g.min, Math.round(DUMBBELLS[this.dumbbell].perRep * this.speedMult() * g.secs));
      this.stats.strength += n;
      this.push({ strengthPop: { amount: n, at: performance.now() } });
      this.toast(`${g.name}: +${short(n)} Speed!`, '#5ad8ff');
    } else {
      const far = Math.max(1, ...Object.keys(this.dex).map((k) => ZONE_PHONE_BY_KEY[k]?.zone || 1));
      const z = Math.min(Object.keys(ZONE_PHONES).length, g.zone || far);
      const def = pickByChance(ZONE_PHONES[z], Math.random, this.luckMult() * (g.zone ? 1 : 2));
      this.bag.push(this.shopEgg({ id: `gift${i}`, name: g.name, style: g.style, eggColor: g.color }, def));
      this.toast(`You got a ${g.name}! Place it in your base to hatch it.`, '#ff7ae8');
    }
    sound.coins(8);
    this.syncGifts();
    this.afterBuy();
  },

  // ------------------------------------------------------------------ every frame

  // The Crab Event: on the clock, so every player gets it at the same time. Every 4 minutes
  // there are 3 minutes of waiting, then 1 minute of five crabs dancing round you wherever you go.
  // The admin CRAB RAVE event brings them too, for as long as it runs.
  crabState() {
    const now = Date.now();
    const phase = (now / 1000) % CRAB_CYCLE;
    const admin = this.adminEv && this.adminEv.id === 'crab' && this.adminEv.until > now;
    const forced = import.meta.env.DEV && typeof location !== 'undefined' && /[?&]crab\b/.test(location.search);
    if (admin) return { active: true, left: Math.ceil((this.adminEv.until - now) / 1000) };
    if (forced) return { active: true, left: 60 };
    if (phase >= CRAB_WAIT) return { active: true, left: Math.ceil(CRAB_CYCLE - phase) };
    return { active: false, left: Math.ceil(CRAB_WAIT - phase) };
  },

  updateCrabs(dt) {
    const st = this.crabState();
    if (st.active && !this.crabs) this.crabs = new CrabParty(this.scene);
    const at = this.pos;
    if (st.active && !this.crabs.active) {
      this.crabs.start(at);
      this.poof?.({ x: at.x, y: at.y + 1, z: at.z }, 2);
      this.toast?.('🦀 CRAB EVENT! 5 crabs are dancing round you for 1 minute!', '#ff7a4a');
      sound.coins(6);
    } else if (!st.active && this.crabs?.active) {
      for (const c of this.crabs.crabs) this.poof?.({ x: c.root.position.x, y: c.root.position.y + 1, z: c.root.position.z }, 1);
      this.crabs.stop();
      this.toast?.('The crabs went home. Next Crab Event in 3 minutes!', '#ffb08a');
    }
    // the DJ stops by the eggs on the track (the lights and the beat would get in the way of
    // stealing), and starts again when you walk away from them
    if (this.crabs?.active) {
      this.eggNearT = (this.eggNearT || 0) - dt;
      if (this.eggNearT <= 0) {
        this.eggNearT = 0.25;
        let d = Infinity;
        for (const sp of this.world.spawners?.() || []) {
          if (!sp.boxes) continue;
          for (const e of sp.hittable()) d = Math.min(d, Math.hypot(e.x - at.x, e.z - at.z));
        }
        this.byEggs = this.byEggs ? d < 60 : d < 45; // (a gap between the two, so it never flickers)
      }
      this.crabs.setDj(this.isDjOff() ? 'off' : this.byEggs ? 'near' : 'on');
    } else this.byEggs = false;
    this.crabs?.update(dt, at, (x, z) => this.game.physics.groundAt(x, z));
    this.crabNow = st;
    this.djVibe = !!(this.crabs?.active && !this.byEggs && !this.isDjOff());
  },

  // The DJ off / on button by the Crab Event timer: for players who do not like the DJ's flashing
  // colours and beat. Off, the crabs still come and dance, but with no DJ: the normal music plays on.
  // Remembered on this device.
  isDjOff() {
    if (this.djOff === undefined) { try { this.djOff = localStorage.getItem('sase_dj_off') === '1'; } catch { this.djOff = false; } }
    return this.djOff;
  },
  toggleDj() {
    this.djOff = !this.isDjOff();
    try { localStorage.setItem('sase_dj_off', this.djOff ? '1' : '0'); } catch {}
    this.toast?.(this.djOff ? 'DJ switched off. Tap DJ again to bring the party back!' : 'DJ is back on! 🎧', this.djOff ? '#cfd6e6' : '#ff7ae0');
    this.push?.({ djOff: this.djOff });
  },

  updateExtras(dt) {
    this.updateZaps(dt);
    // at night a soft warm light shines on you from just over your head, so you can always see
    // yourself (and the ground round you) in the dark. It is always there (no shader rebuild when
    // night comes), just off by day.
    if (!this.nightLight) {
      this.nightLight = new THREE.PointLight('#ffe6b8', 0, 38, 0);
      this.nightLight.position.set(0, 10, 0);
      this.player.root.add(this.nightLight);
      // and a soft pool of light on the ground round your feet, like a lamp shining down on you
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grd.addColorStop(0, 'rgba(255,240,210,1)'); grd.addColorStop(0.45, 'rgba(255,225,170,0.45)'); grd.addColorStop(1, 'rgba(255,210,140,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
      this.nightPool = new THREE.Mesh(new THREE.CircleGeometry(11, 32), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
      this.nightPool.rotation.x = -Math.PI / 2;
      this.nightPool.renderOrder = 2;
      this.scene.add(this.nightPool);
    }
    const night = this.game.dayNight?.now?.night ?? 0;
    this.nightLight.intensity = 3.2 * night;
    const pg = this.game.physics?.groundAt(this.pos.x, this.pos.z) ?? 0;
    this.nightPool.visible = night > 0.02;
    this.nightPool.position.set(this.pos.x, Math.min(pg, this.pos.y) + 0.12, this.pos.z);
    this.nightPool.material.opacity = 0.42 * night * Math.max(0, 1 - (this.pos.y - pg) / 25); // fading as you jump up
    this.updateCrabs(dt);
    const decorKey = this.pen && `${this.pen.plot?.id ?? this.world?.pens?.pens?.indexOf(this.pen)}|${this.xmas.lights}|${this.xmas.canes}|${this.pen.height}`;
    if (this.pen && (this.xmasPen !== this.pen || this.xmasKey !== decorKey)) {
      if (this.xmasPen && this.xmasPen !== this.pen) this.world.pens.setDecor(this.xmasPen, {});
      this.world.pens.setDecor(this.pen, { lights: this.xmas.lights, canes: this.xmas.canes });
      this.xmasPen = this.pen; this.xmasKey = decorKey;
    }
    // eggs in your base grow faster with an egg speed boost: their ready time comes sooner
    const k = this.eggSpeed();
    if (k > 1) for (const q of this.placed) if (q.box && !q.opened && q.readyAt > Date.now()) q.readyAt -= dt * 1000 * (k - 1);
    // Auto Train: Speed comes in by itself, a step every 0.9 s (not while you run on the treadmill)
    if (this.passes.autotrain && !this.running && this.player.deadT <= 0) {
      this.autoT += dt;
      if (this.autoT >= 0.9) {
        this.autoT -= 0.9;
        const gain = Math.round(DUMBBELLS[this.dumbbell].perRep * this.speedMult());
        this.stats.strength += gain;
        this.questAdd('speed', gain);
        this.push({ strengthPop: { amount: gain, at: performance.now() } });
      }
    }
    // quests that count time and money
    this.questAdd('play', dt / 60);
    this.freeEggT = (this.freeEggT || 0) + dt;
    this.questAdd('earn', (this.stats.income || 0) * dt);
    this.achTick(dt);
    this.extraT = (this.extraT || 0) - dt;
    if (this.extraT <= 0) {
      this.extraT = 0.5;
      // the Opening Eggs panel: every egg growing in your base
      const now = Date.now();
      const eggs = this.placed.filter((q) => q.box && !q.opened).map((q) => ({
        uid: q.uid, name: q.box.name, look: { style: q.box.style, id: q.box.id, color: q.box.color },
        left: Math.max(0, Math.ceil((q.readyAt - now) / 1000 / k)), total: GROW_SECS, opening: !!q.opening,
      }));
      this.push({
        freeEggLeft: Math.max(0, Math.ceil(FREE_GLITCH_EGG.secs - this.freeEggT)),
        eggsGrowing: eggs, treadCool: { ...this.toolCool }, players: this.playerList(), crab: this.crabNow, djVibe: this.djVibe, djOff: this.isDjOff(),
        adminEv: this.adminEv && this.adminEv.until > now ? { ...this.adminEv, left: Math.ceil((this.adminEv.until - now) / 1000) } : null,
        boosts: { luck: Math.ceil(this.potions.luck || 0), eggs: Math.ceil(this.potions.eggs || 0), cash: Math.ceil(this.potions.cash || 0), speed: Math.ceil(this.potions.strength || 0), banned: Math.max(0, Math.ceil((this.bannedUntil - now) / 1000)), iced: Math.max(0, Math.ceil((this.icedUntil - now) / 1000)) },
      });
      if (this.eventDirty) { this.eventDirty = false; this.syncEvent(); }
      if (dayKey() !== this.event.day) this.syncEvent();
    }
  },
};

const CRAB_CYCLE = 240, CRAB_WAIT = 180;

export function installExtras(Cls) {
  for (const [k, f] of Object.entries(methods)) Cls.prototype[k] = f;
}
export { GEAR };
