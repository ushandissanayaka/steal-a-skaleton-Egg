// The 7 frames (pens) in the Starting Place, one per player, placed
// (five along the back wall facing the track, one by each side wall facing the middle) and looking
// like the reference video's: a floor of brown checker tiles, a fence of orange rails on dark posts
// with an opening at the front, a tall steel tower of round bars at its back corner, an "Upgrade
// Frame" board at the gate, and out in front of every frame a treadmill (run on it to train Speed)
// with its own "Upgrade Treadmill" board. Pets you bring home stand inside the pen.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { PLOTS, PLOT, PLOT_SCALE, plotToWorld } from '../../shared/gameData.js';
import { makeFrameBoard, makeTreadBoard, bobArrow } from './Signs.js';
import { makeTextPlane } from '../util/canvasText.js';
import { buildTreadmill, TREAD_LEVELS } from './Treadmill.js';
import { OwnerPin } from './OwnerPin.js';
import { buildTowerLights, flashTowerLights } from './TowerLights.js';

// Where the treadmill stands: its front end TREAD_FRONT (plot units) out from the frame, its inner side
// TREAD_INNER (world units) to the side of the gate's middle; it grows out and away from there.
const TREAD_FRONT = 14, TREAD_INNER = 13;

// ---- the steel tower by every frame (the reference video's): four round legs leaning in a little
// as they rise, tied at every storey by round rails and crossed braces on every side, a deck on
// top with a railing and a blinking red light. Sizes in world units.
const TOWER = {
  base: 7.5,          // half the width between the legs at the foot
  top: 4.4,           // ... and at the top
  height: 165,        // a big tall tower, far over the wall
  storeys: 16,
  leg: 1.15,          // radii of the bars
  rail: 0.58,
  brace: 0.44,
  legColor: '#5a2a22',
  steelColor: '#e8641c',
};
// where it stands, in plot units: inside the frame, in its back corner (on the side away from the
// treadmill), its two outer sides against the fence and bolted to it. The skeletons that hatch in the
// frame climb it (Skeletons.js).
export const TOWER_AT = { x: PLOT.penMinX + 14, z: PLOT.penHalfZ - 14 };
export { TOWER };
// The tower's place in a plot, in world units: its middle, the way its climbing side faces (n: out of
// the tower towards the frame's gate) and along it (t), its height and half widths.
export function towerOf(plot) {
  const c = plotToWorld(plot, TOWER_AT.x, TOWER_AT.z), f = plotToWorld(plot, TOWER_AT.x + 1, TOWER_AT.z), s = plotToWorld(plot, TOWER_AT.x, TOWER_AT.z + 1);
  const nl = Math.hypot(f.x - c.x, f.z - c.z), sl = Math.hypot(s.x - c.x, s.z - c.z);
  return {
    x: c.x, z: c.z, nx: (f.x - c.x) / nl, nz: (f.z - c.z) / nl, tx: (s.x - c.x) / sl, tz: (s.z - c.z) / sl,
    height: TOWER.height, base: TOWER.base, top: TOWER.top,
    half: (y) => TOWER.base + (TOWER.top - TOWER.base) * Math.max(0, Math.min(1, y / TOWER.height)),
  };
}
// Is a point (plot units) on the tower's corner of the frame, where nothing is put down?
export const nearTower = (lx, lz, pad = 4) => lx < TOWER_AT.x + TOWER.base / PLOT_SCALE + pad && lz > TOWER_AT.z - TOWER.base / PLOT_SCALE - pad;
// A random spot in a plot's frame, clear of its walls and its tower.
export function penSpotOf(plot) {
  for (let i = 0; i < 24; i++) {
    const lx = PLOT.penMinX + 10 + Math.random() * (PLOT.penMaxX - PLOT.penMinX - 20);
    const lz = (Math.random() * 2 - 1) * (PLOT.penHalfZ - 10);
    if (!nearTower(lx, lz)) return plotToWorld(plot, lx, lz);
  }
  return plotToWorld(plot, (PLOT.penMinX + PLOT.penMaxX) / 2, 0);
}

const UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();

// A round bar from a to b of radius r, as an instance matrix for a unit cylinder (radius 1, height 1).
function barMatrix(a, b, r) {
  _d.subVectors(b, a);
  const len = _d.length();
  _q.setFromUnitVectors(UP, _d.divideScalar(len));
  return new THREE.Matrix4().compose(_a.addVectors(a, b).multiplyScalar(0.5), _q, _s.set(r, len, r));
}

// The bars of one tower standing at (x, z): its legs go in legs, its rails and braces in steel.
function towerBars(x, z, legs, steel) {
  const { base, top, height, storeys } = TOWER;
  const half = (y) => base + (top - base) * (y / height);
  const corner = (k, y) => {
    const h = half(y), sx = k === 0 || k === 3 ? -1 : 1, sz = k < 2 ? -1 : 1;
    return new THREE.Vector3(x + sx * h, y, z + sz * h);
  };
  const sh = height / storeys;
  for (let i = 0; i < storeys; i++) {
    const y0 = i * sh, y1 = (i + 1) * sh;
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      legs.push(barMatrix(corner(k, y0), corner(k, y1 + 0.2), TOWER.leg));
      // crossed braces on this side of the storey, and a rail round its top
      steel.push(barMatrix(corner(k, y0), corner(n, y1), TOWER.brace));
      steel.push(barMatrix(corner(n, y0), corner(k, y1), TOWER.brace));
      steel.push(barMatrix(corner(k, y1), corner(n, y1), TOWER.rail));
      if (i === 0) steel.push(barMatrix(corner(k, 1.2), corner(n, 1.2), TOWER.rail));
    }
  }
  // the deck's railing: short posts at the corners and a rail round them
  const H = height + 0.8, r = top + 0.6;
  const deck = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([dx, dz]) => new THREE.Vector3(x + dx, H, z + dz));
  deck.forEach((p, k) => {
    steel.push(barMatrix(p, _b.copy(p).setY(H + 3), 0.3));
    const q = deck[(k + 1) % 4];
    steel.push(barMatrix(_b.copy(p).setY(H + 3), new THREE.Vector3(q.x, H + 3, q.z), 0.3));
  });
}

// How each frame level looks. Every level has just two colours, never mixed: one for all its posts
// (and its power pillars), one for all its rails; and the colour its lamps shine. Level 1 is the plain
// wooden frame; each of the 5 upgrades brings new colours and more light, so the frame stands out at
// night:
//   2 green: a lamp on top of every post; four power pillars at the corners
//   3 blue: brighter lamps with a glow round them; taller pillars, also along the sides and back
//   4 purple: bigger lamps; a glowing strip along every rail; taller pillars with a crystal on top
//   5 fire: bigger again; an orb floating over every pillar with a ring turning round it
//   6 gold: black posts and gold rails, the biggest lamps, and beams of light from the corners
export const FRAME_LEVELS = [
  null,
  { steps: 2, post: '#4b2b25', rail: '#f06a18' },
  { steps: 2, post: '#1f6e3a', rail: '#5fd86a', glow: '#8aff9a', pillar: 9, lamp: 1 },
  { steps: 2, post: '#1a3a8a', rail: '#5ab0ff', glow: '#9ad8ff', pillar: 11, lamp: 1.15 },
  { steps: 2, post: '#4a1a7a', rail: '#c06ae8', glow: '#eaa8ff', pillar: 13, lamp: 1.3, strip: true },
  { steps: 2, post: '#8a1a1a', rail: '#ff8a1a', glow: '#ffd06a', pillar: 15, lamp: 1.45, strip: true },
  { steps: 2, post: '#1a1820', rail: '#ffc81a', glow: '#fff0a0', pillar: 17, lamp: 1.6, strip: true },
];

// a round soft glow, drawn once
let haloTex = null;
function haloTexture() {
  if (haloTex) return haloTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (haloTex = new THREE.CanvasTexture(c));
}

let glowMat = null;
const glowMaterial = () => (glowMat ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

// The power pillars round a frame of this level (see FRAME_LEVELS), standing on its stage at height H.
// Returns the things that move (for update) and the materials made for it.
function powerPillars(level, theme, W, H, group, glow, vox, rec) {
  const anim = [];
  if (level < 2) return anim;
  const { penMinX: x0, penMaxX: x1, penHalfZ: hz } = PLOT;
  const spots = [[x0, -hz], [x0, hz], [x1, -hz], [x1, hz]];
  if (level >= 3) spots.push([x0, 0], [(x0 + x1) / 2, -hz], [(x0 + x1) / 2, hz]);
  const PH = theme.pillar, P = theme.post;
  const orbMat = level >= 5 ? new THREE.MeshBasicMaterial({ color: theme.glow, toneMapped: false }) : null;
  const ringMat = level >= 5 ? new THREE.MeshBasicMaterial({ color: theme.rail, toneMapped: false, side: THREE.DoubleSide }) : null;
  const beamMat = level >= 6 ? new THREE.MeshBasicMaterial({ color: theme.glow, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }) : null;
  for (const [k, [lx, lz]] of spots.entries()) {
    const p = W(lx, lz);
    const corner = k < 4;
    const ph = corner ? PH : PH - 2;
    vox.box(p.x, H, p.z, 3.4, 0.9, 3.4, P);
    const bands = 6, bh = (ph - 0.9) / bands;
    vox.box(p.x, H + 0.9, p.z, 2.4, ph - 0.9, 2.4, P);
    if (level >= 3) for (let b = 1; b < bands; b += 2) glow.box(p.x, H + 0.9 + b * bh - 0.15, p.z, 2.75, 0.3, 2.75, theme.glow);
    vox.box(p.x, H + ph, p.z, 3.0, 0.7, 3.0, P);
    if (level === 2 || level === 3) glow.box(p.x, H + ph + 0.7, p.z, 1.5, 1.5, 1.5, theme.glow);
    if (level >= 4) glow.box(p.x, H + ph + 0.9, p.z, 1.6, 2.6, 1.6, theme.glow, { rx: 0.62, ry: 0.78 });
    rec.addBox(p.x - 1.3, p.x + 1.3, p.z - 1.3, p.z + 1.3, H + ph + 1);
    if (orbMat) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), orbMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.14, 6, 24), ringMat);
      const y = H + ph + 5;
      orb.position.set(p.x, y, p.z);
      ring.position.copy(orb.position);
      group.add(orb, ring);
      anim.push((t) => {
        orb.position.y = ring.position.y = y + Math.sin(t * 2 + k) * 0.4;
        ring.rotation.set(t * 1.3 + k, t * 0.9, 0);
      });
    }
    if (beamMat && corner) {
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 90, 10, 1, true), beamMat);
      beam.position.set(p.x, H + ph + 45, p.z);
      group.add(beam);
    }
  }
  if (beamMat) anim.push((t) => { beamMat.opacity = 0.16 + Math.sin(t * 2.4) * 0.06; });
  group.userData.mats = [orbMat, ringMat, beamMat].filter(Boolean);
  return anim;
}
export const MAX_FRAME_LEVEL = FRAME_LEVELS.length - 1;
export const STEP_H = 0.9;      // one step (a player walks straight up it)
const TREAD = 2.6;              // how deep each stair is, in plot units
const POST_H = 4.2;
const RAILS = [1.3, 2.9];
const POST_GAP = 9;

// A fence along a path of world points (the reference video's): square dark posts every POST_GAP along
// it (and at both ends) and two thick orange rails following each piece of the path at its own angle,
// a lighter strip along their tops; and a low wall for every piece. Upgraded frames take their
// level's colours (the darkest for the posts, a middle one for the rails).
function fencePath(vox, physics, pts, y0 = 0, theme = FRAME_LEVELS[1], glow = null, lamps = null) {
  const postColor = theme.post, rail = theme.rail;
  let carry = 0;
  const post = (p) => {
    vox.box(p.x, y0, p.z, 1.5, POST_H, 1.5, postColor);
    vox.box(p.x, y0 + POST_H, p.z, 1.7, 0.35, 1.7, postColor);
    // upgraded frames: a lamp on top of the post, in the post's colour, its bulb shining the level's light
    if (theme.lamp && glow) {
      const k = theme.lamp, top = y0 + POST_H + 0.35;
      vox.box(p.x, top, p.z, 0.5 * k, 0.5 * k, 0.5 * k, postColor);                         // its stem
      vox.box(p.x, top + 0.5 * k, p.z, 1.3 * k, 0.22 * k, 1.3 * k, postColor);               // its base
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])                            // the corner bars
        vox.box(p.x + dx * 0.5 * k, top + 0.72 * k, p.z + dz * 0.5 * k, 0.18 * k, 1.1 * k, 0.18 * k, postColor);
      glow.box(p.x, top + 0.75 * k, p.z, 0.8 * k, 1.0 * k, 0.8 * k, theme.glow);             // the bulb
      vox.box(p.x, top + 1.82 * k, p.z, 1.45 * k, 0.24 * k, 1.45 * k, postColor);            // its roof
      vox.box(p.x, top + 2.06 * k, p.z, 0.5 * k, 0.3 * k, 0.5 * k, postColor);
      lamps?.push(new THREE.Vector3(p.x, top + 1.25 * k, p.z));
    }
  };
  post(pts[0]);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const ry = Math.atan2(-dz, dx);
    // each rail a thick plank with a lighter strip along its top
    for (const y of RAILS) {
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      vox.box(mx, y0 + y, mz, len + 0.35, 0.95, 0.7, rail, { ry });
      // the higher upgrades: a glowing strip along every rail, in the lamps' colour
      if (glow && theme.strip) glow.box(mx, y0 + y + 0.3, mz, len + 0.38, 0.22, 0.68, theme.glow, { ry });
    }
    // posts along it, carrying the spacing on round the corners
    let d = POST_GAP - carry;
    while (d < len - 0.3) { post({ x: a.x + (dx * d) / len, z: a.z + (dz * d) / len }); d += POST_GAP; }
    carry = len - (d - POST_GAP);
    const t = 0.5;
    physics.addBox(Math.min(a.x, b.x) - t, Math.max(a.x, b.x) + t, Math.min(a.z, b.z) - t, Math.max(a.z, b.z) + t, y0 + 3.4);
  }
  post(pts[pts.length - 1]);
}

// The pen's outline in plot units, from one side of the gate round the back to the other, with
// each corner rounded off in a quarter circle of radius r.
function penOutline(x0, x1, hz, g, r) {
  const pts = [{ x: x1, z: -g }];
  const arc = (cx, cz, from, to) => {
    const n = 8;
    for (let i = 0; i <= n; i++) {
      const a = from + ((to - from) * i) / n;
      pts.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
    }
  };
  arc(x1 - r, -hz + r, 0, -Math.PI / 2);              // front-left corner
  arc(x0 + r, -hz + r, -Math.PI / 2, -Math.PI);       // back-left
  arc(x0 + r, hz - r, Math.PI, Math.PI / 2);          // back-right
  arc(x1 - r, hz - r, Math.PI / 2, 0);                // front-right
  pts.push({ x: x1, z: g });
  return pts;
}


// The stage a frame stands on: a solid raised floor the pets stand on,
// and a flight of stairs down from the gate, one stair per step.
function frameBase(vox, phys, W, theme, group, seed = 1) {
  const H = theme.steps * STEP_H;
  if (!H) return 0;
  const { penMinX: x0, penMaxX: x1, penHalfZ: hz, gateHalf: g } = PLOT;
  const S = PLOT_SCALE;
  const ax0 = x0 - 3, ax1 = x1 + 1.5, az = hz + 3;
  // plots are turned by multiples of 90 degrees: on a turned one, local x runs along world z
  const o = W(0, 0), ex = W(1, 0);
  const swap = Math.abs(ex.z - o.z) > Math.abs(ex.x - o.x);
  const box = (lx, lz, y, w, h, d, c) => {
    const p = W(lx, lz);
    if (swap) vox.box(p.x, y, p.z, d * S, h, w * S, c);
    else vox.box(p.x, y, p.z, w * S, h, d * S, c);
  };
  const rect = (lx0, lx1, lz0, lz1, h) => {
    const a = W(lx0, lz0), b = W(lx1, lz1);
    phys.push(['surface', a.x, b.x, a.z, b.z, h]);
  };
  // the body (the reference video's): a dark brown stage with a darker band round its foot, and on
  // top a floor of studded brown tiles in a checker of two shades
  const sw = ax1 - ax0, sd = az * 2, sc = (ax0 + ax1) / 2;
  box(sc, 0, 0, sw, H - 0.3, sd, '#4e2a20');
  box(sc, 0, 0, sw + 0.4, 0.5, sd + 0.4, '#3a1e17');
  const TILES = 16, tw = sw / TILES, td = sd / TILES;
  for (let i = 0; i < TILES; i++) for (let k = 0; k < TILES; k++) {
    box(ax0 + (i + 0.5) * tw, -az + (k + 0.5) * td, H - 0.3, tw + 0.01, 0.3, td + 0.01, (i + k) % 2 ? '#6b3628' : '#7c4232');
  }
  rect(ax0, ax1, -az, az, H);
  // the stairs out of the gate: the top stair is one step below the stage, each one further out lower
  const half = g + 2;
  for (let j = theme.steps - 1, n = 0; j >= 1; j--, n++) {
    const sx0 = ax1 + n * TREAD, sx1 = sx0 + TREAD;
    box((sx0 + sx1) / 2, 0, 0, TREAD, j * STEP_H, half * 2, '#5a3024');
    box((sx0 + sx1) / 2, 0, j * STEP_H - 0.02, TREAD - 0.2, 0.12, half * 2 - 0.4, '#7c4232'); // the tread
    // dark rails up either side
    for (const sd of [-1, 1]) box((sx0 + sx1) / 2, sd * (half + 0.6), j * STEP_H, TREAD, 0.5, 1.2, '#3a1e17');
    rect(sx0, sx1, -half - 1.2, half + 1.2, j * STEP_H);
  }
  return H;
}

// (dev: ?penlv shows every level, a different one on each frame and each treadmill)
const DEV_PENLV = import.meta.env.DEV && typeof location !== 'undefined' && /[?&]penlv\b/.test(location.search);

export class Pens {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.signs = [];
    this.pens = [];
    const { penMinX: x0, penMaxX: x1 } = PLOT;
    const towerLegs = [], towerSteel = [], footings = new Voxels();
    for (const [i, plot] of PLOTS.entries()) {
      const W = (lx, lz) => plotToWorld(plot, lx, lz);
      // the board faces out of the entrance (the plot's local +x)
      const c = Math.round(Math.cos(plot.rot)), s = Math.round(Math.sin(plot.rot));
      const facing = Math.atan2(c, -s);

      const penSign = makeFrameBoard();
      const ps = W(PLOT.penSign.x, PLOT.penSign.z);
      penSign.position.set(ps.x, 0, ps.z);
      penSign.rotation.y = facing;
      scene.add(penSign);
      penSign.userData.upgrade = { kind: 'pen', pen: i };
      this.signs.push(penSign);

      // the treadmill in front of the frame, the runner facing the frame (placed by setTreadmill, as it
      // grows with its level), and its board beside it
      const p0 = W(0, 0), p1 = W(-1, 0);
      const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
      const bellSign = makeTreadBoard();
      const bs = W(PLOT.treadSign.x, PLOT.treadSign.z);
      bellSign.position.set(bs.x, 0, bs.z);
      bellSign.rotation.y = facing;
      scene.add(bellSign);
      bellSign.userData.upgrade = { kind: 'dumbbell', pen: i };
      this.signs.push(bellSign);

      // the owner's name, painted on the floor in the middle of the pen (empty until claimed)
      const mid = W((x0 + x1) / 2, 0);
      const label = makeTextPlane([{ text: 'Empty Pen', size: 64, fill: '#ffffff', stroke: 'rgba(0,0,0,0.35)' }], 5);
      label.rotation.order = 'YXZ';
      label.rotation.set(-Math.PI / 2, facing + Math.PI, 0); // lying flat, read from the gate
      label.position.set(mid.x, 0.08, mid.z);
      scene.add(label);

      const pen = { id: i, plot, spot: { x: p0.x, z: p0.z }, yaw, facing, treadPhys: [], treadmill: null, running: false, label, penSign, bellSign, spawn: W(PLOT.spawn.x, PLOT.spawn.z), level: 0, height: 0, frame: null, phys: [] };
      // the steel tower at the frame's back corner, on a brown footing
      const tw = W(TOWER_AT.x, TOWER_AT.z);
      towerBars(tw.x, tw.z, towerLegs, towerSteel);
      footings.box(tw.x, 0, tw.z, TOWER.base * 2 + 4, 0.4, TOWER.base * 2 + 4, '#6b3628');
      footings.box(tw.x, TOWER.height, tw.z, TOWER.top * 2 + 2.4, 0.8, TOWER.top * 2 + 2.4, TOWER.legColor);
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) physics.addCircle(tw.x + dx * TOWER.base, tw.z + dz * TOWER.base, TOWER.leg + 0.4);
      // bolted to the fence: from each leg on the fence's two sides, steel bars across to the fence at
      // its rails' heights and over its top, each ending in a clamp plate on the fence
      {
        const b = TOWER.base / PLOT_SCALE, FH = STEP_H * 2;
        const ties = [];
        for (const s of [-1, 1]) {
          ties.push([TOWER_AT.x - b, TOWER_AT.z + s * b, x0, TOWER_AT.z + s * b]);           // back legs -> back fence
          ties.push([TOWER_AT.x + s * b, TOWER_AT.z + b, TOWER_AT.x + s * b, PLOT.penHalfZ]); // side legs -> side fence
        }
        for (const [ax, az, bx, bz] of ties) {
          const a = W(ax, az), e = W(bx, bz);
          for (const y of [FH + 1.3, FH + 2.9, FH + 5.2]) {
            towerSteel.push(barMatrix(new THREE.Vector3(a.x, y, a.z), new THREE.Vector3(e.x, y, e.z), 0.42));
            footings.box(e.x, y - 0.8, e.z, 1.9, 1.6, 1.9, TOWER.legColor);                    // the clamp
          }
          towerSteel.push(barMatrix(new THREE.Vector3(a.x, FH + 5.2, a.z), new THREE.Vector3(e.x, FH + 1.3, e.z), 0.32)); // a brace
          footings.box(a.x, FH, a.z, 2.6, 0.5, 2.6, TOWER.legColor);                            // the leg's foot plate
        }
      }
      pen.tower = towerOf(plot);
      // the red rotating beacon on top, and the flashing floodlight shining down into the frame
      const mid0 = W((x0 + x1) / 2, 0);
      pen.lights = buildTowerLights(scene, new THREE.Vector3(tw.x, TOWER.height + 0.8, tw.z), { x: mid0.x, z: mid0.z }, TOWER.top + 2.6);
      this.pens.push(pen);
      this.setLevel(i, 1);
      this.setTreadmill(i, 0);
    }

    // all the towers' bars in two instanced meshes (dark legs, orange steel), their footings and decks
    // (the red lights on top: TowerLights.js)
    const towers = new THREE.Group();
    const bar = new THREE.CylinderGeometry(1, 1, 1, 10);
    for (const [list, color] of [[towerLegs, TOWER.legColor], [towerSteel, TOWER.steelColor]]) {
      const m = new THREE.InstancedMesh(bar, new THREE.MeshLambertMaterial({ color }), list.length);
      list.forEach((mx, k) => m.setMatrixAt(k, mx));
      m.castShadow = true;
      m.receiveShadow = true;
      towers.add(m);
    }
    towers.add(footings.mesh());
    for (const o of towers.children) o.userData.noCull = true;
    scene.add(towers);
  }

  // How high the pen's floor is (its pets stand there).
  heightOf(i) { return this.pens[i]?.height || 0; }

  // Rebuild a pen's frame for a level (1..MAX_FRAME_LEVEL): its fence takes that level's colours and
  // upgraded frames get their power pillars (the stage and its tiled floor stay as they are).
  setLevel(i, level) {
    const pen = this.pens[i];
    if (DEV_PENLV) level = (i % MAX_FRAME_LEVEL) + 1;
    level = Math.max(1, Math.min(MAX_FRAME_LEVEL, Math.floor(level) || 1));
    if (!pen || pen.level === level) return;
    pen.level = level;
    const theme = FRAME_LEVELS[level];
    const { plot } = pen;
    const W = (lx, lz) => plotToWorld(plot, lx, lz);
    const { penMinX: x0, penMaxX: x1, penHalfZ: hz, gateHalf: g } = PLOT;
    // take the old frame away
    if (pen.frame) {
      this.scene.remove(pen.frame);
      for (const m of pen.frame.userData.mats || []) m.dispose();
      pen.frame.traverse((o) => {
        // meshes flagged as sharing their geometry or materials keep them
        if (o.userData.sharedGeo !== undefined) { if (!o.userData.sharedGeo) o.geometry?.dispose(); o.dispose?.(); return; }
        o.geometry?.dispose(); if (o.material && !Array.isArray(o.material) && !o.userData.sharedMat) o.material.dispose?.();
      });
    }
    this.physics.remove(pen.phys);
    pen.phys = [];
    const rec = {
      addBox: (...a) => { const b = this.physics.addBox(...a); pen.phys.push(b); return b; },
    };
    const group = new THREE.Group();
    const vox = new Voxels(), glow = new Voxels();
    const surfaces = [];
    // the stage and its floor stay as they are at level 1
    const H = frameBase(vox, surfaces, W, FRAME_LEVELS[1], group, i + 1);
    for (const [, ax, bx, az, bz, h] of surfaces) pen.phys.push(this.physics.addSurface(ax, bx, az, bz, h));
    // the fence with rounded corners, open at the gate in the middle of the front
    const lamps = [];
    fencePath(vox, rec, penOutline(x0, x1, hz, g, PLOT.cornerRadius).map((p) => W(p.x, p.z)), H, theme, glow, lamps);
    // upgraded frames have power pillars round them
    pen.frameAnim = powerPillars(level, theme, W, H, group, glow, vox, rec);
    const body = vox.mesh(); // studded blocks, like the video's
    body.userData.sharedMat = true;
    group.add(body);
    if (glow.positions.length) {
      const lit = glow.mesh({ material: glowMaterial(), castShadow: false, receiveShadow: false });
      lit.userData.sharedMat = true;
      group.add(lit);
    }

    if (level >= 3 && lamps.length) {
      // a soft glow round every lamp (one sprite mesh for them all), pulsing gently
      const haloMat = new THREE.SpriteMaterial({ map: haloTexture(), color: theme.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.85 });
      const size = 3.2 * theme.lamp;
      for (const p of lamps) {
        const h = new THREE.Sprite(haloMat);
        h.position.copy(p);
        h.scale.set(size, size, 1);
        h.userData.sharedGeo = true;
        group.add(h);
      }
      (group.userData.mats ||= []).push(haloMat);
      pen.frameAnim.push((t) => { haloMat.opacity = 0.7 + 0.15 * Math.sin(t * 2.2 + i); });
    }

    this.scene.add(group);
    pen.frame = group;
    pen.height = H;
    pen.label.position.y = H + 0.08;
    this.placePin(pen);
  }

  // The Christmas Shop's decorations on a pen's fence: lights (glowing bulbs in four colours along
  // every rail, twinkling) and candy canes (red and white striped posts with a hook, all round it).
  setDecor(pen, { lights = false, canes = false } = {}) {
    if (!pen) return;
    if (pen.decor) {
      this.scene.remove(pen.decor);
      pen.decor.traverse((o) => { o.geometry?.dispose(); });
      pen.decor = null;
    }
    if (!lights && !canes) return;
    const W = (lx, lz) => plotToWorld(pen.plot, lx, lz);
    const { penMinX: x0, penMaxX: x1, penHalfZ: hz, gateHalf: g } = PLOT;
    const pts = penOutline(x0, x1, hz, g, PLOT.cornerRadius).map((p) => W(p.x, p.z));
    const H = pen.height || 0;
    const vox = new Voxels(), lit = new Voxels();
    const BULBS = ['#ff3a3a', '#ffd23a', '#3aff6a', '#3ac8ff'];
    let n = 0, carry = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      // bulbs every 1.6 along each rail, just above it
      if (lights) {
        for (let d = 0.8; d < len; d += 1.6) {
          const x = a.x + (dx * d) / len, z = a.z + (dz * d) / len;
          for (const y of RAILS) lit.box(x, H + y + 1.05, z, 0.42, 0.42, 0.42, BULBS[n++ % 4]);
        }
      }
      // a candy cane post at every fence post
      if (canes) {
        let d = carry ? POST_GAP - carry : 0;
        while (d < len - 0.3) {
          const x = a.x + (dx * d) / len, z = a.z + (dz * d) / len;
          for (let k = 0; k < 9; k++) vox.box(x, H + k * 0.6, z, 1.9, 0.6, 1.9, k % 2 ? '#e8202e' : '#ffffff');
          vox.box(x, H + 5.4, z, 0.8, 0.7, 0.8, '#ffffff');
          vox.box(x + 0.5, H + 6.1, z, 1.6, 0.6, 0.8, '#e8202e');
          vox.box(x + 1.2, H + 5.5, z, 0.6, 0.6, 0.8, '#ffffff');
          d += POST_GAP;
        }
        carry = len - (d - POST_GAP);
      }
    }
    const group = new THREE.Group();
    if (vox.positions.length) group.add(vox.mesh({ flat: true }));
    if (lit.positions.length) {
      const m = lit.mesh({ material: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), castShadow: false, receiveShadow: false });
      m.userData.twinkle = true;
      group.add(m);
    }
    this.scene.add(group);
    pen.decor = group;
  }

  // The owner's location pin over the front of the frame (their picture and name), or none.
  setOwner(i, owner) {
    const pen = this.pens[i];
    if (!pen) return;
    if (!pen.pin && owner) { pen.pin = new OwnerPin(this.scene); this.placePin(pen); }
    pen.pin?.set(owner);
  }

  placePin(pen) {
    if (!pen.pin) return;
    const p = plotToWorld(pen.plot, PLOT.penMaxX + 4, 0); // just out in front of the gate
    pen.pin.place(p.x, pen.height + 8, p.z);
  }

  // The treadmill in front of the pen, by its level (TREADMILLS in shopData). It grows with every level:
  // its front end stays near the frame and it reaches further out, its inner side keeps clear of the
  // gate's stairs, and its belt, the things round it and its board's walls are put in the world again.
  setTreadmill(i, level) {
    const pen = this.pens[i];
    if (DEV_PENLV) level = i % TREAD_LEVELS;
    if (!pen || pen.treadLevel === level) return;
    const upgraded = pen.treadLevel != null && level > pen.treadLevel;
    pen.treadLevel = level;
    if (pen.treadmill) { this.scene.remove(pen.treadmill); pen.treadmill.userData.dispose(); }
    this.physics.remove(pen.treadPhys);
    pen.treadPhys = [];
    const t = buildTreadmill(level);
    const size = t.userData.size;
    const spot = plotToWorld(pen.plot, TREAD_FRONT + size.halfL / PLOT_SCALE, -(TREAD_INNER + size.halfW) / PLOT_SCALE);
    pen.spot = spot;
    pen.treadSize = size;
    t.position.set(spot.x, 0, spot.z);
    t.rotation.y = pen.yaw;
    this.scene.add(t);
    pen.treadmill = t;
    if (upgraded) t.userData.intro?.();
    // the belt to stand on (plots turn by quarter turns, so it is a box along x or z)
    const along = Math.abs(Math.sin(pen.yaw)) > 0.5;
    const hx = along ? size.halfL : size.halfW, hz = along ? size.halfW : size.halfL;
    pen.treadPhys.push(this.physics.addSurface(spot.x - hx, spot.x + hx, spot.z - hz, spot.z + hz, size.top));
    // the trees, pillars, posts and the car round it
    const c = Math.cos(pen.yaw), s = Math.sin(pen.yaw);
    const toWorld = (x, z) => ({ x: spot.x + x * c + z * s, z: spot.z - x * s + z * c });
    for (const o of t.userData.solids) {
      if (o.r) { const w = toWorld(o.x, o.z); pen.treadPhys.push(this.physics.addCircle(w.x, w.z, o.r)); continue; }
      const a = toWorld(o.x0, o.z0), b = toWorld(o.x1, o.z1);
      pen.treadPhys.push(this.physics.addBox(Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z)));
    }
  }

  // calm: the game must stay light, so the treadmills' surroundings and the frames' pillars keep still.
  update(dt, time, near, calm = false) {
    // the red beacons on top of the towers turn, the floodlights flash into the frames
    flashTowerLights(time);
    for (const pen of this.pens) {
      pen.pin?.update(time + pen.id);
      pen.lights?.update(time, pen.height || 0);
      pen.treadmill?.userData.update(dt, pen.running, calm);
      if (!calm) for (const f of pen.frameAnim || []) f(time);
    }
    for (const s of this.signs) {
      if (s.userData.arrow) bobArrow(s.userData.arrow, time);
      const b = s.userData.button;
      if (b) b.scale.setScalar(1 + Math.sin(time * 5) * 0.05);
    }
  }
}
