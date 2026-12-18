// The guide: leads a new player through the game one step at a time with the guide arrows and a
// message on the screen, then keeps guiding them by their Speed for as long as they play.
//
// The tutorial (saved, so it only runs once):
//   0  go to the nearest egg on the track that your Speed is enough for and hold E: it goes up over
//      your head
//   1  carry it back to the Safe Zone (it stays on your head), then in your base tap to place it:
//      it goes down in your frame
//   2  while it grows (GROW_SECS, 30 seconds) visit the Phone Shop (its window opens)
//   3  and the Trails Shop (its window opens)
//   4  then the Lucky Wheel (its window opens: a free spin)
//   5  run on the treadmill in front of your frame for 20 seconds (your Speed goes up)
//   6  back to the egg in your frame: once it has grown, hold E by it and a hacker pops out
//   7  steal an egg on the furthest stage your Speed is enough for, and bring it home safe
// After that it keeps leading:
//   - a box over your head: take it to your frame and hold E
//   - a box in your frame that has finished growing: hold E by it to open it
//   - otherwise: to a box on the furthest stage your Speed is enough for, with what the next stage
//     needs; when you can almost reach the next stage it sends you to the treadmill to train.

import { GuideArrows } from '../entities/GuideArrows.js';
import { BOX_H } from '../entities/BlockStage.js';
import { PLAZA, PLOT, ZONES, plotToWorld, formatMoney } from '../../shared/gameData.js';
import { LUCKY_WHEEL } from './shopData.js';
import { sound } from './Sound.js';

export const TUTORIAL_DONE = 8;
const RUN_FOR = 20;
const short = (n) => formatMoney(n).slice(1);
const need = (zone) => Math.max(5, zone.strength); // the Speed a stage's boxes need (as BoxHunt.nearestBox)

export class Guide {
  constructor(hunt) {
    this.hunt = hunt;
    this.game = hunt.game;
    this.arrows = new GuideArrows(hunt.scene);
    this.ran = 0;
    this.placedAt = 0;
    this.box = null;
  }

  get step() { return this.hunt.tutorial; }
  set step(v) {
    this.hunt.tutorial = v;
    this.ran = 0;
    this.box = null;
    this.hatchedAt = null;
    if (v === TUTORIAL_DONE) {
      this.hunt.toast('Tutorial complete! Your Speed is up: steal boxes from harder stages! ⚡', '#ffd23a');
      sound.coins(12);
    }
    this.game.net?.save?.();
  }

  // ground height (frames stand on raised floors)
  ground(x, z) { return this.game.physics?.groundAt(x, z) || 0; }
  at(x, z, h = 10, r = 1) { return { x, z, y: this.ground(x, z), h, r }; }

  frameSpot() {
    const p = plotToWorld(this.hunt.pen.plot, (PLOT.penMinX + PLOT.penMaxX) / 2 + 20, 0);
    return this.at(p.x, p.z, 12, 2.2);
  }
  treadmill() { const s = this.hunt.pen.spot; return this.at(s.x, s.z, 11, 1.8); }
  shop(at, ahead = 25) { return this.at(at.x, at.z + ahead, 14, 2.2); }

  // the boxes out on the track's stages right now: { e, sp, zone }
  boxes(zoneId = null) {
    const out = [];
    for (const sp of this.hunt.world.spawners()) {
      if (!sp.boxes || (zoneId != null && sp.zone.id !== zoneId)) continue;
      for (const e of sp.hittable()) out.push({ e, sp, zone: sp.zone });
    }
    return out;
  }
  // A box by its protector. The boxes stand on the track's ground now, so the arrows point straight
  // at it (the route below only applies to a stage with jump blocks, and none has any).
  boxTarget(b) {
    const t = { x: b.e.x, z: b.e.z, y: b.sp.baseY, h: BOX_H + 9, r: 1.8 };
    const st = this.hunt.world.blockStages?.find((s) => s.spawner === b.sp)?.stage;
    if (!st?.pillars?.length || this.hunt.pos.y > st.y - 2) return t;
    const mid = (q) => ({ x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2 });
    const ps = [...st.pillars].sort((p, q) => p.h - q.h);              // lowest first
    const low = mid(ps[0]);
    const route = [{ x: low.x, z: ps[0].z1 + 8, y: 0 }];                // on the ground in front of it
    for (const q of ps) { const m = mid(q); route.push({ x: m.x, z: m.z, y: q.h }); }
    const topP = mid(ps[ps.length - 1]);
    route.push({ x: topP.x, z: st.top.z1 - 8, y: st.y });               // onto the platform
    route.push({ x: b.e.x, z: b.e.z, y: st.y });
    t.route = route;
    return t;
  }

  nearest(list) {
    const p = this.hunt.pos;
    let best = null, bd = Infinity;
    for (const it of list) { const d = Math.hypot(it.e.x - p.x, it.e.z - p.z); if (d < bd) { bd = d; best = it; } }
    return best;
  }

  // keep pointing at the same box until it is taken, then pick the nearest of the list
  pick(list) {
    if (this.box && list.some((b) => b.e === this.box.e)) return this.box;
    this.box = this.nearest(list);
    return this.box;
  }

  // the box in your frame that has grown and waits to be opened (nearest first)
  readyBox() {
    const p = this.hunt.pos, now = Date.now();
    let best = null, bd = Infinity;
    for (const q of this.hunt.placed) {
      if (!q.box || q.opened || q.opening || q.readyAt > now) continue;
      const d = Math.hypot(q.mesh.position.x - p.x, q.mesh.position.z - p.z);
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }
  growingBox() {
    const now = Date.now();
    return this.hunt.placed.filter((q) => q.box && !q.opened && q.readyAt > now).sort((a, b) => a.readyAt - b.readyAt)[0] || null;
  }

  // an egg waiting in a slot at the bottom of the screen (not yet placed)
  eggInBag() { return this.hunt.bag.some((b) => b.box && !b.opened); }

  // the messages for carrying an egg home, and placing it
  carryMsg() {
    const h = this.hunt, p = h.pos;
    if (h.carry?.safe && h.inMyPen(p.x, p.z, -3)) return { target: this.frameSpot(), msg: { text: 'Hold E to place your egg! 👆', sub: 'Or click / tap a spot in your frame', key: 'E' } };
    if (h.carry?.safe) return { target: this.frameSpot(), msg: { text: 'Take your egg to your base! 🥚', sub: 'Follow the arrows, then hold E or click in your frame' } };
    if (h.carry) return { target: this.frameSpot(), msg: { text: 'Run back to the Safe Zone! 🏠', sub: !h.chase ? 'Follow the arrows home' : h.chase.strong ? 'Keep running! If you stop, the protector hits you' : 'The protector is faster than you, RUN!' } };
    if (h.held && h.inMyPen(p.x, p.z, -3)) return { target: this.frameSpot(), msg: { text: 'Hold E to place your egg!', sub: 'It goes down in your frame', key: 'E' } };
    if (h.inMyPen(p.x, p.z, 2)) return { target: null, msg: { text: 'Tap your egg in the slot below! 👇', sub: 'It comes into your hands' } };
    return { target: this.frameSpot(), msg: { text: 'Take your egg to your base! 🥚', sub: 'Then tap it in the slot below' } };
  }

  stealMsg(b) {
    const h = this.hunt;
    const near = h.actKind === 'lift';
    return near
      ? { text: 'Hold E to steal the egg!', sub: `${b.e.kind.name} · ⚡ ${short(need(b.zone))} Speed`, key: 'E' }
      : { text: `Follow the arrows to an egg on ${b.zone.name}! 🥚`, sub: 'Jump up the blocks to the protector' };
  }

  update(dt) {
    const h = this.hunt;
    let target = null, msg = null;

    switch (this.step) {
      case 0: { // to the nearest egg your Speed is enough for, and steal it
        if (h.carry) { this.step = 1; this.placedAt = h.placed.length; break; }
        const b = this.pick(this.boxes().filter((x) => x.zone.id === 1 || h.stats.strength >= need(x.zone)));
        if (b) { target = this.boxTarget(b); msg = this.stealMsg(b); }
        else msg = { text: 'The boxes are coming back… wait a moment' };
        break;
      }
      case 1: { // carry it home and place it
        if (h.placed.length > this.placedAt && !h.carry) { this.step = 2; break; }
        if (!h.carry && !this.eggInBag()) { this.step = 0; break; } // knocked down: try again
        ({ target, msg } = this.carryMsg());
        break;
      }
      case 2: case 3: { // the shops while the box grows
        const kind = this.step === 2 ? 'gems' : 'trails';
        const open = this.hunt.ui.get().popup;
        if (h.atShop[kind] || open === (kind === 'gems' ? 'shop' : 'trails')) { this.step += 1; break; }
        target = this.shop(kind === 'gems' ? PLAZA.hammerShop : PLAZA.auraShop);
        const g = this.growingBox();
        const secs = g ? Math.max(0, Math.ceil((g.readyAt - Date.now()) / 1000)) : 0;
        msg = {
          text: kind === 'gems' ? 'Visit the Shop! 🛒' : 'Visit the Trails Shop! 👟',
          sub: secs > 0 ? `Your egg is growing… ${secs}s` : kind === 'gems' ? 'Hackers, eggs and boosts for your cash' : 'Trails multiply your treadmill Speed',
        };
        break;
      }
      case 4: { // the Lucky Wheel: walk up to it and its window opens (a free spin waits)
        if (h.atShop.wheel || this.hunt.ui.get().popup === 'wheel') { this.step = 5; break; }
        target = this.shop(PLAZA.wheel, 18);
        const g = this.growingBox();
        const secs = g ? Math.max(0, Math.ceil((g.readyAt - Date.now()) / 1000)) : 0;
        const free = Date.now() >= (h.wheelAt || 0) + LUCKY_WHEEL.every;
        msg = { text: 'Spin the Lucky Wheel! 🎡', sub: secs > 0 ? `Your egg is growing… ${secs}s` : free ? 'Walk up to it: a FREE spin is waiting!' : 'Win cash, Speed, boosts and eggs' };
        break;
      }
      case 5: { // the treadmill for 20 seconds
        if (h.running) this.ran += dt;
        const left = Math.max(0, Math.ceil(RUN_FOR - this.ran));
        if (left <= 0) { this.step = 6; this.hunt.toast('Great running! Now go hatch your egg 🥚', '#8cff5a'); sound.coins(6); break; }
        target = this.treadmill();
        msg = h.running
          ? { text: `Keep running! ${left}s`, sub: 'Your Speed goes up with every step', progress: this.ran / RUN_FOR }
          : { text: 'Run on the treadmill for 20s! ⚡', sub: 'Step onto the belt in front of your frame' };
        break;
      }
      case 6: { // hatch the egg in your frame (once it has grown)
        if (this.hatchedAt == null) this.hatchedAt = h.hatched || 0;
        if ((h.hatched || 0) > this.hatchedAt) { this.step = 7; this.hunt.toast('A new hacker! It earns cash for you every second 💰', '#8cff5a'); break; }
        const opening = h.placed.some((q) => q.box && q.opening && !q.opened);
        const q = this.readyBox() || this.growingBox();
        if (!q) {
          if (!opening) this.step = 7; // (no egg left to hatch: on to the last step)
          else msg = { text: 'Here it comes… 📱' };
          break;
        }
        const m = q.mesh.position;
        target = { x: m.x, z: m.z, y: m.y, h: BOX_H * q.mesh.scale.x + 6, r: 2 };
        const secs = Math.max(0, Math.ceil((q.readyAt - Date.now()) / 1000));
        if (opening) msg = { text: 'Here it comes… 📱' };
        else if (secs > 0) msg = { text: `Your egg is growing… ${secs}s 🥚`, sub: 'Go to your frame and wait by it', progress: 1 - secs / 30 };
        else msg = h.actKind === 'open'
          ? { text: 'Hold E to hatch your egg!', sub: 'See which hacker jumps out', key: 'E' }
          : { text: 'Your egg is ready! Hatch it 🥚', sub: 'Go to it in your frame and hold E' };
        break;
      }
      case 7: { // steal an egg on the stage that matches your Speed, and bring it home
        if (h.carry?.safe) { this.step = TUTORIAL_DONE; break; }
        if (h.carry) { ({ target, msg } = this.carryMsg()); break; }
        const top = this.topZone();
        const b = this.pick(this.boxes(top.id));
        if (!b) { msg = { text: 'The eggs are coming back… wait a moment' }; break; }
        target = this.boxTarget(b);
        msg = h.actKind === 'lift'
          ? this.stealMsg(b)
          : { text: `Your Speed is ⚡ ${short(h.stats.strength)}: steal an egg on ${top.name}! 🥚`, sub: top.id > 1 ? 'Its eggs earn more! Bring one home to the Safe Zone' : 'Bring it home to the Safe Zone. More Speed unlocks better stages' };
        break;
      }
      default: ({ target, msg } = this.free());
    }
    // the player can switch the arrows off (the button bottom right); the messages stay
    this.arrows.set(this.hunt.arrowsOff ? null : target);
    this.arrows.update(dt, h.pos, (x, z) => this.ground(x, z));
    // the message only goes to the screen when it changes (or its countdown moves)
    const key = msg ? JSON.stringify(msg) : '';
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.hunt.push({ guide: msg ? { ...msg, step: Math.min(this.step, TUTORIAL_DONE), of: TUTORIAL_DONE, tutorial: this.step < TUTORIAL_DONE } : null });
    }
  }

  // the furthest stage the player's Speed is enough for
  topZone() {
    let top = ZONES[0];
    for (const z of ZONES) if (this.hunt.stats.strength >= need(z)) top = z;
    return top;
  }

  // After the tutorial: lead by Speed, for as long as they play.
  free() {
    const h = this.hunt, speed = h.stats.strength;
    if (h.carry || (this.eggInBag() && h.placed.length < h.capacity())) return this.carryMsg();
    // a grown box waits in your frame: open it (it starts earning)
    const q = this.readyBox();
    if (q) {
      const m = q.mesh.position;
      return {
        target: { x: m.x, z: m.z, y: m.y, h: BOX_H * q.mesh.scale.x + 6, r: 2 },
        msg: h.actKind === 'open'
          ? { text: 'Hold E to hatch your egg!', sub: 'See which hacker jumps out', key: 'E' }
          : { text: 'Your egg is ready! Hatch it 🥚', sub: q.box.name },
      };
    }
    if (h.inMyPen(h.pos.x, h.pos.z, 0) && h.placed.length >= h.capacity()) {
      const sign = this.game.world.pens.pens[h.penIndex]?.penSign.position;
      return { target: sign ? this.at(sign.x, sign.z, 12, 2) : null, msg: { text: 'Your frame is full!', sub: 'Upgrade your frame, or sell Hackers at the Sell stall' } };
    }
    // the furthest stage the player's Speed is enough for
    const top = this.topZone();
    const next = ZONES[top.id];
    // almost there: train on the treadmill for the next stage
    if (next && speed >= need(next) * 0.6 && h.running) {
      return { target: this.treadmill(), msg: { text: `Keep running! ⚡ ${short(speed)} / ${short(need(next))}`, sub: `for ${next.name}`, progress: speed / need(next) } };
    }
    const b = this.pick(this.boxes(top.id));
    if (!b) return { target: this.treadmill(), msg: { text: 'Train on the treadmill while the boxes come back ⚡' } };
    const m = this.stealMsg(b);
    if (!m.key) {
      m.text = `Steal a box on ${top.name}! 📦`;
      m.sub = next ? `${next.name} needs ⚡ ${short(need(next))} Speed (you: ${short(speed)}) · train on the treadmill` : 'You can steal from every stage!';
    }
    return { target: this.boxTarget(b), msg: m };
  }
}
