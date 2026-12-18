// The eggs (once boxes) a stage's protector keeps on the ground round it: one of each of the stage's kinds of box
// (ZONE_BOXES), each on its own spot. Hold E by one to lift it over your head and steal it; a new one
// pops up on the spot a moment later, so the protector always has all its boxes. The first box of
// every stage is a Titan egg: far bigger than the others, worth more.

import { ZONE_BOXES } from '../../shared/gameData.js';
import { skelKind } from './Skeletons.js';
import { makeBillboard } from '../util/canvasText.js';

const RESPAWN = 1.2; // seconds until a stolen box's spot fills again

export class BoxSpawner {
  // boxes: { spots: [{ x, z }], y, height, style, mesh(kind) }
  constructor(scene, zone, boxes) {
    this.scene = scene;
    this.zone = zone;
    this.boxes = boxes;
    this.baseY = boxes.y || 0;
    this.itemH = boxes.height;
    this.items = [];
    const kinds = ZONE_BOXES[zone.id] || [];
    if (!kinds.length) return;
    let seed = zone.id * 1311;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    boxes.spots.forEach(({ x, z }, i) => {
      const kind = kinds[i % kinds.length];
      const titan = i === 0;
      // eggs of different sizes (a bigger egg hatches a bigger animal); the titan egg towers over the rest
      const size = titan ? 2.2 : +(0.8 + rand() * 0.5).toFixed(2);
      const mesh = boxes.mesh(kind);
      mesh.position.set(x, this.baseY, z);
      mesh.rotation.y = rand() * Math.PI * 2;
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      // what it weighs, and what what is inside earns (heavier ones a little more; a titan box far more)
      const [w0, w1] = kind.weight || [1, 3];
      const wf = rand();
      const weight = (w0 + (w1 - w0) * wf) * (titan ? 6 : 1);
      const money = (kind.money || 10) * (0.85 + 0.3 * wf) * (titan ? 5 : 1);
      // over it, what hatches out of it: a skeleton animal or a skeleton human
      const sk = skelKind(zone.id, kind.id, false);
      let tag = null;
      if (sk) {
        tag = makeBillboard([{ text: sk.human ? 'Skeleton Human' : 'Skeleton Animal', size: 46, fill: sk.human ? '#ffd23a' : '#7dff5a', stroke: 'rgba(0,0,0,0.85)' }], titan ? 3.4 : 2.4);
        tag.position.set(x, this.baseY + this.itemH * size + (titan ? 3 : 2), z);
        scene.add(tag);
      }
      this.items.push({ x, z, kind, mesh, tag, weight, money, titan, size, taken: false, respawn: 0, vis: 1, phase: rand() * 6 });
    });
  }

  update(dt, time) {
    for (const e of this.items) {
      if (e.taken) {
        e.respawn -= dt;
        if (e.respawn <= 0) { e.taken = false; e.vis = 0; }
      }
      // a new box pops up with a little overshoot
      e.vis = e.taken ? 0 : Math.min(1, e.vis + dt / 0.6);
      const v = e.vis < 1 ? Math.sin(e.vis * Math.PI / 2) + Math.sin(e.vis * Math.PI) * 0.15 : 1;
      e.mesh.scale.setScalar(Math.max(0.001, v * e.size));
      e.mesh.visible = e.vis > 0.01;
      if (e.tag) e.tag.visible = e.vis > 0.9;
      this.wobble(e, dt, time);
    }
  }

  // Now and then each egg rocks on its round bottom, as if something inside is moving: a quick shake
  // that dies away, tipping it one way and another, sometimes with a little hop and a squash. Each egg
  // keeps its own time, so they never all go at once.
  wobble(e, dt, time) {
    if (e.wobNext == null) e.wobNext = time + 1 + Math.random() * 5;
    if (e.wobT == null && time >= e.wobNext && !e.taken && e.vis >= 1) {
      e.wobT = 0;
      e.wobDir = Math.random() * Math.PI * 2;
      e.wobAmp = 0.1 + Math.random() * 0.12;
      e.wobHop = Math.random() < 0.35;
      e.wobNext = time + 2.5 + Math.random() * 4.5;
    }
    const m = e.mesh;
    let tilt = 0, hop = 0, squash = 0;
    if (e.wobT != null) {
      e.wobT += dt;
      const T = 1.2, k = e.wobT / T;
      if (k >= 1) e.wobT = null;
      else {
        const fade = (1 - k) * (1 - k);
        tilt = Math.sin(e.wobT * 19) * e.wobAmp * fade;
        if (e.wobHop && e.wobT < 0.4) hop = Math.sin((e.wobT / 0.4) * Math.PI) * 0.35;
        squash = Math.sin(e.wobT * 38) * 0.04 * fade;
      }
    }
    // a slow sway between the shakes, too faint to notice except as life
    const idle = Math.sin(time * 1.1 + e.phase) * 0.02;
    m.rotation.x = (tilt + idle) * Math.cos(e.wobDir || 0);
    m.rotation.z = (tilt + idle) * Math.sin(e.wobDir || 0);
    m.position.y = this.baseY + hop * e.size;
    if (squash) m.scale.set(m.scale.x * (1 + squash), m.scale.y * (1 - squash), m.scale.z * (1 + squash));
  }

  // A box lifted off its spot: gone from here, and a new one in its place in a moment.
  take(e) {
    e.taken = true;
    e.respawn = RESPAWN;
  }

  // The boxes there right now that can be stolen.
  hittable() { return this.items.filter((e) => !e.taken && e.vis > 0.9); }
}
