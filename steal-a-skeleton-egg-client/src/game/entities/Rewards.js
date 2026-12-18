// What comes out of a stolen box once it is opened in your frame:
//
//   PCs: gaming PCs of many shapes, every one with fans that turn and coolant that flows round it:
//     tower    a glass tower: three fans down its front, a reservoir on top, a coolant loop
//     column   a white marble case between four columns, gold trim, glass all round, a glowing core
//     round    a drum-shaped PC lying in a great golden ring, its fans in its round face
//     machine  a black and gold clockwork machine: a clock face, turning gears, copper pipes
//     monolith a black slab lit red: three huge red fans, glowing seams, spikes on top
//   From Stage 1 to 3 the PCs stand about as tall as a player; from Stage 4 they are far bigger.
//   Trojan horses (from Stage 4): a black horse built of blocks on a wheeled base, its seams, eyes and
//     mane glowing purple, green or red.
//   Titans (from Stage 4, rare): giant robots as tall as the walls, black with blue, yellow or gold
//     armour, a see-through chest with gears turning and fans spinning inside it.
//
// buildReward(r) gives a group standing on y = 0 with userData.height (world units) and
// userData.update(dt) for its moving parts.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { rollPhone, buildPhone } from './Phones.js';
import { rollZonePhone } from './PhoneCatalog.js';
import { buildSkeleton, skeletonOf } from './Skeletons.js';

const DARK = '#15161c', DARK2 = '#22242c', GOLD = '#d8a020', WHITE = '#eef0f4';

// ------------------------------------------------------------------ shared parts

const mats = new Map();
// every surface glows a little in its own colour, so the things stand out at night
const lit = (c) => { const k = 'l' + c; if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.22 })); return mats.get(k); };
const glowM = (c) => { const k = 'g' + c; if (!mats.has(k)) mats.set(k, new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); return mats.get(k); };
let glassM = null;
const glass = () => (glassM ??= new THREE.MeshStandardMaterial({ color: '#a8d8ff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
const glowVoxMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const BOX = new THREE.BoxGeometry(1, 1, 1);
const box = (parent, x, y, z, w, h, d, mat, rot = null) => {
  const m = new THREE.Mesh(BOX, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y + h / 2, z);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(m);
  return m;
};

// A fan facing +z (or turned by the caller): a dark square frame, a lit ring and white blades round a
// hub. Its blades go in `spin` so the PC can turn them.
function fan(parent, x, y, z, r, color, spin, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  box(g, 0, -r - 0.15, -0.12, 2 * r + 0.3, 2 * r + 0.3, 0.2, lit(DARK));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, r * 0.09, 6, 24), glowM(color));
  g.add(ring);
  const blades = new THREE.Group();
  for (let k = 0; k < 7; k++) {
    const arm = new THREE.Group();
    arm.rotation.z = (k / 7) * Math.PI * 2;
    const b = new THREE.Mesh(BOX, lit('#e8eef6'));
    b.scale.set(r * 0.32, r * 0.78, 0.06);
    b.position.y = r * 0.45;
    b.rotation.y = 0.45;
    arm.add(b);
    blades.add(arm);
  }
  const hub = new THREE.Mesh(BOX, lit(DARK2));
  hub.scale.set(r * 0.32, r * 0.32, 0.2);
  blades.add(hub);
  g.add(blades);
  parent.add(g);
  spin.push({ o: blades, axis: 'z', speed: 7 + Math.random() * 3 });
  return g;
}

// A gear: a ring with teeth, turning round z.
function gear(parent, x, y, z, r, color, spin, speed = 1.2) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.75, r * 0.22, 6, 18), lit(color));
  g.add(ring);
  const n = Math.max(6, Math.round(r * 5));
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const t = new THREE.Mesh(BOX, lit(color));
    t.scale.set(r * 0.28, r * 0.3, r * 0.3);
    t.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
    t.rotation.z = a;
    g.add(t);
  }
  for (let k = 0; k < 3; k++) box(g, 0, -r * 0.06, 0, r * 1.5, r * 0.12, r * 0.15, lit(color), [0, 0, (k / 3) * Math.PI]);
  parent.add(g);
  spin.push({ o: g, axis: 'z', speed });
  return g;
}

// Coolant flowing round a loop of clear tube: glowing drops moving along the points of a path.
function coolant(parent, pts, color, flows) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(BOX, glass());
    m.scale.set(0.5, 0.5, len + 0.5);
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.clone().sub(a).normalize()); // along the tube (in its own space)
    parent.add(m);
  }
  const drops = [];
  for (let k = 0; k < 10; k++) {
    const d = new THREE.Mesh(BOX, glowM(color));
    d.scale.setScalar(0.34);
    parent.add(d);
    drops.push(d);
  }
  flows.push({ pts, drops, t: Math.random() });
}
function updateFlow(f, dt) {
  f.t = (f.t + dt * 0.18) % 1;
  const n = f.pts.length - 1;
  f.drops.forEach((d, k) => {
    const u = ((f.t + k / f.drops.length) % 1) * n, i = Math.floor(u);
    d.position.copy(f.pts[i]).lerp(f.pts[Math.min(n, i + 1)], u - i);
  });
}

// ------------------------------------------------------------------ PCs (built about 10 tall)

function pcTower(g, c, spin, flows) {
  const v = new Voxels(), gl = new Voxels();
  v.box(0, 0, 0, 6.4, 0.6, 5.4, DARK);                                       // the base and top
  v.box(0, 9.4, 0, 6.4, 0.6, 5.4, DARK);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) v.box(sx * 3, 0, sz * 2.5, 0.4, 10, 0.4, DARK2); // corner posts
  v.box(0, 0.6, -2.5, 6, 8.8, 0.3, DARK2);                                   // the back
  v.box(-1, 2.2, -2.2, 3.6, 6.2, 0.2, '#1f3a2a');                             // the motherboard
  v.box(-1.8, 6, -2, 1.6, 1.6, 0.6, '#c8ccd4');                               // the CPU block
  gl.box(-1.8, 6.6, -1.68, 1.1, 0.3, 0.1, c);
  for (let k = 0; k < 4; k++) gl.box(-0.2 + k * 0.35, 5.2, -2, 0.18, 2, 0.3, c); // RAM
  v.box(-1, 3.2, -1.2, 3.8, 0.8, 2.2, DARK);                                  // the graphics card
  gl.box(-1, 3.4, -0.08, 3.6, 0.15, 0.06, c);
  gl.box(0, 0.6, 2.55, 6, 0.15, 0.1, c);                                      // a lit strip along the bottom
  g.add(v.mesh({ flat: true }), gl.mesh({ material: glowVoxMat, castShadow: false }));
  for (const y of [2.4, 4.9, 7.4]) fan(g, 1.9, y, 2.2, 1.05, c, spin);       // three fans down the front
  const front = new THREE.Mesh(new THREE.PlaneGeometry(6, 8.8), glass());
  front.position.set(0, 5, 2.6); g.add(front);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(5, 8.8), glass());
  side.position.set(-3, 5, 0); side.rotation.y = Math.PI / 2; g.add(side);
  // the reservoir on top, full of glowing coolant, and the loop down through the case
  const res = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.6, 16), glass());
  res.position.set(0, 11.3, 0); g.add(res);
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.8, 16), glowM(c));
  liquid.position.set(0, 11, 0); g.add(liquid);
  box(g, 0, 12.6, 0, 3.2, 0.3, 3.2, lit(DARK));
  coolant(g, [V(0.6, 10, 0.6), V(0.6, 7.4, 1.2), V(-1.8, 7, -1.4), V(-1.8, 3.6, -1.4), V(1.2, 3.6, 1.2), V(1.2, 1.2, 1.2), V(-0.6, 1.2, 0.6), V(-0.6, 10, 0.6)], c, flows);
}

function pcColumn(g, c, spin, flows) {
  const v = new Voxels(), gl = new Voxels();
  v.box(0, 0, 0, 7.4, 0.8, 7.4, WHITE);
  v.box(0, 0.8, 0, 6.8, 0.3, 6.8, GOLD);
  v.box(0, 11, 0, 7.4, 0.9, 7.4, WHITE);
  v.box(0, 10.7, 0, 6.8, 0.3, 6.8, GOLD);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    v.box(sx * 3.2, 1.1, sz * 3.2, 1.1, 9.6, 1.1, '#f8f8fa');                  // the columns, fluted
    v.box(sx * 3.2, 1.1, sz * 3.2, 1.4, 0.5, 1.4, GOLD);
    v.box(sx * 3.2, 10.2, sz * 3.2, 1.4, 0.5, 1.4, GOLD);
  }
  v.box(0, 1.1, -2.6, 5, 9.6, 0.3, '#dfe2ea');
  v.box(0, 2.6, -2.2, 3, 2.4, 2.4, '#c8ccd4');                               // the power supply
  gl.box(0, 7, -1.6, 2.2, 2.2, 1.6, '#fff6c0');                               // the glowing core
  gl.box(0, 10.3, 3.25, 1.2, 0.5, 0.1, c);
  g.add(v.mesh({ flat: true }), gl.mesh({ material: glowVoxMat, castShadow: false }));
  fan(g, 0, 4.4, 1.6, 1.3, c, spin);
  fan(g, 0, 7.2, 1.6, 1.3, c, spin);
  for (const [x, z, ry] of [[0, 3.2, 0], [0, -3.2, 0], [3.2, 0, Math.PI / 2], [-3.2, 0, Math.PI / 2]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 9.4), glass());
    p.position.set(x, 5.9, z); p.rotation.y = ry; g.add(p);
  }
  coolant(g, [V(2.4, 1.6, 2.4), V(2.4, 9.8, 2.4), V(-2.4, 9.8, 2.4), V(-2.4, 1.6, 2.4), V(2.4, 1.6, 2.4)], c, flows);
}

function pcRound(g, c, spin, flows) {
  // the drum: a fat cylinder lying across, blue with a golden rim at each end, fans in its face
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 5, 24), lit('#1e3a8a'));
  drum.rotation.x = Math.PI / 2; drum.position.set(0, 4.6, 0); g.add(drum);
  for (const z of [-2.6, 2.6]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.35, 8, 28), lit(GOLD));
    rim.position.set(0, 4.6, z); g.add(rim);
  }
  const face = new THREE.Mesh(new THREE.CircleGeometry(3.3, 24), glass());
  face.position.set(0, 4.6, 2.62); g.add(face);
  fan(g, -1.3, 5.6, 2.3, 1.05, c, spin);
  fan(g, 1.3, 5.6, 2.3, 1.05, c, spin);
  const core = new THREE.Mesh(BOX, glowM(c)); core.scale.set(1.6, 1.2, 0.6); core.position.set(0, 2.6, 2.1); g.add(core);
  // the great ring standing round it, with rivets and a lamp at the top
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.7, 8, 32, Math.PI * 1.25), lit(GOLD));
  ring.position.set(0, 4.6, 0); ring.rotation.z = -Math.PI * 0.125; g.add(ring);
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI * 0.125 + (k / 9) * Math.PI * 1.25;
    box(g, Math.cos(a) * 5.6, 4.6 + Math.sin(a) * 5.6 - 0.2, 0.7, 0.4, 0.4, 0.2, lit('#3a2a10'));
  }
  box(g, 0, 10.1, 0, 2.4, 0.9, 1.6, lit(DARK));
  box(g, 0, 10.2, 0.85, 1.8, 0.6, 0.1, glowM('#ffffff'));
  box(g, 0, 0, 0, 7, 0.9, 5, lit(DARK2));
  coolant(g, [V(-3, 1, 2), V(-3, 4.6, 3), V(3, 4.6, 3), V(3, 1, 2)], c, flows);
}

function pcMachine(g, c, spin, flows) {
  const v = new Voxels(), gl = new Voxels();
  v.box(0, 0, 0, 8, 0.6, 6, '#8a5a32');
  v.box(0, 0.6, 0, 7.6, 8, 5.6, DARK);
  v.box(0, 8.6, 0, 8.4, 0.8, 6.4, '#c8783a');                                // the copper roof
  for (let k = 0; k < 9; k++) v.box(-3.6 + k * 0.9, 9.4, 0, 0.3, 0.5, 5.6, GOLD);  // its grate
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) v.box(sx * 3.8, 0.6, sz * 2.8, 0.4, 8, 0.4, GOLD);
  gl.box(-3.82, 1, 0, 0.1, 7, 0.25, '#ffb81a');                               // lit seams
  gl.box(0, 0.7, 2.85, 7.4, 0.15, 0.1, '#ffb81a');
  g.add(v.mesh({ flat: true }), gl.mesh({ material: glowVoxMat, castShadow: false }));
  // the clock face
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), lit('#f4f0e0'));
  clock.position.set(-1.8, 6.4, 2.82); g.add(clock);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.2, 6, 24), lit(GOLD)); rim.position.copy(clock.position); g.add(rim);
  const hand = new THREE.Group(); hand.position.set(-1.8, 6.4, 2.9); g.add(hand);
  box(hand, 0, 0, 0, 0.15, 1.2, 0.05, lit(DARK));
  spin.push({ o: hand, axis: 'z', speed: -0.8 });
  gear(g, 1.6, 6, 2.95, 1.4, GOLD, spin, 1.2);
  gear(g, 2.6, 3.4, 2.95, 1.0, '#c8783a', spin, -1.7);
  gear(g, 0.4, 3, 2.95, 0.8, GOLD, spin, 2.1);
  fan(g, -2, 2.8, 2.9, 1.0, c, spin);
  coolant(g, [V(4, 1, 2), V(4.4, 5, 2), V(4.4, 8, 0), V(4, 8, -2)], c, flows);
}

function pcMonolith(g, c, spin, flows) {
  const v = new Voxels(), gl = new Voxels();
  v.box(0, 0, 0, 7, 11, 6, '#0c0c10');
  v.box(0, 11, 0, 6, 0.5, 5, '#16161c');
  for (let k = 0; k < 5; k++) v.box(-2.4 + k * 1.2, 11.5, -1 + (k % 2) * 1.4, 0.7, 1.6 + (k % 3) * 0.8, 0.7, '#1e1e26');  // spikes on top
  for (const sx of [-1, 1]) gl.box(sx * 3.52, 0.4, 0, 0.06, 10.2, 0.25, c);       // red seams
  gl.box(0, 10.6, 3.02, 6.6, 0.18, 0.06, c);
  for (let k = 0; k < 6; k++) gl.box(-3.52, 1 + k * 1.6, 1.6, 0.06, 0.3, 1.8, c);
  g.add(v.mesh({ flat: true }), gl.mesh({ material: glowVoxMat, castShadow: false }));
  for (const y of [2.4, 5.4, 8.4]) fan(g, 0.8, y, 3.05, 1.35, c, spin);
  box(g, -2.2, 1.2, 3.0, 1.4, 8.6, 0.1, glowM(c));
  coolant(g, [V(-2.6, 1, 3.4), V(-2.6, 10, 3.4)], c, flows);
}

// A modern gaming case (the Shop's crate PCs): a body in its colour, a glass front and side, three fans
// down the front, a graphics card, RAM and a coolant loop lit in its glow colour. rgb: every fan and
// the strip under it in a different colour (the Divine PC). About 10 tall.
function pcCase(g, c, spin, flows, o = {}) {
  const body = o.body || DARK, rgb = o.rgb;
  const RGB = ['#ff2bd6', '#39ff6a', '#19e6ff', '#ffd23a', '#ff8a1f', '#c04bff'];
  const v = new Voxels(), gl = new Voxels();
  const W = 6.2, H = 10, D = 5.8;
  const dark = new THREE.Color(body).getHSL({}).l < 0.4 ? DARK2 : '#c8ccd4'; // the shroud, a shade off the body
  v.box(0, 0, 0, W, 0.7, D, body);
  v.box(0, H - 0.7, 0, W, 0.7, D, body);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) v.box(sx * (W / 2 - 0.2), 0, sz * (D / 2 - 0.2), 0.4, H, 0.4, body);
  v.box(0, 0.7, -D / 2 + 0.15, W - 0.3, H - 1.4, 0.3, body);                  // the back
  v.box(-W / 2 + 0.15, 0.7, 0, 0.3, H - 1.4, D - 0.3, body);                  // the closed side
  v.box(0, 0.7, 0.2, W - 0.4, 2.1, D - 0.6, dark);                            // the power-supply cover
  v.box(-0.6, 3.1, -D / 2 + 0.45, 4.2, 5.8, 0.2, '#1a1c22');                  // the motherboard
  v.box(-1.4, 6.6, -D / 2 + 0.6, 1.5, 1.5, 0.8, '#c8ccd4');                    // the CPU block
  gl.box(-1.4, 7.2, -D / 2 + 1.02, 1.0, 0.3, 0.1, c);
  for (let k = 0; k < 4; k++) gl.box(0.2 + k * 0.32, 5.6, -D / 2 + 0.6, 0.16, 2.1, 0.3, rgb ? RGB[k] : c); // RAM
  v.box(-0.6, 3.6, -0.6, 4.4, 1.0, 2.8, DARK2);                               // the graphics card
  gl.box(-0.6, 3.7, 0.82, 4.2, 0.16, 0.06, c);
  if (rgb) for (let k = 0; k < 6; k++) gl.box(-2.4 + k * 0.9, 2.82, D / 2 - 0.35, 0.9, 0.18, 0.1, RGB[k]);
  else gl.box(0, 2.82, D / 2 - 0.35, W - 0.6, 0.18, 0.1, c);
  g.add(v.mesh({ flat: true }), gl.mesh({ material: glowVoxMat, castShadow: false }));
  [3.9, 6.1, 8.3].forEach((y, k) => fan(g, W / 2 - 1.3, y, D / 2 - 0.3, 0.95, rgb ? RGB[k * 2] : c, spin));
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, H - 1.4), glass());
  front.position.set(0, H / 2, D / 2); g.add(front);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.4, H - 1.4), glass());
  side.position.set(W / 2, H / 2, 0); side.rotation.y = Math.PI / 2; g.add(side);
  coolant(g, [V(-1.4, 7, -1.6), V(-1.4, 8.6, 0.4), V(1.2, 8.6, 1.2), V(1.2, 3.2, 1.2), V(-2.4, 3.2, 0.4), V(-2.4, 7, -1.2), V(-1.4, 7, -1.6)], c, flows);
}

// a wing of long feathers (or bat skin) fanning up from (x, y, z), on side s (-1 left, 1 right)
function wing(g, x, y, z, s, color, color2, bat = false) {
  const w = new THREE.Group();
  w.position.set(x, y, z);
  w.rotation.y = -s * 0.5;
  for (let k = 0; k < 6; k++) {
    const len = 3 + k * 0.75, a = 0.15 + k * 0.2;
    const f = new THREE.Group();
    f.rotation.z = s * a;
    box(f, s * len / 2, 0, 0, len, bat ? 0.35 : 0.9, 0.22, lit(k % 2 ? color : color2));
    if (bat) box(f, s * len / 2, -1.3, 0, len * 0.9, 2.2, 0.1, lit(color2));
    w.add(f);
  }
  g.add(w);
  return w;
}

// ------------------------------------------------------------------ the Shop's limited PCs
// Both are a wide cube of a case on a round pedestal, every edge of it lit, its insides glowing
// through glass: big fans, a graphics card, RAM, pipes.
//   Demon PC: black, lit red. Great curved bone horns from its top corners, white spikes along its top
//     edges, red bat wings spreading from the back, white claws round its foot, a tail.
//   Angel PC: white, lit gold. White feathered wings with gold tips, a gold halo over it, gold spikes
//     like a crown along its top, clouds round its pedestal.

const DS = (c, extra = {}) => { const k = 'ds' + c; if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, ...extra })); return mats.get(k); };

// a box centred at (x, y, z), turned so its height runs along the direction (dx, dy) in x-y
function beam(parent, x, y, z, w, len, d, mat, dx, dy, ry = 0) {
  const m = new THREE.Mesh(BOX, mat);
  m.scale.set(w, len, d);
  m.position.set(x, y, z);
  m.rotation.set(0, ry, Math.atan2(-dx, dy), 'YXZ');
  parent.add(m);
  return m;
}

function spike(parent, x, y, z, r, h, mat, rx = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mat);
  m.position.set(x, y + h / 2, z);
  m.rotation.set(rx, 0, rz);
  parent.add(m);
  return m;
}

// the case: W wide, H tall, D deep, standing on y = 0
function bigCase(g, spin, flows, { body, trim, glow, fans }) {
  const W = 9, H = 8.4, D = 7;
  const v = new Voxels(), gl = new Voxels();
  v.box(0, 0, 0, W, 0.6, D, body);
  v.box(0, H - 0.6, 0, W, 0.6, D, body);
  v.box(0, 0.6, -D / 2 + 0.2, W - 0.4, H - 1.2, 0.4, body);              // the back
  v.box(-W / 2 + 0.2, 0.6, 0, 0.4, H - 1.2, D - 0.4, body);              // the closed side
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) v.box(sx * (W / 2 - 0.25), 0, sz * (D / 2 - 0.25), 0.5, H, 0.5, body);
  // every edge lit
  const E = 0.16;
  for (const y of [0.02, H - E]) for (const sz of [-1, 1]) gl.box(0, y, sz * (D / 2 + 0.01), W + 0.04, E, E, glow);
  for (const y of [0.02, H - E]) for (const sx of [-1, 1]) gl.box(sx * (W / 2 + 0.01), y, 0, E, E, D + 0.04, glow);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) gl.box(sx * (W / 2 + 0.01), 0, sz * (D / 2 + 0.01), E, H, E, glow);
  // a lit frame round the front glass and the trim inside it
  gl.box(0, H - 1.05, D / 2 - 0.1, W - 1.2, 0.12, 0.08, glow);
  gl.box(0, 1.05, D / 2 - 0.1, W - 1.2, 0.12, 0.08, glow);
  v.box(0, 0.6, 0.4, W - 0.8, 2.2, D - 1.2, trim);                        // the power-supply cover
  for (let k = 0; k < 6; k++) v.box(-3.2 + k * 1.1, 1.2, D / 2 - 0.75, 0.7, 1.0, 0.1, k % 2 ? body : trim); // its vents
  v.box(-1.2, 3, -D / 2 + 0.5, 5.2, 4.8, 0.2, '#14141a');                  // the motherboard
  v.box(-1.2, 3.4, -0.6, 5.6, 1.1, 3.6, trim);                            // the graphics card
  gl.box(-1.2, 3.5, 1.22, 5.4, 0.16, 0.06, glow);
  gl.box(-1.2, 4.5, -0.6, 5.4, 0.08, 3.4, glow);
  for (let k = 0; k < 4; k++) gl.box(-0.6 + k * 0.4, 5.4, -D / 2 + 0.75, 0.2, 2.2, 0.3, glow);   // RAM
  v.box(-2.6, 6.2, -D / 2 + 0.9, 1.8, 1.8, 0.9, '#c8ccd4');               // the CPU block
  gl.box(-2.6, 6.9, -D / 2 + 1.38, 1.3, 0.3, 0.06, glow);
  g.add(v.mesh({ flat: true }), gl.mesh({ material: glowVoxMat, castShadow: false }));
  // fans: two big ones down the front's right, two along the top inside, two on the open side
  for (const y of [3.7, 6.3]) fan(g, W / 2 - 1.6, y, D / 2 - 0.25, 1.15, fans, spin);
  for (const x of [-2.6, -0.2]) fan(g, x, H - 0.7, 0.4, 1.0, fans, spin).rotation.x = -Math.PI / 2;
  for (const z of [-1.4, 1.4]) fan(g, W / 2 - 0.25, 4.6, z, 1.05, fans, spin, Math.PI / 2);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.6, H - 1.2), glass());
  front.position.set(0, H / 2, D / 2); g.add(front);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.6, H - 1.2), glass());
  side.position.set(W / 2, H / 2, 0); side.rotation.y = Math.PI / 2; g.add(side);
  coolant(g, [V(-2.6, 6.6, -2.2), V(-2.6, 7.4, 1.6), V(2.6, 7.4, 1.6), V(2.6, 3.2, 1.6), V(-3.6, 3.2, 1.0), V(-3.6, 6.6, -2.0), V(-2.6, 6.6, -2.2)], glow, flows);
  return { W, H, D };
}

// the round pedestal it stands on: a dark disc, a lit ring round its edge and lit spokes
function pedestal(g, dark, glow, r = 7) {
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.4, 0.9, 32), lit(dark));
  disc.position.y = 0.45; g.add(disc);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r - 1.4, r - 1.4, 0.2, 32), lit(new THREE.Color(dark).getHSL({}).l < 0.3 ? '#1c1c22' : '#e8e8ee'));
  top.position.y = 0.95; g.add(top);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r - 0.2, 0.16, 6, 48), glowM(glow));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.92; g.add(ring);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(r - 1.5, 0.1, 6, 48), glowM(glow));
  inner.rotation.x = Math.PI / 2; inner.position.y = 1.06; g.add(inner);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    box(g, Math.cos(a) * (r - 0.7), 0.3, Math.sin(a) * (r - 0.7), 0.9, 0.35, 0.3, glowM(glow), [0, -a, 0]);
  }
  return 1.05; // how high its top is
}

// a horn: a crescent from (x, y) curving up and in, white bone, ridged
function horn(g, s, x, y, z, Rx, Ry, mat, mat2) {
  const n = 12;
  const at = (a) => [x - s * Rx + s * Rx * Math.cos(a), y + Ry * Math.sin(a)];
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * 2.0, a1 = ((k + 1) / n) * 2.0;
    const [x0, y0] = at(a0), [x1, y1] = at(a1);
    const t = k / n, w = 1.5 * (1 - t) + 0.25;
    beam(g, (x0 + x1) / 2, (y0 + y1) / 2, z, w, Math.hypot(x1 - x0, y1 - y0) + 0.25, w, k % 3 === 2 ? mat2 : mat, x1 - x0, y1 - y0);
  }
}

// a bat wing: dark ribs fanning out from its shoulder, red skin between them with scalloped edges
function batWing(g, s, x, y, z, rib, skin) {
  const w = new THREE.Group();
  w.position.set(x, y, z);
  w.rotation.y = -s * 0.75;
  const tips = [];
  for (let k = 0; k < 5; k++) {
    const a = 0.2 + k * 0.38, len = 9 - Math.abs(k - 1.5) * 1.1;
    const tx = s * Math.cos(a) * len, ty = Math.sin(a) * len;
    beam(w, tx / 2, ty / 2, 0, 0.35, len, 0.3, lit(rib), tx, ty);
    tips.push([tx, ty]);
  }
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  tips.forEach(([tx, ty], k) => {
    shape.lineTo(tx, ty);
    if (k < tips.length - 1) { const [nx, ny] = tips[k + 1]; shape.quadraticCurveTo((tx + nx) * 0.32, (ty + ny) * 0.32, nx, ny); }
  });
  shape.lineTo(0, 0);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), DS(skin));
  w.add(m);
  // little claw hooks at the rib tips
  tips.forEach(([tx, ty]) => spike(w, tx, ty - 0.2, 0, 0.18, 0.7, lit('#f0e8dc')));
  g.add(w);
}

// an angel wing: rows of long white feathers, gold at their tips
function angelWing(g, s, x, y, z) {
  const w = new THREE.Group();
  w.position.set(x, y, z);
  w.rotation.y = -s * 0.7;
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 7; k++) {
      const a = 0.25 + k * 0.24, len = (8.5 - row * 2.2) * (1 - Math.abs(k - 3) * 0.06);
      const f = new THREE.Group();
      f.rotation.z = s * (Math.PI / 2 - a) * -1 + (s > 0 ? 0 : 0);
      f.rotation.z = s > 0 ? a : Math.PI - a;
      box(f, len / 2, -0.5 - row * 0.1, row * 0.15, len, 1.0, 0.18, lit(row === 0 ? '#ffffff' : '#f0f4fa'));
      box(f, len - 0.6, -0.5, row * 0.15 + 0.02, 1.3, 1.05, 0.2, lit(row === 0 ? '#ffd23a' : '#ffe48a'));
      w.add(f);
    }
  }
  g.add(w);
}

// The Demon PC's colours. Its shape is the same in every colour (see DEMON_COLOURS).
export const DEMON_RED = { body: '#0d0a0c', trim: '#1c1418', glow: '#ff1a2a', fans: '#ff2a3c', bone: '#ece4d6', bone2: '#d8ccb8', rib: '#2a0408', skin: '#b0101e', tail: '#8a0a14', base: '#111' };

function pcDemon(g, c, spin, flows, r = {}) {
  const P = { ...DEMON_RED, ...(r.palette || {}) };
  const base = pedestal(g, P.base, P.glow);
  const body = new THREE.Group();
  body.position.y = base;
  g.add(body);
  const { W, H, D } = bigCase(body, spin, flows, { body: P.body, trim: P.trim, glow: P.glow, fans: P.fans });
  const bone = lit(P.bone), bone2 = lit(P.bone2);
  for (const s of [-1, 1]) {
    horn(body, s, s * (W / 2 - 0.6), H, 0.2, 2.4, 6.5, bone, bone2);
    batWing(body, s, s * (W / 2 - 1), H - 0.6, -D / 2, P.rib, P.skin);
    // claws curling up round the foot, at the corners and between them
    for (const z of [-D / 2, -0.8, D / 2]) {
      const zc = z === -0.8 ? z : z + (z > 0 ? 0.2 : -0.2);
      spike(body, s * (W / 2 + 0.3), -0.2, zc, 0.35, 2.2, bone, z > 0 ? 0.5 : z < -1 ? -0.5 : 0, -s * 0.5);
    }
  }
  for (let k = 0; k < 3; k++) spike(body, -2.6 + k * 2.6, -0.2, D / 2 + 0.3, 0.35, 2, bone, 0.55, 0);
  // white spikes all along the top edges
  for (let k = 0; k < 9; k++) for (const sz of [-1, 1]) spike(body, -W / 2 + 0.5 + k * ((W - 1) / 8), H, sz * (D / 2 - 0.1), 0.22, 1.1, bone);
  for (let k = 1; k < 6; k++) for (const sx of [-1, 1]) spike(body, sx * (W / 2 - 0.1), H, -D / 2 + k * (D / 6), 0.22, 1.1, bone);
  // a red tail curling out from the back
  for (let k = 0; k < 10; k++) {
    const t = k / 9;
    box(body, W / 2 + 0.6 + Math.sin(t * 3) * 1.4, 0.4 + t * 2.6, -D / 2 - 0.8 - t * 2.4, 0.55 - t * 0.25, 0.55, 0.55 - t * 0.25, lit(P.tail));
  }
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 3), glowM(P.fans));
  tip.position.set(W / 2 + 0.6 + Math.sin(3) * 1.4, 3.6, -D / 2 - 3.3);
  body.add(tip);
}

function pcAngel(g, c, spin, flows) {
  const base = pedestal(g, '#f4f4f8', '#ffd23a');
  // clouds round the pedestal
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2, r = 7 + (k % 2) * 0.8;
    box(g, Math.cos(a) * r, -0.2, Math.sin(a) * r, 2.6, 1.4 + (k % 3) * 0.4, 2.4, lit('#ffffff'), [0, a, 0]);
  }
  const body = new THREE.Group();
  body.position.y = base;
  g.add(body);
  const { W, H, D } = bigCase(body, spin, flows, { body: '#f6f6fa', trim: '#e4e6ee', glow: '#ffc21a', fans: '#19e6ff' });
  const gold = lit('#ffc21a');
  for (const s of [-1, 1]) {
    angelWing(body, s, s * (W / 2 - 1), H - 0.8, -D / 2);
    for (const sz of [-1, 1]) {
      box(body, s * (W / 2 + 0.2), 0, sz * (D / 2 + 0.2), 0.9, H + 0.4, 0.9, gold);               // gold columns
      box(body, s * (W / 2 + 0.2), H + 0.4, sz * (D / 2 + 0.2), 1.4, 0.6, 1.4, lit('#ffe48a'));
    }
  }
  // a crown of gold spikes along the top edges, a gold halo turning over it
  for (let k = 0; k < 9; k++) for (const sz of [-1, 1]) spike(body, -W / 2 + 0.5 + k * ((W - 1) / 8), H, sz * (D / 2 - 0.1), 0.24, k % 2 ? 0.9 : 1.6, gold);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 8, 32), glowM('#ffe14a'));
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, H + 3.6, 0);
  body.add(halo);
  spin.push({ o: halo, axis: 'z', speed: 0.8 });
}

const PC_BUILDERS = { tower: pcTower, column: pcColumn, round: pcRound, machine: pcMachine, monolith: pcMonolith, case: pcCase, demon: pcDemon, angel: pcAngel };
const PC_UNIT = { case: 10.2, demon: 16, angel: 16, column: 12 };

// A PC out of the Shop's Hacker Crate (see HACKER_CRATE), or a limited one (demon / angel).
// Everything that was a PC is a phone now (Phones.js). The Hacker Crate's phones, by id: their type.
const CRATE_TYPE = { frost: 'slab', ice: 'mini', hacker: 'gaming', midas: 'pro', inferno: 'ultra', divine: 'fold' };
export function crateReward(pc) {
  return { kind: 'phone', variant: CRATE_TYPE[pc.id] || 'slab', brand: '', model: pc.name, name: pc.name, hacker: true, rarity: pc.tier, color: pc.body, body: pc.glow, rgb: !!pc.rgb, height: 9 };
}
// The limited phones: the Angel (white and gold, wings and a halo) and the Demon (horns, bat wings, a tail).
export function limitedReward(item) {
  if (item.theme === 'angel') return { kind: 'phone', variant: 'angel', brand: '', model: item.name, name: item.name, hacker: true, rarity: item.tier, color: '#fbf8f0', body: '#ffcf4a', height: 18 };
  return { kind: 'phone', variant: 'demon', brand: '', model: item.name, name: item.name, hacker: true, rarity: item.tier, color: '#0d0a0c', body: '#ff1a2a', height: 18 };
}

// A thing saved before everything became phones (a PC, a trojan horse, a titan) turned into the phone
// that takes its place: the same size and colours, a matching type, and "PC" in its name made "Phone".
const OLD_TYPE = { tower: 'gaming', column: 'pro', round: 'fold', machine: 'brick', monolith: 'ultra', case: 'slab', demon: 'demon', angel: 'angel' };
export function asPhone(r) {
  if (!r || r.kind === 'phone') return r;
  const variant = r.kind === 'horse' ? 'flip' : r.kind === 'titan' ? 'ultra' : OLD_TYPE[r.variant] || 'slab';
  const name = String(r.name || 'Hacker').replace(/\bPCs?\b/g, 'Hacker').replace('Trojan Horse', 'Trojan Hacker').replace(/Titan$/, 'Titan Hacker');
  const looks = variant === 'angel' ? { color: '#fbf8f0', body: '#ffcf4a' }
    : variant === 'demon' ? { color: r.palette?.body || '#0d0a0c', body: r.color || '#ff1a2a', palette: r.palette }
    : { color: r.body || '#15161c', body: r.color || '#19e6ff' };
  return { kind: 'phone', variant, brand: '', model: name, name, hacker: true, rarity: r.rarity || 'Common', rgb: !!r.rgb, height: r.height || 9, ...looks };
}
const PC_NAMES = { tower: 'Slime Tower PC', column: 'Column PC', round: 'Anchor PC', machine: 'Clockwork PC', monolith: 'Monolith PC' };

// ------------------------------------------------------------------ the trojan horse (built about 12 tall)

function trojanHorse(g, c, spin) {
  const v = new Voxels(), gl = new Voxels();
  const B = '#141418', B2 = '#1e1e26';
  // the base on four wheels
  v.box(0, 1.2, 0, 6, 0.8, 10, '#3a2a20');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.6, 14), lit('#2a2026'));
    w.rotation.z = Math.PI / 2; w.position.set(sx * 3.2, 1.2, sz * 3.6); g.add(w);
    const hubm = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.7, 8), glowM(c));
    hubm.rotation.z = Math.PI / 2; hubm.position.copy(w.position); g.add(hubm);
  }
  // legs, body, neck, head: blocks of black with glowing seams between them
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    v.box(sx * 1.6, 2, sz * 3.2, 1.3, 4.6, 1.3, B2);
    gl.box(sx * 1.6, 4.2, sz * 3.2, 1.36, 0.15, 1.36, c);
  }
  v.box(0, 6.4, 0, 4.4, 3.6, 8.4, B);
  for (const z of [-2.8, 0, 2.8]) gl.box(0, 6.4, z, 4.48, 3.64, 0.15, c);       // rings of light round the body
  gl.box(0, 6.35, 0, 1.6, 0.1, 3.2, c);                                       // the hatch underneath
  v.box(0, 9, 3.6, 2.6, 4.6, 2.6, B2, { rx: -0.45 });                         // the neck
  v.box(0, 12, 5.4, 2.8, 2.6, 4.4, B);                                        // the head
  gl.box(0, 12.6, 5.4, 2.86, 0.15, 4.46, c);
  for (const sx of [-1, 1]) {
    gl.box(sx * 1.42, 12.9, 6.6, 0.1, 0.6, 0.9, c);                            // eyes
    v.box(sx * 0.8, 14.4, 4.2, 0.6, 1.2, 0.6, B2);                             // ears
  }
  for (let k = 0; k < 6; k++) gl.box(0, 10 + k * 0.6, 2.8 + k * 0.45, 0.6, 1.2, 0.6, c); // the mane
  for (let k = 0; k < 4; k++) gl.box(0, 6.4 - k * 0.8, -4.4 - k * 0.3, 0.5, 0.9, 0.5, c); // the tail
  g.add(v.mesh({ flat: true }), gl.mesh({ material: glowVoxMat, castShadow: false }));
}

// ------------------------------------------------------------------ the titan (built about 20 tall)

function titan(g, c, spin, flows, rig) {
  const B = '#121216', B2 = '#1c1c22';
  const part = (parent, x, y, z, w, h, d, m) => box(parent, x, y, z, w, h, d, m);
  // legs
  for (const s of [-1, 1]) {
    part(g, s * 2, 0, 0.4, 2.6, 1, 3.6, lit(c));                  // feet
    part(g, s * 2, 1, 0, 2, 4, 2.2, lit(B2));                    // shins
    part(g, s * 2, 2.2, 1.12, 1.4, 1.6, 0.1, glowM(c));
    part(g, s * 2, 5, 0, 2.4, 3.6, 2.6, lit(B));                 // thighs
    part(g, s * 2, 4.6, 0, 2.8, 0.9, 2.9, lit(c));               // knees
  }
  part(g, 0, 8.4, 0, 6, 1.8, 3.4, lit(B2));                       // hips
  // the torso, its chest a window into the machinery
  const torso = new THREE.Group(); torso.position.y = 10.2; g.add(torso);
  rig.torso = torso;
  part(torso, 0, 0, -0.6, 7.4, 6.6, 3.4, lit(B));
  part(torso, 0, 0, 1.1, 7.4, 1.2, 0.6, lit(c));                  // the armour round the window
  part(torso, 0, 5.4, 1.1, 7.4, 1.2, 0.6, lit(c));
  for (const s of [-1, 1]) part(torso, s * 3.3, 1.2, 1.1, 0.8, 4.2, 0.6, lit(c));
  gear(torso, -1.2, 3.6, 0.6, 1.3, GOLD, spin, 0.9);
  gear(torso, 1.4, 2.2, 0.6, 0.9, GOLD, spin, -1.4);
  fan(torso, 1.4, 4.4, 0.7, 0.75, c, spin);
  fan(torso, -1.4, 1.4, 0.7, 0.6, c, spin);
  part(torso, 0, 2.4, 0.1, 1.2, 1.2, 0.6, glowM('#ffffff'));      // the glowing heart
  const win = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 4.2), glass());
  win.position.set(0, 3.3, 1.42); torso.add(win);
  coolant(torso, [V(-2.6, 1.4, 0.9), V(-2.6, 5, 0.9), V(2.6, 5, 0.9), V(2.6, 1.4, 0.9)], c, flows);
  // shoulders and arms
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 4.6, 5.6, -0.4); torso.add(arm);
    rig[s < 0 ? 'armL' : 'armR'] = arm;
    part(arm, s * 0.4, -0.4, 0, 3.4, 2.4, 3.6, lit(c));           // the shoulder pad
    part(arm, s * 0.4, -4.6, 0, 1.8, 4.2, 2, lit(B2));
    part(arm, s * 0.4, -5.4, 0, 2.2, 0.8, 2.3, lit(c));           // the elbow
    part(arm, s * 0.4, -9, 0, 1.8, 3.6, 2, lit(B));
    part(arm, s * 0.4, -10.4, 0.2, 2.2, 1.6, 2.4, lit(B2));       // the fist
    part(arm, s * 0.4, -8, 1.02, 1, 1.6, 0.1, glowM(c));
  }
  // the head
  const head = new THREE.Group(); head.position.set(0, 6.6, -0.4); torso.add(head);
  rig.head = head;
  part(head, 0, 0, 0, 3, 2.8, 3, lit(B2));
  part(head, 0, 1.1, 1.52, 2.4, 0.6, 0.1, glowM(c));              // the visor
  part(head, 0, 2.8, 0, 3.4, 0.6, 3.4, lit(c));
  part(head, 1.1, 3.4, 0, 0.3, 1.6, 0.3, lit(B2));                // an antenna
  part(head, 1.1, 5, 0, 0.5, 0.5, 0.5, glowM(c));
}

// ------------------------------------------------------------------ choosing and building

const PC_ACCENTS = ['#39ff6a', '#19e6ff', '#ff2bd6', '#ff2a3c', '#ffd23a', '#c04bff'];
const HORSES = [{ c: '#a84aff', n: 'Purple' }, { c: '#39ff6a', n: 'Green' }, { c: '#ff2a3c', n: 'Red' }];
const TITANS = [{ c: '#2d7bff', n: 'Blue' }, { c: '#ffd23a', n: 'Yellow' }, { c: GOLD, n: 'Gold' }];
const pick = (list, rand) => list[Math.floor(rand() * list.length)];

// What an egg from this stage hatches into: always a phone now (Phones.js). (The PCs, horses and
// titans here are still built for the ones already in players' saves, and for the shop's crates.)
// (each stage's eggs hatch into that stage's 8 phones, the ones its Phone Index page shows)
export function rollReward(zoneId, rand = Math.random, opts = {}) {
  return rollZonePhone(zoneId, rand, opts);
}

// What a box used to hold: { kind, variant, color, name, height (world) }.
export function rollOldReward(zoneId, rand = Math.random) {
  const big = zoneId >= 4;
  const r = rand();
  if (big && r < 0.08 + Math.min(0.12, (zoneId - 4) * 0.02)) {
    const t = pick(TITANS, rand);
    return { kind: 'titan', color: t.c, name: `${t.n} Titan`, height: 54 + rand() * 10 };
  }
  if (big && r < 0.4) {
    const h = pick(HORSES, rand);
    return { kind: 'horse', color: h.c, name: `${h.n} Trojan Horse`, height: 20 + rand() * 10 + zoneId };
  }
  const variant = pick(['tower', 'column', 'round', 'machine', 'monolith'], rand);
  const color = variant === 'monolith' ? '#ff2a3c' : pick(PC_ACCENTS, rand);
  const height = big ? 16 + rand() * 8 + zoneId * 1.2 : 6.5 + rand() * 2 + zoneId * 0.6;
  return { kind: 'pc', variant, color, name: (big ? 'Huge ' : '') + PC_NAMES[variant], height };
}

let haloTex = null;
function haloTexture() {
  if (haloTex) return haloTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.7)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (haloTex = new THREE.CanvasTexture(c));
}

export function buildReward(r) {
  r = skeletonOf(r);                                      // (everything out of an egg is a skeleton now)
  if (r?.skel) return buildSkeleton(r);                   // a skeleton out of a stage's egg (Skeletons.js)
  if (r.kind !== 'phone') r = asPhone(r);                  // (everything is a phone now)
  if (r.kind === 'phone') return buildPhone(r);
  const root = new THREE.Group();
  const inner = new THREE.Group();
  root.add(inner);
  const spin = [], flows = [], rig = {};
  let unit = 10;
  if (r.kind === 'titan') { titan(inner, r.color, spin, flows, rig); unit = 21; }
  else if (r.kind === 'horse') { trojanHorse(inner, r.color, spin); unit = 15; }
  else { (PC_BUILDERS[r.variant] || pcTower)(inner, r.color, spin, flows, r); unit = PC_UNIT[r.variant] || 12.5; }
  inner.scale.setScalar(r.height / unit);
  // its highlight: a glowing ring on the ground round it in its colour, a soft halo of light round
  // it and a rim of light rising up its sides, bright at night
  const hc = new THREE.Color(r.kind === 'pc' && r.variant === 'monolith' ? '#ff2a3c' : r.color || '#19e6ff');
  const R = r.height * (r.kind === 'titan' ? 0.3 : r.kind === 'horse' ? 0.45 : 0.62);
  const ring = new THREE.Mesh(new THREE.RingGeometry(R * 0.92, R, 48), new THREE.MeshBasicMaterial({ color: hc, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshBasicMaterial({ color: hc, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.06;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.96, R, r.height * 0.55, 32, 1, true), new THREE.MeshBasicMaterial({ color: hc, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  rim.position.y = r.height * 0.275;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), color: hc, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.setScalar(r.height * 1.5);
  halo.position.y = r.height * 0.5;
  for (const o of [ring, floor, rim, halo]) o.userData.highlight = true; // (left out of the UI's pictures)
  root.add(ring, floor, rim, halo);
  const hl = { ring, rim, halo };
  inner.traverse((o) => { if (o.isMesh && o.material !== glassM) { o.castShadow = true; } });
  let t = Math.random() * 10;
  root.userData.height = r.height;
  root.userData.back = r.height; // (where its label floats, over its top)
  root.userData.update = (dt) => {
    t += dt;
    for (const s of spin) s.o.rotation[s.axis] += dt * s.speed;
    hl.ring.material.opacity = 0.75 + Math.sin(t * 2.4) * 0.2;           // the highlight breathes
    hl.rim.material.opacity = 0.1 + Math.sin(t * 2.4) * 0.05;
    for (const f of flows) updateFlow(f, dt);
    if (rig.torso) {                                   // the titan breathes and looks about
      rig.torso.rotation.y = Math.sin(t * 0.4) * 0.12;
      rig.head.rotation.y = Math.sin(t * 0.7) * 0.3;
      rig.armL.rotation.x = Math.sin(t * 0.9) * 0.1;
      rig.armR.rotation.x = -Math.sin(t * 0.9) * 0.1;
    }
    if (r.kind === 'horse') inner.position.y = Math.sin(t * 1.5) * 0.15;
  };
  return root;
}

function V(x, y, z) { return new THREE.Vector3(x, y, z); }
