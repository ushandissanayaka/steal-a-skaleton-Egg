// Shared pieces for the stages: the canal with its wooden bridge, picture tiles hung on the walls,
// placing props on free ground, and a protector's behaviour.

import * as THREE from 'three';
import { WORLD, canalZ, inCanal } from '../../shared/gameData.js';
import { buildCanal, buildSheen, buildBridge } from '../entities/Zones.js';
import { V, C, Geo } from './realistic.js';

// ------------------------------------------------------------------ canal and bridge

// The zone's canal and its wooden bridge, into vox. Returns { rects, inWater, nearBridge }.
export function canalAndBridge(vox, zone, physics, rand) {
  const rects = buildCanal(vox, zone, rand);
  if (zone.bridge.style) styledBridge(vox, zone, physics);
  else buildBridge(vox, zone, physics);
  const b = zone.bridge;
  return {
    rects,
    inWater: (x, z) => inCanal(zone, x, z, 0) && !(Math.abs(x - b.x) < b.width / 2),
    nearBridge: (x, z, pad = 0) => Math.abs(x - b.x) < b.width / 2 + 4 + pad && Math.abs(z - canalZ(zone, b.x)) < b.span / 2 + 8 + pad,
  };
}

// The canal's shimmer, in the canal's own colour (lava glints orange-red).
export const sheenFor = (zone, rects) => buildSheen(rects, zone.canal.sheen);
export { buildSheen };

// Bridges in other styles: 'stone' (grey slabs with stone posts), 'dark' (purple slabs between low
// dark walls studded with bone-white caps) and 'red' (a red lacquered arch, white rails, gold caps on
// every post, like a Japanese garden bridge).
const BRIDGE_STYLES = {
  stone: { deck: ['#c8c4d8', '#b4b0c8', '#d8d4e6'], beam: '#6a6488', rail: '#a8a2c0', post: '#8a84a8', cap: '#d8d4e6', posts: 3 },
  dark: { deck: ['#6a4ad0', '#5a3ab8', '#7a5ae0'], beam: '#2e1d5e', rail: '#3a2a7a', post: '#2e1d5e', cap: '#f8f6f0', posts: 5 },
  red: { deck: ['#b07a48', '#9a6838', '#c08a56'], beam: '#c8141e', rail: '#e0141e', post: '#e0141e', cap: '#ffd23a', posts: 7 },
  gold: { deck: ['#ffffff', '#f2f4fc', '#ffffff'], beam: '#dfe8ff', rail: '#ffd23a', post: '#ffffff', cap: '#ffd23a', posts: 5 },
  space: { deck: ['#e8e8f4', '#d0d0e4', '#f4f4ff'], beam: '#3a2ab0', rail: '#5ae0ff', post: '#c8c8d8', cap: '#5ae0ff', posts: 5 },
  crystal: { deck: ['#ffffff', '#e8e0f8', '#f4f0ff'], beam: '#b8a8e8', rail: '#5ae8ff', post: '#d8ccf0', cap: '#ff8ad8', posts: 5 },
  choc: { deck: ['#8a4a26', '#a05a2e', '#7a3e1e'], beam: '#5a2e14', rail: '#ffffff', post: '#ffffff', cap: '#e8141e', posts: 6 },
};
export function styledBridge(vox, zone, physics) {
  const b = zone.bridge;
  const st = BRIDGE_STYLES[b.style];
  const cz = canalZ(zone, b.x);
  const z0 = cz + b.span / 2;
  const slices = 18, sliceD = b.span / slices;
  const heightAt = (z) => { const t = (z0 - z) / b.span; return t <= 0 || t >= 1 ? 0 : Math.sin(t * Math.PI) * b.rise; };
  for (let i = 0; i < slices; i++) {
    const za = z0 - i * sliceD, zb = za - sliceD;
    const ya = heightAt(za + 0.001), yb = heightAt(zb - 0.001);
    const y = (ya + yb) / 2, rx = Math.atan2(yb - ya, sliceD), zc = (za + zb) / 2;
    vox.box(b.x, y - 0.55, zc, b.width - 1.4, 0.6, sliceD - 0.14, st.deck[i % st.deck.length], { rx });
    vox.box(b.x, y - 2.4, zc, b.width - 0.6, 1.9, sliceD + 0.05, st.beam, { rx });
    for (const sd of [-1, 1]) {
      vox.box(b.x + sd * (b.width / 2 - 0.5), y + (b.style === 'red' ? 2.4 : 0.6), zc, 0.6, 0.5, sliceD + 0.08, st.rail, { rx });
      if (b.style === 'choc') vox.box(b.x + sd * (b.width / 2 - 0.5), y + 1.3, zc, 0.55, 0.45, sliceD + 0.08, i % 2 ? '#e8141e' : '#ffffff', { rx }); // candy-cane rails
      if (b.style !== 'red') vox.box(b.x + sd * (b.width / 2 - 0.5), y - 0.6, zc, 1, 1.4, sliceD + 0.05, st.post, { rx });
      else vox.box(b.x + sd * (b.width / 2 - 0.5), y + 1.1, zc, 0.4, 0.35, sliceD + 0.08, st.rail, { rx });
    }
  }
  // posts along each side, each with a cap
  for (let p = 0; p < st.posts; p++) {
    const z = z0 - (p / (st.posts - 1)) * b.span;
    const y = heightAt(z);
    for (const sd of [-1, 1]) {
      const px = b.x + sd * (b.width / 2 - 0.5);
      if (b.style === 'choc') for (let k = 0; k < 4; k++) vox.box(px, y - 1 + k * 1.05, z, 1.1, 1.05, 1.1, k % 2 ? '#e8141e' : '#ffffff');
      else vox.box(px, y - 1, z, 1.1, 4.2, 1.1, st.post);
      vox.box(px, y + 3.2, z, b.style === 'red' ? 1.3 : 1.5, b.style === 'red' ? 1.3 : 0.7, b.style === 'red' ? 1.3 : 1.5, st.cap);
    }
  }
  physics.addSurface(b.x - b.width / 2, b.x + b.width / 2, z0 - b.span, z0, (x, z) => heightAt(z));
  physics.addBox(b.x - b.width / 2 - 0.4, b.x - b.width / 2 + 0.9, z0 - b.span + 1, z0 - 1, b.rise + 4);
  physics.addBox(b.x + b.width / 2 - 0.9, b.x + b.width / 2 + 0.4, z0 - b.span + 1, z0 - 1, b.rise + 4);
}

// ------------------------------------------------------------------ picture tiles

// A row of square pictures in one texture: draw(g, i, size) paints picture i.
export function tileSheet(count, draw, size = 128) {
  const cv = document.createElement('canvas'); cv.width = size * count; cv.height = size;
  const g = cv.getContext('2d');
  for (let i = 0; i < count; i++) { g.save(); g.translate(i * size, 0); draw(g, i, size); g.restore(); }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, count };
}

// One picture (index i of the sheet) as a flat square facing n, `size` across, centred on c.
export function tile(geo, sheet, c, n, size, i) {
  const nn = n.clone().normalize();
  const right = Math.abs(nn.y) > 0.9 ? V(1, 0, 0) : V().crossVectors(V(0, 1, 0), nn).normalize();
  const up = V().crossVectors(nn, right);
  const h = size / 2, base = geo.count, white = C('#ffffff');
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    geo.vert(c.clone().addScaledVector(right, sx * h).addScaledVector(up, sy * h), nn, (i + (sx + 1) / 2) / sheet.count, (sy + 1) / 2, white);
  }
  geo.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
}

// Framed pictures along both of the zone's walls (frame colours, then the picture) into vox and geo.
export function wallPictures(vox, geo, sheet, zone, rand, { frame = '#ffffff', inner = '#2fc6d8', size = 7.2, every = 44 } = {}) {
  const H = WORLD.halfX;
  for (const s of [-1, 1]) {
    for (let z = zone.maxZ - 30; z > zone.minZ + 20; z -= every + rand() * 18) {
      const y = 14 + rand() * 14, fx = s * (H - 0.3);
      vox.box(fx - s * 0.5, y - size * 0.64, z, 1.4, size * 1.28, size * 1.28, frame);
      vox.box(fx - s * 0.9, y - size * 0.54, z, 0.8, size * 1.08, size * 1.08, inner);
      tile(geo, sheet, V(fx - s * 1.33, y, z), V(-s, 0, 0), size, Math.floor(rand() * sheet.count));
    }
  }
}

export function tileMesh(geo, sheet) {
  const m = new THREE.Mesh(geo.build(), new THREE.MeshLambertMaterial({ map: sheet.tex }));
  m.receiveShadow = true;
  return m;
}

// ------------------------------------------------------------------ placing things

// A helper that finds free spots in the zone (not in the water, not on anything in `avoid`, not too
// close to what it has already placed).
export function spotter(zone, rand, avoid) {
  const placed = [];
  const H = WORLD.halfX;
  const free = (x, z, pad) => !avoid(x, z, pad) && !inCanal(zone, x, z, pad) && Math.abs(x) > 8;
  return {
    placed,
    free,
    take(x, z, r) { placed.push([x, z, r]); },
    find(pad, { inner = 14, tries = 30, zMin = zone.minZ + 8, zMax = zone.maxZ - 8 } = {}) {
      for (let i = 0; i < tries; i++) {
        const x = (rand() * 2 - 1) * (H - inner);
        const z = zMin + rand() * (zMax - zMin);
        if (!free(x, z, pad) || placed.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < pad + pr)) continue;
        placed.push([x, z, pad]);
        return [x, z];
      }
      return null;
    },
  };
}

// ------------------------------------------------------------------ the guardian

// A protector's behaviour: it wanders the far side of the zone's canal; when a player comes over
// onto its side it hurries at them and, close up, attacks (this.attack counts down from attackTime);
// if the player gets back over the canal it attacks the air from the bank once and goes back to
// wandering. It never crosses the canal. Subclasses build this.root / this.body and implement
// animate(dt, time, player).
export class Guardian {
  constructor(scene, zone, { avoid = () => false, walk = 7, run = 18, reach = 18, room = 14, attackTime = 1.4, start = null } = {}) {
    this.zone = zone;
    this.avoid = avoid;
    this.cfg = { walk, run, reach, room, attackTime };
    this.root = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.body);
    scene.add(this.root);
    this.pos = start ? V(start.x, 0, start.z) : V(-50, 0, zone.minZ + 80);
    this.heading = Math.PI;
    this.speed = 0;
    this.phase = 0;
    this.wait = 0;
    this.attack = 0;
    this.cooldown = 0;
    this.mode = 'patrol';
    this.target = this.pickTarget();
  }

  bankZ(x) { return canalZ(this.zone, x) - this.zone.canal.width / 2 - this.cfg.room - 2; }

  inside(x, z) {
    return Math.abs(x) < WORLD.halfX - this.cfg.room && z > this.zone.minZ + this.cfg.room && z < this.bankZ(x) && !this.avoid(x, z, this.cfg.room * 0.8);
  }

  pickTarget() {
    for (let i = 0; i < 40; i++) {
      const x = (Math.random() * 2 - 1) * (WORLD.halfX - 20);
      const z = this.zone.minZ + 20 + Math.random() * (this.bankZ(x) - this.zone.minZ - 20);
      if (this.inside(x, z)) return V(x, 0, z);
    }
    return V(0, 0, this.zone.minZ + 60);
  }

  update(dt, time, player) {
    const p = this.pos;
    const { walk, run, reach, attackTime } = this.cfg;
    let want = 0;
    let goal = this.target;
    const onMySide = player && player.z < canalZ(this.zone, player.x) - this.zone.canal.width / 2 - 2 && player.z > this.zone.minZ - 10;
    const toPlayer = player ? Math.hypot(player.x - p.x, player.z - p.z) : Infinity;
    this.cooldown = Math.max(0, this.cooldown - dt);

    if (this.attack > 0) {
      this.attack -= dt;
      if (player && (this.mode === 'chase' || toPlayer < 80)) goal = player;
    } else if (onMySide && toPlayer < 130) {
      this.mode = 'chase';
      goal = player;
      want = run;
      if (toPlayer < reach && this.cooldown <= 0) { this.attack = attackTime; this.cooldown = attackTime + 1.5; }
      else if (toPlayer < reach * 0.75) want = 0;
    } else if (this.mode === 'chase') {
      this.mode = 'patrol';
      if (toPlayer < 70) { this.attack = attackTime; this.cooldown = attackTime + 1.5; }
      this.target = this.pickTarget();
    } else if (this.wait > 0) {
      this.wait -= dt;
    } else {
      want = walk;
      if (Math.hypot(goal.x - p.x, goal.z - p.z) < 6) { this.wait = 1.5 + Math.random() * 3; this.target = this.pickTarget(); want = 0; }
    }

    const desired = Math.atan2(goal.x - p.x, goal.z - p.z);
    const dh = Math.atan2(Math.sin(desired - this.heading), Math.cos(desired - this.heading));
    const rate = this.mode === 'chase' ? 3 : 1.6;
    this.heading += Math.max(-rate * dt, Math.min(rate * dt, dh));
    if (Math.abs(dh) > 1.1) want *= 0.3;
    this.speed += (want - this.speed) * Math.min(1, dt * 3.5);
    const nx = p.x + Math.sin(this.heading) * this.speed * dt;
    const nz = p.z + Math.cos(this.heading) * this.speed * dt;
    if (this.inside(nx, nz)) { p.x = nx; p.z = nz; }
    else { this.speed *= 0.4; if (this.mode !== 'chase') this.target = this.pickTarget(); }

    this.root.position.set(p.x, 0, p.z);
    this.root.rotation.y = this.heading;
    this.phase += dt * (this.speed * 0.22 + (this.speed > 0.3 ? 0.4 : 0));
    // 0..1..0 over the attack
    this.strike = this.attack > 0 ? Math.sin((1 - this.attack / attackTime) * Math.PI) : 0;
    this.animate(dt, time, player);
  }

  animate() {}
}

// Blocky parts for the guardians: a box mesh with a shared standard material per colour.
const mats = new Map();
export function partMat(color, rough = 0.6, extra = {}) {
  const key = color + rough + JSON.stringify(extra);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra }));
  return mats.get(key);
}
export function part(parent, w, h, d, color, pos = V(), rot = null, rough = 0.6, extra = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), partMat(color, rough, extra));
  m.position.copy(pos);
  if (rot) m.rotation.set(rot.x, rot.y, rot.z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function joint(parent, pos) { const g = new THREE.Group(); g.position.copy(pos); parent.add(g); return g; }

export { Geo, V, C };


// Scale a guardian so it stands this tall (measured from its own model, feet on the ground).
export function fitHeight(root, height) {
  root.scale.setScalar(1);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const h = box.max.y - Math.min(0, box.min.y) || 1;
  root.scale.setScalar(height / h);
}
