// Gift boxes from the sky (see shared/gifts.js): at each change of day and night, while the wall is down,
// they fall one after another onto the middle of the track, all along it; when the wall lifts they lie
// there, turning slowly, until someone walks into them. Red with a gold ribbon: $10. Blue with a white
// ribbon: +10 Speed.
//
// Light on every device: every box is one instance of two instanced meshes (the box and its ribbon), so
// all of them together are two draw calls, whatever the number; no lights, no textures, nothing new made
// while playing. Only the boxes that move are updated, and each is checked against the player with a
// cheap distance test.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { giftsFor, GIFT_REACH, GIFT_COUNTDOWN, GIFT_CASH, GIFT_SPEED, GIFT_PER_ZONE } from '../../shared/gifts.js';
import { ZONE_DEPTHS } from '../../shared/gameData.js';
import { sound } from '../systems/Sound.js';

const MAX = ZONE_DEPTHS.length * GIFT_PER_ZONE;
const SIZE = 6;            // the box
const FALL_FROM = 150;     // how high above the track they start
const FALL_TIME = 1.7;     // seconds from the sky to the track
const BOX_COLOR = { cash: new THREE.Color('#e8343c'), speed: new THREE.Color('#2f7cf0') };
const RIBBON_COLOR = { cash: new THREE.Color('#ffd23a'), speed: new THREE.Color('#ffffff') };

function ribbonGeometry() {
  const s = SIZE, w = s * 0.2, o = s * 1.04;
  const parts = [
    new THREE.BoxGeometry(o, o, w),                    // round the box one way
    new THREE.BoxGeometry(w, o, o),                    // ...and the other
  ];
  // a bow on top: two tilted loops and a knot
  for (const side of [-1, 1]) {
    const loop = new THREE.TorusGeometry(s * 0.2, s * 0.07, 5, 10);
    loop.rotateY(Math.PI / 2);
    loop.rotateX(side * 0.6);
    loop.translate(0, s * 0.62, side * s * 0.18);
    parts.push(loop);
  }
  const knot = new THREE.BoxGeometry(w * 1.1, w * 0.9, w * 1.1);
  knot.translate(0, s * 0.55, 0);
  parts.push(knot);
  // (every part with the same attributes, so they merge into one)
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
}

export class GiftDrop {
  constructor(game) {
    this.game = game;
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    this.box = new THREE.InstancedMesh(new THREE.BoxGeometry(SIZE, SIZE, SIZE), mat, MAX);
    this.ribbon = new THREE.InstancedMesh(ribbonGeometry(), mat.clone(), MAX);
    for (const m of [this.box, this.ribbon]) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false; // (they move: one bounding volume for all of them would be wrong)
      m.castShadow = true;
      m.userData.noCull = true;
      // every slot hidden, and the colours there from the start: the shader is made once, while loading
      const zero = new THREE.Matrix4().makeScale(0, 0, 0), white = new THREE.Color('#ffffff');
      for (let i = 0; i < MAX; i++) { m.setMatrixAt(i, zero); m.setColorAt(i, white); }
      game.scene.add(m);
    }
    this.round = null;
    this.list = [];
    this.state = [];          // per box: { y, landed, gone, spin }
    this.taken = new Map();   // round -> Set of box numbers taken (by anyone)
    this.waiting = new Set(); // our own takes the server has not answered yet
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3();
    this._e = new THREE.Euler();
  }

  // a new drop: the boxes of this round, all still up in the sky (or, joining later, already down)
  start(round, falling) {
    this.round = round;
    this.list = giftsFor(round);
    const ground = this.game.physics;
    const taken = this.taken.get(round);
    this.state = this.list.map((g) => ({
      floor: ground ? ground.groundAt(g.x, g.z) : 0,
      landed: !falling, gone: !!taken?.has(g.i), spin: g.at * Math.PI * 2, bounce: 0, landedAt: 0,
    }));
    for (const [i, g] of this.list.entries()) {
      this.box.setColorAt(i, BOX_COLOR[g.kind]);
      this.ribbon.setColorAt(i, RIBBON_COLOR[g.kind]);
    }
    this.box.instanceColor.needsUpdate = this.ribbon.instanceColor.needsUpdate = true;
    for (const k of [...this.taken.keys()]) if (k < round - 2) this.taken.delete(k);
    this.toldFor = null;
  }

  // the server: these were already taken (joining a room), or one just was (by someone else)
  markTaken(round, list) {
    let s = this.taken.get(round);
    if (!s) this.taken.set(round, (s = new Set()));
    for (const i of list) {
      s.add(i);
      if (round === this.round && this.state[i]) this.state[i].gone = true;
    }
  }

  // the server said yes: it is ours
  granted(round, i) {
    this.waiting.delete(`${round}|${i}`);
    const g = giftsFor(round)[i];
    if (g) this.reward(g);
  }
  refused(round, i) { this.waiting.delete(`${round}|${i}`); }

  reward(g) {
    const hunt = this.game.hunt;
    if (!hunt) return;
    if (g.kind === 'speed') {
      hunt.stats.strength += GIFT_SPEED;
      hunt.toast(`🎁 Gift box: +${GIFT_SPEED} Speed!`, '#7ac8ff');
      hunt.push({ stats: { ...hunt.stats } });
    } else {
      hunt.stats.cash += GIFT_CASH;
      hunt.toast(`🎁 Gift box: +$${GIFT_CASH}!`, '#8cff5a');
      hunt.push({ stats: { ...hunt.stats }, cashPop: { amount: GIFT_CASH, at: performance.now() } });
    }
    hunt.syncShop?.();
  }

  // collect one we walked into: gone at once on our screen; the reward when the server says it was ours
  // (or straight away when playing offline)
  collect(g, st) {
    st.gone = true;
    this.markTaken(this.round, [g.i]);
    const at = new THREE.Vector3(g.x, st.floor, g.z);
    this.game.hunt?.poof?.(at, 0.8);
    sound.coins(4);
    const room = this.game.net?.room;
    if (room) {
      this.waiting.add(`${this.round}|${g.i}`);
      try { room.send('giftTake', { round: this.round, i: g.i }); } catch { this.reward(g); }
    } else this.reward(g);
  }

  // d: DayNight's time of day
  update(dt, d) {
    if (!d) return;
    const countdown = d.left <= GIFT_COUNTDOWN;
    const round = countdown ? d.id : d.id - 1;
    if (round !== this.round) this.start(round, countdown);
    if (countdown && !this.toldFor) {
      this.toldFor = round;
      this.game.hunt?.toast?.('🎁 Gift boxes are falling on the track! Red = $10, Blue = +10 Speed', '#ffe14a');
    }
    // how far into the countdown (each box falls at its own moment in the first 7 seconds of it)
    const into = countdown ? GIFT_COUNTDOWN - d.left : Infinity;
    const player = this.game.player?.root.position;
    const canTake = !countdown && player && !this.game.player.frozen;
    const m = this._m, q = this._q, p = this._p, s = this._s;
    const t = this.game.time || 0;
    for (let i = 0; i < this.list.length; i++) {
      const g = this.list[i], st = this.state[i];
      if (st.gone) { m.makeScale(0, 0, 0); this.box.setMatrixAt(i, m); this.ribbon.setMatrixAt(i, m); continue; }
      const startAt = 0.5 + g.at * 7;
      let y;
      if (!st.landed) {
        const k = (into - startAt) / FALL_TIME;
        if (k < 0) { m.makeScale(0, 0, 0); this.box.setMatrixAt(i, m); this.ribbon.setMatrixAt(i, m); continue; }
        if (k >= 1) { st.landed = true; st.bounce = 1; }
        y = st.floor + SIZE / 2 + FALL_FROM * (1 - Math.min(1, k) ** 2); // speeding up as it falls
      }
      if (st.landed) {
        // a little bounce when it lands, then a slow bob
        st.bounce = Math.max(0, st.bounce - dt * 2.2);
        y = st.floor + SIZE / 2 + Math.abs(Math.sin(st.bounce * Math.PI * 2)) * st.bounce * 3 + Math.sin(t * 2 + g.at * 6) * 0.25;
        if (canTake && Math.abs(player.x - g.x) < GIFT_REACH && Math.abs(player.z - g.z) < GIFT_REACH
          && Math.abs(player.y - st.floor) < 10) { this.collect(g, st); m.makeScale(0, 0, 0); this.box.setMatrixAt(i, m); this.ribbon.setMatrixAt(i, m); continue; }
      }
      st.spin += dt * (st.landed ? 0.8 : 3);
      q.setFromEuler(this._e.set(st.landed ? 0 : st.spin * 0.3, st.spin, 0));
      p.set(g.x, y, g.z);
      m.compose(p, q, s.set(1, 1, 1));
      this.box.setMatrixAt(i, m);
      this.ribbon.setMatrixAt(i, m);
    }
    this.box.instanceMatrix.needsUpdate = this.ribbon.instanceMatrix.needsUpdate = true;
  }
}
