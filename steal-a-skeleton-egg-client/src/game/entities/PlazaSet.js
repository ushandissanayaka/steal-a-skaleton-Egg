// The things in the Starting Place, in the reference video's look (chunky studded blocks in bright
// colours, each on a glowing ring on the ground, its name floating over it in big outlined letters):
//  - market stalls: a dark wooden counter on thin posts under a sloping striped awning with a
//    scalloped edge, a shopkeeper behind the counter and goods on it,
//  - the free gift: a red present with yellow ribbons, bobbing on a green pad, "FREE!" over it,
//  - the fuse machine: a blue box with a glowing white "?" front, three chimneys and an antenna on top
//    and a panel of red lights down its side,
//  - the spin machine: a glass capsule ringed with neon on a dark base, the prize wheel turning
//    inside, a dome and an antenna on top,
//  - billboards: a framed picture on two dark posts.
// Every builder returns a Group built at half size (the Starting Place stands them twice as big), its
// front facing +Z, with update(dt, time) in userData when something moves.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { shineRing } from '../util/geometry.js';
import { makeBillboard, makeTextPlane, canvasTexture, drawOutlinedText, FONT_TITLE, FONT_UI } from '../util/canvasText.js';
import { LUCKY_WHEEL } from '../systems/shopData.js';
import { paintXmasBanner, XMAS_W, XMAS_H } from './xmasBanner.js';

const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

// the studded blocks as one mesh (and the glowing ones as another)
function finish(group, solid, glow) {
  group.add(solid.mesh());
  if (glow && glow.positions.length) group.add(glow.mesh({ material: glowMat, castShadow: false, receiveShadow: false }));
  return group;
}

// the name floating over a prop: lines of [text, size, fill, stroke, font]
function label(group, lines, height, y) {
  const l = makeBillboard(lines.map(([text, size, fill, stroke = '#10131a', font = FONT_TITLE]) => ({
    text, size, fill, font, weight: font === FONT_TITLE ? 400 : 700, stroke,
  })), height);
  l.position.y = y;
  group.add(l);
  return l;
}

const basic = (color, opts = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...opts });
const lambert = (color, opts = {}) => new THREE.MeshLambertMaterial({ color, ...opts });
function mesh(parent, geo, mat, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// A shining ring on the ground round a prop: a bright band with a fainter halo just outside it, the
// floor inside it shining in the prop's colour and white, and a column of light rising up out of it
// with sparkles spiralling up through it (shineRing: it moves with updateShineRings). Returns the
// band's materials, to pulse.
function groundRing(group, r, color, { width = 1.1, inner = '#ffffff', beam = 9 } = {}) {
  const add = (geo, opacity) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.05;
    m.renderOrder = 2;
    group.add(m);
    return m.material;
  };
  const shine = shineRing(r - width * 0.4, color, inner, { beamHeight: beam, beamOpacity: 0.9 });
  group.add(shine);
  return [
    add(new THREE.RingGeometry(r - width, r, 56), 0.95),
    add(new THREE.RingGeometry(r, r + width * 0.7, 56), 0.3),
  ];
}

// a soft round glow, for sparkles
let dotTex = null;
function dot() {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.3, 'rgba(255,255,255,0.7)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  dotTex = new THREE.CanvasTexture(c);
  return dotTex;
}
const glowSprite = (color, size) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
  s.scale.setScalar(size);
  return s;
};

// a gift: a box, ribbons round it both ways and a bow of two loops
function present(s, x, y, z, w, h, box, ribbon) {
  s.box(x, y, z, w, h, w, box);
  s.box(x, y, z, w + 0.06, h + 0.04, w * 0.22, ribbon);
  s.box(x, y, z, w * 0.22, h + 0.04, w + 0.06, ribbon);
  for (const k of [-1, 1]) s.box(x + k * w * 0.16, y + h, z, w * 0.3, h * 0.25, w * 0.22, ribbon, { rz: -k * 0.5 });
}

// ---------------------------------------------------------------- the shopkeeper

// A blocky shopkeeper standing behind a counter: legs, a coloured shirt with arms, a head with a
// face, and a hat. Built with its feet at y = 0, facing +Z.
function shopkeeper(s, { shirt, hat, hatBand = '#ffd23a', skin = '#f2c79a' }) {
  s.box(-0.32, 0, 0, 0.6, 1.5, 0.6, '#2a3150');
  s.box(0.32, 0, 0, 0.6, 1.5, 0.6, '#2a3150');
  s.box(0, 1.5, 0, 1.3, 1.5, 0.66, shirt);
  s.box(0, 2.55, 0.34, 0.5, 0.35, 0.04, '#ffffff');
  for (const k of [-1, 1]) s.box(k * 0.92, 1.6, 0, 0.52, 1.4, 0.56, shirt);
  for (const k of [-1, 1]) s.box(k * 0.92, 1.45, 0, 0.5, 0.3, 0.52, skin);
  s.box(0, 3.0, 0, 1.0, 1.0, 1.0, skin);
  for (const k of [-1, 1]) s.box(k * 0.2, 3.5, 0.5, 0.14, 0.2, 0.04, '#141414');
  s.box(0, 3.24, 0.5, 0.36, 0.08, 0.04, '#7a2a1a');
  s.box(0, 4.0, 0, 1.3, 0.12, 1.3, hat);
  s.box(0, 4.12, 0, 0.9, 0.85, 0.9, hat);
  s.box(0, 4.12, 0, 0.94, 0.2, 0.94, hatBand);
}

// ---------------------------------------------------------------- market stall

// A market stall (the video's Sell / Trails / Christmas stalls). stripes: the awning's colours, in
// order across it. goods picks what lies on the counter:
//   shop    gift boxes
//   trails  glowing orbs on little stands
//   sell    stacks of cash and a till
export function buildMarketStall({ title, stripes = ['#e8202e', '#ffffff'], ring = '#ff3a3a', titleFill = '#ff3a3a', titleStroke = '#ffffff', goods = 'shop', shirt = '#c8202e', hat = '#1a1a24', hatBand = '#ffd23a', ringInner = '#ffffff', small = false }) {
  const g = new THREE.Group();
  const s = new Voxels(), gl = new Voxels();
  const W = small ? 8 : 11, D = small ? 5 : 7;
  const POST_H = small ? 3.8 : 4.6, FRONT = POST_H + 0.6, BACK = POST_H + 1.8;
  const WOOD = '#5e3a28', WOOD_LIGHT = '#8a5a3a', POST = small ? '#d8d8e0' : '#4a3226';

  // four thin posts
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) s.box(sx * (W / 2 - 0.35), 0, sz * (D / 2 - 0.35), 0.45, sz > 0 ? FRONT : BACK, 0.45, POST);

  // the counter: a table for the small stall, a planked wooden counter for the others
  const cz = D / 2 - 1.1, CH = small ? 1.6 : 2.0;
  if (small) {
    s.box(0, CH - 0.25, cz - 0.6, W - 1.2, 0.25, 2.4, '#f4f0e6');
    for (const sx of [-1, 1]) s.box(sx * (W / 2 - 1.1), 0, cz - 0.6, 0.25, CH - 0.25, 2.2, '#c8c4bc');
  } else {
    for (let i = 0; i < 4; i++) s.box(0, i * (CH / 4), cz, W - 1.4, CH / 4 + 0.01, 1.2, i % 2 ? WOOD : '#6a4230');
    s.box(0, CH, cz, W - 1.0, 0.3, 1.6, WOOD_LIGHT);
    for (const sx of [-1, 1]) s.box(sx * (W / 2 - 0.7), 0, cz, 0.35, CH, 1.3, '#3e271c');
    // a low back wall
    s.box(0, 0, -D / 2 + 0.4, W - 0.8, 1.6, 0.3, '#4a3226');
  }
  const T = small ? CH : CH + 0.3;

  // the shopkeeper behind the counter
  if (!small) {
    const keeper = new Voxels();
    shopkeeper(keeper, { shirt, hat, hatBand });
    const km = keeper.mesh();
    km.position.set(0, 0, cz - 1.6);
    g.add(km);
  }

  // goods on the counter
  const floaters = [];
  if (goods === 'shop') {
    present(s, -2.8, T, cz, 0.9, 0.8, '#e8202e', '#ffe14a');
    present(s, -1.4, T, cz, 0.7, 0.6, '#2fbf2a', '#ffffff');
    present(s, 2.0, T, cz, 0.8, 0.9, '#2d8bff', '#ffffff');
    present(s, 3.4, T, cz, 0.6, 0.5, '#ffd23a', '#e8202e');
  } else if (goods === 'trails') {
    [-2.4, -0.8, 0.8, 2.4].forEach((x, k) => {
      s.box(x, T, cz - 0.6, 0.6, 0.35, 0.6, '#3a2a1a');
      const c = ['#ff5ab8', '#5ab0ff', '#ffd23a', '#7dff3a'][k];
      const orb = mesh(g, new THREE.SphereGeometry(0.36, 14, 10), basic(c), x, T + 0.9, cz - 0.6, { shadow: false });
      const halo = glowSprite(c, 1.6);
      halo.position.copy(orb.position);
      g.add(halo);
      floaters.push({ orb, halo, k, y: T + 0.9 });
    });
  } else if (goods === 'sell') {
    for (const [x, n] of [[-3.2, 4], [-2.2, 3], [3.4, 5]]) for (let i = 0; i < n; i++) {
      s.box(x, T + i * 0.18, cz, 0.8, 0.16, 0.45, i % 2 ? '#5fbf4a' : '#4aa83a');
      s.box(x, T + i * 0.18 + 0.02, cz, 0.2, 0.16, 0.48, '#e8f0d0');
    }
    s.box(1.4, T, cz, 1.4, 0.8, 1.0, '#2a2e36');
    gl.box(1.4, T + 0.8, cz - 0.1, 1.1, 0.06, 0.7, '#7dff3a');
  }

  // the awning: stripes running from the back down to the front, past the front posts
  const z0 = -D / 2 - 0.3, z1 = D / 2 + 1.0;
  const run = z1 - z0, drop = BACK - FRONT + 0.25, slope = Math.hypot(run, drop), a = Math.atan2(drop, run);
  const n = stripes.length * (small ? 3 : 4), sw = (W + 1) / n;
  for (let i = 0; i < n; i++) {
    const x = -(W + 1) / 2 + sw * (i + 0.5);
    s.box(x, (FRONT + BACK) / 2 - 0.3, (z0 + z1) / 2, sw + 0.01, 0.35, slope, stripes[i % stripes.length], { rx: a });
    // the scalloped edge hanging off the front
    s.box(x, FRONT - 0.9 - 0.35, z1 - 0.05, sw - 0.06, i % 2 ? 0.7 : 0.95, 0.15, stripes[i % stripes.length]);
  }

  // a glowing strip along the front of the counter, in the ring's colour
  gl.box(0, CH - 0.35, cz + (small ? 0.65 : 0.62), W - (small ? 1.4 : 1.6), 0.16, 0.06, ring);

  // the sign standing on the awning's ridge: a wooden board with a bright edge and the title on it
  const SW = Math.min(W + 0.4, 2.2 + title.length * (small ? 0.62 : 0.85)), SH = small ? 1.5 : 1.9;
  s.box(0, BACK - 0.1, z0 + 0.4, SW, SH, 0.3, '#3a2418');
  for (const sx of [-1, 1]) s.box(sx * (SW / 2 - 0.5), BACK - 0.5, z0 + 0.25, 0.25, 0.6, 0.25, '#2a1a10');
  gl.box(0, BACK - 0.15, z0 + 0.42, SW + 0.2, 0.14, 0.34, ring);
  gl.box(0, BACK - 0.1 + SH - 0.02, z0 + 0.42, SW + 0.2, 0.14, 0.34, ring);
  const sign = makeTextPlane([{ text: title, size: 96, fill: titleFill, font: FONT_TITLE, stroke: titleStroke === '#ffffff' ? '#3a0a0a' : titleStroke }], SH * 0.72);
  sign.position.set(0, BACK - 0.1 + SH / 2, z0 + 0.58);
  g.add(sign);

  groundRing(g, small ? 5 : 7, ring, { inner: ringInner, beam: small ? 8 : 10 });
  label(g, [[title, 110, titleFill, titleStroke]], small ? 2.4 : 3.0, BACK + SH + 2.2);
  finish(g, s, gl);
  g.userData.update = (dt, t) => {
    for (const f of floaters) {
      f.orb.position.y = f.halo.position.y = f.y + Math.sin(t * 2 + f.k) * 0.18;
      f.halo.material.opacity = 0.7 + Math.sin(t * 3 + f.k) * 0.3;
    }
  };
  return g;
}

// ---------------------------------------------------------------- the free gift

// A red present with yellow ribbons and a bow, tipped a little and bobbing on a green pad, sparkles
// rising round it, "FREE!" over it.
export function buildBigGift() {
  const g = new THREE.Group();
  mesh(g, new THREE.CylinderGeometry(3.4, 3.4, 0.25, 40), lambert('#2fd84a', { emissive: '#1a8a2a', emissiveIntensity: 0.5 }), 0, 0.12, 0);
  const rings = groundRing(g, 4.2, '#39ff5a', { width: 0.8, inner: '#e0ffb0', beam: 9 });

  const box = new THREE.Group();
  box.position.y = 0.3;
  box.rotation.set(0.08, 0.5, -0.1);
  g.add(box);
  const s = new Voxels();
  const W = 3.4, H = 2.9;
  s.box(0, 0, 0, W, H, W, '#e8202e');
  s.box(0, H - 0.6, 0, W + 0.3, 0.7, W + 0.3, '#d4141e');                 // the lid
  for (const [w, d] of [[0.8, W + 0.36], [W + 0.36, 0.8]]) s.box(0, -0.01, 0, w, H + 0.12, d, '#ffd21f');
  for (const k of [-1, 1]) {
    s.box(k * 0.7, H + 0.1, 0, 1.3, 1.0, 0.6, '#ffd21f', { rz: -k * 0.55 });
    s.box(k * 0.95, H + 0.1, 0.4, 0.4, 0.8, 0.25, '#f0b800', { rz: -k * 0.9, ry: k * 0.3 });
  }
  s.box(0, H + 0.1, 0, 0.6, 0.6, 0.6, '#f0b800');
  box.add(s.mesh());

  const sparks = Array.from({ length: 8 }, (_, k) => {
    const sp = glowSprite(k % 2 ? '#fff6b0' : '#8aff9a', 0.7);
    g.add(sp);
    return { sp, a: (k / 8) * Math.PI * 2, t: k / 8 };
  });

  label(g, [['FREE!', 110, '#5aff3a', '#0d3a10']], 2.2, H + 3.6);
  g.userData.update = (dt, t) => {
    box.position.y = 0.3 + Math.abs(Math.sin(t * 2.2)) * 0.4;
    box.rotation.y = 0.5 + Math.sin(t * 0.8) * 0.2;
    rings[0].opacity = 0.75 + Math.sin(t * 3) * 0.2;
    for (const p of sparks) {
      const u = (p.t + t * 0.25) % 1, a = p.a + t * 0.6;
      p.sp.position.set(Math.cos(a) * 3, 0.5 + u * 6, Math.sin(a) * 3);
      p.sp.material.opacity = 1 - u;
    }
  };
  return g;
}

// ---------------------------------------------------------------- the fuse machine

let qTex = null;
function questionTexture() {
  if (qTex) return qTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const bg = g.createRadialGradient(128, 128, 10, 128, 128, 170);
  bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#dfe8ff');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  drawOutlinedText(g, '?', 128, 140, { size: 190, font: FONT_TITLE, weight: 400, fill: '#c8ccd8', stroke: '#eef2ff', strokeWidth: 6 });
  qTex = canvasTexture(c);
  return qTex;
}

// A chunky blue machine: a big studded body with a glowing white "?" across its front, three
// chimneys and an antenna on top, a panel of red lights and a button down its left side.
export function buildFuseBox() {
  const g = new THREE.Group();
  const s = new Voxels(), gl = new Voxels();
  const W = 7, H = 4.2, D = 5;
  const BLUE = '#1f5fe8', BLUE_DARK = '#1646b8';
  s.box(0, 0, 0, W + 0.6, 0.4, D + 0.6, '#5a6070');                     // the base plate
  s.box(0, 0.4, 0, W, H, D, BLUE);
  s.box(0, 0.4 + H, 0, W - 0.6, 0.6, D - 0.6, BLUE_DARK);               // the top step
  // the panel of lights down the left side
  s.box(-W / 2 - 0.25, 1.2, 0.6, 0.5, 2.6, 2.6, '#202430');
  for (const z of [-0.1, 1.3]) gl.box(-W / 2 - 0.52, 2.7, z, 0.06, 0.6, 0.6, '#ff2a2a');
  gl.box(-W / 2 - 0.52, 1.6, 0.6, 0.06, 0.5, 0.9, '#ff7a1a');
  // the chimneys and the antenna
  const pipe = lambert('#3a3e48'), rim = lambert('#24272e');
  const tops = 0.4 + H + 0.6;
  for (const [x, z, h] of [[-1.4, -0.6, 1.5], [0.4, -0.6, 1.8], [2.2, -0.6, 1.4]]) {
    mesh(g, new THREE.CylinderGeometry(0.55, 0.6, h, 14), pipe, x, tops + h / 2, z);
    mesh(g, new THREE.CylinderGeometry(0.75, 0.75, 0.35, 14), rim, x, tops + h, z);
  }
  s.box(-W / 2 + 0.8, tops, -1.4, 0.2, 2.6, 0.2, '#24272e');
  const tip = mesh(g, new THREE.SphereGeometry(0.35, 12, 10), basic('#ff3a3a'), -W / 2 + 0.8, tops + 2.7, -1.4, { shadow: false });
  // glowing cyan trim down every corner and round the top, and an orange glow in each chimney
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) gl.box(sx * (W / 2 + 0.02), 0.4, sz * (D / 2 + 0.02), 0.22, H, 0.22, '#5af0ff');
  gl.box(0, 0.4 + H - 0.1, D / 2 + 0.03, W + 0.1, 0.2, 0.06, '#5af0ff');
  gl.box(0, 0.4 + H - 0.1, -D / 2 - 0.03, W + 0.1, 0.2, 0.06, '#5af0ff');
  for (const sx of [-1, 1]) gl.box(sx * (W / 2 + 0.03), 0.4 + H - 0.1, 0, 0.06, 0.2, D + 0.1, '#5af0ff');
  // a row of lights along the base, chasing
  const chase = [];
  for (let i = 0; i < 9; i++) {
    const m = mesh(g, new THREE.BoxGeometry(0.4, 0.22, 0.08), basic('#ffe14a'), -W / 2 + 0.6 + i * ((W - 1.2) / 8), 0.62, D / 2 + 0.05, { shadow: false });
    chase.push(m);
  }
  // puffs of smoke rising out of the chimneys
  const smokeMat = () => new THREE.SpriteMaterial({ map: dot(), color: '#e8eef8', transparent: true, depthWrite: false, opacity: 0.5 });
  const puffs = [];
  for (const [x, z, h] of [[-1.4, -0.6, 1.5], [0.4, -0.6, 1.8], [2.2, -0.6, 1.4]]) {
    gl.box(x, tops + h + 0.1, z, 0.9, 0.12, 0.9, '#ff8a2a');
    for (let k = 0; k < 3; k++) {
      const sp = new THREE.Sprite(smokeMat());
      g.add(sp);
      puffs.push({ sp, x, z, y: tops + h + 0.3, t: k / 3 + x * 0.1 });
    }
  }
  finish(g, s, gl);
  // the glowing "?" front, and its glow
  const qMat = new THREE.MeshBasicMaterial({ map: questionTexture(), toneMapped: false });
  mesh(g, new THREE.PlaneGeometry(W - 1.4, H - 0.8), qMat, 0.4, 0.4 + H / 2, D / 2 + 0.02, { shadow: false });
  const halo = glowSprite('#ffffff', 9);
  halo.position.set(0.4, 0.4 + H / 2, D / 2 + 0.8);
  g.add(halo);

  groundRing(g, 6, '#5ac8ff', { inner: '#ffffff', beam: 10 });
  label(g, [['Fuse Machine', 96, '#3ad8ff', '#0a2a60'], ['0/3', 54, '#ffffff', '#10131a', FONT_UI]], 3.2, tops + 4.4);
  g.userData.update = (dt, t) => {
    qMat.color.setScalar(0.9 + Math.sin(t * 3) * 0.1);
    halo.material.opacity = 0.45 + Math.sin(t * 3) * 0.15;
    tip.material.color.set(Math.sin(t * 5) > 0 ? '#ff3a3a' : '#5a1010');
    const lit = Math.floor(t * 8) % chase.length;
    chase.forEach((m, i) => m.material.color.set(Math.abs(i - lit) < 1.5 ? '#fff6b0' : '#a07a10'));
    for (const p of puffs) {
      const u = (p.t + t * 0.35) % 1;
      p.sp.position.set(p.x + Math.sin(u * 4 + p.x) * 0.3, p.y + u * 3.2, p.z);
      p.sp.scale.setScalar(0.6 + u * 1.6);
      p.sp.material.opacity = 0.55 * (1 - u);
    }
  };
  return g;
}

// ---------------------------------------------------------------- the spin machine (lucky wheel)

// the same slices as the Lucky Wheel's window (LUCKY_WHEEL in shopData)
const WHEEL_SEGS = LUCKY_WHEEL.slices.map((sl) => [sl.color, sl.label]);
let wheelTex = null;
function wheelTexture() {
  if (wheelTex) return wheelTex;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const R = 250, n = WHEEL_SEGS.length;
  g.translate(256, 256);
  WHEEL_SEGS.forEach(([col, txt], i) => {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    g.fillStyle = col;
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a0, a1); g.closePath(); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.stroke();
    g.save();
    g.rotate((a0 + a1) / 2);
    drawOutlinedText(g, txt, R * 0.66, 0, { size: 58, font: FONT_TITLE, weight: 400, fill: '#ffffff', stroke: '#10131a', strokeWidth: 8 });
    g.restore();
  });
  g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(0, 0, 46, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#b8860b'; g.lineWidth = 8; g.stroke();
  wheelTex = canvasTexture(c);
  return wheelTex;
}

// A capsule machine (the video's Mutator Machine): a dark slate base with a purple light along its
// foot, a glass tube ringed with cyan neon top and bottom, the prize wheel turning inside it, and a
// dark cap with a dome and an antenna with a glowing pink tip.
export function buildLuckyWheel() {
  const g = new THREE.Group();
  const slate = lambert('#4a4f66'), slate2 = lambert('#3a3e52');
  const cyan = basic('#4affe8'), pink = basic('#ff4ae0');
  // the base: a stepped octagon and a glowing purple foot at the front
  mesh(g, new THREE.CylinderGeometry(2.7, 2.9, 0.9, 8), slate2, 0, 0.45, 0, { ry: Math.PI / 8 });
  mesh(g, new THREE.CylinderGeometry(2.3, 2.6, 0.7, 8), slate, 0, 1.25, 0, { ry: Math.PI / 8 });
  mesh(g, new THREE.BoxGeometry(2.4, 0.6, 0.4), basic('#d04aff'), 0, 0.5, 2.7, { shadow: false });
  // the glass tube and its neon rings
  const GY = 1.6, GH = 4.2;
  mesh(g, new THREE.CylinderGeometry(2.0, 2.0, GH, 32, 1, true), new THREE.MeshLambertMaterial({ color: '#9af6ff', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }), 0, GY + GH / 2, 0, { shadow: false });
  const rings = [GY + 0.2, GY + GH - 0.2, GY + GH / 2].map((y, k) => mesh(g, new THREE.TorusGeometry(2.05, k === 2 ? 0.07 : 0.16, 8, 40), cyan, 0, y, 0, { rx: Math.PI / 2, shadow: false }));
  // the wheel turning inside
  const wheel = mesh(g, new THREE.CircleGeometry(1.5, 48), new THREE.MeshBasicMaterial({ map: wheelTexture(), toneMapped: false, side: THREE.DoubleSide }), 0, GY + GH / 2, 0, { shadow: false });
  mesh(g, new THREE.CylinderGeometry(0.12, 0.12, 3.6, 8), slate2, 0, GY + GH / 2, 0, { rx: Math.PI / 2 });
  // the cap, the dome and the antenna
  mesh(g, new THREE.CylinderGeometry(2.4, 2.2, 0.9, 8), slate, 0, GY + GH + 0.45, 0, { ry: Math.PI / 8 });
  mesh(g, new THREE.SphereGeometry(1.4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), slate2, 0, GY + GH + 0.9, 0);
  mesh(g, new THREE.CylinderGeometry(0.1, 0.1, 1.4, 8), slate2, 0, GY + GH + 2.9, 0);
  const tip = mesh(g, new THREE.SphereGeometry(0.3, 12, 10), pink, 0, GY + GH + 3.7, 0, { shadow: false });
  const halo = glowSprite('#4affe8', 8);
  halo.position.y = GY + GH / 2;
  g.add(halo);
  // glowing orbs circling the glass
  const orbs = ['#4affe8', '#ff4ae0', '#ffe14a', '#4affe8', '#ff4ae0', '#ffe14a'].map((c, k) => {
    const o = mesh(g, new THREE.SphereGeometry(0.22, 10, 8), basic(c), 0, 0, 0, { shadow: false });
    const h = glowSprite(c, 1.3);
    g.add(h);
    return { o, h, k };
  });

  groundRing(g, 5, '#4affe8', { inner: '#ff9af0', beam: 11 });
  label(g, [['Lucky Wheel', 96, '#3ad8ff', '#0a2a60'], ['FREE SPIN!', 50, '#ffffff', '#10131a', FONT_UI]], 3, GY + GH + 6);
  g.userData.update = (dt, t) => {
    wheel.rotation.z = -t * 1.2;
    for (const p of orbs) {
      const a = t * 1.4 + (p.k / orbs.length) * Math.PI * 2;
      p.o.position.set(Math.cos(a) * 2.6, GY + GH / 2 + Math.sin(a * 2 + p.k) * 1.4, Math.sin(a) * 2.6);
      p.h.position.copy(p.o.position);
    }
    halo.material.opacity = 0.35 + Math.sin(t * 2) * 0.12;
    tip.material.color.set(Math.sin(t * 5) > 0 ? '#ff4ae0' : '#8a1a7a');
    rings.forEach((r, k) => { r.position.y = k === 2 ? GY + GH / 2 + Math.sin(t * 2) * (GH / 2 - 0.5) : r.position.y; });
  };
  return g;
}

// ---------------------------------------------------------------- billboards

// An egg with a skull face, for the billboards' pictures.
function drawSkullEgg(g, x, y, r, [light, dark], { hat = false, glow = null } = {}) {
  if (glow) {
    const gr = g.createRadialGradient(x, y, r * 0.4, x, y, r * 2.2);
    gr.addColorStop(0, glow); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  }
  const grad = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r * 1.2);
  grad.addColorStop(0, light); grad.addColorStop(1, dark);
  g.fillStyle = grad;
  g.beginPath(); g.ellipse(x, y, r * 0.78, r, 0, 0, Math.PI * 2); g.fill();
  g.lineWidth = r * 0.08; g.strokeStyle = '#1a1020'; g.stroke();
  // the skull face
  g.fillStyle = '#1a1020';
  for (const k of [-1, 1]) { g.beginPath(); g.ellipse(x + k * r * 0.28, y + r * 0.05, r * 0.17, r * 0.21, 0, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.moveTo(x, y + r * 0.28); g.lineTo(x - r * 0.09, y + r * 0.44); g.lineTo(x + r * 0.09, y + r * 0.44); g.closePath(); g.fill();
  g.fillStyle = '#ffffff';
  g.fillRect(x - r * 0.3, y + r * 0.55, r * 0.6, r * 0.18);
  g.strokeStyle = '#1a1020'; g.lineWidth = r * 0.04;
  g.strokeRect(x - r * 0.3, y + r * 0.55, r * 0.6, r * 0.18);
  for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x - r * 0.3 + k * r * 0.15, y + r * 0.55); g.lineTo(x - r * 0.3 + k * r * 0.15, y + r * 0.73); g.stroke(); }
  // a highlight
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.beginPath(); g.ellipse(x - r * 0.38, y - r * 0.5, r * 0.14, r * 0.26, -0.5, 0, Math.PI * 2); g.fill();
  if (hat) {
    g.fillStyle = '#e8202e';
    g.beginPath(); g.moveTo(x - r * 0.62, y - r * 0.62); g.quadraticCurveTo(x, y - r * 1.9, x + r * 0.9, y - r * 1.2); g.lineTo(x + r * 0.62, y - r * 0.62); g.closePath(); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(x, y - r * 0.62, r * 0.72, r * 0.16, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(x + r * 0.92, y - r * 1.2, r * 0.16, 0, Math.PI * 2); g.fill();
  }
}

// The picture on a billboard: a bright winter sky with clouds and snow, skull eggs and a title.
//   eggs    "STEAL A SKELETON EGG!" over three eggs, the middle one in a Santa hat
//   secret  "SECRET EGGS!" over a glowing golden egg between two others
//   friends "FRIEND BOOST +10%" over a row of little eggs
function billboardTexture(art) {
  const c = document.createElement('canvas');
  if (art === 'xmas') {
    // the big Christmas banner: Santa's sleigh over a snowy village at night (xmasBanner.js)
    c.width = XMAS_W; c.height = XMAS_H;
    paintXmasBanner(c.getContext('2d'), drawSkullEgg);
    const t = canvasTexture(c);
    t.anisotropy = 8;
    return t;
  }
  c.width = 1024; c.height = 540;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, c.height);
  sky.addColorStop(0, art === 'secret' ? '#3a2a8a' : '#2aa8ff'); sky.addColorStop(1, art === 'secret' ? '#8a5ae8' : '#bfeaff');
  g.fillStyle = sky; g.fillRect(0, 0, c.width, c.height);
  let seed = art.length * 97;
  const r = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  // clouds
  g.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 6; i++) {
    const cx = r() * c.width, cy = 330 + r() * 180;
    for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(cx + (k - 2) * 34, cy - (k % 2) * 18, 34 + r() * 18, 0, Math.PI * 2); g.fill(); }
  }
  // snowflakes
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) { g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.arc(r() * c.width, r() * c.height, 2 + r() * 4, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
  if (art === 'eggs') {
    drawSkullEgg(g, 300, 340, 92, ['#ffe0f0', '#ff6ab0']);
    drawSkullEgg(g, 724, 340, 92, ['#e0ffe8', '#3ad86a']);
    drawSkullEgg(g, 512, 320, 128, ['#ffffff', '#c8ccd8'], { hat: true });
    drawOutlinedText(g, 'STEAL A SKELETON EGG!', 512, 96, { size: 92, font: FONT_TITLE, weight: 400, fill: '#ffffff', stroke: '#c8141e', strokeWidth: 14 });
  } else if (art === 'secret') {
    drawSkullEgg(g, 270, 350, 88, ['#e0e8ff', '#5a7aff']);
    drawSkullEgg(g, 754, 350, 88, ['#ffe0e0', '#ff4a4a']);
    drawSkullEgg(g, 512, 330, 130, ['#fff6c0', '#e8a010'], { glow: 'rgba(255,230,120,0.9)' });
    drawOutlinedText(g, 'SECRET EGGS!', 512, 96, { size: 104, font: FONT_TITLE, weight: 400, fill: { gradient: [[0, '#fff6b0'], [1, '#ffc21a']] }, stroke: '#3a1a00', strokeWidth: 14 });
  } else {
    ['#ff6ab0', '#5ab0ff', '#ffd23a', '#3ad86a', '#c87aff'].forEach((col, k) => drawSkullEgg(g, 152 + k * 180, 360, 70, ['#ffffff', col]));
    drawOutlinedText(g, 'FRIEND BOOST', 512, 90, { size: 96, font: FONT_TITLE, weight: 400, fill: '#ffffff', stroke: '#1a5fd8', strokeWidth: 14 });
    drawOutlinedText(g, '+10% PER FRIEND', 512, 190, { size: 64, font: FONT_TITLE, weight: 400, fill: '#7dff3a', stroke: '#0d3a10', strokeWidth: 10 });
  }
  return canvasTexture(c);
}

// A board hung on the wall (the video's billboard, made bigger and brighter): the picture in a deep
// frame of dark grey with a gold edge, and two brackets holding it to the wall. Built at half size with
// its back against the wall at z = 0, its foot at y = 0, facing +Z.
export function buildWallBoard(art = 'eggs') {
  const g = new THREE.Group();
  const s = new Voxels();
  // the picture, and the frame round it (the Christmas banner is bigger and wider)
  const big = art === 'xmas';
  const BW = big ? 21 : 17, BH = big ? 21 * XMAS_H / XMAS_W : 9, F = 1.3;
  const W = BW + F * 2, H = BH + F * 2;
  s.box(0, 0, 0.3, W, H, 0.6, '#34343f');                                   // the frame
  s.box(0, F - 0.25, 0.62, BW + 0.5, 0.25, 0.1, '#ffc928');                 // the gold edge round the picture
  s.box(0, F + BH, 0.62, BW + 0.5, 0.25, 0.1, '#ffc928');
  for (const sx of [-1, 1]) s.box(sx * (BW / 2 + 0.125), F - 0.25, 0.62, 0.25, BH + 0.5, 0.1, '#ffc928');
  // brackets under it
  for (const sx of [-1, 1]) {
    s.box(sx * (W / 2 - 2), -1.2, 0.4, 0.5, 1.2, 0.8, '#24242c');
  }
  if (big) {
    // a string of Christmas bulbs along the top and bottom of the frame, holly at the top corners
    const BULBS = ['#ff2a2a', '#ffd23a', '#2ad84a', '#3a8aff', '#ff6ad8'];
    let k = 0;
    for (const y of [H - 0.15, -0.2]) for (let x = -W / 2 + 0.8; x <= W / 2 - 0.7; x += 1.1) {
      s.box(x, y + 0.2, 0.66, 0.12, 0.25, 0.12, '#1a3a1a');
      s.box(x, y - 0.25, 0.7, 0.45, 0.5, 0.4, BULBS[k++ % BULBS.length]);
    }
    for (const sx of [-1, 1]) {
      const cx = sx * (W / 2 - 0.9), cy = H - 1;
      for (const [dx, dy, rz] of [[-0.6, 0.2, 0.5], [0.6, 0.2, -0.5], [0, -0.4, 0]]) s.box(cx + dx, cy + dy, 0.72, 1.2, 0.55, 0.2, '#1f7a2a', { rz });
      for (const [dx, dy] of [[-0.18, 0.1], [0.18, 0.1], [0, 0.35]]) s.box(cx + dx, cy + dy, 0.86, 0.3, 0.3, 0.3, '#e8141e');
    }
  }
  finish(g, s);
  // the picture
  mesh(g, new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({ map: billboardTexture(art), toneMapped: false }), 0, F + BH / 2, 0.64, { shadow: false });
  return g;
}
