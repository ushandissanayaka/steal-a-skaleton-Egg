// The walls round the whole world, built as banks of natural rock with a meadow growing on top.
//
// Each wall is cut into big blocks standing side by side, every block a different height, and every
// block is a piece of rock wall:
//  - a face of rough boulders and slabs (a baked texture of rocks in greys with weathered grain and
//    dark cracks between them, and a bump map so every rock bulges out), tinted block by block,
//  - rocks and slabs jutting out of the face, and a heap of rubble and boulders along the foot,
//  - patches of moss here and there over the face, and bushes of grass growing out of it on little
//    rock ledges,
//  - moss creeping down from the top, and damp grime darkening the bottom,
//  - a thick layer of turf on top with a soil lip under its overhang, long grass hanging over the
//    edge, swaying tufts of grass, and little clumps of flowers (daisies, cosmos, buttercups,
//    poppies, forget-me-nots and lavender) scattered through it,
//  - a few tufts and flowers at the foot of the wall too.
//
// These rock walls run down both sides of the track after the first stages (each zone tints its
// turf a little). The first stages have studded walls with pillars instead, like the Starting
// Place's (PlazaWalls.js buildStudWalls), each in its own colours (BONUS_WALLS). The walls round the wide Starting Place are built in PlazaWalls.js (studded walls with
// pillars, a spiked railing and Christmas lights); this file still blocks their ground.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { WORLD, ZONES } from '../../shared/gameData.js';
import { rng, shade, mix } from '../util/geometry.js';
import { buildPlazaWalls, buildStudWalls } from './PlazaWalls.js';

const BLOCK = 44;                      // a block's width along the wall
const LEVELS = [0, 8, 16, 26, 38];     // how much taller than the wall's base height a block stands
const CHUNK = 320;

// ---- the rock wall
const STUD = 1.3;                      // world units per uv unit in a Voxels box (bake.js STUD_SIZE)
const ROCKFACE_SPAN = 34;              // world units one repeat of the rock pattern covers
const ROCK_SPAN = 7;
const TURF_SPAN = 8;
const TURF_T = 1.6, TURF_OVER = 1.8;   // the turf's thickness and how far it hangs out over the face
const PLINTH_OUT = 1.4;                // how far the heap of rubble at the foot stands out
const GREEN = '#5cbf3c';               // the turf's colour (each zone tints it a little)
const SOIL = '#5a3e26';
const MOSS = '#4f7c2c';
const ROCK_TINTS = ['#ffffff', '#f2f0ec', '#eceef0', '#f6f2ea', '#e6e3de'];
const RUBBLE_COLORS = ['#7e786e', '#8a8479', '#746e65', '#857d70'];
const EMBED_COLORS = ['#8a8479', '#9a9286', '#7a746b', '#a39b8d', '#857a68'];
const LEDGE_ROCK = '#7d776d';
// the first stages' studded walls (BonusStages.js): Jungle Bonus deep navy with deep pink pillars,
// Swamp Bonus light blue with light pink pillars, Desert Tomb sandstone, Jungle Bones dark green
const BONUS_WALLS = [
  { wall: '#26346c', top: '#30407e', plinth: '#1b2554', pillar: '#c4606c', cap: '#d67a86' },
  { wall: '#a6b8f0', top: '#bccaf6', plinth: '#8a9ce0', pillar: '#f6bcc6', cap: '#fcd4da' },
  { wall: '#d8b46a', top: '#e6c47c', plinth: '#b8924c', pillar: '#c8964e', cap: '#ecd08a' },   // Desert Tomb: sandstone
  { wall: '#245e2e', top: '#2e6e38', plinth: '#1a4a22', pillar: '#b4a6e8', cap: '#cec4f4' },   // Jungle Bones: dark green, lilac pillars
  { wall: '#cfcbe2', top: '#dcd8ee', plinth: '#b0acca', pillar: '#9a96ba', cap: '#b8b4d4' },   // Frost Crypt: pale lilac
  { wall: '#1e1a22', top: '#2a252e', plinth: '#141016', pillar: '#a6a2ba', cap: '#c2bed4' },   // Lava Bones: black (its lava cracks: BonusStages.js)
  { wall: '#1e2a6a', top: '#28367c', plinth: '#162054', pillar: '#a8aed8', cap: '#c4c8ea' },   // Sunken Bones: deep navy (its seaweed: BonusStages.js)
  { wall: '#8a5240', top: '#9a6050', plinth: '#6e3e30', pillar: '#a6a2c8', cap: '#c2bede' },   // Fossil Pit: brown (its bones: BonusStages.js)
  { wall: '#2a2272', top: '#342a84', plinth: '#1e185a', pillar: '#b8b4cc', cap: '#d0ccdf' },   // Void Bones: starry night purple (its stars: BonusStages.js)
  { wall: '#3a1a26', top: '#46202e', plinth: '#2a121c', pillar: '#4a2434', cap: '#5a2e40' },   // Grave Bones: dark blood red (its cracks: BonusStages.js)
  { wall: '#eeecf4', top: '#faf8fe', plinth: '#dcd8e6', pillar: '#f6f2ea', cap: '#f2c81e' },   // Heaven Bones: white, gold on the pillars (their halos: BonusStages.js)
  { wall: '#f4b4d8', top: '#f8c8e4', plinth: '#e898c4', pillar: '#fae2ee', cap: '#ff5a7a' },   // Candy Bones: pink (its candy: BonusStages.js); it closes the track
];

// ------------------------------------------------------------------ blocks

// Splits a wall's length into blocks about BLOCK wide (a short last piece joins the one before it).
function blocksAlong(from, to) {
  const out = [];
  for (let u = from; u < to - 0.01; u += BLOCK) out.push({ u0: u, u1: Math.min(to, u + BLOCK) });
  if (out.length > 1 && out[out.length - 1].u1 - out[out.length - 1].u0 < BLOCK * 0.45) {
    const last = out.pop();
    out[out.length - 1].u1 = last.u1;
  }
  return out;
}

// A height for every block: never the same as the one beside it.
function blockHeights(blocks, rand) {
  let last = -1;
  return blocks.map(() => {
    let i;
    do i = Math.floor(rand() * LEVELS.length); while (i === last);
    last = i;
    return LEVELS[i];
  });
}

// The track's side walls, block by block. side: -1 = the west wall, 1 = the east.
const stepCache = new Map();
export function trackWallSteps(side) {
  if (stepCache.has(side)) return stepCache.get(side);
  const blocks = blocksAlong(WORLD.northZ, WORLD.lineZ - WORLD.wallThickness);
  const heights = blockHeights(blocks, rng(900 + side));
  const out = blocks.map((b, i) => ({ ...b, extra: heights[i] }));
  stepCache.set(side, out);
  return out;
}
// The height of the track wall (under its blanket) at z.
export function trackWallTop(side, z) {
  const steps = trackWallSteps(side);
  return WORLD.trackWallHeight + (steps.find((sg) => z < sg.u1) || steps[steps.length - 1]).extra;
}

// ------------------------------------------------------------------ stone wall: textures

const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function makeTex(c, { repeat = 0, color = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  t.anisotropy = 8;
  return t;
}

// A closed outline through the points, rounded (each point is the control of a curve between the
// midpoints either side of it).
function smoothPath(g, pts) {
  const n = pts.length;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  g.beginPath();
  g.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    g.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
  g.closePath();
}

// The old stone wall's face texture took its randomness from the same stream as the grass and flower
// textures that follow it. This takes exactly the draws it took (drawing nothing), so the grass and
// flowers come out just as they did.
function skipStoneFaceDraws(r) {
  const S = 512;
  for (let i = 0; i < 6000; i++) { r(); r(); r(); }
  const outline = (x, y, w, h) => {
    const edge = (x0, y0, x1, y1) => {
      const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 30));
      for (let i = 0; i < n; i++) r();
    };
    edge(x, y, x + w, y);
    edge(x + w, y, x + w, y + h);
    edge(x + w, y + h, x, y + h);
    edge(x, y + h, x, y);
  };
  const stone = (x, y, w, h) => {
    const gap = 3 + r() * 2.5;
    const sx = x + gap, sy = y + gap, sw = w - gap * 2, sh = h - gap * 2;
    outline(sx, sy, sw, sh);
    r(); r();
    const specks = Math.floor((sw * sh) / 55);
    for (let i = 0; i < specks; i++) { r(); r(); r(); r(); r(); }
    if (r() < 0.38) { const n = 25 + Math.floor(r() * 45); for (let i = 0; i < n; i++) { r(); r(); r(); r(); } }
    if (r() < 0.28) { r(); for (let i = 0; i < 5; i++) r(); }
    const pits = 6 + Math.floor(r() * 10);
    for (let i = 0; i < pits; i++) { r(); r(); r(); }
  };
  const weights = Array.from({ length: 7 }, () => 0.75 + r() * 0.6);
  const sum = weights.reduce((a, b) => a + b, 0);
  let y = 0;
  for (const wt of weights) {
    const h = (wt / sum) * S;
    const widths = [];
    let total = 0;
    while (total < S) { const w = 62 + r() * 96; widths.push(w); total += w; }
    let x = r() * S;
    for (const w of widths) { stone(x, y, w * (S / total), h); x += w * (S / total); }
    y += h;
  }
}

// The wall's face: a bank of natural rock, tiling both ways. Big rough boulders and slabs (cells
// round scattered seeds, wider than tall, so they lie stacked like a rock wall), each its own grey,
// with weathered grain over them, a lit top and a shadowed foot, and dark cracks between them.
// Returns the colour canvas and a bump canvas (every rock bulging out, the cracks deep).
function rockFace(r) {
  const S = 512;
  const [c, g] = makeCanvas(S, S);
  const [bc, bg] = makeCanvas(S, S);

  // tiling value noise, two octaves, worked out once for every pixel
  const NM = new Float32Array(S * S);
  for (const [n, w] of [[16, 0.65], [64, 0.35]]) {
    const gr = Array.from({ length: n * n }, () => r());
    const cell = S / n;
    for (let py = 0; py < S; py++) {
      const fy = py / cell, y0 = Math.floor(fy), ty0 = fy - y0, ty = ty0 * ty0 * (3 - 2 * ty0);
      const r0 = (y0 % n) * n, r1 = ((y0 + 1) % n) * n;
      for (let px = 0; px < S; px++) {
        const fx = px / cell, x0 = Math.floor(fx), tx0 = fx - x0, tx = tx0 * tx0 * (3 - 2 * tx0);
        const c0 = x0 % n, c1 = (x0 + 1) % n;
        const a = gr[r0 + c0] + (gr[r0 + c1] - gr[r0 + c0]) * tx;
        const b = gr[r1 + c0] + (gr[r1 + c1] - gr[r1 + c0]) * tx;
        NM[py * S + px] += (a + (b - a) * ty) * w;
      }
    }
  }
  const noise = (x, y) => NM[(((y | 0) % S + S) % S) * S + (((x | 0) % S + S) % S)];

  // the rocks: warm and cool greys, a few with a brown or a green cast
  const palette = [[150, 146, 138], [132, 128, 122], [165, 160, 150], [118, 116, 112], [142, 134, 122], [128, 132, 134], [158, 150, 136], [110, 106, 98]];
  const seeds = Array.from({ length: 44 }, () => {
    const p = palette[Math.floor(r() * palette.length)], k = 0.85 + r() * 0.3;
    return { x: r() * S, y: r() * S, col: p.map((v) => v * k), sy: 1.3 + r() * 0.5 };
  });

  const col = g.createImageData(S, S), bump = bg.createImageData(S, S);
  for (let py = 0; py < S; py++) {
    for (let px = 0; px < S; px++) {
      // warp the lookup a little so the rock edges are rough, not straight
      // (sampled at twice the scale, so it still tiles)
      const wx = px + (noise(px * 2, py * 2) - 0.5) * 22, wy = py + (noise(py * 2 + S / 2, px * 2) - 0.5) * 22;
      let f1 = 1e9, f2 = 1e9, best = null, bdy = 0;
      for (let si = 0; si < seeds.length; si++) {
        const s = seeds[si];
        let dx = wx - s.x, dy = wy - s.y;
        if (dx < 0) dx = -dx;
        if (dx > S / 2) dx = S - dx;
        if (dy > S / 2) dy -= S; else if (dy < -S / 2) dy += S;
        const dys = dy * s.sy;
        const d = dx * dx + dys * dys;
        if (d < f1) { f2 = f1; f1 = d; best = s; bdy = dy; } else if (d < f2) f2 = d;
      }
      const edge = Math.sqrt(f2) - Math.sqrt(f1);     // 0 on a crack between two rocks
      const crack = Math.min(1, edge / 7);
      const n = noise(px, py);
      const lit = Math.max(-1, Math.min(1, -bdy / 40));  // the upper part of each rock catches the light
      const k = (0.62 + n * 0.55) * (0.3 + 0.7 * crack) * (1 + lit * 0.16);
      const i = (py * S + px) * 4;
      col.data[i] = Math.min(255, best.col[0] * k);
      col.data[i + 1] = Math.min(255, best.col[1] * k);
      col.data[i + 2] = Math.min(255, best.col[2] * k);
      col.data[i + 3] = 255;
      const b = Math.min(255, Math.sqrt(Math.min(edge, 40) / 40) * 190 + n * 65);
      bump.data[i] = bump.data[i + 1] = bump.data[i + 2] = b;
      bump.data[i + 3] = 255;
    }
  }
  g.putImageData(col, 0, 0);
  bg.putImageData(bump, 0, 0);

  // specks of lichen and light mineral grains over the rock
  for (let i = 0; i < 2600; i++) {
    const x = r() * S, y = r() * S, rad = 0.5 + r() * 1.6, kind = r();
    g.fillStyle = kind < 0.12 ? 'rgba(150,168,96,0.45)' : kind < 0.2 ? 'rgba(200,190,120,0.4)' : kind < 0.6 ? 'rgba(235,232,225,0.22)' : 'rgba(20,18,16,0.25)';
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.arc(x + ox, y + oy, rad, 0, Math.PI * 2); g.fill(); }
  }
  return { color: c, bump: bc };
}

// Rough grain for the dressed stones, the plinth and the soil (their colour comes from the vertices).
function rockTex(r) {
  const S = 128;
  const [c, g] = makeCanvas(S, S);
  g.fillStyle = '#b8b4ac'; g.fillRect(0, 0, S, S);
  const dot = (x, y, rad, style) => {
    g.fillStyle = style;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.arc(x + ox, y + oy, rad, 0, Math.PI * 2); g.fill(); }
  };
  for (let i = 0; i < 900; i++) {
    const v = Math.floor(130 + r() * 115);
    dot(r() * S, r() * S, 1 + r() * 6, `rgba(${v},${v},${v - 4},${0.12 + r() * 0.3})`);
  }
  for (let i = 0; i < 260; i++) dot(r() * S, r() * S, 0.6 + r() * 1.4, `rgba(40,36,30,${0.2 + r() * 0.35})`);
  return c;
}

// The turf seen from above: blades and shadows in greys (its colour comes from the vertices).
function turfTex(r) {
  const S = 256;
  const [c, g] = makeCanvas(S, S);
  g.fillStyle = '#a4a4a4'; g.fillRect(0, 0, S, S);
  g.lineCap = 'round';
  for (let i = 0; i < 7000; i++) {
    const x = r() * S, y = r() * S, len = 3 + r() * 7, a = r() * Math.PI * 2;
    const v = Math.floor(115 + r() * 140);
    g.strokeStyle = `rgba(${v},${v},${v},${0.4 + r() * 0.5})`;
    g.lineWidth = 0.9 + r() * 1.3;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len); g.stroke();
    }
  }
  return c;
}

// A grass blade, tapering from its root (rx, ry) to its tip (tx, ty).
function blade(g, rx, ry, tx, ty, w, dark, light) {
  const grad = g.createLinearGradient(rx, ry, tx, ty);
  grad.addColorStop(0, dark);
  grad.addColorStop(1, light);
  g.fillStyle = grad;
  const bend = (tx - rx) * 0.35;
  g.beginPath();
  g.moveTo(rx - w / 2, ry);
  g.quadraticCurveTo(rx - w * 0.3 + bend, (ry + ty) / 2, tx, ty);
  g.quadraticCurveTo(rx + w * 0.3 + bend, (ry + ty) / 2, rx + w / 2, ry);
  g.closePath();
  g.fill();
}

const grey = (v, k = 1) => `rgb(${Math.floor(v * k)},${Math.floor(v * k)},${Math.floor(v * k * 0.9)})`;

// A tuft of grass standing up (drawn in greys, tinted per instance).
function tuftTex(r) {
  const S = 128;
  const [c, g] = makeCanvas(S, S);
  const blades = Array.from({ length: 44 }, () => ({ v: 170 + r() * 85, x: 14 + r() * 100, h: 40 + r() * 86, lean: (r() - 0.5) * 50, w: 3 + r() * 4.5 }));
  blades.sort((a, b) => a.v - b.v); // the darker ones behind
  for (const b of blades) blade(g, b.x, S, b.x + b.lean, S - b.h, b.w, grey(b.v, 0.62), grey(b.v));
  return c;
}

// Long grass hanging down over an edge, rooted along the top.
function fringeTex(r) {
  const S = 128;
  const [c, g] = makeCanvas(S, S);
  const blades = Array.from({ length: 52 }, () => ({ v: 170 + r() * 85, x: 8 + r() * 112, h: 30 + Math.pow(r(), 0.8) * 96, lean: (r() - 0.5) * 18, w: 3 + r() * 4 }));
  blades.sort((a, b) => a.v - b.v);
  for (const b of blades) blade(g, b.x, 0, b.x + b.lean, b.h, b.w, grey(b.v, 0.6), grey(b.v));
  return c;
}

// Moss: thick along the top, creeping down in patches and drips.
function mossTex(r) {
  const S = 128;
  const [c, g] = makeCanvas(S, S);
  const dot = (x, y, rad) => { const v = Math.floor(150 + r() * 105); g.fillStyle = grey(v); g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill(); };
  for (let i = 0; i < 1500; i++) {
    const y = Math.pow(r(), 2.4) * S;
    dot(r() * S, y, (1.2 + r() * 4.2) * (1 - 0.6 * (y / S)));
  }
  for (let i = 0; i < 14; i++) {
    const x = 6 + r() * (S - 12), len = 20 + r() * 90;
    for (let y = 0; y < len; y += 2) dot(x + (r() - 0.5) * 2, y, 2.6 * (1 - y / len) + 0.6);
  }
  return c;
}

// A patch of moss on the face: a ragged clump of cushions, thick in the middle and breaking up into
// little tufts toward its edge (greys, tinted per instance).
function mossPatchTex(r) {
  const S = 128;
  const [c, g] = makeCanvas(S, S);
  // a few lobes, so every patch is lumpy rather than round
  const lobes = Array.from({ length: 4 + Math.floor(r() * 4) }, () => {
    const a = r() * Math.PI * 2, d = r() * 22;
    return [64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 16 + r() * 20];
  });
  for (let i = 0; i < 2600; i++) {
    const [lx, ly, lr] = lobes[Math.floor(r() * lobes.length)];
    const a = r() * Math.PI * 2, d = Math.pow(r(), 0.7) * lr;
    const x = lx + Math.cos(a) * d, y = ly + Math.sin(a) * d;
    if (x < 3 || x > S - 3 || y < 3 || y > S - 3) continue;
    const edge = d / lr;
    const v = Math.floor(130 + r() * 125 - edge * 40);
    g.fillStyle = grey(v);
    g.beginPath(); g.arc(x, y, (1 + r() * 3.2) * (1 - edge * 0.55), 0, Math.PI * 2); g.fill();
  }
  return c;
}

// Damp grime up from the foot of the wall: opaque at the bottom, gone at the top.
function grimeTex() {
  const [c, g] = makeCanvas(4, 64);
  const grad = g.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = grad; g.fillRect(0, 0, 4, 64);
  return c;
}

// ---- the flowers: each sprite is a little clump of stems with their blooms

function bloom(g, x, y, n, len, wid, petal, centre, cr, rot) {
  for (let k = 0; k < n; k++) {
    g.save();
    g.translate(x, y);
    g.rotate(rot + (k / n) * Math.PI * 2);
    const grad = g.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, shade(petal, 0.78));
    grad.addColorStop(1, petal);
    g.fillStyle = grad;
    g.beginPath(); g.ellipse(len * 0.52, 0, len * 0.52, wid, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.14)'; g.lineWidth = 0.8; g.stroke();
    g.restore();
  }
  const rg = g.createRadialGradient(x - cr * 0.3, y - cr * 0.3, 0, x, y, cr);
  rg.addColorStop(0, mix(centre, '#ffffff', 0.4));
  rg.addColorStop(1, shade(centre, 0.75));
  g.fillStyle = rg;
  g.beginPath(); g.arc(x, y, cr, 0, Math.PI * 2); g.fill();
}

const FLOWERS = [
  { name: 'daisy', stems: 3, head: (g, x, y, r) => bloom(g, x, y, 12, 13, 3.1, '#ffffff', '#f6c22c', 4.4, r() * 3) },
  { name: 'cosmos', stems: 3, head: (g, x, y, r) => bloom(g, x, y, 6, 13, 5.6, '#ff86bd', '#ffd54a', 3.8, r() * 3) },
  { name: 'buttercup', stems: 4, head: (g, x, y, r) => bloom(g, x, y, 5, 10, 5.6, '#ffd51e', '#ee9a17', 3.2, r() * 3) },
  { name: 'poppy', stems: 2, head: (g, x, y, r) => bloom(g, x, y, 4, 14, 8.5, '#ff4030', '#2a1a14', 3.8, r() * 3) },
  {
    name: 'forget-me-not', stems: 3,
    head: (g, x, y, r) => {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + r();
        bloom(g, x + Math.cos(a) * 6, y + Math.sin(a) * 5, 5, 5.2, 2.7, '#6aaeff', '#fff06a', 1.6, r() * 3);
      }
    },
  },
  {
    name: 'lavender', stems: 4,
    head: (g, x, y, r) => {
      const cols = ['#7e52d8', '#9c6cf0', '#b88cff'];
      for (let i = 9; i >= 0; i--) {
        const t = i / 9;
        g.fillStyle = cols[Math.floor(r() * cols.length)];
        g.beginPath(); g.ellipse(x + (r() - 0.5) * 3, y + t * 30, 3.4 - t * 0.8, 4.2, 0, 0, Math.PI * 2); g.fill();
      }
    },
  },
];

function flowerTex(r, kind) {
  const S = 128;
  const [c, g] = makeCanvas(S, S);
  const at = (p0, p1, p2, t) => (1 - t) * (1 - t) * p0 + 2 * (1 - t) * t * p1 + t * t * p2;
  const heads = [];
  for (let i = 0; i < kind.stems; i++) {
    const bx = 64 + (r() - 0.5) * 44;
    const hx = Math.max(22, Math.min(106, bx + (r() - 0.5) * 36));
    const hy = 20 + r() * (kind.name === 'lavender' ? 30 : 46);
    const mx = bx, my = (S + hy) / 2;
    g.strokeStyle = '#3c8a2a'; g.lineWidth = 2.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx, S); g.quadraticCurveTo(mx, my, hx, hy); g.stroke();
    for (const t of [0.35, 0.6]) {
      const lx = at(bx, mx, hx, t), ly = at(S, my, hy, t), side = r() < 0.5 ? -1 : 1;
      g.fillStyle = '#4fa236';
      g.beginPath(); g.ellipse(lx + side * 6, ly, 8, 3, side * 0.6, 0, Math.PI * 2); g.fill();
    }
    heads.push([hx, hy]);
  }
  for (const [x, y] of heads) kind.head(g, x, y, r);
  return c;
}

// ------------------------------------------------------------------ stone wall: materials and geometry

// Planes crossed through a vertical axis: x and z in -0.5..0.5, y from 0 to 1. Their normals point up,
// so the foliage is lit softly and evenly from both sides.
function crossGeo(n) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI, cx = Math.cos(a) * 0.5, cz = Math.sin(a) * 0.5;
    const b = pos.length / 3;
    pos.push(-cx, 0, -cz, cx, 0, cz, cx, 1, cz, -cx, 1, -cz);
    nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

// Foliage that sways in the wind, in the vertex shader. Standing plants bend at the top; hanging grass
// (hang) swings at the bottom. Each instance takes its phase from where it stands, so the wind runs
// along the wall in waves.
function swayMaterial(map, time, { hang = false, amp = 0.1 } = {}) {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 swayAt = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
        #else
          vec2 swayAt = vec2(0.0);
        #endif
        float swayW = ${hang ? '-position.y' : 'position.y'};
        swayW *= swayW;
        float swayP = uTime * 1.7 + swayAt.x * 0.06 + swayAt.y * 0.045;
        transformed.x += (sin(swayP) + 0.35 * sin(swayP * 2.3 + 1.1)) * ${amp.toFixed(3)} * swayW;
        transformed.z += cos(swayP * 0.8 + 0.7) * ${(amp * 0.6).toFixed(3)} * swayW;`);
    // both sides of a leaf are lit alike (three flips the normal of a back face, which turns it dark)
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize( vNormal );');
  };
  m.customProgramCacheKey = () => `wall-sway-${hang}-${amp}`;
  return m;
}

let wallCache = null;
function wallParts(time) {
  if (wallCache) return wallCache;
  const r = rng(4242);
  const m = rockFace(rng(5151));
  skipStoneFaceDraws(r);
  const rock = rockTex(r);
  const hangPlane = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0); // top edge at y = 0
  const standPlane = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0); // bottom edge at y = 0
  wallCache = {
    stoneMat: new THREE.MeshLambertMaterial({
      vertexColors: true,
      map: makeTex(m.color, { repeat: STUD / ROCKFACE_SPAN }),
      bumpMap: makeTex(m.bump, { repeat: STUD / ROCKFACE_SPAN, color: false }),
      bumpScale: 2.2,
    }),
    rockMat: new THREE.MeshLambertMaterial({
      vertexColors: true,
      map: makeTex(rock, { repeat: STUD / ROCK_SPAN }),
      bumpMap: makeTex(rock, { repeat: STUD / ROCK_SPAN, color: false }),
      bumpScale: 1,
    }),
    turfMat: new THREE.MeshLambertMaterial({ vertexColors: true, map: makeTex(turfTex(r), { repeat: STUD / TURF_SPAN }) }),
    tuftMat: swayMaterial(makeTex(tuftTex(r)), time, { amp: 0.12 }),
    fringeMat: swayMaterial(makeTex(fringeTex(r)), time, { hang: true, amp: 0.05 }),
    mossMat: new THREE.MeshLambertMaterial({ map: makeTex(mossTex(r)), alphaTest: 0.5 }),
    mossPatchMat: new THREE.MeshLambertMaterial({ map: makeTex(mossPatchTex(rng(6161))), alphaTest: 0.5 }),
    grimeMat: new THREE.MeshBasicMaterial({ map: makeTex(grimeTex()), color: '#1d1a13', transparent: true, opacity: 0.5, depthWrite: false }),
    flowerMats: FLOWERS.map((f) => swayMaterial(makeTex(flowerTex(r, f)), time, { amp: 0.09 })),
    cross3: crossGeo(3),
    cross2: crossGeo(2),
    hangPlane,
    standPlane,
  };
  return wallCache;
}

// ------------------------------------------------------------------ stone wall: building

// Collects every part of the walls into chunks along z, so far-off parts are not drawn.
class WallChunks {
  constructor() { this.map = new Map(); }
  get(z) {
    const key = Math.floor(z / CHUNK);
    let c = this.map.get(key);
    if (!c) {
      c = {
        key, stone: new Voxels(), rock: new Voxels(), turf: new Voxels(),
        tufts: [], fringe: [], moss: [], mossPatch: [], grime: [], flowers: FLOWERS.map(() => []),
      };
      this.map.set(key, c);
    }
    return c;
  }
}

const _t = new THREE.Matrix4();
const _r = new THREE.Matrix4();
const _s = new THREE.Matrix4();
const _v = new THREE.Vector3();

// One block of stone wall. Its own frame: x across the face, y up from the ground, z out of the wall
// (the face is at z = 0, the wall runs back to z = -T). cx, cz, ry place that frame in the world;
// swap says the wall runs along z (a box's local width then lies along world z).
function buildBlock(chunk, { cx, cz, ry, swap, W, H, T, grass, rand, lowerLeft, lowerRight }) {
  const base = new THREE.Matrix4().makeTranslation(cx, 0, cz).multiply(new THREE.Matrix4().makeRotationY(ry));
  const box = (vox, x, y, z, w, h, d, color) => {
    const p = _v.set(x, 0, z).applyMatrix4(base);
    if (swap) vox.box(p.x, y, p.z, d, h, w, color); else vox.box(p.x, y, p.z, w, h, d, color);
  };
  // an instanced piece at (x, y, z), turned a about the vertical, sx across and sy tall
  const put = (list, x, y, z, a, sx, sy, color = '#ffffff', sz = sx) => {
    const m = new THREE.Matrix4().multiplyMatrices(base, _t.makeTranslation(x, y, z));
    if (a) m.multiply(_r.makeRotationY(a));
    m.multiply(_s.makeScale(sx, sy, sz));
    list.push({ m, c: new THREE.Color(color) });
  };
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lowerOf = (sx) => (sx < 0 ? lowerLeft : lowerRight);
  const top = H + TURF_T;

  // The details below draw from their own streams (er places the moss and the grass bushes, kr the
  // extra rocks), and the draws the old stone wall took from rand are still taken, so the grass,
  // flowers and moss stay exactly where they were.
  const er = rng(Math.floor(cx * 7.31 + cz * 3.17 + H * 11) + 77);
  const kr = rng(Math.floor(cx * 5.13 + cz * 9.71 + H * 3) + 313);
  const epick = (arr) => arr[Math.floor(er() * arr.length)];
  const kpick = (arr) => arr[Math.floor(kr() * arr.length)];

  // ---- the rock body (the rock texture runs round every face)
  box(chunk.stone, 0, 0, -T / 2, W, H, T, epick(ROCK_TINTS));
  rand(); // (the draw the stone tint used to take)

  // ---- a heap of rubble along the foot: big stones against the face, smaller ones spilled in front,
  // and a boulder or two
  for (let x = -W / 2; x < W / 2 - 0.01;) {
    let w = 4 + rand() * 4.5;
    if (W / 2 - x - w < 2.5) w = W / 2 - x;
    const h = 1.6 + rand() * 1.8;
    const col = shade(pick(RUBBLE_COLORS), 0.88 + rand() * 0.2);
    box(chunk.rock, x + w / 2, 0, (PLINTH_OUT - 0.6) / 2, w - 0.2, h, PLINTH_OUT + 0.6, col);
    box(chunk.rock, x + w / 2 + (er() - 0.5) * 1.5, 0, PLINTH_OUT + 0.4, w * (0.6 + er() * 0.4), h * 0.4, 1.4, shade(col, 0.95 + er() * 0.12));
    for (let k = 0, n = 1 + Math.floor(kr() * 3); k < n; k++) {
      const bw = 1.2 + kr() * 2.6;
      box(chunk.rock, clamp(x + kr() * w, -W / 2 + bw / 2, W / 2 - bw / 2), 0, PLINTH_OUT + 0.6 + kr() * 1.6,
        bw, bw * (0.5 + kr() * 0.4), bw * (0.7 + kr() * 0.4), shade(kpick(EMBED_COLORS), 0.85 + kr() * 0.25));
    }
    x += w;
  }
  // (the draws the corner stones used to take)
  for (let edge = 0; edge < 2; edge++) {
    rand();
    for (let y = 4; y < H - 1.4; y += 3.3) {
      if (Math.min(3.3, H - 1.4 - y) - 0.22 < 1) break;
      rand(); rand();
    }
  }

  // ---- big rocks and slabs jutting out of the face
  const nSlabs = Math.round((W * H) / 150);
  for (let i = 0; i < nSlabs; i++) {
    const w = 2.2 + Math.pow(kr(), 1.5) * 4.5, h = 1.2 + kr() * Math.min(3.2, w * 0.7);
    const x = clamp((kr() - 0.5) * W, -W / 2 + w / 2 + 0.4, W / 2 - w / 2 - 0.4);
    const y = 3.5 + kr() * Math.max(0, H - 6 - h);
    box(chunk.rock, x, y, 0, w, h, 0.8 + kr() * 1.2, shade(kpick(RUBBLE_COLORS), 0.88 + kr() * 0.24));
  }

  // ---- smaller stones sticking out of the face
  const nStones = Math.round((W * H) / 70);
  for (let i = 0; i < nStones; i++) {
    const w = 0.8 + Math.pow(er(), 2) * 2.6, h = w * (0.5 + er() * 0.5);
    const x = clamp((er() - 0.5) * W, -W / 2 + w / 2 + 0.3, W / 2 - w / 2 - 0.3);
    const y = 3.5 + er() * Math.max(0, H - 6);
    box(chunk.rock, x, y, 0, w, h, 0.4 + er() * 0.6, shade(epick(EMBED_COLORS), 0.85 + er() * 0.25));
  }

  // ---- patches of moss here and there over the face (a little in front of it, each its own size)
  const nPatches = Math.round((W * H) / 110);
  for (let i = 0; i < nPatches; i++) {
    const w = 2.5 + Math.pow(er(), 1.4) * 6, h = w * (0.55 + er() * 0.5);
    const x = clamp((er() - 0.5) * W, -W / 2 + w / 2, W / 2 - w / 2);
    const y = 1.5 + er() * Math.max(0, H - 3 - h);
    put(chunk.mossPatch, x, y, 0.07 + er() * 0.08, 0, w, h, shade(MOSS, 0.75 + er() * 0.5), 1);
  }

  // ---- bushes of grass growing out of the face: each on a little rock ledge, tufts standing on
  // it and a few blades hanging over its edge
  if (H > 10) {
    const nBushes = Math.max(1, Math.round((W * H) / 260 + er() - 0.5));
    for (let i = 0; i < nBushes; i++) {
      const lw = 2.2 + er() * 2.6;
      const bx = clamp((er() - 0.5) * W, -W / 2 + lw / 2 + 0.6, W / 2 - lw / 2 - 0.6);
      const by = 5 + er() * (H - 10);
      const ledge = 0.9 + er() * 0.5;
      box(chunk.rock, bx, by - 0.6, ledge / 2 - 0.3, lw, 0.6, ledge + 0.6, shade(LEDGE_ROCK, 0.9 + er() * 0.25));
      const tufts = 3 + Math.floor(er() * 4);
      for (let k = 0; k < tufts; k++) {
        put(chunk.tufts, bx + (er() - 0.5) * lw * 0.9, by - 0.05, 0.2 + er() * (ledge - 0.2), er() * Math.PI,
          1.4 + er() * 1.4, 1.2 + er() * 1.6, shade(grass, 0.75 + er() * 0.35));
      }
      for (let k = 0, n = 2 + Math.floor(er() * 3); k < n; k++) {
        const fw = 1.4 + er() * 1.2;
        put(chunk.fringe, clamp(bx + (er() - 0.5) * lw, bx - lw / 2 + fw / 2, bx + lw / 2 - fw / 2), by, ledge + 0.05 + er() * 0.15,
          (er() - 0.5) * 0.3, fw, 1 + er() * 2.4, shade(grass, 0.72 + er() * 0.3), 1);
      }
    }
  }

  // ---- damp grime up from the foot, and moss creeping down from the top
  put(chunk.grime, 0, 0, 0.05, 0, W, 16, '#ffffff', 1);
  for (let x = -W / 2 + rand() * 3; x < W / 2; x += 4 + rand() * 6) {
    if (rand() < 0.2) continue;
    const w = 5 + rand() * 7, h = 2.5 + Math.pow(rand(), 1.6) * 9;
    put(chunk.moss, clamp(x, -W / 2 + w / 2, W / 2 - w / 2), H - 0.6, 0.06 + rand() * 0.06, 0, w, h, shade(MOSS, 0.8 + rand() * 0.4), 1);
  }

  // ---- the turf on top, with a lip of soil under its overhang
  box(chunk.turf, 0, H, (TURF_OVER - T) / 2, W + 1.2, TURF_T, T + TURF_OVER, grass);
  box(chunk.rock, 0, H - 1, (TURF_OVER - 0.65) / 2, W + 1, 1, TURF_OVER + 0.15, shade(SOIL, 0.9 + rand() * 0.2));

  // ---- long grass hanging over the front edge...
  // (a long layer, and a shorter one in front of it)
  for (const [step, lo, hi, out] of [[1.1, 2.2, 8.5, 0.04], [1.6, 1.2, 3.2, 0.42]]) {
    for (let x = -W / 2; x < W / 2 + 0.4; x += step * (0.7 + rand() * 0.8)) {
      const w = 2.6 + rand() * 2.2, l = lo + Math.pow(rand(), 1.6) * (hi - lo);
      put(chunk.fringe, clamp(x, -W / 2 - 0.6 + w / 2, W / 2 + 0.6 - w / 2), top + 0.15, TURF_OVER + out + rand() * 0.3,
        (rand() - 0.5) * 0.25, w, l, shade(grass, 0.8 + rand() * 0.32), 1);
    }
  }
  // ...and over an open side
  for (const sx of [-1, 1]) {
    const lower = lowerOf(sx);
    if (!lower) continue;
    for (let z = TURF_OVER - 1; z > -T + 1; z -= 1.5 + rand() * 1.4) {
      const w = 2.4 + rand() * 2, l = 1.2 + Math.pow(rand(), 1.8) * Math.min(6, lower - 1);
      put(chunk.fringe, sx * (W / 2 + 0.64 + rand() * 0.2), top + 0.15, clamp(z, -T + w / 2, TURF_OVER - w / 2),
        sx * Math.PI / 2, w, l, shade(grass, 0.78 + rand() * 0.3), 1);
    }
  }

  // ---- tufts of grass: a thick row along the front edge (and the open sides)...
  const tuft = (x, y, z, w, h, k = 1) => put(chunk.tufts, x, y, z, rand() * Math.PI, w, h, shade(grass, (0.82 + rand() * 0.32) * k));
  for (let x = -W / 2; x < W / 2 + 0.4; x += 0.45 + rand() * 0.6) {
    tuft(x, top - 0.1, TURF_OVER - 0.3 - rand() * 2.6, 1.8 + rand() * 1.6, 1.3 + rand() * 1.6);
  }
  for (const sx of [-1, 1]) {
    if (!lowerOf(sx)) continue;
    for (let z = TURF_OVER - 0.3; z > -T; z -= 0.9 + rand() * 1.1) tuft(sx * (W / 2 + 0.3 - rand() * 1.6), top - 0.1, z, 1.6 + rand() * 1.4, 1 + rand() * 1.3);
  }
  // ...and scattered over the top, thinning out away from the edge
  const n = Math.round(W * T * 0.06);
  for (let i = 0; i < n; i++) {
    const z = TURF_OVER - 0.5 - Math.pow(rand(), 1.7) * (T + TURF_OVER - 1);
    tuft((rand() - 0.5) * W, top - 0.1, z, 1.6 + rand() * 2, 1.1 + rand() * 1.7);
  }

  // ---- little flowers: clumps of one kind through the grass...
  const flower = (k, x, z, s) => put(chunk.flowers[k], x, top - 0.15, z, rand() * Math.PI, s, s);
  const clumps = 7 + Math.floor(rand() * 5 + W / 10);
  for (let i = 0; i < clumps; i++) {
    const k = Math.floor(rand() * FLOWERS.length);
    const ccx = (rand() - 0.5) * (W - 4), ccz = TURF_OVER - 1 - Math.pow(rand(), 1.8) * (T - 4);
    const count = 4 + Math.floor(rand() * 6);
    for (let j = 0; j < count; j++) {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * 2.6;
      flower(k, ccx + Math.cos(a) * d, ccz + Math.sin(a) * d, 1.9 + rand() * 1.1);
    }
  }
  // ...and single ones dotted along the front edge, where they show from below
  for (let x = -W / 2 + 1; x < W / 2 - 1; x += 1.2 + rand() * 2.4) {
    if (rand() < 0.25) continue;
    flower(Math.floor(rand() * FLOWERS.length), x, TURF_OVER - 0.4 - rand() * 1.8, 1.8 + rand() * 1);
  }

  // ---- a few tufts and flowers at the foot of the wall
  for (let x = -W / 2 + 1; x < W / 2 - 1; x += 1.5 + rand() * 3.5) {
    const z = PLINTH_OUT + 0.2 + rand() * 1.4;
    tuft(x, 0, z, 1.4 + rand() * 1.4, 0.9 + rand() * 1.3, 0.9);
    if (rand() < 0.18) put(chunk.flowers[Math.floor(rand() * FLOWERS.length)], x + (rand() - 0.5) * 1.5, 0, z + 0.4, rand() * Math.PI, 1.3 + rand() * 0.6, 1.3 + rand() * 0.6);
  }
}

// One straight wall of stone blocks. along = 'z' (it runs north-south) or 'x' (east-west); at = where
// its face is; side = which way is INTO the wall from the face (+1 / -1 along the other axis).
// openFrom / openTo: that end of the wall stands free (at the opening), so its side is dressed too.
function buildWall(chunks, { along, side, from, to, at, height, heights = null, grassAt = () => GREEN, seed = 1, openFrom = false, openTo = false }) {
  const rand = rng(seed);
  const T = WORLD.wallThickness;
  const blocks = heights || (() => {
    const b = blocksAlong(from, to);
    const h = blockHeights(b, rand);
    return b.map((x, i) => ({ ...x, extra: h[i] }));
  })();
  // the face looks out of the wall
  const out = along === 'x' ? { x: 0, z: -side } : { x: -side, z: 0 };
  const ry = Math.atan2(out.x, out.z);
  // which neighbour is on the block's local left: local +x is world +u when the frame is not mirrored
  const localX = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
  const flip = (along === 'x' ? localX.x : localX.z) < 0;
  blocks.forEach((b, i) => {
    const u = (b.u0 + b.u1) / 2;
    const H = height + b.extra;
    const prev = blocks[i - 1], next = blocks[i + 1];
    const lowerPrev = prev ? Math.max(0, H - (height + prev.extra)) : openFrom ? H : 0;
    const lowerNext = next ? Math.max(0, H - (height + next.extra)) : openTo ? H : 0;
    const cx = along === 'x' ? u : at, cz = along === 'x' ? at : u;
    buildBlock(chunks.get(cz), {
      cx, cz, ry, swap: along === 'z', W: b.u1 - b.u0, H, T, grass: grassAt(u), rand,
      lowerLeft: flip ? lowerNext : lowerPrev, lowerRight: flip ? lowerPrev : lowerNext,
    });
  });
}

// Along the track: the turf takes a little of the zone's colour, changing raggedly near a border.
const zoneGrass = (zone) => (zone.id === 1 ? GREEN : mix(GREEN, zone.grass, 0.3));
function trackGrass(rand) {
  return (u) => {
    let z = u;
    for (const zone of ZONES) if (zone.id > 1 && Math.abs(u - zone.maxZ) < 30) { z = u + (rand() - 0.5) * 40; break; }
    return zoneGrass(ZONES.find((zn) => z > zn.minZ) || ZONES[ZONES.length - 1]);
  };
}

export function instanced(geo, mat, list, { renderOrder = 0, colors = true } = {}) {
  if (!list.length) return null;
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((it, i) => { mesh.setMatrixAt(i, it.m); if (colors) mesh.setColorAt(i, it.c); });
  mesh.instanceMatrix.needsUpdate = true;
  if (colors && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.renderOrder = renderOrder;
  return mesh;
}

// Every wall of the map. Returns its meshes and an update (the grass swaying).
export function buildWalls(scene, physics) {
  const time = { value: 0 };
  const wp = wallParts(time);
  const chunks = new WallChunks();
  const { startHalfX: S, halfX: X, southZ, lineZ, northZ, openingHalf: O, trackWallHeight: TH, wallThickness: T } = WORLD;

  // ---- the Starting Place: side walls, the south wall, and the north wall either side of the opening
  // (studded walls with pillars, a spiked railing and Christmas lights: see PlazaWalls.js)
  const plaza = buildPlazaWalls(scene, physics);
  physics.addBox(-S - T, -S, lineZ - T, southZ + T);
  physics.addBox(S, S + T, lineZ - T, southZ + T);
  physics.addBox(-S, S, southZ, southZ + T);
  physics.addBox(-S, -O, lineZ - T, lineZ);
  physics.addBox(O, S, lineZ - T, lineZ);

  // ---- the track: one long wall down each side, its turf following the zones (rock after the
  // studded stages; their walls are below)
  const Z2 = ZONES[BONUS_WALLS.length - 1].minZ;
  for (const side of [-1, 1]) {
    if (Z2 <= northZ + 1) break;                  // every stage has its own studded walls
    const heights = trackWallSteps(side).filter((b) => b.u0 < Z2 - 1).map((b) => ({ ...b, u1: Math.min(b.u1, Z2) }));
    buildWall(chunks, {
      along: 'z', side, from: northZ, to: Z2, at: side * X, height: TH,
      heights, grassAt: trackGrass(rng(500 + side)), seed: 200 + side,
    });
  }
  // the first stages: studded walls with pillars and the spiked railing (the videos'), each its own colours
  // (the last stage's walls also go across the far end, closing the track)
  const closed = BONUS_WALLS.length >= ZONES.length;
  const bonus = BONUS_WALLS.map((_, i) => [ZONES[i].minZ, i ? ZONES[i].maxZ : lineZ - T]).map(([from, to], i) => buildStudWalls(scene, physics, [
    { along: 'z', at: -X, n: 1, from, to },
    { along: 'z', at: X, n: -1, from, to },
    ...(closed && i === ZONES.length - 1 ? [{ along: 'x', at: northZ, n: 1, from: -X, to: X }] : []),
  ], BONUS_WALLS[i], { height: TH }));
  // the far end of the last zone (rock, unless the last stage's walls close it)
  const last = ZONES[ZONES.length - 1];
  if (!closed) buildWall(chunks, { along: 'x', side: -1, from: -X, to: X, at: northZ, height: TH, grassAt: () => zoneGrass(last), seed: 99 });
  physics.addBox(-X - T, -X, northZ - T, lineZ);
  physics.addBox(X, X + T, northZ - T, lineZ);
  physics.addBox(-X, X, northZ - T, northZ);

  const meshes = [];
  const leafy = (m) => { if (m) m.receiveShadow = true; return m; };
  for (const c of chunks.map.values()) {
    const tag = (m) => { if (!m) return; m.userData.chunk = { z: (c.key + 0.5) * CHUNK, half: CHUNK / 2 }; scene.add(m); meshes.push(m); };
    tag(c.stone.mesh({ material: wp.stoneMat }));
    tag(c.rock.mesh({ material: wp.rockMat }));
    tag(c.turf.mesh({ material: wp.turfMat }));
    tag(leafy(instanced(wp.cross3, wp.tuftMat, c.tufts)));
    tag(leafy(instanced(wp.hangPlane, wp.fringeMat, c.fringe)));
    tag(leafy(instanced(wp.hangPlane, wp.mossMat, c.moss)));
    tag(leafy(instanced(wp.standPlane, wp.mossPatchMat, c.mossPatch)));
    tag(instanced(wp.standPlane, wp.grimeMat, c.grime, { renderOrder: 1, colors: false }));
    c.flowers.forEach((list, k) => tag(leafy(instanced(wp.cross2, wp.flowerMats[k], list, { colors: false }))));
  }
  return { meshes, update: (dt) => { time.value += dt; plaza.update(dt); for (const b of bonus) b.update(dt); } };
}
