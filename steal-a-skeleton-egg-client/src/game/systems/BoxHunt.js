// Stealing boxes, as in the reference video:
//  1. Each stage's protector keeps its boxes on its platform. Walk up to one and hold E: it goes up
//     over your head and the protector wakes up, turns red and comes after you.
//  2. If your Speed is enough for the stage you outrun it, as long as you keep running; too slow (or
//     standing still) and it catches you: it strikes, you fly apart, and the box goes back.
//  3. Back in the Safe Zone it is yours (and pays at once): it goes into a slot at the bottom of the
//     screen. In your base tap the slot to take it in your hands, and hold E: it goes down at a random
//     spot in your frame. It grows for GROW_SECS, then hold E by it to hatch it: a phone jumps out
//     (Phones.js: every one different), hops about your frame and earns its $/s.
//  Also here: your base, the treadmill, the shop, the Index, the stalls, gifts and offline cash.

import * as THREE from 'three';
import { ZONES, PLAZA, WORLD, PLOT, inPen, plotToWorld, worldToPlot, formatMoney, RARITY_COLOR, ZONE_BOXES } from '../../shared/gameData.js';
import { buildPet, animatePet, rollPet, RARITY_MULT, ZONE_PETS, PET_BY_NAME } from '../entities/Pets.js';
import { HAMMER_BY_ID, AURA_BY_ID } from './shopData.js';
import { AuraFx } from '../entities/Aura.js';
import { sound } from './Sound.js';
import { Guide, TUTORIAL_DONE } from './Guide.js';
import { PLAYTIME_GIFTS, PASSES, DUMBBELLS, STRENGTH_PACKS, MONEY_PACKS, POTIONS, POTION_MINUTES, CODES, START_SLOTS, slotPrice, HACKER_CRATE, CRATE_PC, LIMITED, SPEED_DOUBLE, TRAILS, TRAIL_BY_ID, FREE_CHEST, SELL_SECONDS } from './shopData.js';
import { Guardian } from '../util/stageKit.js';
import { makeBillboard, makeTextPlane } from '../util/canvasText.js';
import { TREADMILL } from '../entities/Treadmill.js';
import { buildLootBox, BOX_H } from '../entities/BlockStage.js';
import { rollReward, buildReward, crateReward, limitedReward, asPhone } from '../entities/Rewards.js';
import { bigPhone } from '../entities/Phones.js';
import { hackerize } from '../entities/PhoneCatalog.js';
import { installExtras } from './Extras.js';
import { installAchievements } from './Achievements.js';
import { installBatTrap } from './BatTrap.js';
import { skelize, skeletonOf, SkelBrain } from '../entities/Skeletons.js';
import { penSpotOf } from '../entities/PlayerBase.js';
import { GuardianTalk } from './GuardianTalk.js';

// Stealing a box pays at once: STEAL_BONUS seconds of what it earns. What comes out of it earns more
// the rarer it is (REWARD_MULT); boxes from later stages are worth more to begin with (ZONE_BOXES).
const STEAL_BONUS = 25;
const REWARD_MULT = { pc: 1, horse: 2, titan: 4 };
// every kind of box, by its id, with the stage it comes from (for the Index)
export const BOX_KINDS = Object.fromEntries(Object.entries(ZONE_BOXES).flatMap(([z, list]) => list.map((k) => [k.id, { ...k, zone: Number(z) }])));
export const boxIndexReward = (k) => ({ cash: Math.round(k.money * 120), speed: Math.max(1, Math.round(k.money * 2)) });
export const boxZoneReward = (zoneId) => Math.round(25_000 * Math.pow(4, zoneId - 1));

let RING_GEO = null;
let SHELL_GEO = null;
const TRAIL_N = 26; // points along the trail ribbon
const RING_COLS = ['#ffd23a', '#ff5ad8', '#2ae8ff', '#a86aff'];
const BOX_GROW = 13 / BOX_H; // a box put down in your frame grows to 13 tall
export const GROW_SECS = 30; // how long a box put down in your frame takes to grow before it can be opened
import { bakeRagdoll } from '../entities/Ragdoll.js';
export const FRAME_SLOTS = 2; // pets each frame level adds
// Titans: giant ones, standing taller than the stage walls. In your frame they stand
// TITAN_PEN times a normal pet's size.
export const TITAN_PEN = 4.5;
// an egg's size: the titan egg's, or the size it had on the track (kept with what it hatches)
export const eggK = (item, titanK = 1.2) => (item.titan ? titanK : item.reward?.skel?.g || 1);
const penScale = (item) => (item.titan ? TITAN_PEN : Math.min(item.scale, 1.8));
// how tall a pet's model is at scale 1 (for sizing titans and placing labels over heads)
const petHeight = (mesh) => new THREE.Box3().setFromObject(mesh).max.y || 5;
import { glowTexture } from '../util/realistic.js';
import { bloxity } from '../../bloxity/bloxity.js';

const DEFAULT_PEN = 3; // the middle pen of the back row, until the server gives you one

let uidSeq = 1;

export class BoxHunt {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.world = game.world;
    this.player = game.player;
    this.ui = game.ui;
    this.bag = [];     // pets brought to the Safe Zone, waiting to be placed
    this.placed = [];  // pets in your base

    this.chase = null; // { g, zoneId, power, strong, attackT, struck }
    this.returning = [];
    this.talk = new GuardianTalk(this.scene); // the protectors shout after you while they chase you
    this.talk.onSay = (text, g, life, robot) => this.push({ guardSay: { text, at: performance.now(), life, robot } });
    this.dust = [];
    this.hitCool = 0;
    this.stats = { strength: 28, multiplier: 1, cash: 0, income: 0, friendBoost: 0 };
    this.gifts = { start: Date.now(), secs: 0, claimed: [] }; // today's playtime and the gifts taken
    // what you have bought, and the Pet Index
    this.passes = {};          // id -> true
    this.potions = {};         // id -> seconds left
    this.dumbbell = 0;         // level in DUMBBELLS
    this.slotsBought = 0;
    this.codesUsed = new Set();
    this.index = {};           // pet name -> { count, max, min, claimed }
    this.zoneClaimed = {};     // zone id -> true
    this.found = {};           // the Index: box kind id -> { count, claimed }
    this.foundZones = {};      // stage id -> true once its whole row is claimed
    this.speedLevel = 0;       // Double Your Speed: x2 per level
    this.limitedLeft = {};     // limited items: how many are left
    this.trails = new Set();   // trails you own
    this.trail = '';           // the trail you wear
    this.freeChestAt = 0;      // when you last opened the Free Chest
    this.hammers = new Set(['starter']); // hammers you own, and the one in your hand
    this.hammer = 'starter';
    this.auras = new Set();    // auras you own, and the one you wear ('' = none)
    this.aura = '';
    this.auraFx = null;
    this.atShop = {};
    this.tutorial = 0;         // the tutorial's step (see Guide.js); TUTORIAL_DONE once finished
    this.takeFill = 0;         // holding E: 0..1, at 1 it happens (steal, place or open)
    this.touchHold = false;          // which shop stall you are standing at (its popup opened by itself)
    this.uiT = 0;

    // your base: its pen, and its name painted on the ground
    this.baseLabel = makeTextPlane([{ text: 'Your Base', size: 64, fill: '#ffe14a', stroke: 'rgba(0,0,0,0.45)' }], 6);
    this.setPen(DEFAULT_PEN);
    this.guide = new Guide(this);
    try { this.arrowsOff = localStorage.getItem('sapc-arrows-off') === '1'; } catch { this.arrowsOff = false; }
    this.push({ arrowsOff: this.arrowsOff });

    // the pet in your hands while you are in your base
    this.held = null;
    this.carry = null; // the box over your head: { item, mesh, zone, need }
    this.fxRings = []; // rings of magic round a box being opened
    this.jumpFx = [];  // rings on the ground where you jumped
    this.ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.extrasInit(); // the new Shop, the Phone Index, the Event, gear (Extras.js)
    this.achInit();    // lifetime counters and the achievements (Achievements.js)
    this.push({ stats: { ...this.stats } });
    this.syncEvent();
  }

  nextUid() { return uidSeq++; }
  // an egg as it is saved (and as it is sent to the player whose bat took it off your head)...
  packItem(b) { return { uid: b.uid, name: b.pet.name, scale: b.scale, titan: !!b.titan, money: b.money, weight: b.weight, ...(b.box ? { box: b.box, reward: b.reward, opened: !!b.opened, tier: b.tier, readyAt: b.readyAt || 0 } : {}) }; }
  // ...and back again (a new uid: it is a new egg in this game)
  unpackItem(b) {
    if (!b || !PET_BY_NAME[b.name]) return null;
    return { uid: uidSeq++, pet: PET_BY_NAME[b.name], scale: b.scale || 1, titan: !!b.titan, money: Number(b.money) || 0, weight: b.weight || 1, ...(b.box ? { box: b.box, reward: skeletonOf(hackerize(bigPhone(asPhone(b.reward), !!b.titan))), opened: !!b.opened, tier: b.tier, readyAt: b.readyAt || 0 } : {}) };
  }

  // Which frame is yours (the server gives each player a free one). Your pets move there with you.
  setPen(index) {
    const oldPlot = this.pen?.plot;
    if (this.pen && this.penIndex !== index) {
      // the frame we leave goes back to a plain one (a player who owns it shows theirs again)
      this.pen.label.visible = true;
      this.world.pens.setOwner(this.penIndex, null);
      this.world.pens.setLevel(this.penIndex, 1);
      this.world.pens.setTreadmill(this.penIndex, 0);
      // the frame's level is the player's, not the spot's: it moves with them to the new frame
      // (a save loaded on the default frame, then a different frame from the server, kept its upgrade)
      const levels = this.game.levels.pen;
      if (levels[this.penIndex] != null) { levels[index] = levels[this.penIndex]; delete levels[this.penIndex]; }
    }
    this.penIndex = index;
    this.pen = this.world.pens.pens[index];
    const lbl = this.pen.label;
    this.baseLabel.rotation.copy(lbl.rotation);
    this.baseLabel.position.copy(lbl.position);
    lbl.parent.add(this.baseLabel);
    lbl.visible = false;
    this.applyLevels();
    this.showMyPin();
    // everything placed stands on the same spot in the new frame as it did in the old one
    for (const p of this.placed) {
      let s = null;
      if (oldPlot && oldPlot !== this.pen.plot) {
        const l = worldToPlot(oldPlot, p.mesh.position.x, p.mesh.position.z);
        s = plotToWorld(this.pen.plot, l.x, l.z);
      }
      if (!s || !this.inMyPen(s.x, s.z, -6)) s = this.randomPenSpot();
      p.mesh.userData.brain?.reset();
      p.mesh.position.set(s.x, this.penHeight(), s.z); p.target = null;
      if (p.opened) this.faceDoor(p.mesh);
    }
  }

  // A PC stands with its open side (the glass, its fans turning inside) towards the frame's door, so
  // you see inside it as you walk in. (PCs are built facing +z; pen.facing points out of the gate.)
  faceDoor(mesh) { if (mesh && this.pen) mesh.rotation.y = this.pen.facing; }

  // Your location pin over your frame: your profile picture and name.
  showMyPin() {
    this.world.pens.setOwner(this.penIndex, { name: bloxity.displayName?.() || 'You', pfp: bloxity.pfp?.() || '', mine: true });
  }

  // Your frame and treadmill as their levels are: the frame stands higher (with your pets on it).
  penHeight() { return this.world.pens.heightOf(this.penIndex); }
  applyLevels() {
    const pens = this.world.pens;
    pens.setLevel(this.penIndex, this.game.levels.pen[this.penIndex] || 1);
    pens.setTreadmill(this.penIndex, this.dumbbell);
    this.baseLabel.position.copy(this.pen.label.position);
    const h = this.penHeight();
    for (const p of this.placed) p.mesh.position.y = h;
    this.game.refreshBoards?.();
  }

  // ------------------------------------------------------------------ saving

  // Everything to keep: strength, cash, what you bought, the Pet Index, and every pet you own.
  snapshot() {
    const item = (b) => ({ uid: b.uid, name: b.pet.name, scale: b.scale, titan: !!b.titan, money: b.money, weight: b.weight, ...(b.box ? { box: b.box, reward: b.reward, opened: !!b.opened, tier: b.tier, readyAt: b.readyAt || 0 } : {}) });
    const index = {};
    for (const [k, r] of Object.entries(this.index)) index[k] = { ...r, min: Number.isFinite(r.min) ? r.min : r.max };
    return {
      strength: this.stats.strength, cash: this.stats.cash,
      passes: { ...this.passes }, potions: { ...this.potions }, dumbbell: this.dumbbell, slotsBought: this.slotsBought,
      penLevel: this.game.levels.pen[this.penIndex] || 1,
      hammers: [...this.hammers], hammer: this.hammer, auras: [...this.auras], aura: this.aura, tutorial: this.tutorial, tutorialV: 3,
      codesUsed: [...this.codesUsed], index, zoneClaimed: { ...this.zoneClaimed },
      found: JSON.parse(JSON.stringify(this.found)), foundZones: { ...this.foundZones }, speedLevel: this.speedLevel, limitedLeft: { ...this.limitedLeft },
      trails: [...this.trails], trail: this.trail, freeChestAt: this.freeChestAt,
      income: this.stats.income, savedAt: Date.now(),
      gifts: { start: this.gifts.start, secs: this.gifts.secs, claimed: [...this.gifts.claimed] },
      bag: [...this.bag, ...this.safeCarried()].map(item), // (an egg on your head, home safe, is kept too)
      // where each stands, in the world and inside the frame (lx, lz): a different frame next time
      // puts it on the same spot
      placed: this.placed.map((p) => {
        const l = worldToPlot(this.pen.plot, p.mesh.position.x, p.mesh.position.z);
        return { ...item(p), x: p.mesh.position.x, z: p.mesh.position.z, lx: l.x, lz: l.z };
      }),
      ...this.extrasSnapshot(),
      ...this.achSnapshot(),
    };
  }

  // Back where you left off: your progress as it was saved.
  loadProfile(d) {
    if (!d) return;
    for (const p of this.placed) { this.scene.remove(p.mesh); this.scene.remove(p.label); }
    this.placed = [];
    this.stats.strength = d.strength ?? this.stats.strength;
    this.stats.cash = d.cash ?? 0;
    this.passes = { ...(d.passes || {}) };
    this.potions = { ...(d.potions || {}) };
    this.dumbbell = Math.min(DUMBBELLS.length - 1, d.dumbbell || 0); // older saves had more levels
    this.slotsBought = d.slotsBought || 0;
    this.game.levels.pen[this.penIndex] = Math.min(6, d.penLevel || 1);
    this.codesUsed = new Set(d.codesUsed || []);
    this.hammers = new Set(['starter', ...(d.hammers || []).filter((id) => HAMMER_BY_ID[id])]);
    this.hammer = this.hammers.has(d.hammer) ? d.hammer : 'starter';
    this.auras = new Set((d.auras || []).filter((id) => AURA_BY_ID[id]));
    this.aura = this.auras.has(d.aura) ? d.aura : '';
    this.applyGear();
    // the tutorial carries on where it was (players from before it existed, with pets placed, skip it)
    this.tutorial = Number.isFinite(d.tutorial) ? d.tutorial : (d.placed?.length ? TUTORIAL_DONE : 0);
    // the first tutorial ended at step 5; the new one has two more steps (hatch, then steal on your
    // own stage): someone who finished the old one has finished this one too
    if (Number.isFinite(d.tutorial) && !(d.tutorialV >= 2) && d.tutorial >= 5) this.tutorial = TUTORIAL_DONE;
    // v3 put the Lucky Wheel in after the two shops (step 4): a save from v2 past the shops moves on by one
    else if (Number.isFinite(d.tutorial) && d.tutorialV === 2 && d.tutorial >= 4) this.tutorial = Math.min(TUTORIAL_DONE, d.tutorial + 1);
    this.index = {};
    for (const [k, r] of Object.entries(d.index || {})) if (PET_BY_NAME[k]) this.index[k] = { ...r };
    this.zoneClaimed = { ...(d.zoneClaimed || {}) };
    this.found = {};
    for (const [k, r] of Object.entries(d.found || {})) if (BOX_KINDS[k]) this.found[k] = { ...r };
    this.foundZones = { ...(d.foundZones || {}) };
    this.speedLevel = Math.min(SPEED_DOUBLE.length, d.speedLevel || 0);
    this.limitedLeft = { ...(d.limitedLeft || {}) };
    this.trails = new Set((d.trails || []).filter((id) => TRAIL_BY_ID[id]));
    this.trail = this.trails.has(d.trail) ? d.trail : '';
    this.freeChestAt = d.freeChestAt || 0;
    if (d.gifts?.start) this.gifts = { start: d.gifts.start, secs: d.gifts.secs || 0, claimed: [...(d.gifts.claimed || [])] };
    this.resetGiftsIfNewDay();
    // Offline Cash: what your frame earned while you were away (up to 12 hours), to claim
    const away = Math.min(12 * 3600, Math.max(0, (Date.now() - (d.savedAt || Date.now())) / 1000));
    const amount = Math.floor(away * ((d.income || 0) + 10));
    if (away > 60 && amount > 0) this.push({ offline: { amount, away, price: Math.ceil(amount * 2) } });
    const revive = (b) => (PET_BY_NAME[b.name] ? { uid: b.uid || uidSeq++, pet: PET_BY_NAME[b.name], scale: b.scale || 1, titan: !!b.titan, money: b.money || 0, weight: b.weight || 1, ...(b.box ? { box: b.box, reward: skeletonOf(hackerize(bigPhone(asPhone(b.reward), !!b.titan))), opened: !!b.opened, tier: b.tier, readyAt: b.readyAt || 0 } : {}) } : null);
    this.bag = (d.bag || []).map(revive).filter(Boolean);
    for (const b of d.placed || []) {
      const item = revive(b);
      if (!item) continue;
      this.bag.push(item);
      // the same spot inside the frame (whichever frame is ours now); older saves only had x, z
      const local = Number.isFinite(b.lx) && Number.isFinite(b.lz) ? plotToWorld(this.pen.plot, b.lx, b.lz) : null;
      const s = local && this.inMyPen(local.x, local.z, -6) ? local : this.inMyPen(b.x, b.z, -6) ? b : this.randomPenSpot();
      this.place(item, s.x, s.z, true);
    }
    uidSeq = Math.max(uidSeq, ...[...this.bag, ...this.placed].map((b) => b.uid + 1), uidSeq);
    this.applyLevels();
    this.push({ stats: { ...this.stats } });
    this.extrasLoad(d);
    this.achLoad(d);
    this.syncBag();
  }

  push(patch) { this.ui.set(patch); }
  toast(text, color = '#ffffff') { this.ui.set({ toast: { text, color, at: Date.now() } }); }
  get pos() { return this.player.body.pos; }

  // The day is changing: whatever you were doing out on the track stops. A box you carry goes back
  // to its protector, a pet you ride stays where it is, and the chase ends.
  endRun() {
    // an egg already home stays on your head; one still out on the track goes back (any egg already
    // home that was carried with it drops into your slots)
    if (this.carry && [this.carry, ...(this.carry.extra || [])].some((x) => !x.safe)) this.dropCarry();
    this.endChase();
    if (this.running) { this.running = null; this.player.treadmill = null; this.push({ onTread: false }); }
  }

  // ------------------------------------------------------------------ stealing boxes

  // The box on a protector's platform you are standing next to (on the platform), if any.
  nearestBox() {
    const p = this.pos;
    let best = null, bd = Infinity;
    for (const sp of this.world.spawners()) {
      if (!sp.boxes) continue;
      if (Math.abs(p.y - sp.baseY) > 2.5) continue;
      for (const e of sp.hittable()) {
        const d = Math.hypot(e.x - p.x, e.z - p.z) - 3 * e.size;
        if (d < 5 && d < bd) { bd = d; best = { e, sp, zone: sp.zone, need: Math.max(5, sp.zone.strength) }; }
      }
    }
    return best;
  }

  // E filled next to a box: it goes up over your head, your hands go up to hold it, and the protector
  // turns red and comes after you. Faster than the stage's Speed, you outrun it; slower, it catches you.
  liftBox({ e, sp, zone, need }) {
    if (!this.canSteal()) return; // smashed by a Ban Hammer
    sp.take(e);
    const pet = rollPet(zone.id);
    const item = {
      uid: uidSeq++, pet, scale: 1, titan: !!e.titan, money: e.money * RARITY_MULT[pet.rarity], weight: e.weight,
      box: { style: sp.boxes.style, id: e.kind.id, name: e.kind.name, color: e.kind.color },
      // (a stage's first three kinds of egg hatch skeleton animals, its last two skeleton humans)
      reward: skelize(rollReward(zone.id, Math.random, { titan: !!e.titan, luck: this.luckMult(), avoid: this.recentPhones || [] }), zone.id, e.kind.id, e.size, !!e.titan), opened: false,
    };
    // the last few phones rolled: the next eggs lean away from them, so you keep getting new ones
    this.recentPhones = [item.reward.key, ...(this.recentPhones || []).filter((k) => k !== item.reward.key)].slice(0, 3);
    const mesh = sp.boxes.mesh(e.kind);
    mesh.scale.setScalar(0.5 * (e.titan ? 1.3 : e.size || 1));
    if (this.carry) { this.liftSecond({ e, sp, zone }, item, mesh); return; } // Double Carry: on top
    mesh.position.set(0, 6.1, 0);
    this.player.root.add(mesh);
    this.player.avatar.carryUp = true;
    this.carry = { item, mesh, zone, need };
    this.player.ry = Math.atan2(e.x - this.pos.x, e.z - this.pos.z);
    const g = this.world.guardianFor(zone.id, sp); // the protector of the place it was taken from
    const strong = this.stats.strength >= need;
    if (g) {
      this.returning = this.returning.filter((r) => r.g !== g);
      if (!g.hunted) g.home = g.pos.clone();
      g.hunted = true;
      this.chase = { g, zoneId: zone.id, power: need, strong, attackT: 0, struck: false, grace: strong ? 1.5 : 0, talkT: 3 };
      sound.setMusic('chase'); // the chase music, until you are safe or caught
      this.talk.say(g, strong || Math.random() < 0.5 ? 'steal' : 'slow', { force: true }); // "STOP, THIEF!"
    }
    this.toast(strong ? `You stole the ${e.kind.name}! Run back to the Safe Zone!` : `Too slow (⚡ ${formatMoney(need).slice(1)} needed)! Run!`, strong ? '#8cff5a' : '#ff6a5a');
  }

  // Back in the Safe Zone with an egg over your head: it is yours, and it stays on your head. The
  // protector gives up, the steal pays at once, and you carry it to your base and tap to put it down.
  // (Each egg pays once: a second egg grabbed later with Double Carry pays when it gets home.)
  secureCarried() {
    const c = this.carry;
    if (!c) return;
    const fresh = [c, ...(c.extra || [])].filter((x) => !x.safe);
    if (!fresh.length) return;
    for (const x of fresh) { x.safe = true; this.discover(x.item.box.id); }
    if (this.chase) this.talk.say(this.chase.g, 'escape', { force: true }); // it gives up, grumbling
    this.endChase();
    this.questAdd('steal', fresh.length);
    const bonus = Math.round(fresh.reduce((a, x) => a + x.item.money, 0) * STEAL_BONUS * this.cashMult());
    this.stats.cash += bonus;
    this.push({ stats: { ...this.stats }, cashPop: { amount: bonus, at: performance.now() } });
    this.floatText(`+${formatMoney(bonus)}`, this.pos.x, this.pos.y + 9, this.pos.z, '#5ff04a', 3.4);
    this.toast(`${c.item.box.name} is safe! +${formatMoney(bonus)} · Take it to your base and tap to place it 🏠`, '#8cff5a');
    sound.coins?.(6);
    this.game.net?.save?.();
  }

  // the eggs on your head that are already yours (safe home): saved with your bag, so a reload or a
  // lost connection never loses them
  safeCarried() {
    const c = this.carry;
    return c ? [c, ...(c.extra || [])].filter((x) => x.safe).map((x) => x.item) : [];
  }

  // A tap in your frame (or E / the take button) with eggs over your head: they go down in the frame,
  // the first one where you tapped (at: a spot in the frame) or at a random spot, and start growing.
  // More eggs than room: the rest go into the slots at the bottom of the screen.
  placeCarried(at = null) {
    const c = this.carry;
    if (!c) return;
    const room = this.capacity() - this.placed.length;
    if (room <= 0) { this.toast('Your frame is full! Upgrade your Frame.', '#ffd23a'); return; }
    this.secureCarried(); // (pays for any egg not paid for yet)
    const eggs = [c, ...(c.extra || [])];
    this.carry = null;
    this.player.avatar.carryUp = false;
    this.endChase();
    eggs.forEach((x, i) => {
      x.mesh.parent?.remove(x.mesh);
      this.bag.push(x.item);
      if (i < room) { const p = i === 0 && at ? at : this.randomPenSpot(); this.place(x.item, p.x, p.z); }
    });
    if (eggs.length > room) this.toast('Your frame is full! The other egg went to your slots below.', '#ffd23a');
    else this.toast(`${c.item.box.name} placed! When it has grown, hold E by it to hatch it 🥚`, '#8cff5a');
    sound.coins?.(3);
    this.syncBag();
    this.game.net?.save?.();
  }

  // a line of text rising up from (x, y, z) and fading away
  floatText(text, x, y, z, color, size = 3) {
    const pop = makeBillboard([{ text, size: 64, fill: color, stroke: 'rgba(0,0,0,0.85)' }], size);
    pop.position.set(x, y, z);
    this.scene.add(pop);
    this.dust.push({ m: pop, t: 0, life: 2.2, v: new THREE.Vector3(0, 3.5, 0), text: true, own: true });
  }

  // The E button on touch screens (and the HUD's take button): held like the E key.
  setTakeHold(down) { this.touchHold = down; }

  // The guide arrows on or off (the button bottom right), remembered on this device.
  toggleArrows() {
    this.arrowsOff = !this.arrowsOff;
    try { localStorage.setItem('sapc-arrows-off', this.arrowsOff ? '1' : ''); } catch {}
    this.push({ arrowsOff: this.arrowsOff });
    this.toast(this.arrowsOff ? 'Guide arrows off' : 'Guide arrows on', '#ffd23a');
  }

  endChase() {
    sound.growl(false);
    sound.setMusic('main'); // back to the merry music
    if (!this.chase) return;
    this.returning.push({ g: this.chase.g });
    this.chase = null;
  }

  // ------------------------------------------------------------------ the guardian's chase

  driveGuardian(g, dt, time, goal, speed, mode) {
    const p = g.pos;
    const desired = Math.atan2(goal.x - p.x, goal.z - p.z);
    const dh = Math.atan2(Math.sin(desired - g.heading), Math.cos(desired - g.heading));
    g.heading += Math.max(-4 * dt, Math.min(4 * dt, dh));
    g.speed += (speed - g.speed) * Math.min(1, dt * 3);
    p.x += Math.sin(g.heading) * g.speed * dt;
    p.z += Math.cos(g.heading) * g.speed * dt;
    p.x = Math.max(-WORLD.halfX + 8, Math.min(WORLD.halfX - 8, p.x));
    p.z = Math.min(WORLD.lineZ - 6, p.z);                 // it can't come into the Safe Zone
    g.root.position.set(p.x, g.groundY ? g.groundY(p.x, p.z) : 0, p.z);
    g.root.rotation.y = g.heading;
    g.mode = mode;
    g.updateAngry?.(dt, time);
    const target = this.player.root.position;
    if (g instanceof Guardian) {
      g.phase += dt * (g.speed * 0.22 + 0.4);
      g.animate(dt, time, target);
    } else if ('roar' in g) { // the tiger
      g.roar = Math.max(0, g.roar - dt);
      g.animate(dt, time, target);
    } else { // the scorpion
      g.strike = Math.max(0, g.strike - dt);
      g.animate(dt, time);
    }
  }

  // A strike's animation, whatever kind of guardian it is; t counts 0 -> 1.
  setStrike(g, t) {
    if (g instanceof Guardian) g.strike = t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0;
    else if ('roar' in g) g.roar = t > 0 && t < 1 ? 1.5 * (1 - t) : 0;
    else g.strike = t > 0 && t < 1 ? 1.1 * (1 - t) : 0;
  }

  updateChase(dt, time) {
    const c = this.chase;
    if (c && c.stun > 0) {
      // bonked by the bat: it stands there, dazed, for a moment
      c.stun -= dt;
      c.attackT = 0;
      this.setStrike(c.g, 0);
      this.driveGuardian(c.g, dt, time, this.pos, 0, 'chase');
      this.push({ chased: true });
    } else if (c) {
      const g = c.g;
      const base = this.player.walkSpeed * (this.player.speedBoost || 1) * (this.player.runScale || 1); // guardians keep pace with fast runners
      const speed = base * (c.strong ? 0.72 : 1.3) * (this.player.slow ? 0.5 : 1);
      const d = Math.hypot(g.pos.x - this.pos.x, g.pos.z - this.pos.z);
      const reach = 10 + 6 * (g.root.scale.x || 1);
      // (no growling or roaring: the protector shouts at you instead, see GuardianTalk)
      if (c.attackT > 0) {
        c.attackT += dt / 0.9;
        this.setStrike(g, c.attackT);
        if (!c.struck && c.attackT > 0.45) {
          c.struck = true;
          if (d < reach * 1.5) this.caught(g);
        }
        if (c.attackT >= 1) { c.attackT = 0; c.struck = false; this.setStrike(g, 0); }
        this.driveGuardian(g, dt, time, this.pos, speed * 0.3, 'chase');
      } else {
        this.driveGuardian(g, dt, time, this.pos, d < reach * 0.8 ? 0 : speed, 'chase');
        // it lunges whenever it reaches you: too slow and it always does; fast enough and it only does
        // if you stop or dawdle (after a moment's start to get going)
        c.grace = Math.max(0, (c.grace || 0) - dt);
        if (d < reach && c.grace <= 0) { c.attackT = 0.001; c.struck = false; this.talk.say(g, 'lunge', { force: true }); }
        // and it shouts after you every few seconds (closer: it says it nearly has you)
        c.talkT -= dt;
        if (c.talkT <= 0) { c.talkT = 3.2 + Math.random() * 2.4; this.talk.say(g, d < reach * 2.2 ? 'near' : 'chase'); }
      }
      this.kickUpDust(g, dt, Math.min(1, g.speed / 10));
      this.push({ chased: true });
    } else this.push({ chased: false });
    // guardians walking back home after a chase
    this.returning = this.returning.filter((r) => {
      const g = r.g, home = g.home || g.pos;
      this.setStrike(g, 0);
      this.driveGuardian(g, dt, time, home, 14, 'patrol');
      if (Math.hypot(g.pos.x - home.x, g.pos.z - home.z) < 4) { g.hunted = false; g.speed = 0; return false; }
      return true;
    });
  }

  // Dust and bits of stone flung up round a running guardian's feet.
  kickUpDust(g, dt, k) {
    this.dustT = (this.dustT || 0) - dt;
    if (k < 0.2 || this.dustT > 0) return;
    this.dustT = 0.04;
    const size = 4 * (g.root.scale.x || 1);
    for (let i = 0; i < 2; i++) {
      const a = Math.random() * Math.PI * 2, r = size * (0.6 + Math.random() * 0.8);
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: ['#d8c8a8', '#bfae90', '#e8dcc4', '#a89a80'][Math.floor(Math.random() * 4)], transparent: true, opacity: 0.8, depthWrite: false }));
      puff.position.set(g.pos.x + Math.cos(a) * r, 1, g.pos.z + Math.sin(a) * r);
      puff.scale.setScalar(size * 0.8);
      this.scene.add(puff);
      this.dust.push({ m: puff, t: 0, life: 1 + Math.random() * 0.5, v: new THREE.Vector3(Math.cos(a) * 3, 4 + Math.random() * 4, Math.sin(a) * 3), grow: size * 1.6 });
    }
    if (Math.random() < 0.6) { // a stone
      const stone = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshLambertMaterial({ color: Math.random() < 0.5 ? '#8a7a6a' : '#6a5a4a' }));
      const a = Math.random() * Math.PI * 2;
      stone.position.set(g.pos.x + Math.cos(a) * size, 0.5, g.pos.z + Math.sin(a) * size);
      this.scene.add(stone);
      this.dust.push({ m: stone, t: 0, life: 1.1, v: new THREE.Vector3(Math.cos(a) * 8, 14 + Math.random() * 10, Math.sin(a) * 8), stone: true });
    }
  }

  // Smashed by a guardian: you burst into blocks of your colours that fly up and tumble down, and you
  // put yourself back together a moment later.
  shatter() {
    const av = this.player.avatar.root;
    // knocked to pieces: head, arms, legs and body fly off apart, spinning, and lie where they land
    // (none of them shrinks), until you come back together where you fell
    this.ragdoll?.dispose();
    this.ragdoll = bakeRagdoll(av, this.scene, (x, z) => this.game.physics.groundAt(x, z), this.chase?.g?.pos || null);
    av.visible = false;
    this.player.tag && (this.player.tag.visible = false);
    sound.smash();
    this.push({ smashed: Date.now() });
    this.shattered = true; // put back together when the knock-down ends (see update)
  }

  updateDust(dt) {
    this.dust = this.dust.filter((d) => {
      d.t += dt;
      if (d.t > d.life) { this.scene.remove(d.m); if (!d.text || d.own) { d.m.material.map?.dispose?.(); d.m.material.dispose(); } return false; }
      const k = d.t / d.life;
      if (d.stone) {
        d.v.y -= 50 * dt;
        d.m.position.addScaledVector(d.v, dt);
        if (d.m.position.y < 0.4) { d.m.position.y = 0.4; d.v.multiplyScalar(0.4); }
        d.m.rotation.x += dt * 8;
      } else if (d.text) {
        d.m.position.addScaledVector(d.v, dt);
        d.m.material.opacity = 1 - k * k;
      } else {
        d.m.position.addScaledVector(d.v, dt);
        d.v.multiplyScalar(1 - dt * 1.5);
        d.m.scale.setScalar(d.grow * (0.5 + k));
        d.m.material.opacity = 0.8 * (1 - k);
      }
      return true;
    });
  }

  // The guardian got you: you fall, the pet runs off, and you get up again where you fell.
  caught(g) {
    this.talk.say(g, 'caught', { force: true });
    this.lifeAdd('caught', 1);
    this.player.deadT = 3;
    this.shatter();
    if (this.carry) this.dropCarry();
    this.endChase();
    this.toast('You got caught! The box went back…', '#ff6a5a');
  }

  poof(at, s = 1) {
    for (let i = 0; i < 12; i++) {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false }));
      const a = (i / 12) * Math.PI * 2;
      puff.position.set(at.x, 2 * s, at.z);
      this.scene.add(puff);
      this.dust.push({ m: puff, t: 0, life: 0.8, v: new THREE.Vector3(Math.cos(a) * 10, 3 + Math.random() * 6, Math.sin(a) * 10), grow: 4 * s });
    }
  }

  // ------------------------------------------------------------------ your base

  capacity() { return START_SLOTS + this.slotsBought + ((this.game.levels.pen[this.penIndex] || 1) - 1) * FRAME_SLOTS; }
  inMyPen(x, z, margin = 0) { return inPen(this.pen.plot, x, z, margin); }

  // A click in the world: while you hold a pet in your base, it goes down where you clicked (only
  // inside your frame). Returns true if the click was used.
  click(e) {
    // an egg on your head, home safe: tap in your frame to put it down there (where you tapped)
    if (this.carry?.safe && this.player.deadT <= 0) {
      if (!this.inMyPen(this.pos.x, this.pos.z, 2) && this.tool) return this.useTool();   // (a tool in hand: swing it)
      if (!this.inMyPen(this.pos.x, this.pos.z, 2)) { this.toast('Take your egg into your base, then tap to place it!', '#ffd23a'); return true; }
      const hit = this.penPointAt(e);
      this.placeCarried(hit && this.inMyPen(hit.x, hit.z, -4) ? hit : null);
      return true;
    }
    if (!this.held && this.tool) return this.useTool(); // a tool in your hand: use it
    if (!this.held) return false;
    const rect = this.game.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.game.camera);
    const hit = new THREE.Vector3();
    this.ground.constant = -this.penHeight();
    if (!ray.ray.intersectPlane(this.ground, hit)) return true;
    if (!this.inMyPen(hit.x, hit.z, -4)) { this.toast('Place it inside your frame!', '#ffd23a'); return true; }
    this.place(this.held.item, hit.x, hit.z);
    return true;
  }

  // where a tap on the screen meets your frame's floor (or null)
  penPointAt(e) {
    const rect = this.game.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.game.camera);
    const hit = new THREE.Vector3();
    this.ground.constant = -this.penHeight();
    return ray.ray.intersectPlane(this.ground, hit) ? { x: hit.x, z: hit.z } : null;
  }

  // A tap on a slot at the bottom of the screen: in your base, that egg (or phone) comes into your
  // hands; tap it again to put it back. Then hold E and it goes down at a random spot in your frame.
  placeFromBag(uid) {
    const item = this.bag.find((b) => b.uid === uid);
    if (!item) return;
    if (!this.inMyPen(this.pos.x, this.pos.z, 2)) { this.toast('Go into your base first, then tap it!', '#ffd23a'); return; }
    if (this.carry) return;
    const again = this.held?.item === item;
    this.dropHeld();
    this.wantHold = again ? null : uid;
    if (!again) this.holdItem(item);
    this.push({ heldUid: this.wantHold });
  }

  // the item in your hands, small, to put down in the frame
  holdItem(item) {
    const mesh = item.box ? this.placedMesh(item) : buildPet(item.pet);
    mesh.scale.setScalar(item.box ? (item.opened ? 4 / (item.reward?.height || 10) : 0.42) : 0.42);
    mesh.rotation.set(0, 0, 0);
    mesh.position.set(0, 4.6, 1.2);
    this.player.root.add(mesh);
    this.player.avatar.holding = true;
    this.held = { item, mesh };
    sound.coins?.(1);
  }

  // Boxity's menu "Reset Character": back in your own base, on your feet; a run out on the track ends
  goHome() {
    this.endRun();
    const s = this.randomPenSpot(), b = this.player.body;
    b.pos.set(s.x, this.penHeight() + 1, s.z);
    b.vel.set(0, 0, 0);
    this.player.deadT = 0;
    this.player.root.position.copy(b.pos);
  }

  randomPenSpot() { return penSpotOf(this.pen.plot); } // (clear of the steel tower in its corner)

  // A skeleton in your frame: its brain walks it about, or (a human) up the tower and down again.
  skelBrain(q) {
    const near = (b) => this.pos.distanceTo(b.root.position) < 160;
    return new SkelBrain(q.mesh, {
      floor: () => this.penHeight(), tower: () => this.pen?.tower || null, spot: () => this.randomPenSpot(),
      on: (ev, b) => {
        if (!near(b)) return;
        const p = b.root.position, H = b.H;
        if (ev === 'slip') this.floatText('Whoa!', p.x, p.y + H + 2, p.z, '#ffd23a', 3);
        else if (ev === 'top') { this.floatText('TOP OF THE TOWER!', p.x, p.y + H + 3, p.z, '#5ff04a', 4.5); sound.coins?.(5); }
        else if (ev === 'break') { sound.bones?.(Math.min(1.4, 0.7 + H / 40)); this.poof({ x: p.x, z: p.z }, 0.9 + this.penHeight() / 2); }
      },
    });
  }

  place(item, x, z, quiet = false) {
    if (this.placed.length >= this.capacity()) { this.toast('Your frame is full! Upgrade your Frame.', '#ffd23a'); return; }
    this.bag = this.bag.filter((b) => b !== item);
    if (item.box && !item.reward) item.reward = rollReward(1);           // (boxes saved before rewards existed)
    const closed = item.box && !item.opened;
    // a box put down grows for GROW_SECS before it can be opened (one loaded from a save carries on)
    if (closed && item.readyAt == null) item.readyAt = quiet ? 0 : Date.now() + GROW_SECS * 1000;
    const mesh = this.placedMesh(item);
    mesh.position.set(x, this.penHeight(), z);
    this.scene.add(mesh);
    const label = this.placedLabel(item);
    this.scene.add(label);
    // a box put down grows big (a box loaded from a save is big already)
    this.placed.push({ ...item, mesh, label, target: null, wait: Math.random() * 2, still: !!item.box, grow: 1 });
    if (quiet) return;
    this.poof({ x, z }, 0.6);
    if (closed) this.floorBurst(x, this.penHeight(), z);
    this.dropHeld();
    this.syncBag();
    this.wantHold = null;
    this.push({ heldUid: null });
    if (closed) this.questAdd('place', 1);
    if (closed) this.toast(`${item.box.name} placed! It grows for ${Math.round(GROW_SECS / this.eggSpeed())} seconds, then hold E by it to hatch it.`, '#ffd23a');
    else this.toast(`${item.box?.name || item.pet.name} placed! +${formatMoney(item.money)}/s`, '#8cff5a');
  }

  // What stands in your frame for an item: a pet, a closed box (big), or what came out of the box.
  placedMesh(item) {
    if (item.box && item.opened) { const m = buildReward(item.reward); this.faceDoor(m); return m; }
    if (item.box) {
      const m = buildLootBox(item.box.style, { id: item.box.id, color: item.box.color });
      m.userData.back = BOX_H;
      m.scale.setScalar(BOX_GROW * eggK(item));
      m.rotation.y = Math.random() * Math.PI * 2;
      return m;
    }
    const m = buildPet(item.pet);
    m.scale.setScalar(penScale(item));
    return m;
  }

  placedLabel(item) {
    if (item.box && !item.opened) {
      const left = Math.ceil(((item.readyAt || 0) - Date.now()) / 1000);
      return makeBillboard([
        { text: item.box?.name || 'Egg', size: 46, fill: '#ffffff', stroke: 'rgba(0,0,0,0.7)' },
        left > 0 ? { text: `Growing... ${left}s`, size: 40, fill: '#7dff3a', stroke: 'rgba(0,0,0,0.7)' } : { text: 'Hold E to hatch!', size: 40, fill: '#ffd23a', stroke: 'rgba(0,0,0,0.7)' },
      ], 3.6);
    }
    // a phone: its brand and model, what it earns, its price in dollars and its rarity
    if (item.box && item.reward?.kind === 'phone') {
      const r = item.reward;
      const rar = r.rarity || item.tier || 'Common';
      return makeBillboard([
        { text: r.brand || 'Hacker', size: 36, fill: RARITY_COLOR[rar] || '#ffffff', stroke: 'rgba(0,0,0,0.85)' },
        { text: r.model || r.name || 'Hacker', size: 46, fill: '#ffffff', stroke: 'rgba(0,0,0,0.85)' },
        { text: `${formatMoney(item.money)}/s`, size: 54, fill: '#5ff04a', stroke: 'rgba(0,0,0,0.85)' },
        { text: `Price ${formatMoney(this.sellPrice(item))}`, size: 38, fill: '#ffd23a', stroke: 'rgba(0,0,0,0.85)' },
        { text: rar, size: 34, fill: RARITY_COLOR[rar] || '#ff8ad8', stroke: 'rgba(0,0,0,0.7)' },
      ], Math.max(4.2, (r.height || 9) * 0.42));
    }
    // what came out of a box: its name, what it earns (big and green) and its rarity, over its top
    const tier = item.tier || item.pet?.rarity || 'Common';
    return makeBillboard([
      ...(item.box ? [{ text: item.reward?.name || 'Hacker', size: 44, fill: '#ffffff', stroke: 'rgba(0,0,0,0.8)' }] : []),
      { text: `${formatMoney(item.money)}/s`, size: item.box ? 58 : 46, fill: '#5ff04a', stroke: 'rgba(0,0,0,0.8)' },
      { text: tier, size: 40, fill: RARITY_COLOR[tier] || '#ff8ad8', stroke: 'rgba(0,0,0,0.7)' },
    ], item.box ? Math.max(5, (item.reward?.height || 10) * 0.16) : 3.2);
  }

  // The closed box in your frame you are standing by, if any.
  // The Upgrade Frame / Upgrade Treadmill board of your own base you are standing next to, if any.
  nearestBoard() {
    const signs = this.world?.pens?.signs;
    if (!signs || this.penIndex == null) return null;
    const p = this.pos;
    let best = null, bd = 9; // within 9 units of the board
    for (const s of signs) {
      if (s.userData.upgrade?.pen !== this.penIndex) continue;
      const d = Math.hypot(s.position.x - p.x, s.position.z - p.z);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  nearestClosedBox() {
    const p = this.pos;
    let best = null, bd = Infinity;
    for (const q of this.placed) {
      if (!q.box || q.opened || q.opening || q.readyAt > Date.now()) continue; // still growing
      const d = Math.hypot(q.mesh.position.x - p.x, q.mesh.position.z - p.z) - 3 * q.mesh.scale.x;
      if (d < 6 && d < bd) { bd = d; best = q; }
    }
    return best;
  }

  // E filled by a closed box: it shakes harder and harder with rings of magic spinning round it, then
  // bursts in a flash of sparkles and what was inside stands there, growing to its full size.
  openBox(q) {
    q.opening = { t: 0, ring: 0 };
    sound.hit?.();
  }

  updateOpening(q, dt) {
    const o = q.opening;
    if (!o) return;
    const SHAKE = this.passes.unbox ? 0.75 : 1.5;
    o.t += dt;
    const at = q.mesh.position;
    if (!q.revealed) {
      const k = Math.min(1, o.t / SHAKE);
      q.mesh.rotation.z = Math.sin(o.t * 40) * 0.08 * k;
      q.mesh.rotation.x = Math.cos(o.t * 33) * 0.06 * k;
      q.mesh.scale.setScalar(BOX_GROW * eggK(q) * (1 + k * 0.12 + Math.sin(o.t * 25) * 0.03 * k));
      o.ring -= dt;
      if (o.ring <= 0) { o.ring = 0.18; this.magicRing(at, 4 + k * 8, k); }
      if (o.t >= SHAKE) {
        // the burst
        q.revealed = true;
        this.eggShells(q.mesh, at);
        this.scene.remove(q.mesh);
        this.magicBurst(at);
        sound.smash();
        q.opened = true;
        // rarer things earn more (a phone from the Shop earns the $/s it was sold with)
        q.money = q.reward.money ? q.reward.money : Math.round(q.money * (q.reward.mult || REWARD_MULT[q.reward.kind] || 1));
        this.dexAdd(q.reward);
        this.questAdd('open', 1);
        this.hatched = (this.hatched || 0) + 1; // (the guide's "hatch your egg" step watches this)
        if (q.reward.rarity) q.tier = q.reward.rarity;
        const mesh = buildReward(q.reward);
        mesh.position.copy(at);
        o.baseY = at.y;
        this.faceDoor(mesh); // it comes out facing the door
        mesh.scale.setScalar(0.01);
        this.scene.add(mesh);
        q.mesh = mesh;
        this.scene.remove(q.label);
        q.label = this.placedLabel(q);
        this.scene.add(q.label);
        o.t = 0;
        this.toast(`It's a ${q.reward.name}${q.reward.rarity ? ` (${q.reward.rarity})` : ''}! +${formatMoney(q.money)}/s${q.reward.skel?.t === 'h' ? ' Watch it climb the steel tower!' : ''}`, '#8cff5a');
        // its value rises over it as it comes out
        this.floatText(`+${formatMoney(q.money)}/s`, at.x, at.y + q.reward.height + 7, at.z, '#5ff04a', Math.max(4, q.reward.height * 0.14));
        this.syncBag();
        this.game.net?.save?.();
      }
    } else {
      const k = Math.min(1, o.t / 0.8);
      const back = 1 + Math.sin(k * Math.PI) * 0.25;            // a little overshoot as it springs up
      q.mesh.scale.setScalar(Math.max(0.01, k * back));
      if ((q.mesh.userData.phone || q.mesh.userData.skel) && o.baseY != null) { // it leaps out of its shell, spinning
        q.mesh.position.y = o.baseY + Math.sin(k * Math.PI) * (4 + q.reward.height * 0.6);
        q.mesh.rotation.y = (this.pen?.facing || 0) + (1 - k) * Math.PI * 2;
        q.mesh.userData.hop?.(k);
      }
      if (k >= 1) {
        q.mesh.scale.setScalar(1);
        if (o.baseY != null) q.mesh.position.y = o.baseY;
        q.mesh.userData.hop?.(1);
        q.opening = null;
        if (q.mesh.userData.phone || q.mesh.userData.skel) { this.poof(q.mesh.position, 0.8); q.hop = { state: 'wait', t: 0.6 }; }
      }
    }
  }

  // Rings of magic light rising up round a box in your frame from underneath it, one after another,
  // fading as they go. They belong to the box's mesh, so they go with it when it opens or is sold.
  boxRings(q, time) {
    if (!q.rings) {
      // (placed boxes: their rings spread on the floor round them)
      RING_GEO ??= new THREE.TorusGeometry(1, 0.07, 6, 40);
      q.rings = RING_COLS.map((c) => {
        const m = new THREE.Mesh(RING_GEO, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        m.rotation.x = Math.PI / 2;
        m.renderOrder = 4;
        q.mesh.add(m);
        return m;
      });
    }
    if (this.game.quality?.isCalm) return; // they keep still while the game must stay light
    // ripples across the floor: each ring starts at the box's foot and spreads out over the floor,
    // fading as it goes, one after another (faster while it is still growing). They are the box's
    // children, so their size is set against the box's own scale to stay the same on the floor.
    const n = q.rings.length, s = q.mesh.scale.x || 1;
    const growing = q.readyAt > Date.now();
    const R0 = 5.5, R1 = growing ? 16 : 13;
    q.rings.forEach((m, i) => {
      const k = (time * (growing ? 0.7 : 0.45) + i / n + (q.uid % 7) * 0.13) % 1;
      m.position.y = 0.12 / s;
      m.scale.setScalar((R0 + (R1 - R0) * k) / s);
      m.material.opacity = Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - k) * 0.95;
    });
  }

  // a ring of magic light round the box, rising and widening as it fades
  magicRing(at, r, k) {
    const cols = ['#ffd23a', '#ff8ad8', '#5ae8ff', '#c89aff', '#ffffff'];
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 48), new THREE.MeshBasicMaterial({ color: cols[Math.floor(Math.random() * cols.length)], transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.set(Math.PI / 2 + (Math.random() - 0.5) * 0.6, 0, Math.random() * Math.PI);
    m.position.set(at.x, at.y + 2 + Math.random() * 8, at.z);
    this.scene.add(m);
    this.fxRings.push({ m, t: 0, life: 0.9, r, spin: (Math.random() - 0.5) * 6 });
  }

  // the burst: a flash, rings flung out, and magic dust rising in a spiral
  magicBurst(at) {
    for (let k = 0; k < 8; k++) this.magicRing(at, 10 + k * 3, 1);
    const cols = ['#ffd23a', '#ff8ad8', '#5ae8ff', '#ffffff', '#c89aff'];
    for (let i = 0; i < 46; i++) {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: cols[i % cols.length], transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
      const a = (i / 46) * Math.PI * 2, sp = 6 + Math.random() * 14;
      puff.position.set(at.x, at.y + 3 + Math.random() * 6, at.z);
      this.scene.add(puff);
      this.dust.push({ m: puff, t: 0, life: 1.4 + Math.random() * 0.6, v: new THREE.Vector3(Math.cos(a) * sp, 8 + Math.random() * 16, Math.sin(a) * sp), grow: 1.6 + Math.random() * 1.4 });
    }
    this.poof(at, 2);
  }

  // The egg cracks apart: little cubes of its shell, in its own colours, fly out, tumble, bounce on
  // the floor and shrink away.
  eggShells(egg, at) {
    const cols = [];
    egg.traverse((o) => {
      const c = o.isMesh && o.geometry.attributes.color;
      if (!c) return;
      for (let i = 0; i < 40; i++) { const j = Math.floor(Math.random() * c.count); cols.push(new THREE.Color(c.getX(j), c.getY(j), c.getZ(j))); }
    });
    if (!cols.length) cols.push(new THREE.Color('#f4efe2'));
    this.shells ??= [];
    const s = egg.scale.x || 1, floor = this.penHeight();
    SHELL_GEO ??= new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 34; i++) {
      const m = new THREE.Mesh(SHELL_GEO, new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.5 }));
      const size = (0.12 + Math.random() * 0.14) * s;
      m.scale.setScalar(size);
      const a = Math.random() * Math.PI * 2, up = Math.random();
      m.position.set(at.x + Math.cos(a) * 1.2 * s, at.y + (0.6 + up * 3.2) * s, at.z + Math.sin(a) * 1.2 * s);
      m.castShadow = true;
      this.scene.add(m);
      const sp = (8 + Math.random() * 14);
      this.shells.push({ m, size, floor: floor + size / 2, life: 1.8 + Math.random() * 0.8, t: 0,
        v: new THREE.Vector3(Math.cos(a) * sp, 10 + Math.random() * 16, Math.sin(a) * sp), spin: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10) });
    }
  }

  updateShells(dt) {
    if (!this.shells?.length) return;
    this.shells = this.shells.filter((f) => {
      f.t += dt;
      if (f.t >= f.life) { this.scene.remove(f.m); f.m.material.dispose(); return false; }
      f.v.y -= 55 * dt;
      f.m.position.addScaledVector(f.v, dt);
      if (f.m.position.y < f.floor) { f.m.position.y = f.floor; f.v.y = Math.abs(f.v.y) * 0.35; f.v.x *= 0.6; f.v.z *= 0.6; f.spin.multiplyScalar(0.6); }
      f.m.rotation.x += f.spin.x * dt; f.m.rotation.y += f.spin.y * dt; f.m.rotation.z += f.spin.z * dt;
      const fade = Math.min(1, (f.life - f.t) / 0.4);
      f.m.scale.setScalar(f.size * fade);
      return true;
    });
  }

  // A phone in your frame hops about: it waits a moment (breathing, now and then waving), picks a spot
  // and bounds there in hops, turning to face where it is going, squashing as it lands.
  hopPhone(q, dt) {
    const m = q.mesh, floor = this.penHeight();
    const h = q.hop ??= { state: 'wait', t: Math.random() * 2 };
    const H = q.reward.height || 6;
    if (h.state === 'wait') {
      h.t -= dt;
      m.position.y = floor;
      if (h.land > 0) {                                     // the squash of the landing, springing back
        h.land = Math.max(0, h.land - dt);
        const sq = Math.sin((h.land / 0.18) * Math.PI) * 0.18;
        m.scale.set(1 + sq, 1 - sq, 1 + sq);
      } else m.scale.setScalar(1);
      if (h.t <= 0) {
        if (!q.target) q.target = this.randomPenSpot();
        const dx = q.target.x - m.position.x, dz = q.target.z - m.position.z, d = Math.hypot(dx, dz);
        if (d < 1) { q.target = null; h.t = 1.2 + Math.random() * 3; return; }
        const step = Math.min(d, 3 + Math.min(H, 30) * 0.35);
        h.state = 'hop'; h.t = 0; h.dur = 0.42 + H * 0.012;
        h.from = { x: m.position.x, z: m.position.z };
        h.to = { x: m.position.x + (dx / d) * step, z: m.position.z + (dz / d) * step };
        h.face = Math.atan2(dx, dz);
        h.peak = 1.4 + Math.min(H, 30) * 0.15;
      }
      return;
    }
    // in the air
    h.t += dt;
    const k = Math.min(1, h.t / h.dur);
    m.position.x = h.from.x + (h.to.x - h.from.x) * k;
    m.position.z = h.from.z + (h.to.z - h.from.z) * k;
    m.position.y = floor + Math.sin(k * Math.PI) * h.peak;
    const turn = Math.atan2(Math.sin(h.face - m.rotation.y), Math.cos(h.face - m.rotation.y));
    m.rotation.y += turn * Math.min(1, dt * 10);
    const st = 1 + Math.sin(k * Math.PI) * 0.08;             // stretched tall in the air
    m.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
    m.userData.hop?.(k);
    if (k >= 1) {
      m.userData.hop?.(1);
      h.state = 'wait';
      h.land = 0.18;
      const left = q.target ? Math.hypot(q.target.x - m.position.x, q.target.z - m.position.z) : 0;
      h.t = left < 1 ? 1.5 + Math.random() * 3.5 : 0.08 + Math.random() * 0.15;
      if (left < 1) q.target = null;
    }
  }

  updateFx(dt) {
    this.updateShells(dt);
    this.fxRings = this.fxRings.filter((f) => {
      f.t += dt;
      const k = f.t / f.life;
      if (k >= 1) { this.scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); return false; }
      f.m.scale.setScalar(f.r * (0.5 + k));
      f.m.position.y += dt * 4;
      f.m.rotation.z += dt * f.spin;
      f.m.material.opacity = 0.9 * (1 - k);
      return true;
    });
  }

  syncBag() {
    const card = (b) => ({
      uid: b.uid, titan: !!b.titan, icon: b.pet.icon, name: b.box ? (b.opened ? b.reward.name : b.box.name) : b.pet.name, kg: Math.round(b.weight),
      rarity: b.tier || b.pet.rarity, money: b.money,
      isBox: !!b.box, opened: !!b.opened, sell: b.box ? this.sellPrice(b) : 0, // (for the Sell stall)
      // a 3D picture: what came out of the box, or the box itself
      look: b.box ? (b.opened ? { reward: b.reward } : { style: b.box.style, id: b.box.id, color: b.box.color }) : null,
    });
    this.push({ bag: this.bag.map(card), placedPets: this.placed.map(card) });
    this.syncShop();
  }

  // ------------------------------------------------------------------ the shop, the Pet Index, the Pets panel

  syncShop() {
    const potions = {};
    for (const [k, v] of Object.entries(this.potions)) if (v > 0) potions[k] = Math.ceil(v);
    const unclaimed = Object.values(this.index).filter((r) => !r.claimed).length;
    this.push({
      econ: {
        passes: { ...this.passes }, potions, dumbbell: this.dumbbell, codesUsed: [...this.codesUsed],
        hammers: [...this.hammers], hammer: this.hammer, auras: [...this.auras], aura: this.aura,
        slots: this.capacity(), slotPrice: slotPrice(this.slotsBought),
        index: JSON.parse(JSON.stringify(this.index)), zoneClaimed: { ...this.zoneClaimed },
        unclaimed: Object.values(this.found).filter((r) => !r.claimed).length,
        ...this.extrasEcon(),
        found: JSON.parse(JSON.stringify(this.found)), foundZones: { ...this.foundZones }, speedLevel: this.speedLevel, limitedLeft: { ...this.limitedLeft },
        trails: [...this.trails], trail: this.trail, freeChestAt: this.freeChestAt,
      },
    });
  }

  // ------------------------------------------------------------------ the Hammer Shop and the Aura Shop

  auraMult() { return AURA_BY_ID[this.aura]?.mult || 1; }
  // everything that multiplies the dollars you earn: x2 Money, VIP and the Cash potion
  // the knobs: Boxity events (Double Cash / Double Speed weekends)
  cashMult() { return (this.passes.cash ? 2 : 1) * (this.passes.vip ? 1.5 : 1) * (this.potions.cash > 0 ? 2 : 1) * (this.game.knobs?.coinsMultiplier || 1) * this.evMult("cash"); }
  // and the Speed a treadmill step gives: Double Your Speed, the x2 Speed boost, the Mega Treadmill,
  // the aura and the trail
  speedMult() { return (this.game.knobs?.speedMultiplier || 1) * Math.pow(2, this.speedLevel || 0) * (this.potions.strength > 0 ? 2 : 1) * this.gearSpeedMult() * this.auraMult() * this.trailMult() * this.evMult("speed"); }
  // the trail you wear: its Speed mult (the Christmas Trail: x1.6, or your best other trail +10%)
  trailMult() {
    const t = TRAIL_BY_ID[this.trail];
    if (!t) return 1;
    if (!t.xmas) return t.mult;
    let best = 1;
    for (const id of this.trails) if (!TRAIL_BY_ID[id]?.xmas) best = Math.max(best, TRAIL_BY_ID[id]?.mult || 1);
    return Math.max(t.mult, +(best * 1.1).toFixed(2));
  }

  buyHammer(id) {
    const h = HAMMER_BY_ID[id];
    if (!h || this.hammers.has(id) || !this.pay(h.price)) return;
    this.hammers.add(id);
    this.toast(`${h.name} bought! ${formatMoney(h.damage).slice(1)} Damage`, '#8cff5a');
    this.equipHammer(id);
  }

  equipHammer(id) {
    if (!this.hammers.has(id)) return;
    this.hammer = id;
    this.applyGear();
    this.push({ stats: { ...this.stats } });
    this.syncShop();
    this.game.net?.save?.();
  }

  buyAura(id) {
    const a = AURA_BY_ID[id];
    if (!a || this.auras.has(id) || !this.pay(a.price)) return;
    this.auras.add(id);
    this.toast(`${a.name} bought! x${a.mult} Strength`, '#8cff5a');
    this.equipAura(id);
  }

  equipAura(id) {
    if (!this.auras.has(id)) return;
    this.aura = id;
    this.applyGear();
    this.push({ stats: { ...this.stats } });
    this.syncShop();
    this.game.net?.save?.();
  }

  // the aura round you, as equipped (no hammer in the hand: players carry nothing)
  applyGear() {
    this.player.avatar.setTool(null);
    if (this.auraFx) { this.auraFx.dispose(); this.auraFx = null; }
    const a = AURA_BY_ID[this.aura];
    if (a) { this.auraFx = new AuraFx(a.colors); this.player.root.add(this.auraFx.root); }
    this.stats.multiplier = this.auraMult();
  }

  // Walk up to a shop stall in the Starting Place and its popup opens; walk away and it closes.
  updateShops() {
    const p = this.pos;
    // walk up to a stall and its window opens (walk away and it closes); the fuse machine opens the
    // shop at its featured deals
    for (const [kind, at, ahead] of [['gems', PLAZA.hammerShop, 27], ['trails', PLAZA.auraShop, 23], ['sell', PLAZA.sellStall, 27], ['freechest', PLAZA.freeGift, 12], ['crate', PLAZA.fuse, 14], ['wheel', PLAZA.wheel, 12]]) {
      const inside = this.player.deadT <= 0 && Math.hypot(p.x - at.x, p.z - (at.z + ahead)) < 10;
      if (inside === !!this.atShop[kind]) continue;
      this.atShop[kind] = inside;
      const open = this.ui.get().popup;
      // the Christmas stall ('gems') opens the Christmas Shop; the fuse machine opens the Shop
      const popup = kind === 'crate' ? 'shop' : kind === 'gems' ? 'xmas' : kind;
      if (inside && !open) this.push({ popup, shopSection: popup === 'shop' ? 'featured' : null });
      else if (!inside && open === popup) this.push({ popup: null });
    }
  }

  pay(cash, strength = 0) {
    if (this.stats.cash < cash) { this.toast('Not enough cash!', '#ff6a5a'); return false; }
    if (this.stats.strength < strength) { this.toast('Not enough Speed!', '#ff6a5a'); return false; }
    this.stats.cash -= cash;
    this.stats.strength -= strength;
    return true;
  }

  buy(kind, id) {
    if (kind === 'pass') {
      const p = PASSES.find((x) => x.id === id);
      if (!p || this.passes[id]) return;
      if (!this.pay(p.price)) return;
      this.passes[id] = true;
      this.toast(`${p.title} unlocked!`, '#8cff5a');
    } else if (kind === 'dumbbell') {
      const next = DUMBBELLS[this.dumbbell + 1];
      if (!next || !this.pay(next.price)) return;
      this.dumbbell += 1;
      this.applyLevels();
      sound.coins();
      this.toast(`${next.name} Treadmill! +${formatMoney(next.perRep).slice(1)} Speed per step`, '#8cff5a');
      const sp = this.pen?.spot;
      if (sp) this.poof({ x: sp.x, y: 2, z: sp.z }, 2.4);
    } else if (kind === 'strength') {
      const p = STRENGTH_PACKS.find((x) => x.id === id);
      if (!p || !this.pay(p.price)) return;
      this.stats.strength += p.amount;
      this.toast(`+${formatMoney(p.amount).slice(1)} Strength!`, '#8cff5a');
    } else if (kind === 'money') {
      const p = MONEY_PACKS.find((x) => x.id === id);
      if (!p || !this.pay(0, p.strength)) return;
      this.stats.cash += p.amount;
      this.toast(`+${formatMoney(p.amount)}!`, '#8cff5a');
    } else if (kind === 'potion') {
      const p = POTIONS.find((x) => x.id === id);
      if (!p || !this.pay(p.price)) return;
      this.potions[id] = (this.potions[id] > 0 ? this.potions[id] : 0) + POTION_MINUTES * 60;
      this.toast(`x${p.mult} ${p.label} for ${POTION_MINUTES} minutes!`, '#8cff5a');
    } else if (kind === 'crate') {
      // a Hacker Crate deal: n PCs, each by its chance, straight into your bag
      const deal = HACKER_CRATE.deals.find((x) => x.n === id);
      if (!deal || !this.pay(deal.price)) return;
      const won = [];
      for (let i = 0; i < deal.n; i++) {
        let r = Math.random() * 100, pc = HACKER_CRATE.pcs[0];
        for (const x of HACKER_CRATE.pcs) { if (r < x.chance) { pc = x; break; } r -= x.chance; }
        won.push(pc.id);
        this.bag.push(this.shopItem(pc, crateReward(pc)));
      }
      sound.coins(10);
      this.push({ crateWin: { ids: won, at: Date.now() } });
      this.toast(`You opened ${deal.n} Hacker Crate${deal.n > 1 ? 's' : ''}! Place your Hackers from the hotbar.`, '#8cff5a');
      this.syncBag();
    } else if (kind === 'limited') {
      const it = LIMITED.find((x) => x.id === id);
      if (!it) return;
      const left = this.limitedLeft[id] ?? it.stock;
      if (left <= 0) { this.toast('Sold out!', '#ff6a5a'); return; }
      if (!this.pay(it.price)) return;
      this.limitedLeft[id] = left - 1;
      this.bag.push(this.shopItem(it, limitedReward(it)));
      sound.coins(10);
      this.push({ crateWin: { ids: [id], at: Date.now() } });
      this.toast(`You got the ${it.name}! Place it from the hotbar.`, '#8cff5a');
      this.syncBag();
    } else if (kind === 'double') {
      const price = SPEED_DOUBLE[this.speedLevel];
      if (price == null || !this.pay(price)) return;
      this.speedLevel += 1;
      sound.coins();
      this.toast(`Speed x${Math.pow(2, this.speedLevel)}! The treadmill gives you more Speed.`, '#8cff5a');
    } else if (kind === 'slot') {
      if (!this.pay(slotPrice(this.slotsBought))) return;
      this.slotsBought += 1;
      this.toast(`Your frame now holds ${this.capacity()} Hackers!`, '#8cff5a');
    }
    if (['pass', 'strength', 'money', 'potion', 'slot'].includes(kind)) sound.coins(8); // (the others ring their own)
    this.questAdd('buy', 1);
    this.push({ stats: { ...this.stats } });
    this.syncShop();
  }

  // ------------------------------------------------------------------ the E over a box

  // Over the box you can steal (or open), an E key in a round badge; while you hold E a ring fills
  // round it. Redrawn only when the fill changes by a step, so it costs nothing while it waits.
  updateKeyBubble(act) {
    let at = null;
    if (act?.kind === 'lift') at = { x: act.box.e.x, y: act.box.sp.baseY + BOX_H * (act.box.e.titan ? 1.3 : 1) + 3.2, z: act.box.e.z };
    else if (act?.kind === 'open') { const m = act.q.mesh; at = { x: m.position.x, y: m.position.y + BOX_H * m.scale.x + 3, z: m.position.z }; }
    if (!at) { if (this.keyBubble) this.keyBubble.visible = false; return; }
    if (!this.keyBubble) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.keyBubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
      this.keyBubble.scale.setScalar(3.6);
      this.keyBubble.renderOrder = 20;
      this.keyBubble.userData = { c, tex, step: -1 };
      this.scene.add(this.keyBubble);
    }
    const b = this.keyBubble, u = b.userData;
    b.visible = true;
    b.position.set(at.x, at.y + Math.sin(performance.now() / 260) * 0.25, at.z);
    const step = Math.round(this.takeFill * 40);
    if (step === u.step) return;
    u.step = step;
    const g = u.c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(16,14,22,0.82)';
    g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.fill();
    g.lineWidth = 10; g.strokeStyle = 'rgba(255,255,255,0.25)';
    g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.stroke();
    if (step > 0) {
      g.strokeStyle = '#7dff3a'; g.lineCap = 'round';
      g.beginPath(); g.arc(64, 64, 52, -Math.PI / 2, -Math.PI / 2 + (step / 40) * Math.PI * 2); g.stroke();
    }
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(34, 34, 60, 60, 12); g.fill();
    g.fillStyle = '#c8ccd8'; g.fillRect(34, 84, 60, 10);
    g.font = '900 46px Fredoka, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#16131f'; g.fillText('E', 64, 62);
    u.tex.needsUpdate = true;
  }

  // ------------------------------------------------------------------ the Trails stall

  buyTrail(id) {
    const t = TRAIL_BY_ID[id];
    if (!t) return;
    if (this.trails.has(id)) { this.equipTrail(id); return; }
    if (t.xmas) return; // (sold for presents in the Christmas Shop)
    if (!this.pay(t.price)) return;
    this.trails.add(id);
    sound.coins();
    this.equipTrail(id);
  }

  equipTrail(id) {
    if (!this.trails.has(id)) return;
    this.trail = this.trail === id ? '' : id;
    const t = TRAIL_BY_ID[this.trail];
    this.toast(t ? `${t.name} on! x${this.trailMult()} Speed Gain` : 'Trail off', '#8cff5a');
    this.push({ stats: { ...this.stats } });
    this.syncShop();
  }

  // your trail: glowing puffs left behind you as you run
  // Jumping: rings of magic burst out across the ground where you left it, widening as they fade.
  jumpRings(dt) {
    const b = this.player.body;
    const took = this.wasGrounded && !b.grounded && b.vel.y > 10;
    this.wasGrounded = b.grounded;
    if (took && this.player.deadT <= 0) {
      const g = this.game.physics?.groundAt(b.pos.x, b.pos.z) || 0;
      const cols = ['#ffd23a', '#ff5ad8', '#2ae8ff'];
      cols.forEach((c, i) => {
        const m = new THREE.Mesh(RING_GEO ??= new THREE.TorusGeometry(1, 0.07, 6, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        m.rotation.x = Math.PI / 2;
        m.position.set(b.pos.x, g + 0.15, b.pos.z);
        m.scale.setScalar(0.5);
        this.scene.add(m);
        this.jumpFx.push({ m, t: -i * 0.08 });
      });
    }
    this.jumpFx = (this.jumpFx || []).filter((f) => {
      f.t += dt;
      if (f.t < 0) { f.m.visible = false; return true; }
      f.m.visible = true;
      const k = f.t / (f.life || 0.7);
      if (k >= 1) { this.scene.remove(f.m); f.m.material.dispose(); return false; }
      f.m.scale.setScalar((1 + k * 5) * (f.size || 1));
      f.m.material.opacity = 0.95 * (1 - k);
      return true;
    });
  }

  // A burst of magic rings across the floor where a box goes down, wide and quick.
  floorBurst(x, y, z) {
    ['#ffd23a', '#ff5ad8', '#2ae8ff', '#a86aff'].forEach((c, i) => {
      const m = new THREE.Mesh(RING_GEO ??= new THREE.TorusGeometry(1, 0.07, 6, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      m.rotation.x = Math.PI / 2;
      m.position.set(x, y + 0.15, z);
      m.visible = false;
      this.scene.add(m);
      this.jumpFx.push({ m, t: -i * 0.12, size: 4, life: 1.1 });
    });
  }

  // Your trail: a glowing ribbon streaming out behind you (thick at your back, thinning to nothing at
  // its end) with sparkles in it. (Your body keeps its own colours.)
  updateTrail(dt) {
    const t = TRAIL_BY_ID[this.trail];
    const p = this.pos;
    // the ribbon: TRAIL_N points along the way you came, two edges at each (one up, one down)
    if (!this.ribbon) {
      const N = TRAIL_N, pos = new Float32Array(N * 2 * 3), alpha = new Float32Array(N * 2), idx = [];
      for (let i = 0; i < N - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
      geo.setIndex(idx);
      const mat = new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color() } },
        vertexShader: 'attribute float aAlpha; varying float vA; void main() { vA = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 uColor; varying float vA; void main() { gl_FragColor = vec4(mix(uColor, vec3(1.0), vA * 0.35), vA); }',
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      });
      this.ribbon = new THREE.Mesh(geo, mat);
      this.ribbon.frustumCulled = false;
      this.ribbon.renderOrder = 6;
      this.scene.add(this.ribbon);
      this.ribbonPts = [];
    }
    this.ribbon.visible = !!t;
    if (!t) { this.ribbonPts.length = 0; return; }
    this.ribbon.material.uniforms.uColor.value.set(t.color);
    // a new point every little way you move (the newest first); old points fade out over time
    const pts = this.ribbonPts, head = pts[0];
    const y = p.y + 1.2;  // at the waist
    if (!head || Math.hypot(head.x - p.x, head.y - y, head.z - p.z) > 0.6) pts.unshift({ x: p.x, y, z: p.z, age: 0 });
    else { head.x = p.x; head.y = y; head.z = p.z; head.age = 0; }
    for (const q of pts) q.age += dt;
    while (pts.length > TRAIL_N || (pts.length && pts[pts.length - 1].age > 0.9)) pts.pop();
    const P = this.ribbon.geometry.attributes.position, A = this.ribbon.geometry.attributes.aAlpha;
    for (let i = 0; i < TRAIL_N; i++) {
      const q = pts[Math.min(i, pts.length - 1)];
      const k = i / (TRAIL_N - 1);
      // lying flat and wide: its two edges out to either side of the way you went
      const w = q ? 2.6 * (1 - k * 0.85) * Math.max(0, 1 - q.age / 0.9) : 0;
      const n = pts[Math.min(i + 1, pts.length - 1)] || q, m = pts[Math.max(i - 1, 0)] || q;
      let dx = q && n && m ? m.x - n.x : 1, dz = q && n && m ? m.z - n.z : 0;
      const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
      const sx = -dz * w, sz = dx * w;
      P.setXYZ(i * 2, q ? q.x + sx : p.x, q ? q.y : y, q ? q.z + sz : p.z);
      P.setXYZ(i * 2 + 1, q ? q.x - sx : p.x, q ? q.y : y, q ? q.z - sz : p.z);
      const a = i < pts.length ? (1 - k) * 0.85 * Math.max(0, 1 - q.age / 0.9) : 0;
      A.setX(i * 2, a); A.setX(i * 2 + 1, a);
    }
    P.needsUpdate = true; A.needsUpdate = true;
    // sparkles in it while you run
    const v = this.player.body.vel;
    if (Math.hypot(v.x, v.z) < 4 || this.game.quality?.isCalm) return;
    this.trailT = (this.trailT || 0) - dt;
    if (this.trailT > 0) return;
    this.trailT = 0.08;
    const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: t.color, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    puff.position.set(p.x + (Math.random() - 0.5), p.y + 1.5 + Math.random() * 2.5, p.z + (Math.random() - 0.5));
    this.scene.add(puff);
    this.dust.push({ m: puff, t: 0, life: 0.7, v: new THREE.Vector3(0, 0.8, 0), grow: 1.2 });
  }

  // ------------------------------------------------------------------ the Sell stall

  // What a PC (opened) or a box (closed) of yours fetches.
  sellPrice(b) { return Math.round(b.money * (b.opened ? SELL_SECONDS.pc : SELL_SECONDS.box)); }

  sellItems(uids) {
    const want = new Set(uids);
    let got = 0, n = 0;
    for (const q of [...this.placed]) {
      if (!want.has(q.uid) || !q.box || q.opening) continue;
      got += this.sellPrice(q); n++;
      this.scene.remove(q.mesh); this.scene.remove(q.label);
      this.placed = this.placed.filter((x) => x !== q);
    }
    for (const b of [...this.bag]) {
      if (!want.has(b.uid) || !b.box) continue;
      got += this.sellPrice(b); n++;
      this.bag = this.bag.filter((x) => x !== b);
    }
    if (!n) return;
    this.stats.cash += got;
    sound.coins(10);
    this.toast(`Sold ${n} for ${formatMoney(got)}!`, '#8cff5a');
    this.push({ stats: { ...this.stats }, cashPop: { amount: got, at: performance.now() } });
    this.syncBag();
    this.game.net?.save?.();
  }

  // ------------------------------------------------------------------ the Free Chest

  claimFreeChest() {
    const wait = this.freeChestAt + FREE_CHEST.every - Date.now();
    if (wait > 0) { this.toast(`Come back in ${Math.ceil(wait / 3600000)}h for the next Free Chest!`, '#ffd23a'); return; }
    this.freeChestAt = Date.now();
    this.stats.cash += FREE_CHEST.cash;
    for (const k of ['cash', 'strength']) this.potions[k] = Math.max(0, this.potions[k] || 0) + FREE_CHEST.minutes * 60;
    sound.coins(10);
    this.toast(`Free Chest: +${formatMoney(FREE_CHEST.cash)}, x2 Money and x2 Speed for ${FREE_CHEST.minutes} minutes!`, '#8cff5a');
    this.push({ popup: null, stats: { ...this.stats }, cashPop: { amount: FREE_CHEST.cash, at: performance.now() } });
    this.syncShop();
    this.game.net?.save?.();
  }

  // a PC bought in the Shop, already out of its box, waiting in your bag
  shopItem(src, reward) {
    return {
      uid: uidSeq++, pet: rollPet(1), scale: 1, titan: false, money: src.money, weight: 1,
      box: { style: 'shop', id: src.id, name: src.name }, reward, opened: true, tier: src.tier,
    };
  }

  // ------------------------------------------------------------------ the Index: every kind of box

  // A kind of box is discovered the first time you steal one; each has a reward to claim once, and a
  // whole stage's row a bigger one.
  discover(id) {
    if (!BOX_KINDS[id]) return;
    const r = this.found[id] || (this.found[id] = { count: 0, claimed: false });
    r.count += 1;
    if (r.count === 1) this.toast(`New in your Index: ${BOX_KINDS[id].name}!`, '#5ad8ff');
    this.syncShop();
  }

  claimBox(id) {
    const r = this.found[id], k = BOX_KINDS[id];
    if (!r || r.claimed || !k) return;
    r.claimed = true;
    const rw = boxIndexReward(k);
    this.stats.cash += rw.cash;
    this.stats.strength += rw.speed;
    this.toast(`${k.name}: +${formatMoney(rw.cash)} and +${formatMoney(rw.speed).slice(1)} Speed!`, '#8cff5a');
    this.push({ stats: { ...this.stats }, cashPop: { amount: rw.cash, at: performance.now() } });
    this.syncShop();
  }

  claimAllBoxes() {
    for (const id of Object.keys(this.found)) this.claimBox(id);
    for (const z of Object.keys(ZONE_BOXES)) this.claimBoxZone(Number(z), true);
  }

  claimBoxZone(zoneId, quiet = false) {
    const all = ZONE_BOXES[zoneId] || [];
    if (this.foundZones[zoneId] || !all.every((k) => this.found[k.id])) { if (!quiet) this.toast('Find every box of this stage first!', '#ffd23a'); return; }
    this.foundZones[zoneId] = true;
    this.stats.cash += boxZoneReward(zoneId);
    this.toast(`Stage ${zoneId} complete! +${formatMoney(boxZoneReward(zoneId))}`, '#ffd23a');
    this.push({ stats: { ...this.stats } });
    this.syncShop();
  }

  // FIND IT: point the way to the stage the box comes from
  findBox(id) {
    const k = BOX_KINDS[id];
    if (!k) return;
    this.push({ popup: null });
    this.toast(`${this.found[id] ? k.name : 'This box'} is kept by the protector of Stage ${k.zone}: ${ZONES[k.zone - 1].name}!`, '#5ad8ff');
  }

  redeem(code) {
    const key = String(code || '').trim().toUpperCase();
    const c = CODES[key];
    if (!c) { this.toast('That code is not valid.', '#ff6a5a'); return; }
    if (this.codesUsed.has(key)) { this.toast('You already used that code.', '#ffd23a'); return; }
    this.codesUsed.add(key);
    if (c.cash) this.stats.cash += c.cash;
    if (c.strength) this.stats.strength += c.strength;
    if (c.potion) this.potions[c.potion] = (this.potions[c.potion] || 0) + c.minutes * 60;
    this.toast(`Code redeemed: ${c.text}`, '#8cff5a');
    this.push({ stats: { ...this.stats } });
    this.syncShop();
  }


  // ------------------------------------------------------------------ offline cash

  // double = pay Speed (o.price) to take ten times as much (the Welcome Back window's 10x CASH!)
  claimOffline(double = false) {
    const o = this.ui.get().offline;
    if (!o) return;
    if (double && !this.pay(0, o.price)) return;
    const got = o.amount * (double ? 10 : 1);
    this.stats.cash += got;
    this.push({ offline: null, stats: { ...this.stats }, cashPop: { amount: got, at: performance.now() } });
    this.toast(`+${formatMoney(got)} Offline Cash!`, '#8cff5a');
  }

  // ------------------------------------------------------------------ playtime gifts

  // 12 gifts a day, each unlocked by your playtime today (it keeps counting across visits); all reset
  // 24 hours after the day's first play.
  resetGiftsIfNewDay() {
    if (Date.now() - this.gifts.start > 24 * 3600 * 1000) this.gifts = { start: Date.now(), secs: 0, claimed: [] };
  }

  syncGifts() {
    this.push({ gifts: { secs: Math.floor(this.gifts.secs), claimed: [...this.gifts.claimed], resetIn: Math.max(0, this.gifts.start + 24 * 3600 * 1000 - Date.now()) } });
  }

  // claimGift(i): Extras.js (the Free Gifts window)

  gift() { this.toast('Gifts can be sent when a friend is in your server!', '#ffd23a'); }

  // The Pet Index: a pet is unlocked when you first bring one back. Each unlocked pet has a reward to
  // claim once; a whole zone's pets give a bigger one.
  record(item) {
    const r = this.index[item.pet.name] || (this.index[item.pet.name] = { count: 0, max: 0, min: Infinity, claimed: false });
    r.count += 1;
    r.max = Math.max(r.max, item.weight);
    r.min = Math.min(r.min, item.weight);
  }

  indexReward(name) {
    const pet = Object.entries(ZONE_PETS).find(([, l]) => l.some((p) => p.name === name));
    const zone = pet ? Number(pet[0]) : 1;
    const k = RARITY_MULT[pet[1].find((p) => p.name === name).rarity] * Math.pow(5, zone - 1);
    return { cash: Math.round(1200 * k), strength: Math.round(2 * k) };
  }

  claimIndex(name) {
    const r = this.index[name];
    if (!r || r.claimed) return;
    r.claimed = true;
    const rw = this.indexReward(name);
    this.stats.cash += rw.cash;
    this.stats.strength += rw.strength;
    this.toast(`${name}: +${formatMoney(rw.cash)} and +${rw.strength} Strength!`, '#8cff5a');
    this.push({ stats: { ...this.stats } });
    this.syncShop();
  }

  claimAll() {
    for (const [name, r] of Object.entries(this.index)) if (!r.claimed) this.claimIndex(name);
  }

  zoneReward(zoneId) { return Math.round(25_000 * Math.pow(6, zoneId - 1)); }

  claimZone(zoneId) {
    const all = ZONE_PETS[zoneId] || [];
    if (this.zoneClaimed[zoneId] || !all.every((p) => this.index[p.name])) return;
    this.zoneClaimed[zoneId] = true;
    this.stats.cash += this.zoneReward(zoneId);
    this.toast(`Zone complete! +${formatMoney(this.zoneReward(zoneId))}`, '#ffd23a');
    this.push({ stats: { ...this.stats } });
    this.syncShop();
  }

  // The Pets panel: equip puts a pet from your bag into your frame; unequip takes it back out.
  equip(uid) {
    const item = this.bag.find((b) => b.uid === uid);
    if (!item) return;
    const p = this.randomPenSpot();
    this.place(item, p.x, p.z);
  }

  unequip(uid) {
    const pet = this.placed.find((p) => p.uid === uid);
    if (!pet) return;
    this.placed = this.placed.filter((p) => p !== pet);
    this.scene.remove(pet.mesh);
    this.scene.remove(pet.label);
    this.poof(pet.mesh.position, 0.6);
    this.bag.push({ uid: pet.uid, pet: pet.pet, scale: pet.scale, titan: pet.titan, money: pet.money, weight: pet.weight, ...(pet.box ? { box: pet.box, reward: pet.reward, opened: !!pet.opened, tier: pet.tier, readyAt: pet.readyAt || 0 } : {}) });
    this.syncBag();
  }

  equipBest() {
    // swap in whichever pets earn the most, best first
    const all = [...this.placed.map((p) => ({ p, placed: true })), ...this.bag.map((b) => ({ p: b, placed: false }))]
      .sort((a, b) => b.p.money - a.p.money);
    const keep = new Set(all.slice(0, this.capacity()).map((x) => x.p.uid));
    for (const p of [...this.placed]) if (!keep.has(p.uid)) this.unequip(p.uid);
    for (const b of [...this.bag].sort((a, c) => c.money - a.money)) if (keep.has(b.uid) && this.placed.length < this.capacity()) this.equip(b.uid);
  }

  dropHeld() {
    if (!this.held) return;
    this.player.root.remove(this.held.mesh);
    this.player.avatar.holding = false;
    this.held = null;
  }

  // ------------------------------------------------------------------ training on the treadmill

  // Step onto the belt of the treadmill in front of your frame and you run on it, facing the frame;
  // every step adds your treadmill's Speed per step. Walk or jump off to stop.
  updateTreadmill(dt) {
    const p = this.pos, pen = this.pen, body = this.player.body;
    const c = Math.cos(pen.yaw), s = Math.sin(pen.yaw);
    const dx = p.x - pen.spot.x, dz = p.z - pen.spot.z;
    const lx = dx * c - dz * s, lz = dx * s + dz * c; // in the treadmill's own frame
    const T = pen.treadSize || TREADMILL; // it grows with every upgrade
    const on = Math.abs(lx) < T.halfW - 0.4 && Math.abs(lz) < T.halfL - 0.6
      && body.grounded && body.pos.y > T.top - 0.3 && !this.held && !this.carry && this.player.deadT <= 0;
    if (on && !this.running) { this.running = { phase: 0 }; this.push({ onTread: true }); }
    else if (!on && this.running) { this.running = null; this.push({ onTread: false }); }
    pen.running = !!this.running;
    this.player.treadmill = this.running ? pen.yaw : null;
    if (!this.running) return;
    const R = this.running;
    const before = R.phase;
    R.phase += dt / 0.45; // a step every 0.45 s
    if (Math.floor(R.phase) > Math.floor(before)) {
      const gain = Math.round(DUMBBELLS[this.dumbbell].perRep * this.speedMult());
      this.stats.strength += gain;
      this.questAdd('speed', gain);
      this.push({ strengthPop: { amount: gain, at: performance.now() } });
      const pop = makeBillboard([{ text: `+${gain} Speed`, size: 56, fill: '#5ad8ff', stroke: 'rgba(0,0,0,0.8)' }], 1.6);
      pop.position.set(p.x, p.y + 7.5, p.z);
      this.scene.add(pop);
      this.dust.push({ m: pop, t: 0, life: 0.9, v: new THREE.Vector3(0, 4, 0), text: true });
    }
  }

  // Points scored in a phone game (ui/PhonePlay.jsx) while running on the treadmill: each one is a
  // bonus step's worth of Speed (capped, so it can't be farmed faster than about 4 a second).
  phoneScore(points = 1) {
    if (!this.running) return;
    const now = performance.now();
    this.phoneBudget = Math.min(8, (this.phoneBudget ?? 8) + (now - (this.phoneAt || now)) / 250);
    this.phoneAt = now;
    const n = Math.min(points, Math.floor(this.phoneBudget));
    if (n <= 0) return;
    this.phoneBudget -= n;
    const gain = Math.round(DUMBBELLS[this.dumbbell].perRep * this.speedMult() * n);
    this.stats.strength += gain;
    this.questAdd('speed', gain);
    this.push({ strengthPop: { amount: gain, at: now }, phonePop: { amount: gain, at: now } });
  }

  // ------------------------------------------------------------------ every frame

  update(dt, time) {
    this.hitCool = Math.max(0, this.hitCool - dt);
    this.updateExtras(dt);
    this.updateBatTrap(dt, time); // the bat and the traps (BatTrap.js)
    const p = this.pos;
    this.updateTreadmill(dt);
    this.updateShops();
    this.jumpRings(dt);
    this.updateTrail(dt);
    this.ragdoll?.update(dt);
    if (this.shattered && this.player.deadT <= 0) {
      this.shattered = false;
      this.ragdoll?.dispose();
      this.ragdoll = null;
      this.player.avatar.root.visible = true;
      if (this.player.tag) this.player.tag.visible = true;
      this.poof(this.pos, 1);
    }
    this.auraFx?.update(dt);
    // the base pays out: $20 every 2 seconds, shown popping up next to your cash
    // playtime for today's gifts
    this.gifts.secs += dt;
    if (Math.floor(this.gifts.secs) !== this.giftShown) {
      this.giftShown = Math.floor(this.gifts.secs);
      this.resetGiftsIfNewDay();
      this.syncGifts();
    }
    this.payT = (this.payT || 0) + dt;
    if (this.payT >= 2) {
      this.payT -= 2;
      const pay = 20 * this.cashMult();
      this.stats.cash += pay;
      this.push({ cashPop: { amount: pay, at: performance.now() } });
    }

    // hold E (or the E button) by a box: the ring fills, and when it is full it happens
    const holding = this.touchHold || this.game.input?.keys.has('KeyE');
    const alive = this.player.deadT <= 0;
    // what holding E does here: put the box you carry down in your frame, lift a box off a platform,
    let act = null;
    if (alive && this.carry) {
      if (this.inMyPen(p.x, p.z, -3)) act = { kind: 'place', verb: 'Tap to place', title: this.carry.item.box.name };
      else if (this.passes.carry && !this.carry.extra?.length) {
        // Double Carry: grab a second egg on the way
        const box = this.nearestBox();
        if (box) act = { kind: 'lift', box, verb: 'Hold to grab a 2nd egg', title: box.e.kind.name, need: box.need };
      }
    } else if (alive && this.held && this.inMyPen(p.x, p.z, -3)) {
      // an egg (or a phone) in your hands, in your base: hold E and it goes down somewhere in the frame
      const it = this.held.item;
      act = { kind: 'placeHeld', verb: 'Hold to place', title: it.box ? (it.opened ? it.reward.name : it.box.name) : it.pet.name };
    } else if (alive) {
      const box = this.nearestBox();
      if (box) {
        const heavy = this.stats.strength < box.need;
        act = { kind: 'lift', box, verb: heavy ? 'Too slow! Hold to risk it' : 'Hold to steal', title: box.e.kind.name, need: box.need, heavy };
      } else if (this.nearestClosedBox()) {
        const q = this.nearestClosedBox();
        act = { kind: 'open', q, verb: 'Hold to hatch', title: q.box.name };
      } else {
        // standing by one of your own upgrade boards: a single press of E (or the E button) upgrades it
        const board = this.nearestBoard();
        if (board) {
          const { kind, pen } = board.userData.upgrade;
          const u = this.game.upgradeInfo(kind, pen);
          const name = kind === 'pen' ? 'Frame' : 'Treadmill';
          act = { kind: 'upgrade', board, verb: u.max ? `${name} is` : `Upgrade ${name}`, title: u.max ? 'MAX level' : formatMoney(u.cost) };
        }
      }
    }
    const pressed = holding && !this.wasHolding;
    this.wasHolding = holding;
    if (act?.kind === 'upgrade') {
      this.takeFill = 0;
      if (pressed) {
        const { kind, pen } = act.board.userData.upgrade;
        this.game.upgradeNow(kind, pen);
      }
    }
    // the egg on your head, in your frame: one tap of E (or the button) puts it down
    if (act?.kind === 'place') { this.takeFill = 0; if (pressed) { this.placeCarried(); act = null; } }
    if (!act || !holding || act.kind !== this.actKind) this.takeFill = 0;
    this.actKind = act?.kind;
    if (act && holding && act.kind !== 'upgrade' && act.kind !== 'place') {
      this.takeFill = Math.min(1, this.takeFill + dt / (act.kind === 'open' && this.passes.unbox ? 0.4 : 0.8)); // x2 Unbox Speed opens twice as fast
      if (this.takeFill >= 1) {
        this.takeFill = 0;
        if (act.kind === 'placeHeld') { const at = this.randomPenSpot(); this.place(this.held.item, at.x, at.z); }
        else if (act.kind === 'lift') this.liftBox(act.box);
        else if (act.kind === 'open') this.openBox(act.q);
      }
    }
    this.updateKeyBubble(act);
    this.push({ prompt: act ? { key: 'E', verb: act.verb, title: act.title, fill: +this.takeFill.toFixed(2), need: act.need, heavy: !!act.heavy } : null });
    // the box you carry goes home with you: once in the Safe Zone the protector gives up
    // ...and the egg is yours: it stays on your head until you put it down in your base
    if (this.carry && p.z > WORLD.lineZ + 2 && alive) this.secureCarried();

    this.updateChase(dt, time);
    this.talk.update(dt);
    this.updateDust(dt);
    this.updateFx(dt);

    // what you took in your hands from a slot goes back to the slot if you leave your base
    const inBase = this.inMyPen(p.x, p.z, 2);
    if (this.held && (!inBase || !this.bag.includes(this.held.item))) {
      this.dropHeld();
      this.wantHold = null;
      this.push({ heldUid: null });
    }
    this.guide.update(dt); // the guide arrows and the message at the bottom of the screen

    // your pets wander about their frame, earning
    // potions run down
    for (const k of Object.keys(this.potions)) {
      const before = Math.ceil(this.potions[k]);
      this.potions[k] = Math.max(0, this.potions[k] - dt);
      if (Math.ceil(this.potions[k]) !== before) this.potionsDirty = true;
    }
    this.player.speedBoost = (this.potions.speed > 0 ? 1.25 : 1) * this.evMult("walk");
    // more Speed, faster running: +22% for every x10 Speed, up to 2.4x (eased, so spending Speed slows you gently)
    const run = Math.min(2.4, 1 + 0.22 * Math.log10(Math.max(1, (this.stats.strength || 0) / 28)));
    this.player.runScale = (this.player.runScale || 1) + (run - (this.player.runScale || 1)) * Math.min(1, dt * 3);
    const cashMult = this.cashMult();
    let income = 0;
    for (const pet of this.placed) {
      if (pet.box && !pet.opened && !pet.opening) this.boxRings(pet, time);
      if (pet.opening) this.updateOpening(pet, dt);
      else if (pet.box && !pet.opened && pet.readyAt) {      // a box put down grows big over GROW_SECS
        const left = pet.readyAt - Date.now();
        const k = Math.max(0, Math.min(1, 1 - left / (GROW_SECS * 1000)));
        const pulse = left > 0 ? 1 + Math.sin(performance.now() / 180) * 0.025 : 1;
        pet.mesh.scale.setScalar(BOX_GROW * eggK(pet) * (0.3 + 0.7 * k * k * (3 - 2 * k)) * pulse);
        const secs = Math.max(0, Math.ceil(left / 1000));
        if (secs !== pet.shownSecs) {                       // the countdown on its label, once a second
          pet.shownSecs = secs;
          this.scene.remove(pet.label);
          pet.label.material.map?.dispose(); pet.label.material.dispose();
          pet.label = this.placedLabel(pet);
          this.scene.add(pet.label);
          if (secs === 0) {
            pet.readyAt = 0;
            this.poof(pet.mesh.position, 1.6);
            sound.coins?.(4);
            this.toast(`Your ${pet.box.name} is ready! Hold E by it to hatch it!`, '#8cff5a');
          }
        }
      }
      else if (pet.grow < 1) {                               // a box just put down grows big
        pet.grow = Math.min(1, pet.grow + dt / 0.9);
        const k = pet.grow, back = 1 + Math.sin(k * Math.PI) * 0.15;
        pet.mesh.scale.setScalar(BOX_GROW * eggK(pet) * Math.max(0.05, (0.4 + 0.6 * k) * back));
      }
      pet.mesh.userData.update?.(dt);
      if (!pet.box || pet.opened) income += pet.money * cashMult; // a closed box earns nothing yet
      if (pet.opened && pet.mesh.userData.skel && !pet.opening) (pet.mesh.userData.brain || this.skelBrain(pet)).update(dt); // a skeleton walks or climbs
      else if (pet.opened && pet.mesh.userData.phone && !pet.opening) this.hopPhone(pet, dt); // a phone hops about
      else if (pet.still) { /* a box: it just sits there */ } else if (pet.wait > 0) { pet.wait -= dt; animatePet(pet.mesh, dt, 0); }
      else {
        if (!pet.target) pet.target = this.randomPenSpot();
        const m = pet.mesh.position;
        const dx = pet.target.x - m.x, dz = pet.target.z - m.z, d = Math.hypot(dx, dz);
        if (d < 1) { pet.target = null; pet.wait = 1 + Math.random() * 3; }
        else {
          const sp = 5;
          m.x += (dx / d) * sp * dt; m.z += (dz / d) * sp * dt;
          pet.mesh.rotation.y = Math.atan2(dx, dz);
          animatePet(pet.mesh, dt, sp);
        }
      }
      pet.label.position.set(pet.mesh.position.x, pet.mesh.position.y + pet.mesh.userData.back * pet.mesh.scale.x + 3.5, pet.mesh.position.z);
    }
    this.stats.income = income;
    this.stats.cash += income * dt;
    this.uiT -= dt;
    if (this.uiT <= 0) {
      this.uiT = 0.2;
      this.push({ stats: { ...this.stats } });
      if (this.potionsDirty) { this.potionsDirty = false; this.syncShop(); }
    }
  }
}

installExtras(BoxHunt); // the new Shop, Phone Index, Event, gear and side panels (Extras.js)
installAchievements(BoxHunt); // lifetime counters and the achievements (Achievements.js)
installBatTrap(BoxHunt); // the bat and the two traps every player gets (BatTrap.js)
