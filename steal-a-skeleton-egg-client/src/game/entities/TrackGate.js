// The big steel gate where the track starts: two huge leaves of riveted steel hung on tall steel
// gateposts at the corners of the opening, both swung wide open onto the track, one on each side, lying
// back against the track's walls. Each leaf: a thick frame, an armoured lower panel of plates and rivets
// with a skull badge, a tall grille of bars above with X braces, spear points along the top, three big
// strap hinges and a drop bolt with a ring handle on its free edge.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { WORLD } from '../../shared/gameData.js';

const STEEL = '#7f8a97', STEEL_D = '#4b535f', STEEL_DD = '#30363f', STEEL_L = '#a9b4c1', RIVET = '#cfd6de';
const GOLD = '#e8b52e', GOLD_D = '#b8861a', BONE = '#efe8d6', BONE_D = '#cfc6b0';

const LEAF_W = 138;     // each leaf: together they close the 300 wide opening (with the posts)
const LEAF_H = 62;
const LEAF_T = 2.6;     // its thickness
const OPEN = 0.045;     // how far off the wall it stands open (radians): lying back against the wall
const POST = 12;        // the gateposts' width
const POST_H = 86;

let steelMat = null;
const material = () => steelMat || (steelMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.42 }));

// One leaf, built in its own frame: hinge on the z axis at the origin, the leaf running along -z, its
// track side facing +x (the leaf group is turned to face the track on its side).
function buildLeaf(v) {
  const W = LEAF_W, H = LEAF_H, T = LEAF_T, y0 = 1.2;
  const out = T / 2;                                       // the track face
  const at = (u) => -u;                                    // u along the leaf -> z
  const bx = (u, y, w, h, dx, d, c, o) => v.box(dx, y, at(u), d, h, w, c, o);
  // the frame: rails top, bottom and two middle ones; a thick stile at each end
  bx(W / 2, y0, W, 4.5, 0, T + 0.8, STEEL_D);
  bx(W / 2, y0 + H - 4, W, 4, 0, T + 0.8, STEEL_D);
  bx(W / 2, y0 + 20, W, 3, 0, T + 0.6, STEEL_D);
  bx(W / 2, y0 + 40, W, 3, 0, T + 0.6, STEEL_D);
  bx(2.5, y0, 5, H, 0, T + 1.2, STEEL_D);
  bx(W - 2.5, y0, 5, H, 0, T + 1.2, STEEL_D);
  // the armoured lower panel: steel plates with seams, rivets round each
  const PLATES = 6, pw = (W - 5) / PLATES;
  for (let i = 0; i < PLATES; i++) {
    const u0 = 2.5 + i * pw;
    bx(u0 + pw / 2, y0 + 4.5, pw - 0.6, 15.5, 0, T, i % 2 ? STEEL : '#86919e');
    bx(u0 + pw / 2, y0 + 5.5, pw - 3, 13.5, out * 0.2, T, i % 2 ? '#8b96a3' : '#919ca9');  // a raised face
    for (const y of [y0 + 6, y0 + 18]) for (let k = 0; k < 5; k++) bx(u0 + 2 + k * (pw - 4) / 4, y, 0.8, 0.8, out + 0.35, 0.7, RIVET);
  }
  // the grille: tall bars from the bottom rail up through the top, spear points over the top
  for (let u = 6; u < W - 4; u += 5.2) {
    bx(u, y0 + 20, 1.4, H - 20 + 4, 0, 1.4, STEEL_L);
    bx(u, y0 + H + 4, 2.4, 1.2, 0, 2.4, GOLD_D);           // a collar
    bx(u, y0 + H + 5.2, 1.8, 1.6, 0, 1.8, GOLD);           // the spear point, narrowing
    bx(u, y0 + H + 6.8, 1.1, 1.4, 0, 1.1, GOLD);
    bx(u, y0 + H + 8.2, 0.5, 1.0, 0, 0.5, '#ffd85a');
  }
  // X braces between the middle rails and between the top rails, one pair to each bay
  const BAYS = 4, bw = (W - 5) / BAYS;
  for (let i = 0; i < BAYS; i++) {
    const mid = 2.5 + bw * (i + 0.5);
    for (const [ya, yb] of [[y0 + 23, y0 + 40], [y0 + 43, y0 + H - 4]]) {
      const h = yb - ya, len = Math.hypot(bw, h), ang = Math.atan2(h, bw);
      for (const sg of [-1, 1]) v.box(out + 0.2, ya + h / 2 - 1.1, at(mid), 1, 2.2, len, STEEL_D, { rx: sg * ang });
      bx(mid, ya + h / 2 - 1.5, 3, 3, out + 0.6, 1, STEEL_DD);                       // where they cross
      bx(mid, ya + h / 2 - 0.5, 1, 1, out + 1.2, 0.6, RIVET);
    }
  }
  // rivets along the rails
  for (const y of [y0 + 2.2, y0 + H - 2, y0 + 21.5, y0 + 41.5]) for (let u = 4; u < W - 2; u += 4.4) bx(u, y - 0.4, 0.7, 0.8, out + 0.55, 0.6, RIVET);
  // the skull badge in the middle of the lower panel: a round gold-rimmed plate with a skull on it
  const cu = W / 2, cy = y0 + 12.2;
  for (const [w, h, c, d] of [[14, 10, GOLD_D, 0.5], [10, 14, GOLD_D, 0.5], [12.4, 8.4, STEEL_DD, 1], [8.4, 12.4, STEEL_DD, 1]])
    bx(cu, cy - h / 2, w, h, out + d / 2, d + 0.2, c);
  const sx = out + 1.3;
  bx(cu, cy - 1.5, 6.4, 5.4, sx, 1.2, BONE);               // the cranium
  bx(cu, cy - 3.6, 4.2, 2.2, sx, 1.2, BONE_D);             // the jaw
  for (const s of [-1, 1]) bx(cu + s * 1.5, cy + 0.1, 1.6, 1.6, sx + 0.45, 0.4, STEEL_DD); // the eyes
  bx(cu, cy - 1.3, 0.8, 0.9, sx + 0.45, 0.4, STEEL_DD);    // the nose
  for (let k = -1; k <= 1; k++) bx(cu + k * 1.1, cy - 3.5, 0.4, 1.2, sx + 0.45, 0.4, STEEL_DD); // teeth
  // the three strap hinges by the post: long straps ending in a point, barrels round the hinge pin
  for (const y of [y0 + 6, y0 + 30, y0 + 54]) {
    bx(11, y, 22, 3.4, out + 0.5, 1, STEEL_DD);
    bx(23, y + 0.6, 3, 2.2, out + 0.5, 1, STEEL_DD);
    for (let u = 4; u < 22; u += 5) bx(u, y + 1.2, 0.9, 1, out + 1.2, 0.5, RIVET);
    v.box(0, y - 1, 0.6, 4, 5.4, 4, STEEL_DD);
    v.box(0, y + 4.4, 0.6, 3, 0.8, 3, STEEL);
  }
  // the drop bolt and a ring handle on the free edge
  bx(W - 6, y0 - 1.2, 1.6, 26, out + 1, 1.6, STEEL_DD);
  bx(W - 6, y0 + 10, 4, 2.4, out + 0.6, 1.2, STEEL);
  bx(W - 6, y0 + 22, 3.4, 1.4, out + 1.4, 1.4, STEEL_L);   // its handle
  for (const [du, dy, w, h] of [[0, 30, 5, 1.2], [0, 35.6, 5, 1.2], [-2.6, 30, 1.2, 6.8], [2.6, 30, 1.2, 6.8]]) bx(W - 12 + du, y0 + dy, w, h, out + 1.6, 1, GOLD);
  bx(W - 12, y0 + 36.6, 2, 2, out + 0.8, 1, STEEL_DD);     // the ring's mount
}

// A tall steel gatepost: a heavy plinth, a riveted shaft with bands, a stepped cap and a gold ball spike.
function buildPost(v, x, z) {
  const P = POST;
  v.box(x, 0, z, P + 5, 4, P + 5, STEEL_DD);
  v.box(x, 4, z, P + 3, 2, P + 3, STEEL_D);
  v.box(x, 6, z, P, POST_H - 14, P, STEEL);
  for (let y = 14; y < POST_H - 10; y += 15) {
    v.box(x, y, z, P + 1.6, 2.4, P + 1.6, STEEL_D);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]])
      v.box(x + dx * (P / 2 + 0.6), y + 0.7, z + dz * (P / 2 + 0.6), 0.9, 1, 0.9, RIVET);
  }
  // panels sunk in each face, a lighter edge down each corner
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) v.box(x + dx * (P / 2 - 0.4), 6, z + dz * (P / 2 - 0.4), 1.2, POST_H - 14, 1.2, STEEL_L);
  const top = POST_H - 8;
  v.box(x, top, z, P + 4, 2.4, P + 4, STEEL_D);
  v.box(x, top + 2.4, z, P + 1.5, 2, P + 1.5, STEEL);
  v.box(x, top + 4.4, z, P - 2, 2, P - 2, STEEL_D);
  v.box(x, top + 6.4, z, 4, 1.6, 4, GOLD_D);
  v.box(x, top + 8, z, 5.4, 4.4, 5.4, GOLD);                // the ball
  v.box(x, top + 7.4, z, 4.2, 5.6, 4.2, GOLD);
  v.box(x, top + 12.4, z, 1.6, 3.4, 1.6, '#ffd85a');        // the spike
}

export function buildTrackGate(scene, physics) {
  const group = new THREE.Group();
  group.name = 'track-gate';
  const { halfX: X, lineZ, wallThickness: T } = WORLD;
  const posts = new Voxels();
  for (const s of [-1, 1]) {
    const px = s * (X - POST / 2), pz = lineZ - T - POST / 2;
    buildPost(posts, px, pz);
    physics.addBox(px - POST / 2 - 2.5, px + POST / 2 + 2.5, pz - POST / 2 - 2.5, pz + POST / 2 + 2.5);
    // the leaf: hung on the post's track side, swung open to lie back against the wall
    const v = new Voxels();
    buildLeaf(v);
    const mesh = v.mesh({ material: material() });
    const leaf = new THREE.Group();
    leaf.add(mesh);
    const hx = s * (X - LEAF_T / 2 - 4.2), hz = pz - POST / 2 - 1.5;
    leaf.position.set(hx, 0, hz);
    // swung open a little off the wall; the right leaf (s = 1) is its mirror image, its face to -x
    leaf.rotation.y = s * OPEN;
    if (s > 0) mesh.scale.x = -1;
    group.add(leaf);
    // it stops players walking through it: a strip along it (it stands nearly flat on the wall)
    const tipX = hx - s * Math.sin(OPEN) * LEAF_W;
    physics.addBox(Math.min(hx, tipX) - 2, Math.max(hx, tipX) + 2, hz - LEAF_W, hz);
  }
  const pm = posts.mesh({ material: material() });
  group.add(pm);
  scene.add(group);
  return group;
}
