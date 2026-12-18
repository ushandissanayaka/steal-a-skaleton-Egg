// The screen's icons, built in 3D out of blocks (like everything in the world) and rendered once into
// small pictures by icon3d.js: the Shop's cart full of coins and bones, the skull book, the trade
// arrows, the snail, the crown and hammer, the shoes, presents, money bags, eggs, the timers' tree,
// cloud, hourglass, moon and sun, and every Admin Panel troll and event.
//
// Each icon is a function that adds boxes to a Voxels; sprite() turns a little picture drawn in
// letters into blocks (with a dark outline round it), blob() makes round things (eggs, bags).

import * as THREE from 'three';
import { Voxels } from '../game/util/bake.js';

// glossy plastic, like the video's icons: a soft shine on every block
let gloss = null;
const glossMaterial = () => gloss || (gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.04 }));

const INK = '#1d1626';

// A picture in letters, one block a letter (pal: letter -> colour, or [colour, depth]); '.' is empty.
// Centred on x, standing on y, at depth z. A dark outline goes round it, a little thinner.
export function sprite(v, rows, pal, { x = 0, y = 0, z = 0, d = 1, s = 1, outline = INK, rz = 0 } = {}) {
  const H = rows.length, W = Math.max(...rows.map((r) => r.length));
  const at = (c, r) => (r >= 0 && r < H && c >= 0 && c < rows[r].length && pal[rows[r][c]] ? 1 : 0);
  const put = (cx, cy, w, col, dep) => {
    const px = (cx - W / 2) * s, py = (H - 1 - cy) * s;
    if (rz) {
      const c = Math.cos(rz), sn = Math.sin(rz);
      v.box(x + px * c - py * sn, y + px * sn + py * c, z, w * s, s, dep * s, col, { rz });
    } else v.box(x + px, y + py, z, w * s, s, dep * s, col);
  };
  for (let r = 0; r < H; r++) {
    const row = rows[r];
    let c = 0;
    while (c < row.length) {
      const ch = row[c], p = pal[ch];
      if (!p) { c++; continue; }
      let e = c;
      while (e + 1 < row.length && row[e + 1] === ch) e++;
      const [col, dep] = Array.isArray(p) ? p : [p, d];
      put(c + (e - c + 1) / 2, r, e - c + 1, col, dep);
      c = e + 1;
    }
  }
  if (!outline) return;
  for (let r = -1; r <= H; r++) {
    for (let c = -1; c <= W; c++) {
      if (at(c, r)) continue;
      let near = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) near |= at(c + dx, r + dy);
      if (near) put(c + 0.5, r, 1, outline, d * 0.92);
    }
  }
}

// a round thing out of blocks (only its shell): egg > 0 narrows the top like an egg
export function blob(v, cx, cy, cz, rx, ry, rz, col, { egg = 0, s = 1 } = {}) {
  const inside = (x, y, z) => {
    const t = y / ry, k = 1 - egg * t;
    return (x * x) / (rx * rx * k * k) + (z * z) / (rz * rz * k * k) + t * t <= 1;
  };
  const R = Math.ceil(Math.max(rx, ry, rz) / s) * s;
  for (let y = -R; y <= R; y += s) {
    for (let x = -R; x <= R; x += s) {
      for (let z = -R; z <= R; z += s) {
        if (!inside(x, y, z)) continue;
        if (inside(x + s, y, z) && inside(x - s, y, z) && inside(x, y + s, z) && inside(x, y - s, z) && inside(x, y, z + s) && inside(x, y, z - s)) continue;
        v.box(cx + x, cy + y - s / 2, cz + z, s, s, s, typeof col === 'function' ? col(x, y, z) : col);
      }
    }
  }
}

// a flat round disc (a coin, the moon, a clock face), facing the camera
function disc(v, cx, cy, z, r, d, col, s = 1) {
  for (let y = -r + s / 2; y < r; y += s) {
    const w = 2 * Math.sqrt(Math.max(0, r * r - y * y));
    if (w > 0.3) v.box(cx, cy + y - s / 2, z, Math.round(w / s) * s || s, s, d, col);
  }
}

// a small block font for numbers on icons (x2, x3, $)
const FONT = {
  x: ['.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  2: ['.###.', '#...#', '...#.', '..#..', '.#...', '#####'],
  3: ['####.', '....#', '.###.', '....#', '....#', '####.'],
  5: ['#####', '#....', '####.', '....#', '#...#', '.###.'],
  $: ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '?': ['.###.', '#...#', '...#.', '..#..', '.....', '..#..'],
};
function word(v, text, { x = 0, y = 0, z = 0, d = 1, s = 1, color = '#ffffff' } = {}) {
  const glyphs = [...text].map((ch) => FONT[ch]);
  const H = Math.max(...glyphs.map((g) => g.length));
  const rows = Array.from({ length: H }, (_, r) => glyphs.map((g) => (g[r - (H - g.length)] || '.....')).join('.'));
  sprite(v, rows, { '#': color }, { x, y, z, d, s });
}

// ---------------------------------------------------------------- shared shapes

const SKULL = [
  '...wwwwww...',
  '.wwwwwwwwww.',
  'wwwwwwwwwwww',
  'wwwwwwwwwwww',
  'wkkkwwwwkkkw',
  'wkkkwwwwkkkw',
  'wkkkwwwwkkkw',
  'wwwwwkkwwwww',
  '.sswwkkwwss.',
  '..wwwwwwww..',
  '..wkwkwkwk..',
  '...wwwwww...',
];
const SKULL_PAL = { w: ['#fbf4e4', 1.6], s: ['#d8ccb0', 1.6], k: ['#2a2232', 1.7] };

function skull(v, { x = 0, y = 0, z = 0, s = 1, pal = SKULL_PAL } = {}) {
  sprite(v, SKULL, pal, { x, y, z, s, d: 1.6 });
}

function crossbones(v, { x = 0, y = 0, z = -1.2, L = 20, col = '#f4ecd8', knob = '#e2d8c0' } = {}) {
  for (const a of [0.62, -0.62]) {
    v.box(x, y - 1, z, L, 2, 1.6, col, { rz: a });
    const c = Math.cos(a), sn = Math.sin(a);
    for (const e of [-1, 1]) {
      const ex = x + (e * L / 2) * c, ey = y + (e * L / 2) * sn;
      v.box(ex - sn * 1.1, ey - 1.6 + c * 1.1, z, 2.6, 2.6, 1.8, knob, { rz: a });
      v.box(ex + sn * 1.1, ey - 1.6 - c * 1.1, z, 2.6, 2.6, 1.8, knob, { rz: a });
    }
  }
}

function giftBox(v, { body = '#ff2a3a', lid = '#ff4a5a', rib = '#ffd23a', w = 10, h = 8, x = 0, y = 0, z = 0 } = {}) {
  v.box(x, y, z, w, h, w, body);
  v.box(x, y + h, z, w + 1.2, 2.4, w + 1.2, lid);
  v.box(x, y - 0.02, z, 2.4, h + 2.5, w + 1.3, rib);
  v.box(x, y - 0.02, z, w + 1.3, h + 2.5, 2.4, rib);
  v.box(x - 2.2, y + h + 2.2, z, 4.4, 2.6, 2, rib, { rz: 0.55 });
  v.box(x + 2.2, y + h + 2.2, z, 4.4, 2.6, 2, rib, { rz: -0.55 });
  v.box(x, y + h + 2.1, z, 2.2, 2.2, 2.4, '#ffb21a');
}

function cashStack(v, { x = 0, y = 0, z = 0, w = 12, h = 3.4, d = 6, ry = 0, col = '#36c24a', top = '#7cf07a', band = '#f4e6c0' } = {}) {
  v.box(x, y, z, w, h, d, col, { ry });
  v.box(x, y + h - 0.6, z, w + 0.05, 0.6, d + 0.05, top, { ry });
  for (const k of [0.25, 0.55]) v.box(x, y + h * k, z, w + 0.1, 0.25, d + 0.1, '#1f8a2e', { ry });
  v.box(x, y - 0.03, z, 2.6, h + 0.1, d + 0.12, band, { ry });
}

function shoe(v, { x = 0, y = 0, z = 0, up = '#2a7aff', dark = '#1a4ac8', sole = '#ffffff', toe = '#e8f2ff', ry = 0, s = 1 } = {}) {
  const b = (bx, by, bz, w, h, d, c) => {
    const cs = Math.cos(ry), sn = Math.sin(ry);
    v.box(x + (bx * cs + bz * sn) * s, y + by * s, z + (-bx * sn + bz * cs) * s, w * s, h * s, d * s, c, { ry });
  };
  b(0.5, 0, 0, 13, 1.6, 5.4, sole);
  b(-0.8, 1.6, 0, 9.6, 3.2, 5.2, up);
  b(5.1, 1.6, 0, 3.4, 2.2, 5.2, toe);
  b(-3.6, 4.8, 0, 5.4, 3.4, 5.2, up);
  b(-3.6, 8.2, 0, 5.8, 1, 5.4, sole);
  b(-0.4, 3.4, 0, 3, 1.6, 5.3, dark);
  for (let i = 0; i < 3; i++) b(-1.6 + i * 1.7, 4.8 - i * 0.6, 0, 0.8, 0.6, 5.6, '#ffffff');
  b(-6.4, 1.6, 0, 1.2, 5.4, 5.2, dark);
}

function egg(v, { x = 0, y = 0, z = 0, r = 5, col = '#fbf4e4', pattern } = {}) {
  const ry = r * 1.28;
  blob(v, x, y + ry, z, r, ry, r, pattern ? (px, py, pz) => pattern(px, py, pz, ry) || col : col, { egg: 0.16 });
}

function bag(v, { col = '#d8a860', dark = '#a8783a', x = 0, y = 0, z = 0, mark = '#ffc21a', top } = {}) {
  blob(v, x, y + 5.5, z, 6, 5.5, 5, (px, py) => (py < -3.5 ? dark : col));
  v.box(x, y + 10.4, z, 4.4, 2, 4, col);
  v.box(x, y + 10.2, z, 5.2, 1, 4.8, '#8a5a2a');
  if (top) top(v, x, y + 12, z);
  else { v.box(x - 2.4, y + 11.6, z, 3, 2.6, 2, '#ffd8a0', { rz: 0.4 }); v.box(x + 2.4, y + 11.6, z, 3, 2.6, 2, '#ffd8a0', { rz: -0.4 }); }
  if (mark) word(v, '$', { x, y: y + 2.4, z: z + 5.2, s: 0.9, color: mark });
}

function coin(v, { x = 0, y = 0, z = 0, r = 6, face = '#ffc21a', rim = '#e8901a', mark } = {}) {
  disc(v, x, y + r, z, r + 0.9, 1.6, rim, 0.5);
  disc(v, x, y + r, z + 0.4, r, 1.8, face, 0.5);
  disc(v, x, y + r, z + 0.7, r - 1.4, 1.6, rim, 0.5);
  disc(v, x, y + r, z + 0.9, r - 2, 1.8, face, 0.5);
  if (mark) mark(v, x, y + r, z + 2);
}

// a bat standing up: handle at the bottom, the barrel wider towards the top; col(i) colours each slice
function bat(v, col, { holly, spikes, icing } = {}) {
  const N = 22;
  for (let i = 0; i < N; i++) {
    const w = i < 6 ? 1.1 : 1.1 + (i - 6) * 0.13;
    v.box(0, i, 0, w, 1, w, col(i));
  }
  v.box(0, -1, 0, 1.9, 1, 1.9, col(0));
  v.box(0, N, 0, 2.6, 0.8, 2.6, col(N - 1));
  if (holly) { v.box(-1.2, 8, 0.9, 1.6, 0.8, 0.5, '#2a9a3a', { rz: 0.5 }); v.box(1.2, 8, 0.9, 1.6, 0.8, 0.5, '#2a9a3a', { rz: -0.5 }); v.box(0, 8.4, 1.1, 0.8, 0.8, 0.6, '#d81e24'); }
  if (spikes) for (const y of [9, 13, 17]) for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) v.box(sx * (1.3 + y * 0.06), y, sz * (1.3 + y * 0.06), 0.8, 0.8, 0.8, '#e8f8ff');
  if (icing) {
    for (let y = 8; y < 21; y += 2) v.box(0, y, 0, 1.1 + (y - 6) * 0.13 + 0.15, 0.35, 0.5, '#ffffff', { rz: 0.4 });
    for (const [y, c] of [[11, '#ffd23a'], [15, '#ff4aa8'], [18, '#d81e24']]) v.box(0.4, y, 1 + (y - 6) * 0.07, 0.9, 0.9, 0.5, c);
  }
}

// a short fence: two posts and three rails (lights on them, or candy-cane posts)
function fence(v, { post, rail, bulbs }) {
  for (const x of [-9, 9]) {
    for (let k = 0; k < 8; k++) v.box(x, k, 0, 2.2, 1, 2.2, post === 'cane' ? (k % 2 ? '#e8202e' : '#ffffff') : post);
  }
  const C = ['#ff3a3a', '#ffd23a', '#3aff6a', '#3ac8ff', '#ff5ad8'];
  [1.6, 3.8, 6].forEach((y, r) => {
    v.box(0, y, 0, 16, 1, 0.8, rail);
    if (bulbs) for (let i = 0; i < 6; i++) v.box(-7 + i * 2.8, y + 1, 0.5, 0.8, 0.8, 0.8, C[(i + r) % 5]);
  });
}

// ---------------------------------------------------------------- the icons

const ICONS = {
  // ---- the left buttons
  cart(v) {
    v.box(0, 3, 0, 15, 1, 9, '#7a8494');
    v.box(0, 4, 4.3, 15, 6, 0.8, '#a8b2c2');
    v.box(0, 4, -4.3, 15, 6, 0.8, '#a8b2c2');
    v.box(7.3, 4, 0, 0.8, 6, 9, '#a8b2c2');
    v.box(-7.3, 4, 0, 0.8, 6, 9, '#a8b2c2');
    for (const zz of [-4.3, 4.3]) v.box(0, 9.6, zz, 16, 0.8, 1.2, '#cfd6e2');
    v.box(-9.5, 8, 0, 0.9, 6, 9.4, '#5a6474', { rz: -0.35 });
    for (const [wx, wz] of [[-5, 4], [5, 4], [-5, -4], [5, -4]]) v.box(wx, 0, wz, 2.6, 2.6, 1.4, '#2a2a34');
    for (const [cx, cy, cz, a] of [[-4, 9.6, 1.5, 0.3], [0, 10.4, -1, -0.2], [4, 9.8, 2, 0.5], [-2, 11.2, 2.4, -0.6], [2.6, 11.8, -2, 0.2], [5.4, 10.6, -1.8, -0.4], [-5.6, 10.4, -2, 0.1]]) {
      v.box(cx, cy, cz, 3.2, 0.9, 3.2, '#e8901a', { rx: a, rz: a * 0.6 });
      v.box(cx, cy + 0.3, cz, 2.4, 0.8, 2.4, '#ffd23a', { rx: a, rz: a * 0.6 });
    }
    for (const [bx, by, bz, a] of [[-1, 12.6, 0.6, 0.5], [3, 12.2, 1, -0.7]]) {
      v.box(bx, by, bz, 7, 1.2, 1.2, '#f4ecd8', { rz: a });
      v.box(bx - 3.3 * Math.cos(a), by - 0.4 - 3.3 * Math.sin(a), bz, 2, 2, 2, '#e2d8c0', { rz: a });
      v.box(bx + 3.3 * Math.cos(a), by - 0.4 + 3.3 * Math.sin(a), bz, 2, 2, 2, '#e2d8c0', { rz: a });
    }
    skull(v, { x: -1.5, y: 10.5, z: 3.6, s: 0.45 });
  },
  book(v) {
    v.box(0.9, 0.6, 0, 12.4, 14.8, 3.4, '#f4ecd8');
    v.box(0, 0, 2.1, 13, 16, 1, '#7a2ad8');
    v.box(0, 0, -2.1, 13, 16, 1, '#5a1aa8');
    v.box(-6.3, 0, 0, 1.2, 16, 5.2, '#4a128a');
    v.box(0.3, 1.2, 2.7, 10.4, 13.6, 0.4, '#9a4af0');
    skull(v, { x: 0.3, y: 3.6, z: 3.4, s: 0.7 });
    v.box(3.5, -2.4, 2.4, 2, 3.2, 0.5, '#ff2a4a');
    for (const [cx, cy] of [[-4.8, 13.8], [5.2, 13.8], [-4.8, 0.6], [5.2, 0.6]]) v.box(cx, cy, 2.8, 1.8, 1.8, 0.6, '#ffc21a');
  },
  swap(v) {
    const A = ['......a....', '......aa...', 'aaaaaaaaa..', 'aaaaaaaaaa.', 'aaaaaaaaa..', '......aa...', '......a....'];
    sprite(v, A, { a: ['#ffd23a', 2] }, { x: 1.5, y: 7, z: 0.4, d: 2 });
    sprite(v, A.map((r) => [...r].reverse().join('')), { a: ['#3a9aff', 2] }, { x: -1.5, y: 0, z: -0.4, d: 2 });
  },
  snail(v) {
    v.box(0, 0, 0, 16, 2.2, 5, '#9ac4f4');
    v.box(6.8, 2.2, 0, 3, 5, 4.4, '#9ac4f4');
    v.box(6.2, 7, 1.2, 0.8, 3, 0.8, '#9ac4f4'); v.box(7.8, 7, -1.2, 0.8, 3, 0.8, '#9ac4f4');
    v.box(6.2, 9.6, 1.2, 1.4, 1.4, 1.4, '#1d1626'); v.box(7.8, 9.6, -1.2, 1.4, 1.4, 1.4, '#1d1626');
    disc(v, -1.5, 8.2, 0, 6.6, 6, '#f4f6fa', 0.5);
    disc(v, -1.5, 8.2, 0.6, 4.6, 6, '#4a8af0', 0.5);
    disc(v, -1.5, 8.2, 1.2, 3, 6, '#f4f6fa', 0.5);
    disc(v, -1.5, 8.2, 1.8, 1.4, 6, '#4a8af0', 0.5);
  },
  crown(v) {
    const C = [
      'o.....o.....o',
      'yy...yyy...yy',
      'yyy.yyyyy.yyy',
      'yyyyyyyyyyyyy',
      'yRRyyBBByyRRy',
      'yRRyyBBByyRRy',
      'yyyyyyyyyyyyy',
      'ddddddddddddd',
    ];
    v.box(5, 0, -1.8, 1.6, 12, 1.6, '#8a5a2a', { rz: -0.6 });
    v.box(9.6, 8.6, -1.8, 7, 3.6, 3.6, '#9aa4b2', { rz: -0.6 });
    sprite(v, C, { o: ['#ff3a5a', 2.6], y: ['#ffc21a', 2.4], R: ['#ff2a4a', 3], B: ['#3a8aff', 3], d: ['#e0841a', 2.4] }, { y: 0, d: 2.4 });
  },
  // ---- the stats
  speedshoe(v) {
    shoe(v, { up: '#2a7aff', dark: '#1a4ac8' });
    for (const [ly, lw] of [[2, 6], [4.4, 8], [6.8, 5]]) v.box(-10 - lw / 2, ly, 0, lw, 1, 1.4, '#5ae0ff');
  },
  gift(v) { giftBox(v); },
  moneybag(v) { bag(v, { top: (vv, x, y, z) => { cashStack(vv, { x: x - 1, y, z, w: 7, h: 1.6, d: 4, ry: 0.4 }); cashStack(vv, { x: x + 1.5, y: y + 0.6, z, w: 7, h: 1.6, d: 4, ry: -0.5 }); } }); },
  dollar(v) { coin(v, { r: 6, face: '#5fe06a', rim: '#1f9a3a', mark: (vv, x, y, z) => word(vv, '$', { x, y: y - 3.5, z, s: 1, color: '#ffffff' }) }); },
  // ---- the right buttons
  freegift(v) {
    giftBox(v, { body: '#8a4af0', lid: '#a86aff', rib: '#5ad8ff' });
    skull(v, { x: 2.8, y: 1.6, z: 5.6, s: 0.38 });
  },
  egghand(v) {
    egg(v, { r: 5.5, col: '#f2e6c8', pattern: (x, y) => (Math.abs(y - x * 0.6) < 0.8 && y > -1 ? '#8a6a3a' : null) });
    for (const [fx, a, h] of [[-2.4, 0.25, 5], [-0.8, 0.08, 6], [0.8, -0.05, 6.4], [2.4, -0.2, 5.2]]) v.box(fx, 13, 1, 1.2, h, 1.2, '#ffffff', { rz: a });
    v.box(4, 12.4, 1, 1.2, 3.6, 1.2, '#ffffff', { rz: -0.9 });
    v.box(0, 11.6, 1, 6, 2.4, 2, '#e8e2d4');
    v.box(0, 7.6, 1, 2, 4.4, 1.6, '#e8e2d4');
  },
  skull(v) {
    crossbones(v, { y: 6.5 });
    skull(v, { y: 1 });
  },
  // ---- the timers
  tree(v) {
    v.box(0, 0, 0, 5, 3, 5, '#c83a2a');
    v.box(0, 3, 0, 2, 2, 2, '#7a4a2a');
    [[13, 4], [10.5, 7.5], [8, 11], [5.5, 14.5], [3, 17.5]].forEach(([w, yy], i) => v.box(0, yy + 0.5, 0, w, 3.6, w, i % 2 ? '#2aa84a' : '#1f8a3a'));
    for (const [ox, oy, oz, c] of [[4, 6, 5, '#ff3a3a'], [-3.6, 9, 4.6, '#ffd23a'], [2.6, 12.6, 3.6, '#3a9aff'], [-2, 15, 2.6, '#ff3a3a'], [-4.6, 6.4, -2, '#ffd23a'], [5, 9.4, -1, '#ff3a3a']]) v.box(ox, oy, oz, 1.8, 1.8, 1.8, c);
    sprite(v, ['..y..', '.yyy.', 'yyyyy', '.y.y.'], { y: ['#ffd23a', 2] }, { y: 20.6, s: 1, d: 2 });
  },
  raincloud(v) {
    const R = ['#ff3a3a', '#ff9a2a', '#ffd23a', '#4ae04a', '#3a9aff', '#9a5aff'];
    R.forEach((c, i) => { v.box(-6 + i * 2.4, 0, 1, 1.2, 3.4, 1.2, c); v.box(-5 + i * 2.4, -4, -0.6, 1.2, 2.6, 1.2, c); });
    for (const [cx, cy, w, h] of [[0, 4, 18, 5], [-4, 8, 8, 5], [3, 8.5, 9, 6], [-0.5, 12, 6, 3]]) v.box(cx, cy, 0, w, h, 7, cy > 5 ? '#f4f6fa' : '#cfd6e2');
  },
  hourglass(v) {
    v.box(0, 0, 0, 11, 2, 7, '#a8642a');
    v.box(0, 16, 0, 11, 2, 7, '#a8642a');
    for (const s of [-4.6, 4.6]) v.box(s, 2, 2.6, 1.2, 14, 1.2, '#7a4a1a');
    for (const s of [-4.6, 4.6]) v.box(s, 2, -2.6, 1.2, 14, 1.2, '#7a4a1a');
    [[8, 2], [6, 4], [3.6, 6], [1.6, 8], [3.6, 10], [6, 12], [8, 14]].forEach(([w, yy]) => v.box(0, yy, 0, w, 2, w * 0.6, '#bfe8ff'));
    [[7, 2.2], [5, 4.2], [1.2, 6.5]].forEach(([w, yy]) => v.box(0, yy, 0, w, 1.8, w * 0.55, '#ff9a2a'));
    v.box(0, 7, 0, 0.6, 5, 0.6, '#ffb84a');
    [[2.4, 10.3], [5, 12.2]].forEach(([w, yy]) => v.box(0, yy, 0, w, 1.6, w * 0.55, '#ff9a2a'));
  },
  moon(v) {
    const M = [
      '.....mmm.',
      '...mmmm..',
      '..mmmm...',
      '.mmmm....',
      '.mmm.....',
      'mmmm.....',
      'mmmm.....',
      'mmmm.....',
      '.mmmm....',
      '.mmmmm...',
      '..mmmmmm.',
      '...mmmmmm',
    ];
    sprite(v, M, { m: ['#f4f2e0', 2] }, { x: 0, y: 2, d: 2 });
    v.box(3, 0, 1.4, 10, 3, 3, '#cfd6e2');
    v.box(5.5, 2.4, 1.4, 5, 2.6, 3, '#e8ecf4');
  },
  sun(v) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      v.box(Math.cos(a) * 9, 9 + Math.sin(a) * 9 - 1.5, -0.5, 3.6, 3, 1.6, '#ffb21a', { rz: a });
    }
    disc(v, 0, 9, 0, 6.6, 2.4, '#e8901a', 0.5);
    disc(v, 0, 9, 0.5, 5.6, 2.4, '#ffd23a', 0.5);
  },
  basket(v) {
    v.box(0, 0, 0, 13, 7, 8, '#e8283a');
    v.box(0, 7, 0, 14, 1.4, 9, '#ff4a5a');
    for (const xx of [-4, 0, 4]) v.box(xx, 0.5, 4.05, 1, 6, 0.2, '#a8141e');
    v.box(-5, 8.4, 0, 1.4, 7, 1.4, '#3a3a44', { rz: 0.35 });
    v.box(5, 8.4, 0, 1.4, 7, 1.4, '#3a3a44', { rz: -0.35 });
    v.box(0, 14.4, 0, 8, 1.4, 1.4, '#3a3a44');
  },
  // ---- Shop: passes
  stopwatch(v) {
    v.box(0, 15.5, 0, 3, 2, 2.4, '#3a8aff'); v.box(0, 17.2, 0, 4.4, 1.2, 2.6, '#1a4ac8');
    v.box(-5.6, 13.4, 0, 2.4, 1.6, 2, '#1a4ac8', { rz: 0.8 });
    disc(v, 0, 8, 0, 8, 3, '#1a4ac8', 0.5);
    disc(v, 0, 8, 0.4, 6.8, 3, '#3a9aff', 0.5);
    disc(v, 0, 8, 0.8, 5.4, 3, '#d8ecff', 0.5);
    sprite(v, ['w...w...', 'ww..ww..', 'www.www.', 'wwwwwwww', 'www.www.', 'ww..ww..', 'w...w...'], { w: ['#2a6ae8', 1] }, { x: 0.6, y: 4.5, z: 2.6, s: 0.8, d: 1 });
    for (const [ly, lw] of [[5.5, 5], [8, 7], [10.5, 5]]) v.box(-9 - lw / 2, ly, 0, lw, 1, 1.4, '#ffffff');
  },
  coin2x(v) {
    coin(v, { r: 7.5, mark: (vv, x, y, z) => { cashStack(vv, { x: x - 0.5, y: y + 0.6, z: z + 1.2, w: 8, h: 2.6, d: 2.4, ry: 0 }); word(vv, 'x2', { x: x + 0.5, y: y - 5.4, z: z + 1, s: 0.75, color: '#ffffff' }); } });
  },
  // ---- Shop: speed
  shoe1(v) { shoe(v, {}); },
  shoe2(v) { shoe(v, { x: -2.5, z: -3, ry: 0.15 }); shoe(v, { x: 2.5, y: 1, z: 3, ry: -0.1 }); },
  shoe3(v) { shoe(v, { x: -4, z: -3.5, ry: 0.2 }); shoe(v, { x: 4, z: -3, ry: -0.2 }); shoe(v, { x: 0, y: 6.4, z: 1, ry: 0.05 }); },
  shoebag(v) {
    bag(v, { col: '#2a7aff', dark: '#1a4ac8', mark: null, top: (vv, x, y, z) => { shoe(vv, { x: x - 1.6, y: y - 1, z, s: 0.5, ry: 0.3 }); shoe(vv, { x: x + 2, y: y - 0.6, z: z + 1, s: 0.5, ry: -0.5 }); } });
    v.box(0, 9.6, 0, 6, 0.8, 5.6, '#ffffff');
  },
  shoechest(v) { ICONS.chest(v, (vv) => { shoe(vv, { x: -2.5, y: 9, z: 0, s: 0.55, ry: 0.3 }); shoe(vv, { x: 2.6, y: 9.4, z: 1, s: 0.55, ry: -0.4 }); }); },
  shoemagic(v) { ICONS.chest(v, (vv) => { shoe(vv, { x: -2.5, y: 9, z: 0, s: 0.55, ry: 0.3, up: '#ff4ad8', dark: '#a01ab8' }); shoe(vv, { x: 2.6, y: 9.4, z: 1, s: 0.55, ry: -0.4, up: '#ffd23a', dark: '#e0841a' }); }, '#8a3ad8'); },
  // ---- Shop: money
  cash1(v) { cashStack(v, {}); cashStack(v, { y: 3.4, ry: 0.08 }); },
  cash2(v) { cashStack(v, { x: -4, z: -2, ry: 0.2 }); cashStack(v, { x: 4, z: 2, ry: -0.15 }); cashStack(v, { x: 0, y: 3.4, z: 0, ry: 0.05 }); },
  cash3(v) {
    for (const [cx, cz] of [[-6, -3], [6, -3], [0, 3]]) { cashStack(v, { x: cx, z: cz }); cashStack(v, { x: cx, y: 3.4, z: cz, ry: 0.05 }); }
    cashStack(v, { x: -3, y: 6.8, z: 0, ry: 0.1 }); cashStack(v, { x: 3.4, y: 6.8, z: 0, ry: -0.1 }); cashStack(v, { x: 0, y: 10.2, z: 0 });
  },
  chest(v, top, wood = '#a8642a') {
    v.box(0, 0, 0, 16, 8, 10, wood);
    for (const xx of [-7.4, 7.4, 0]) v.box(xx, -0.05, 0, 1.4, 8.1, 10.1, '#ffc21a');
    v.box(0, 8, -4.4, 16, 9, 2, wood, { rx: -0.5 });
    v.box(0, 3.4, 5.05, 2.6, 3.2, 0.4, '#d8dce8');
    if (top) top(v);
    else for (const [cx, cz, a] of [[-4, 0, 0.3], [3.6, 1, -0.2], [0, -1.5, 0.1], [-1, 2.2, 0.6]]) cashStack(v, { x: cx, y: 7.6 + (cz > 1 ? 1.4 : 0), z: cz, w: 8, h: 2.4, d: 4, ry: a });
  },
  // ---- Shop: presents
  presents(v) { giftBox(v, { body: '#e8283a', lid: '#ff4a5a', rib: '#ffc21a' }); },
  // ---- Admin Panel: trolls
  fart(v) {
    for (const [cx, cy, cz, r] of [[-3, 3, 0, 4], [3, 3.4, 0.5, 4.2], [0, 6.8, -0.5, 4.2], [-4.6, 6, -1, 2.8], [4.4, 7, -1, 2.6]]) blob(v, cx, cy, cz, r, r * 0.8, r * 0.9, (x, y) => (y > r * 0.3 ? '#a8e04a' : '#6aa82a'));
    for (const [sx, a] of [[-3, 0.25], [0.5, -0.1], [3.6, 0.3]]) { v.box(sx, 11, 0, 1, 2.4, 1, '#7ac83a', { rz: a }); v.box(sx + 0.8, 13.4, 0, 1, 2.4, 1, '#7ac83a', { rz: -a }); }
  },
  banana(v) {
    const B = [
      '.........bb',
      '........yy.',
      '.......yyy.',
      '......yyyy.',
      '.....yyyyy.',
      '....yyyyyd.',
      '..yyyyyyd..',
      'yyyyyyydd..',
      '.ddddddd...',
    ];
    sprite(v, B, { y: ['#ffe14a', 3], d: ['#e8b21a', 3], b: ['#7a4a1a', 3] }, { d: 3 });
    v.box(-5, 0, 2, 4, 1.6, 2, '#ffe14a', { rz: -0.4 });
    v.box(3, 0, 2, 4, 1.6, 2, '#ffd23a', { rz: 0.5 });
  },
  ice(v) {
    v.box(0, 0, 0, 12, 12, 12, '#8ad8ff');
    v.box(0, 0.6, 0, 12.2, 10.8, 10.8, '#bfeaff');
    v.box(0, 11.4, 0, 10.8, 0.8, 10.8, '#e8f8ff');
    for (const [cx, cy] of [[-3, 7], [2, 3], [3.4, 8.4]]) v.box(cx, cy, 6.1, 2.4, 0.8, 0.3, '#ffffff', { rz: 0.6 });
  },
  potion(v) {
    const P = [
      '...cc...',
      '...cc...',
      '..gggg..',
      '...gg...',
      '.pppppp.',
      'pppppppp',
      'pwwppppp',
      'pwppppps',
      'pppppps.',
      '.pppsss.',
    ];
    sprite(v, P, { c: ['#a8642a', 2], g: ['#d8dce8', 2.2], p: ['#9a4af0', 3], w: ['#e8d8ff', 3.2], s: ['#6a2ac8', 3] }, { d: 3, s: 1.3 });
  },
  rocket(v) {
    const R = [
      '....rr....',
      '...rrrr...',
      '...wwww...',
      '..wwbbww..',
      '..wwbbww..',
      '..wwwwww..',
      '..wwwwww..',
      '.rwwwwwwr.',
      'rrwwwwwwrr',
      'rr.oooo.rr',
      '....yy....',
    ];
    sprite(v, R, { r: ['#ff2a3a', 2.6], w: ['#f4f6fa', 3], b: ['#3a9aff', 3.2], o: ['#ff9a2a', 2], y: ['#ffe14a', 2] }, { d: 3, rz: -0.6 });
  },
  scare(v) {
    sprite(v, SKULL, { w: ['#fbf4e4', 1.6], s: ['#d8ccb0', 1.6], k: ['#fbf4e4', 1.6] }, { d: 1.6 });
    for (const ex of [-3, 3]) { disc(v, ex, 7.6, 0.6, 2.6, 2, '#ffffff', 0.5); disc(v, ex + 0.5, 7.2, 1.2, 1, 2, '#1d1626', 0.5); }
    v.box(0, 1.6, 0.9, 5, 3, 1, '#1d1626');
    for (const tx of [-1.6, 0, 1.6]) v.box(tx, 3.8, 1.4, 1, 1, 0.6, '#ffffff');
    for (const [sx, a] of [[-7.5, 0.4], [7.5, -0.4]]) v.box(sx, 12, 0, 0.8, 3, 0.8, '#ffd23a', { rz: a });
  },
  // ---- Admin Panel: events
  bloodmoon(v) {
    disc(v, 0, 8, 0, 8, 4, '#8a0a14', 0.5);
    disc(v, 0, 8, 0.6, 7, 4, '#e8142a', 0.5);
    for (const [cx, cy, r] of [[-2.6, 10.6, 1.4], [2.6, 6, 1.8], [3.6, 11.2, 1]]) disc(v, cx, cy, 1.4, r, 3.6, '#b00a1e', 0.5);
    for (const [dx, h] of [[-3, 3], [0.6, 4.5], [3.6, 2.4]]) { v.box(dx, -h + 1, 0.4, 1.2, h, 1.2, '#c80a1e'); v.box(dx, -h, 0.4, 1.8, 1.4, 1.8, '#e8142a'); }
  },
  goldpile(v) {
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, r = (i % 5) * 1.6;
      const cx = Math.cos(a) * r, cz = Math.sin(a) * r * 0.6, cy = Math.max(0, 6 - r * 1.1) + (i % 3) * 0.3;
      v.box(cx, cy, cz, 3.6, 1, 3.6, '#e8901a', { rx: 0.2 * (i % 3), rz: 0.15 * (i % 4) });
      v.box(cx, cy + 0.3, cz, 2.8, 1, 2.8, '#ffd23a', { rx: 0.2 * (i % 3), rz: 0.15 * (i % 4) });
    }
    coin(v, { x: 2, y: 5, z: 3, r: 3.6 });
  },
  rainbowrain(v) { ICONS.raincloud(v); },
  ancient(v) {
    egg(v, { r: 5.5, col: '#e8a83a', pattern: (x, y, z) => ((x * 3 + y * 5 + z * 7) % 11 === 0 ? '#ffd88a' : y < -4 ? '#b8741a' : null) });
    skull(v, { y: 4, z: 5.4, s: 0.45, pal: { w: ['#8a5a1a', 1.6], s: ['#6a4210', 1.6], k: ['#3a2208', 1.7] } });
  },
  crab(v) {
    blob(v, 0, 4.5, 0, 7, 3.5, 4.5, (x, y) => (y > 1 ? '#ff5a3a' : '#d8341e'));
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) v.box(s * (6 + i * 1.2), 0, -2 + i * 2, 1, 3.6, 1, '#c82a1a', { rz: s * 0.6 });
      v.box(s * 8, 6, 0, 2, 4, 2, '#ff5a3a', { rz: -s * 0.4 });
      v.box(s * 9.4, 9.4, 0, 4, 3, 3, '#ff5a3a');
      v.box(s * 10.4, 12.2, 0, 1.4, 2.4, 2.6, '#ff5a3a');
      v.box(s * 2, 8, 2, 1, 2.6, 1, '#d8341e');
      v.box(s * 2, 10.2, 2, 2, 2, 2, '#ffffff');
      v.box(s * 2, 10.6, 2.7, 1, 1, 0.8, '#1d1626');
    }
  },
  bonestorm(v) {
    [[3, 0], [5, 2.4], [7, 4.8], [9, 7.2], [11, 9.6], [13, 12]].forEach(([w, yy], i) => v.box((i % 2 ? 1 : -1) * 0.8, yy, 0, w, 2.4, w * 0.7, i % 2 ? '#9aa4b2' : '#7a8494'));
    for (const [bx, by, a] of [[-6, 6, 0.6], [6, 9, -0.5], [-4, 13, 0.2], [5, 2.5, 0.9]]) {
      v.box(bx, by, 4, 5, 1, 1, '#f4ecd8', { rz: a });
      v.box(bx - 2.4 * Math.cos(a), by - 0.3 - 2.4 * Math.sin(a), 4, 1.6, 1.6, 1.6, '#e2d8c0', { rz: a });
      v.box(bx + 2.4 * Math.cos(a), by - 0.3 + 2.4 * Math.sin(a), 4, 1.6, 1.6, 1.6, '#e2d8c0', { rz: a });
    }
  },
  taco(v) {
    const T = [
      '....gggg....',
      '..grrggrrg..',
      '.gtyttyyttg.',
      'syyyyyyyyyys',
      'syyyyyyyyyys',
      '.syyyyyyyys.',
      '..ssyyyyss..',
      '....ssss....',
    ];
    sprite(v, T, { g: ['#4ad83a', 3.4], r: ['#ff3a2a', 3.4], t: ['#a8642a', 3.4], y: ['#ffd25a', 4], s: ['#e0a02a', 4] }, { d: 4 });
  },
  hugeegg(v) {
    egg(v, { r: 6.5, col: '#ffd23a', pattern: (x, y) => (((x + 20) % 5 < 1.2 && (y + 20) % 4 < 1.2) ? '#ff8a2a' : Math.abs(y) < 1 ? '#ff4ad8' : null) });
    word(v, 'x5', { x: 0, y: 4.5, z: 6.6, s: 0.9, color: '#ffffff' });
  },
  clover(v) {
    for (const [cx, cy] of [[0, 9], [-4.2, 5], [4.2, 5], [0, 1]]) disc(v, cx, cy + 2, 0, 3.6, 2.4, '#3ac84a', 0.5);
    for (const [cx, cy] of [[0, 9], [-4.2, 5], [4.2, 5], [0, 1]]) disc(v, cx, cy + 2, 0.5, 2.4, 2.4, '#6aea6a', 0.5);
    v.box(1.6, -3, 0, 1.2, 5, 1.2, '#2a8a3a', { rz: -0.3 });
    word(v, 'x3', { x: 0, y: 4.6, z: 1.8, s: 0.8, color: '#ffffff' });
  },
  megaphone(v) {
    [[3, 4], [4, 5.4], [5, 6.8], [6, 8.2], [7, 9.6]].forEach(([i, s]) => v.box(-6 + i * 2.2, 8 - s / 2, 0, 2.4, s, s, i === 7 ? '#ffffff' : '#ff2a3a'));
    v.box(-6.4, 5, 0, 3, 6, 4, '#ff2a3a');
    v.box(-4.6, 1, 0, 2, 4.4, 2, '#3a3a44');
    for (const [a, l] of [[0.5, 4], [0, 4.6], [-0.5, 4]]) v.box(13 + Math.cos(a) * 2, 8 + Math.sin(a) * 6 - 0.5, 0, l, 1.1, 1.2, '#ffd23a', { rz: a });
  },
  // ---- Free Gifts
  wingshoe(v) {
    shoe(v, { up: '#ff3a3a', dark: '#c81e24', toe: '#ffe14a' });
    const W = ['.......ww', '.....wwww', '...wwwwww', '.wwwwwww.', 'wwwwwww..', '.wwwww...'];
    sprite(v, W, { w: ['#ffffff', 1] }, { x: -4, y: 6, z: 3.2 });
    sprite(v, W, { w: ['#ffffff', 1] }, { x: -4, y: 6, z: -3.2 });
    for (const [ly, lw] of [[2, 5], [4.4, 7]]) v.box(-10 - lw / 2, ly, 0, lw, 1, 1.4, '#ffe14a');
  },
  megaspeed(v) {
    shoe(v, { up: '#4ad83a', dark: '#2a8a2a', toe: '#bfffc0' });
    for (const [ly, lw] of [[2, 6], [4.4, 8], [6.8, 5]]) v.box(-10 - lw / 2, ly, 0, lw, 1, 1.4, '#5affd8');
  },
  cashpile(v) { ICONS.cash2(v); },
  megacash(v) { ICONS.cash3(v); },
  hugecash(v) { ICONS.chest(v); },
  jungleegg(v) { egg(v, { r: 5.5, col: '#8ad84a', pattern: (x, y, z) => (Math.abs(y + 1) < 1 ? '#ffd23a' : (x + y + z) % 4 === 0 ? '#5aa82a' : null) }); },
  frostegg(v) { egg(v, { r: 5.5, col: '#e8f2ff', pattern: (x, y) => (Math.abs(y + 1) < 1 ? '#ffd23a' : (y > 2 && Math.abs(x) % 3 === 0) ? '#8ad8ff' : null) }); },
  demonegg(v) { egg(v, { r: 5.5, col: '#2a2228', pattern: (x, y, z) => ((x * 2 + y + z * 3) % 7 === 0 || Math.abs(y) < 0.6 ? '#ff4a1a' : y > 4 ? '#5a1a1a' : null) }); },
  mysteryegg(v) {
    egg(v, { r: 5.5, col: '#2a2440', pattern: (x, y) => (Math.abs(x - Math.sin(y) * 1.2) < 0.7 && y > -2 ? '#ff2a3a' : null) });
    word(v, '?', { x: 0, y: 4, z: 5.4, s: 0.9, color: '#ff4ad8' });
  },
  // ---- the Christmas Shop
  xmastrail(v) {
    for (let i = 0; i < 18; i++) {
      const x = -13 + i, wave = Math.sin(i * 0.45) * 1.6;
      for (let r = 0; r < 6; r++) v.box(x, 5 + wave + r, 0, 1.02, 1, 1.4 - i * 0.03, r % 2 ? '#ffffff' : '#e8202e');
      if (i % 5 === 2) v.box(x, 7.4 + wave, 0.8, 0.8, 0.8, 0.3, '#ffffff');
    }
    const P = '#ffb8d8', P2 = '#f090c0';
    v.box(8, 4, 0, 5, 6, 3, P);
    v.box(8, 10.2, 0, 4, 4, 4, P);
    v.box(5.4, 5, 0, 1.8, 5, 1.8, P2, { rz: 0.9 });
    v.box(10.8, 5, 0, 1.8, 5, 1.8, P2, { rz: -0.5 });
    v.box(7, 0, 0, 2, 4.2, 2, P2, { rz: 0.4 });
    v.box(9.4, 0, 0, 2, 4.2, 2, P2, { rz: -0.5 });
  },
  bat_candy(v) { bat(v, (i) => ((i + (i >> 1)) % 4 < 2 ? '#e8202e' : '#ffffff'), { holly: true }); },
  bat_icicle(v) { bat(v, (i) => (i < 6 ? (i % 2 ? '#1a4ac8' : '#2a6ae8') : i % 3 === 0 ? '#bfeaff' : '#7ad0ff'), { spikes: true }); },
  bat_ginger(v) { bat(v, (i) => (i < 5 ? (i % 2 ? '#7a3a1a' : '#ffffff') : '#b8642a'), { icing: true }); },
  lightsfence(v) { fence(v, { post: '#4a4040', rail: '#a8642a', bulbs: true }); },
  canefence(v) { fence(v, { post: 'cane', rail: '#e8202e' }); },
  // ---- the bear trap (the hotbar): a steel ring of jaws, the teeth meeting in the middle, a red light
  trap(v) {
    const R = 8.2;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      v.box(Math.cos(a) * R, 6 + Math.sin(a) * R - 0.8, 0, 2.2, 1.7, 2.2, i % 2 ? '#7a828e' : '#5b616b', { rz: a + Math.PI / 2 });
    }
    // the teeth: up from the bottom jaw, down from the top one, meeting along the middle
    for (let i = -3; i <= 3; i++) {
      const x = i * 2.1;
      const up = Math.sqrt(Math.max(0, R * R - x * x)) - 1.2;
      v.box(x, 6 - up, 0.4, 1.2, up - 0.3, 1, '#d8dde4', { rz: 0 });
      v.box(x + 1.05, 6 + 0.3, -0.4, 1.2, up - 0.3, 1, '#c0c6cf');
    }
    v.box(0, 5.4, 0, 16, 1.2, 1.6, '#3a3d44'); // the hinge bar
    v.box(-9.6, 4.6, 0, 3, 3, 3, '#2a2d33'); v.box(9.6, 4.6, 0, 3, 3, 3, '#2a2d33'); // the springs
    v.box(0, -4.4, 0, 14, 2, 5, '#2a2d33'); // the base
    v.box(0, -3.2, 2.6, 3, 1.6, 0.6, '#ff2a2a'); // the red light
  },
  // ---- the panels, Welcome Back, Trading
  egg(v) { egg(v, { r: 5.5, col: '#fbf4e4', pattern: (x, y) => (Math.abs(y - 1) < 0.6 ? '#ff9ad8' : null) }); },
  person(v) {
    v.box(0, 0, 0, 8, 7, 4, '#3a8aff');
    v.box(0, 7, 0, 6, 6, 6, '#ffd8a0');
    v.box(-1.4, 9.6, 3.05, 1, 1.4, 0.2, '#1d1626'); v.box(1.4, 9.6, 3.05, 1, 1.4, 0.2, '#1d1626');
    v.box(0, 12.4, 0, 6.4, 1.6, 6.4, '#5a3a1a');
  },
};

// how each one is turned to the camera: flat pictures face it more, solid things turn more
const FLAT = new Set(['trap', 'xmastrail', 'bat_candy', 'bat_icicle', 'bat_ginger', 'lightsfence', 'canefence', 'swap', 'crown', 'moon', 'sun', 'banana', 'potion', 'rocket', 'scare', 'bloodmoon', 'taco', 'clover', 'stopwatch', 'coin2x', 'dollar', 'skull', 'book', 'snail', 'megaphone']);
export const ICON_KEYS = Object.keys(ICONS);
export function iconMaker(key) {
  const f = ICONS[key] || ICONS.skull;
  return () => {
    const v = new Voxels();
    f(v);
    const g = new THREE.Group();
    const m = v.mesh({ material: glossMaterial(), castShadow: false, receiveShadow: false });
    m.userData.sharedMat = true;
    g.add(m);
    // a key light from the top left front (the shine), and a cool rim light from behind for depth
    const key = new THREE.DirectionalLight('#ffffff', 1.6);
    key.position.set(-6, 10, 12);
    const rim = new THREE.DirectionalLight('#bfe0ff', 1.4);
    rim.position.set(8, 4, -10);
    g.add(key, rim);
    return g;
  };
}
export function iconView(key) {
  return FLAT.has(key) ? { yaw: -0.5, pitch: 0.24, fill: 0.8 } : { yaw: -0.62, pitch: 0.38, fill: 0.86 };
}
