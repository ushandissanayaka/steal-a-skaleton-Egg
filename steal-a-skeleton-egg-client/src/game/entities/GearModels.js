// The Shop's gear as 3D models: held in the hand (BloxityAvatar.setTool) and rendered into the Shop's
// pictures (icon3d.js).
//
//   bat        the Blocky Bat: a square wooden bat, taped grip, a lit stripe
//   ban        the Ban Hammer: a dark steel hammer with glowing cyan bands
//   freeze     the Freeze Gun: a blaster with three ice-blue barrels
//   megatread  the Mega Treadmill: a pink treadmill with a monitor for a console
//
// Each is built with its handle along +y from the origin (where the hand holds it), about 3 tall.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const mats = new Map();
const mat = (c, rough = 0.45, metal = 0.1) => {
  const k = `${c}|${rough}|${metal}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal }));
  return mats.get(k);
};
const glow = (c) => { const k = `g${c}`; if (!mats.has(k)) mats.set(k, new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); return mats.get(k); };
const rbox = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
function add(parent, geo, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}

function bat() {
  const g = new THREE.Group();
  // the grip, wrapped in tape, with a knob at its end
  add(g, new THREE.CylinderGeometry(0.13, 0.13, 1.5, 12), mat('#1c1c22', 0.8), 0, 0.75, 0);
  for (let i = 0; i < 5; i++) add(g, new THREE.TorusGeometry(0.14, 0.03, 6, 14), mat('#3a3e4a', 0.7), 0, 0.2 + i * 0.28, 0).rotation.x = Math.PI / 2;
  add(g, new THREE.SphereGeometry(0.2, 12, 8), mat('#1c1c22', 0.6), 0, 0, 0);
  // the barrel: square blocks of wood, wider towards the end, a glowing stripe and a cap
  const W = '#c8823a', W2 = '#a8652a';
  add(g, rbox(0.34, 0.6, 0.34, 0.06), mat(W2, 0.7), 0, 1.75, 0);
  add(g, rbox(0.46, 0.7, 0.46, 0.08), mat(W, 0.7), 0, 2.4, 0);
  add(g, rbox(0.58, 0.9, 0.58, 0.1), mat(W, 0.7), 0, 3.15, 0);
  add(g, rbox(0.6, 0.12, 0.6, 0.04), glow('#3ab0ff'), 0, 2.85, 0);
  add(g, rbox(0.52, 0.12, 0.52, 0.05), mat(W2, 0.7), 0, 3.66, 0);
  return g;
}

function banHammer() {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.12, 0.14, 2.6, 12), mat('#1a1a20', 0.6, 0.4), 0, 1.3, 0);
  for (const y of [0.4, 0.9, 1.4]) add(g, new THREE.CylinderGeometry(0.15, 0.15, 0.12, 12), glow('#3ae8ff'), 0, y, 0);
  // the head: a heavy drum lying across the handle, with glowing bands and flat faces
  const head = new THREE.Group();
  head.position.set(0, 2.9, 0);
  head.rotation.z = Math.PI / 2;
  g.add(head);
  add(head, new THREE.CylinderGeometry(0.62, 0.62, 2.0, 18), mat('#2a2c36', 0.35, 0.6));
  for (const y of [-0.62, 0, 0.62]) add(head, new THREE.CylinderGeometry(0.66, 0.66, 0.14, 18), glow('#3ae8ff'), 0, y, 0);
  for (const s of [-1, 1]) add(head, new THREE.CylinderGeometry(0.7, 0.7, 0.18, 18), mat('#5a5e6a', 0.3, 0.7), 0, s * 1.05, 0);
  return g;
}

function freezeGun() {
  const g = new THREE.Group();
  // the grip, angled back, and the body over it
  const grip = add(g, rbox(0.42, 1.2, 0.36, 0.1), mat('#1c1c22', 0.6), 0, 0.55, 0);
  grip.rotation.x = -0.25;
  add(g, rbox(0.5, 0.7, 1.9, 0.14), mat('#2a2e3a', 0.4, 0.3), 0, 1.35, 0.55);
  add(g, rbox(0.3, 0.2, 1.2, 0.06), glow('#5ae8ff'), 0, 1.75, 0.5);
  // three ice-blue barrels and frosty muzzles
  for (const [x, y] of [[-0.17, 1.42], [0.17, 1.42], [0, 1.15]]) {
    const b = add(g, new THREE.CylinderGeometry(0.13, 0.13, 1.1, 12), mat('#bfe8ff', 0.2, 0.3), x, y, 1.9);
    b.rotation.x = Math.PI / 2;
    const m = add(g, new THREE.CylinderGeometry(0.16, 0.16, 0.18, 12), glow('#8af4ff'), x, y, 2.45);
    m.rotation.x = Math.PI / 2;
  }
  add(g, rbox(0.12, 0.4, 0.3, 0.05), mat('#1c1c22', 0.5), 0, 0.95, 0.45); // the trigger guard
  return g;
}

function megaTreadmill() {
  const g = new THREE.Group();
  const P = '#c83a6a';
  add(g, rbox(2.2, 0.45, 4.2, 0.18), mat(P, 0.4, 0.2), 0, 0.3, 0);
  add(g, rbox(1.8, 0.08, 3.7, 0.04), mat('#1c1c22', 0.9), 0, 0.56, 0);
  for (const s of [-1, 1]) {
    add(g, new THREE.CylinderGeometry(0.09, 0.09, 2.4, 10), mat('#d8dce8', 0.3, 0.6), s * 1.0, 1.6, -1.6).rotation.x = 0.25;
    add(g, new THREE.CylinderGeometry(0.08, 0.08, 1.6, 10), mat('#d8dce8', 0.3, 0.6), s * 1.0, 2.4, -0.9).rotation.x = Math.PI / 2;
  }
  // the console: a wide monitor, its screen lit with tiles
  add(g, rbox(1.9, 1.5, 0.22, 0.1), mat('#1c1c22', 0.3, 0.3), 0, 3.2, -1.95);
  const cols = ['#ff5a5a', '#ffd23a', '#5ff04a', '#3ab0ff', '#c45cff', '#ff8ad8'];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) add(g, rbox(0.3, 0.3, 0.04, 0.06), glow(cols[(r * 4 + c) % cols.length]), (c - 1.5) * 0.42, 3.42 - r * 0.44, -1.82);
  return g;
}

const MAKERS = { bat, ban: banHammer, freeze: freezeGun, megatread: megaTreadmill, combo: () => {
  const g = new THREE.Group();
  const h = banHammer(); h.position.x = -0.8; h.rotation.z = 0.3; g.add(h);
  const f = freezeGun(); f.position.x = 0.9; f.rotation.y = -0.5; g.add(f);
  return g;
} };

export function buildGear(id) {
  const make = MAKERS[id];
  return make ? make() : new THREE.Group();
}
