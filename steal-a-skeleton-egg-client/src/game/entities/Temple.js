// Stage 1's ancient temple, past the canal by the east wall, as in the reference video, but built to
// look real: a stepped pyramid of weathered blue-grey stone laid course by course, block by block,
// with moss along its ledges, carved panels, vines hanging down it, a steep staircase up the front
// to a shrine whose doorway glows with firelight, and fire torches burning at the foot of the stairs
// and either side of the door. In front of it stands a giant carved stone face, and more torches
// light the path from the bridge.

import * as THREE from 'three';
import { canalZ } from '../../shared/gameData.js';
import { rng } from '../util/geometry.js';
import { V, C, Geo, UNIT_BOX, place, stoneTextures, Flames, glowSprite, lerp } from '../util/realistic.js';

// Where the temple stands (its footprint, without the stairs) and how big each tier is.
export const TEMPLE = { x: 95, z: -296, tiers: [[80, 70, 9], [66, 56, 9], [52, 42, 9], [38, 30, 9]] };
const TOP = TEMPLE.tiers.reduce((a, t) => a + t[2], 0); // 36: the top platform
const STAIR = { half: 6.5, top: TEMPLE.z + 15, foot: TEMPLE.z + 50 }; // the stairs on the south face

// The stone face in front of the temple, to the left of the stairs, facing south.
export const STONE_FACE = { x: 33, z: -256, ry: 0.3, scale: 1.75 };

// Keep other things (trees, props) off it all: true if (x, z) is on the temple, its stairs or the face.
export function onTemple(x, z, pad = 0) {
  const [w, d] = TEMPLE.tiers[0];
  if (Math.abs(x - TEMPLE.x) < w / 2 + pad && Math.abs(z - TEMPLE.z) < d / 2 + pad) return true;
  if (Math.abs(x - TEMPLE.x) < STAIR.half + 2 + pad && z > TEMPLE.z && z < STAIR.foot + pad) return true;
  return Math.hypot(x - STONE_FACE.x, z - STONE_FACE.z) < 8 * STONE_FACE.scale + pad;
}

const STONES = ['#a9bcc6', '#9cb1bd', '#b5c5cc', '#93a8b3', '#a3b4b8', '#8ea3ad'];
const MOSS = ['#6f8f3a', '#5f8232', '#7d9a42'];

// ------------------------------------------------------------------ masonry

function blockColor(rand, mossy = 0) {
  const c = C(STONES[Math.floor(rand() * STONES.length)]).multiplyScalar(0.92 + rand() * 0.14);
  if (mossy > 0 && rand() < mossy) c.lerp(C(MOSS[Math.floor(rand() * MOSS.length)]), 0.55 + rand() * 0.3);
  return c;
}

// One stone block (a slightly irregular box) with its own texture offset, so blocks don't match up.
function block(g, cx, cy, cz, w, h, d, color, rand, ry = 0) {
  const off = [rand() * 10, rand() * 10];
  g.add(UNIT_BOX, place(V(cx, cy + h / 2, cz), V(w, h, d), (rand() - 0.5) * 0.02, ry, (rand() - 0.5) * 0.02), () => color, 7, off);
}

// A rectangular tier: a core, then courses of blocks laid round its four sides (each course shifted
// so the joints don't line up), mossy near the top, and flagstones over its top.
function tier(g, cx, cz, w, d, y0, h, rand) {
  g.add(UNIT_BOX, place(V(cx, y0 + h / 2, cz), V(w - 0.6, h, d - 0.6)), () => C('#6d7f88'), 7);
  const course = 1.5;
  const rows = Math.round(h / course);
  const ch = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * ch;
    const mossy = r === rows - 1 ? 0.45 : r === 0 ? 0.25 : 0.06;
    const sides = [
      { along: 'x', fixed: cz + d / 2, from: cx - w / 2, to: cx + w / 2 },
      { along: 'x', fixed: cz - d / 2, from: cx - w / 2, to: cx + w / 2 },
      { along: 'z', fixed: cx + w / 2, from: cz - d / 2, to: cz + d / 2 },
      { along: 'z', fixed: cx - w / 2, from: cz - d / 2, to: cz + d / 2 },
    ];
    for (const s of sides) {
      let a = s.from + (r % 2 ? 1.2 : 0) - 1.2;
      while (a < s.to) {
        const len = Math.min(s.to - a, 2.4 + rand() * 2.4);
        if (len < 0.4) break;
        const a0 = Math.max(a, s.from);
        const L = Math.min(a + len, s.to) - a0;
        const out = rand() * 0.18;
        const mid = a0 + L / 2;
        const depth = 1.3 + out;
        const color = blockColor(rand, mossy);
        const hh = ch - 0.07 - rand() * 0.05;
        if (s.along === 'x') block(g, mid, y, s.fixed + Math.sign(s.fixed - cz) * (out / 2 - 0.6), L - 0.08, hh, depth, color, rand);
        else block(g, s.fixed + Math.sign(s.fixed - cx) * (out / 2 - 0.6), y, mid, depth, hh, L - 0.08, color, rand);
        a += len;
      }
    }
  }
  // the top: flagstones, a little uneven, mossy at the edges
  for (let x = cx - w / 2 + 0.2; x < cx + w / 2 - 0.2; x += 3.2) {
    for (let z = cz - d / 2 + 0.2; z < cz + d / 2 - 0.2; z += 3.2) {
      const sw = Math.min(3.1, cx + w / 2 - 0.2 - x), sd = Math.min(3.1, cz + d / 2 - 0.2 - z);
      const edge = x < cx - w / 2 + 3 || x > cx + w / 2 - 6 || z < cz - d / 2 + 3 || z > cz + d / 2 - 6;
      block(g, x + sw / 2, y0 + h - 0.1, z + sd / 2, sw - 0.1, 0.22 + rand() * 0.08, sd - 0.1, blockColor(rand, edge ? 0.5 : 0.12), rand);
    }
  }
}

// A carved panel on a face: a raised frame with a pattern of protruding glyph blocks inside.
function panel(g, cx, cy, cz, w, h, facing, rand) {
  // facing: unit vector out of the face (x or z)
  const fx = facing.x, fz = facing.z;
  const across = (u) => (fz !== 0 ? V(cx + u, 0, cz) : V(cx, 0, cz + u));
  const put = (u, v, sw, sh, out, color) => {
    const p = across(u);
    const pos = V(p.x + fx * out / 2, cy + v, p.z + fz * out / 2);
    const size = fz !== 0 ? V(sw, sh, out) : V(out, sh, sw);
    g.add(UNIT_BOX, place(pos, size), () => color, 7, [rand() * 10, rand() * 10]);
  };
  const frame = C('#b9c8ce'), deep = C('#7c8f98'), glyph = C('#a6b9c1');
  put(0, h / 2, w, h, 0.25, deep);
  put(0, h - 0.25, w + 0.4, 0.5, 0.55, frame);
  put(0, 0.25, w + 0.4, 0.5, 0.55, frame);
  put(-w / 2, h / 2, 0.5, h, 0.55, frame);
  put(w / 2, h / 2, 0.5, h, 0.55, frame);
  // the glyphs: a stylised face or spiral made of small blocks
  const cells = 5;
  const cw = (w - 1.4) / cells, chh = (h - 1.4) / cells;
  const kind = Math.floor(rand() * 3);
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < cells; j++) {
      const ci = i - 2, cj = j - 2;
      let on;
      if (kind === 0) on = (Math.abs(ci) === 2 || Math.abs(cj) === 2) || (ci === 0 && cj === 0); // ring with an eye
      else if (kind === 1) on = (ci === -1 || ci === 1) && cj > -2 ? true : cj === -2; // a mask: eyes and a mouth
      else on = Math.max(Math.abs(ci), Math.abs(cj)) % 2 === 0; // a step spiral
      if (!on) continue;
      put(-w / 2 + 0.7 + (i + 0.5) * cw, 0.7 + (j + 0.5) * chh, cw * 0.82, chh * 0.82, 0.45 + rand() * 0.1, glyph.clone().multiplyScalar(0.92 + rand() * 0.12));
    }
  }
}

// ------------------------------------------------------------------ the temple

function buildPyramid(g, glow, flames, sprites, physics, rand) {
  const { x: X0, z: Z0 } = TEMPLE;
  let y = 0;
  TEMPLE.tiers.forEach(([w, d, h], i) => {
    tier(g, X0, Z0, w, d, y, h, rand);
    physics.addSurface(X0 - w / 2, X0 + w / 2, Z0 - d / 2, Z0 + d / 2, y + h);
    // carved panels on the front of each tier (either side of the stairs) and on its sides
    if (i < 3) {
      for (const s of [-1, 1]) panel(g, X0 + s * (STAIR.half + 2 + (w / 2 - STAIR.half - 2) / 2), y + 0.8, Z0 + d / 2 + 0.6, Math.min(12, w / 2 - STAIR.half - 4), h - 1.6, V(0, 0, 1), rand);
      for (const s of [-1, 1]) panel(g, X0 + s * (w / 2 + 0.6), y + 0.8, Z0, 12, h - 1.6, V(s, 0, 0), rand);
    }
    y += h;
  });

  // the staircase up the front, between two sloping balustrades
  const steps = TOP;
  const run = STAIR.foot - STAIR.top;
  for (let i = 0; i < steps; i++) {
    const zFront = STAIR.foot - (i * run) / steps;
    const tread = run / steps;
    const top = i + 1;
    const color = blockColor(rand, 0.08).multiplyScalar(1.06);
    g.add(UNIT_BOX, place(V(X0, top / 2, zFront - tread / 2), V(STAIR.half * 2, top, tread + 0.02)), () => color, 7, [rand() * 10, rand() * 10]);
    // a darker riser lip, so each step reads
    g.add(UNIT_BOX, place(V(X0, top - 0.06, zFront - 0.05), V(STAIR.half * 2 + 0.05, 0.12, 0.12)), () => C('#8899a2'), 7);
  }
  const slope = Math.atan2(TOP, run);
  const len = Math.hypot(TOP, run);
  for (const s of [-1, 1]) {
    const bx = X0 + s * (STAIR.half + 0.9);
    g.add(UNIT_BOX, place(V(bx, TOP / 2, (STAIR.foot + STAIR.top) / 2), V(1.8, 1.6, len), slope), () => blockColor(rand, 0.3), 7);
    // and a solid wall under it down to the ground
    for (let k = 0; k < 6; k++) {
      const z0 = lerp(STAIR.foot, STAIR.top, k / 6), z1 = lerp(STAIR.foot, STAIR.top, (k + 1) / 6);
      const hgt = TOP * ((k + 1) / 6);
      g.add(UNIT_BOX, place(V(bx, hgt / 2, (z0 + z1) / 2), V(1.8, hgt, Math.abs(z1 - z0))), () => blockColor(rand, 0.15).multiplyScalar(0.9), 7, [rand() * 10, 0]);
    }
  }
  physics.addSurface(X0 - STAIR.half, X0 + STAIR.half, STAIR.top, STAIR.foot, (px, pz) => Math.max(0, Math.min(TOP, ((STAIR.foot - pz) / run) * TOP)));
  for (const s of [-1, 1]) physics.addBox(X0 + s * (STAIR.half + 0.1) - 0.9, X0 + s * (STAIR.half + 0.1) + 0.9, STAIR.top, STAIR.foot, TOP + 2);

  // the shrine on top: thick block walls round a doorway that glows with firelight, a carved lintel,
  // a stepped roof and a tall roof comb
  const SZ = Z0 - 2, SW = 19, SD = 14, SH = 12, DOOR = 6, DH = 8.5;
  const ROWS = Math.ceil(SH / 1.5);
  const front = SZ + SD / 2;
  // back and sides
  g.add(UNIT_BOX, place(V(X0, TOP + SH / 2, SZ - 0.6), V(SW, SH, SD - 1.2)), () => C('#7e9099'), 7);
  for (let r = 0; r < ROWS; r++) {
    const yy = TOP + r * 1.5;
    for (let xx = X0 - SW / 2; xx < X0 + SW / 2 - 0.1; xx += 2.6) {
      const inDoor = Math.abs(xx + 1.3 - X0) < DOOR / 2 + 1.3 && yy < TOP + DH;
      if (inDoor) continue;
      block(g, xx + 1.3, yy, front - 0.6, 2.5, 1.42, 1.3, blockColor(rand, r === ROWS - 1 ? 0.4 : 0.05), rand);
    }
  }
  // the dark room inside, lit warm from within
  g.add(UNIT_BOX, place(V(X0, TOP + DH / 2, front - 2.2), V(DOOR, DH, 3.2)), () => C('#1d1410'), 7);
  glow.add(UNIT_BOX, place(V(X0, TOP + DH / 2, front - 3.7), V(DOOR - 0.3, DH - 0.3, 0.2)), (lp) => C('#ff8a2a').lerp(C('#3a1606'), lp.y + 0.5));
  // lintel with a carved band
  g.add(UNIT_BOX, place(V(X0, TOP + DH + 0.7, front - 0.2), V(DOOR + 3, 1.4, 1.6)), () => C('#b9c6cb'), 7);
  for (let k = -3; k <= 3; k++) g.add(UNIT_BOX, place(V(X0 + k * 0.95, TOP + DH + 0.7, front + 0.65), V(0.55, 0.55, 0.3), 0, 0, Math.PI / 4), () => C('#9fb1b9'), 7);
  // stepped roof and roof comb
  g.add(UNIT_BOX, place(V(X0, TOP + SH + 0.5, SZ), V(SW + 1.2, 1, SD + 1.2)), () => blockColor(rand, 0.5), 7);
  g.add(UNIT_BOX, place(V(X0, TOP + SH + 1.4, SZ), V(SW - 2, 0.9, SD - 2)), () => blockColor(rand, 0.3), 7);
  g.add(UNIT_BOX, place(V(X0, TOP + SH + 4.2, SZ - 2), V(SW - 4, 4.8, 1.6)), () => blockColor(rand, 0.2), 7);
  panel(g, X0, TOP + SH + 2.2, SZ - 1.1, SW - 6, 4, V(0, 0, 1), rand);
  physics.addBox(X0 - SW / 2, X0 + SW / 2, SZ - SD / 2, front, TOP + SH + 2);
  // firelight spilling out of the door
  const doorGlow = glowSprite('#ff9b40', 20, 0.55);
  doorGlow.position.set(X0, TOP + DH * 0.45, front + 1.5);
  sprites.push(doorGlow);

  // vines hanging down the tiers: strips of leaves with a few longer ones
  const vine = (vx, vy, vz, len, facing) => {
    const leaves = Math.round(len / 0.9);
    for (let k = 0; k < leaves; k++) {
      const c = C(['#3f7d2a', '#4e8f30', '#5a9b36', '#386f25'][Math.floor(rand() * 4)]);
      const yy = vy - k * 0.9;
      const jit = (rand() - 0.5) * 0.5;
      const p = facing.z !== 0 ? V(vx + jit, yy, vz + facing.z * 0.35) : V(vx + facing.x * 0.35, yy, vz + jit);
      g.add(UNIT_BOX, place(p, V(0.9 + rand() * 0.5, 0.75, 0.9 + rand() * 0.5), rand() * 0.6, rand() * 3, rand() * 0.6), () => c, 'own');
    }
  };
  y = 0;
  TEMPLE.tiers.forEach(([w, d, h]) => {
    y += h;
    for (let k = 0; k < 7; k++) {
      const side = Math.floor(rand() * 4);
      const len = 2 + rand() * (h + 3);
      if (side === 0) { const vx = TEMPLE.x + (rand() - 0.5) * w; if (Math.abs(vx - TEMPLE.x) > STAIR.half + 2.5) vine(vx, y, TEMPLE.z + d / 2 + 0.6, len, V(0, 0, 1)); }
      else if (side === 1) vine(TEMPLE.x + (rand() - 0.5) * w, y, TEMPLE.z - d / 2 - 0.6, len, V(0, 0, -1));
      else vine(TEMPLE.x + (side === 2 ? 1 : -1) * (w / 2 + 0.6), y, TEMPLE.z + (rand() - 0.5) * d, len, V(side === 2 ? 1 : -1, 0, 0));
    }
  });

  // torches: at the foot of the stairs and either side of the shrine door
  torch(g, glow, flames, sprites, V(X0 - STAIR.half - 4, 0, STAIR.foot - 1), 1.4, rand);
  torch(g, glow, flames, sprites, V(X0 + STAIR.half + 4, 0, STAIR.foot - 1), 1.4, rand);
  torch(g, glow, flames, sprites, V(X0 - DOOR / 2 - 2.2, TOP, front + 1.4), 0.8, rand);
  torch(g, glow, flames, sprites, V(X0 + DOOR / 2 + 2.2, TOP, front + 1.4), 0.8, rand);
}

// ------------------------------------------------------------------ torches

const POLE = new THREE.CylinderGeometry(0.22, 0.3, 1, 8);
const BOWL = new THREE.LatheGeometry([
  new THREE.Vector2(0.05, 0), new THREE.Vector2(0.55, 0.05), new THREE.Vector2(0.85, 0.35), new THREE.Vector2(1.0, 0.75), new THREE.Vector2(0.92, 0.8),
], 14);
const COALS = new THREE.SphereGeometry(1, 10, 6);

// A fire torch: a wooden pole bound with rope, an iron bowl of glowing coals on top, and a flame.
export function torch(g, glow, flames, sprites, at, s, rand) {
  const H = 6.2 * s;
  g.add(POLE, place(V(at.x, at.y + H / 2, at.z), V(s, H, s), (rand() - 0.5) * 0.05, 0, (rand() - 0.5) * 0.05), (lp) => C('#5a3a20').multiplyScalar(0.85 + 0.3 * Math.abs(Math.sin(lp.y * 9))), 'own');
  for (const yy of [0.3, 0.7]) g.add(POLE, place(V(at.x, at.y + H * yy, at.z), V(s * 1.25, 0.35 * s, s * 1.25)), () => C('#b49a6a'), 'own');
  g.add(BOWL, place(V(at.x, at.y + H, at.z), V(s * 0.9, s * 0.9, s * 0.9)), (lp, ln) => C(ln.y > 0.5 ? '#2a2522' : '#3c3633'), 'own');
  glow.add(COALS, place(V(at.x, at.y + H + 0.62 * s, at.z), V(0.75 * s, 0.22 * s, 0.75 * s)), (lp) => C('#ffb347').lerp(C('#c2300a'), Math.abs(lp.x) * 0.8), 'own');
  flames.add(V(at.x, at.y + H + 0.6 * s, at.z), 1.7 * s);
  const sp = glowSprite('#ffa040', 9 * s, 0.7);
  sp.position.set(at.x, at.y + H + 1.4 * s, at.z);
  sprites.push(sp);
}

// ------------------------------------------------------------------ the stone face

// A giant head carved from stone blocks: a pedestal, a broad face under a heavy brow and headdress,
// deep-set eyes with a faint ember glow, a wide nose, thick lips and ear spools, worn and mossy.
function stoneFace(g, glow, sprites, physics, { x, z, ry, scale: s }, rand) {
  const rot = new THREE.Matrix4().makeRotationY(ry);
  const at = (lx, ly, lz) => V(lx * s, ly * s, lz * s).applyMatrix4(rot).add(V(x, 0, z));
  const put = (lx, ly, lz, w, h, d, color, rx = 0, rz = 0, target = g) =>
    target.add(UNIT_BOX, place(at(lx, ly, lz), V(w * s, h * s, d * s), rx, ry, rz), () => color, 7, [rand() * 10, rand() * 10]);
  const stone = () => blockColor(rand, 0.1);
  put(0, 1, 0, 12, 2, 10, blockColor(rand, 0.5));            // pedestal
  put(0, 2.2, 0, 10.5, 0.4, 8.6, C('#8a9ea8'));
  put(0, 7.2, 0, 9, 10, 7.6, stone());                          // the head
  put(0, 12.6, 0, 9.8, 2.2, 8.2, blockColor(rand, 0.35));      // headdress band
  for (let k = -2; k <= 2; k++) put(k * 1.9, 14.2, 0.6, 1.4, 1.6 + (k % 2 === 0 ? 0.8 : 0), 1.4, blockColor(rand, 0.45)); // crown
  put(0, 12.6, 4.15, 9.6, 0.5, 0.3, C('#c3cfd3'));            // carved line on the band
  for (const sd of [-1, 1]) {
    put(sd * 5, 8, 0.5, 1.4, 4.5, 3.2, stone());                // ear flaps
    put(sd * 5.8, 8, 0.5, 0.5, 1.8, 1.8, C('#c0ccd1'));         // ear spools
    put(sd * 2.1, 9.7, 3.75, 3.2, 1.2, 1.3, stone());           // the brow, over each eye
    put(sd * 2.1, 8.5, 3.72, 2.6, 1.3, 0.6, C('#2a2624'));      // eye socket
    put(sd * 2.1, 8.5, 3.95, 1.6, 0.9, 0.5, C('#bfcbd0'));      // the eyeball
    put(sd * 2.1, 8.5, 4.22, 0.55, 0.55, 0.12, C('#ffb347'), 0, 0, glow); // a glowing pupil
    put(sd * 3.2, 5.6, 3.5, 2, 2.6, 0.8, stone());              // cheeks
    const sp = glowSprite('#ffb347', 3.2 * s, 0.6);
    sp.position.copy(at(sd * 2.1, 8.5, 4.6));
    sprites.push(sp);
  }
  put(0, 6.7, 4.2, 2.3, 3.4, 1.4, stone(), -0.12);              // nose
  put(0, 5.15, 4.6, 3, 0.9, 0.7, stone());                       // nostrils' base
  for (const sd of [-1, 1]) put(sd * 0.75, 5.1, 4.92, 0.5, 0.4, 0.2, C('#2a2624'));
  put(0, 4.1, 4.05, 4.8, 0.9, 1.2, stone());                     // upper lip
  put(0, 3.45, 4.0, 3.8, 0.35, 1.0, C('#262220'));               // the mouth
  put(0, 2.9, 3.95, 4.4, 0.85, 1.1, stone());                    // lower lip
  physics.addBox(x - 6.5 * s, x + 6.5 * s, z - 5.5 * s, z + 5.5 * s);
}

// ------------------------------------------------------------------ all of it

export function buildTemple(scene, physics, zone) {
  const rand = rng(2024);
  const g = new Geo();
  const glow = new Geo();
  const flames = new Flames();
  const sprites = [];

  buildPyramid(g, glow, flames, sprites, physics, rand);
  stoneFace(g, glow, sprites, physics, STONE_FACE, rand);
  // torches either side of the stone face
  for (const sd of [-1, 1]) torch(g, glow, flames, sprites, V(STONE_FACE.x + sd * 8.5 * STONE_FACE.scale, 0, STONE_FACE.z + 4), 1.3, rand);
  // and either side of the bridge's far end, lighting the way over
  const bz = canalZ(zone, zone.bridge.x) - zone.bridge.span / 2 - 2;
  for (const sd of [-1, 1]) torch(g, glow, flames, sprites, V(zone.bridge.x + sd * (zone.bridge.width / 2 + 2.5), 0, bz), 1, rand);

  const { map, bump } = stoneTextures();
  const stoneMat = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.2, vertexColors: true, roughness: 0.93, metalness: 0 });
  const mesh = new THREE.Mesh(g.build(), stoneMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  const glowMesh = new THREE.Mesh(glow.build(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  scene.add(glowMesh);
  const fire = flames.mesh();
  scene.add(fire);
  sprites.forEach((sp) => scene.add(sp));

  return {
    update(dt, time) {
      fire.userData.update(time);
      sprites.forEach((sp, i) => {
        sp.material.opacity = sp.userData.base * (0.8 + 0.12 * Math.sin(time * 9.3 + i * 1.7) + 0.08 * Math.sin(time * 23.1 + i));
      });
    },
  };
}
