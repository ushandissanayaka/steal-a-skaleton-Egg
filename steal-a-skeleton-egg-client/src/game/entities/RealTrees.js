// Realistic broadleaf trees: a tapering, slightly leaning trunk with furrowed bark and a flared foot,
// a few limbs reaching up and out, and a full crown made of many crossed leaf cards (a picture of a
// leaf cluster with see-through gaps), shaded darker inside and underneath and lighter on top, so the
// crown reads as round. All trees go into two meshes (bark and leaves), which cast real shadows.

import * as THREE from 'three';
import { V, C, Geo, smooth, lerp, barkTexture, leafClusterTexture } from '../util/realistic.js';

const LEAF_TINTS = ['#ffffff', '#e8f5d0', '#d6ecb8', '#f4ffe0'];

export class RealTrees {
  constructor() {
    this.bark = new Geo();
    this.leaves = new Geo();
  }

  // A tree standing at (x, z); scale 1 is about 26 units tall.
  add(x, z, scale = 1, rand = Math.random) {
    const H = (24 + rand() * 7) * scale;
    const R = (0.85 + rand() * 0.2) * scale;
    const leanA = rand() * Math.PI * 2, lean = (0.6 + rand() * 1.2) * scale;
    const trunkAt = (t) => V(x + Math.cos(leanA) * lean * t * t, t * H * 0.72, z + Math.sin(leanA) * lean * t * t);
    const barkCol = C('#ffffff').multiplyScalar(0.85 + rand() * 0.25);
    const barkColor = (t) => barkCol.clone().multiplyScalar(0.75 + 0.25 * smooth(0, 0.3, t));

    // the trunk, flared at the foot
    const pts = [];
    for (let k = 0; k <= 16; k++) pts.push(trunkAt(k / 16));
    this.bark.tube(pts, (t) => R * (1 - 0.6 * t) * (1 + 0.9 * Math.pow(Math.max(0, 1 - t / 0.12), 2)), barkColor, { radial: 9, uRepeat: 2, vUnit: 6 * scale });

    // the crown: one big cluster at the top and one at the end of each limb
    const top = trunkAt(1);
    const crownR = (5.6 + rand() * 2) * scale;
    const clusters = [{ c: top.clone().add(V(0, crownR * 0.55, 0)), r: crownR }];
    const limbs = 3 + Math.floor(rand() * 3);
    for (let i = 0; i < limbs; i++) {
      const t0 = 0.6 + rand() * 0.32;
      const a = (i / limbs) * Math.PI * 2 + rand() * 0.8;
      const out = (4.2 + rand() * 3) * scale;
      const s = trunkAt(t0);
      const e = s.clone().add(V(Math.cos(a) * out, (3.5 + rand() * 4) * scale, Math.sin(a) * out));
      const mid = s.clone().lerp(e, 0.5).add(V(0, 0.6 * scale, 0));
      const limb = new THREE.CatmullRomCurve3([s, mid, e]).getPoints(8);
      const r0 = R * (1 - 0.55 * t0) * 0.6;
      this.bark.tube(limb, (t) => r0 * (1 - 0.6 * t), barkColor, { radial: 6, uRepeat: 1, vUnit: 5 * scale });
      clusters.push({ c: e.add(V(0, 1 * scale, 0)), r: (3.4 + rand() * 1.8) * scale });
    }
    const center = clusters.reduce((acc, k) => acc.add(k.c), V()).divideScalar(clusters.length);
    const span = crownR * 1.6;

    for (const k of clusters) {
      const cards = Math.round(7 + k.r * 2.2 / scale);
      for (let i = 0; i < cards; i++) {
        // a point inside the cluster, more of them near its surface
        const dir = V(rand() - 0.5, (rand() - 0.4) * 0.8, rand() - 0.5).normalize();
        const p = k.c.clone().addScaledVector(dir, k.r * (0.35 + 0.6 * Math.sqrt(rand())));
        const size = k.r * (0.85 + rand() * 0.5);
        // light: higher up and further out is brighter
        const outward = p.clone().sub(center);
        const height = smooth(center.y - span * 0.6, center.y + span * 0.6, p.y);
        const lit = 0.55 + 0.3 * height + 0.15 * smooth(0, span, outward.length());
        const tint = C(LEAF_TINTS[Math.floor(rand() * LEAF_TINTS.length)]).multiplyScalar(lit);
        const normal = outward.lengthSq() > 1e-4 ? outward.normalize().add(V(0, 0.6, 0)).normalize() : V(0, 1, 0);
        this.card(p, size, rand() * Math.PI, tint, normal, rand);
      }
    }
  }

  // Two crossed quads of the leaf picture, turned by `turn`, all lit as if facing `normal`.
  card(p, size, turn, tint, normal, rand) {
    const tilt = (rand() - 0.5) * 0.6;
    for (let q = 0; q < 2; q++) {
      const a = turn + q * Math.PI / 2;
      const ax = V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(size / 2);
      const ay = V(-Math.sin(a) * tilt, 1, Math.cos(a) * tilt).normalize().multiplyScalar(size / 2);
      const base = this.leaves.count;
      const corners = [[-1, -1, 0, 0], [1, -1, 1, 0], [-1, 1, 0, 1], [1, 1, 1, 1]];
      for (const [sx, sy, u, v] of corners) {
        const vp = p.clone().addScaledVector(ax, sx).addScaledVector(ay, sy);
        this.leaves.vert(vp, normal, u, v, tint.clone().multiplyScalar(lerp(0.85, 1.05, v)));
      }
      this.leaves.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  build(scene) {
    const barkMat = new THREE.MeshStandardMaterial({ map: barkTexture(), vertexColors: true, roughness: 0.95 });
    const leafMat = new THREE.MeshStandardMaterial({
      map: leafClusterTexture(), vertexColors: true, roughness: 0.8, alphaTest: 0.45, side: THREE.DoubleSide,
    });
    const meshes = [new THREE.Mesh(this.bark.build(), barkMat), new THREE.Mesh(this.leaves.build(), leafMat)];
    meshes.forEach((m) => { m.castShadow = true; m.receiveShadow = true; scene.add(m); });
    return meshes;
  }
}
