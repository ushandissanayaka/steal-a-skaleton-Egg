// The treadmill in front of every frame, like the reference video's: run on it to train your Speed.
//
// A studded deck shaped a little like a boat: low side walls that rise towards the front, an open back
// with a little ramp to step up on, a belt of glowing chevrons pointing forward, and two curved hand
// rails reaching in towards the front. At the front a phone holder stands on a block: a big phone in
// it, its screen facing the runner and showing its games (Flappy Bone, Skull Run, Bone Breaker; play
// them with "Play on Phone" while you run, see ui/PhonePlay.jsx), its frame round the phone with horns
// curving up at the top corners, and a little skull sitting on top.
//
// It has the basic level and 5 upgrades (TREADMILLS in shopData). Every level is bigger (GROW), has
// its own colours (LOOKS), and from the first upgrade on neon lights: tubes along the tops of the
// walls, round the deck's foot, round the holder and the phone, neon chevrons on the belt, and a neon
// wheel at each front corner (the reference pictures). More every level: a second line of neon (2+),
// fins on the walls (3+), a glow spilling out under it (3+), gold trim (4+), a crown on the skull and
// neon that cycles through the rainbow (5). Sparks rise round every upgraded one.
//
// Built in world units, standing on the ground at its middle. The runner faces local +Z (towards the
// phone); the belt runs along Z.

import * as THREE from 'three';
import { TREADMILLS } from '../systems/shopData.js';
import { Voxels } from '../util/bake.js';
import { canvasTexture } from '../util/canvasText.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TREADMILL = { halfW: 4, halfL: 8.5, top: 0.9 }; // the basic one's belt; players stand on its top
const GROW = [1, 1.12, 1.25, 1.4, 1.55, 1.72];                   // how much bigger each level is
export const TREAD_LEVELS = GROW.length;

// The size of the belt at a level (the top stays under the 1.6 a player can step up).
export function treadmillSize(level = 0) {
  const k = GROW[Math.max(0, Math.min(GROW.length - 1, level))];
  return { halfW: TREADMILL.halfW * k, halfL: TREADMILL.halfL * k, top: TREADMILL.top * k, k };
}

// each level's look: the studded body, its lighter trim, the belt, and the neon (null: none)
const LOOKS = [
  { body: '#e6def2', trim: '#f4effc', dark: '#c8bce0', belt: '#d4c8ee', chev: '#ffffff', neon: null },        // the video's: white and lilac
  { body: '#8a8fa4', trim: '#a4a8bc', dark: '#6c7086', belt: '#1c1e28', chev: '#ffffff', neon: '#5aff6a' },   // the pictures': grey, green neon
  { body: '#4a5a8c', trim: '#6274a8', dark: '#364270', belt: '#141a2c', chev: '#e8fcff', neon: '#3ae0ff' },   // steel blue, cyan neon
  { body: '#3a2a5c', trim: '#523e7c', dark: '#281c44', belt: '#140e22', chev: '#ffe8fa', neon: '#ff4ad8' },   // dark purple, pink neon
  { body: '#2a2a32', trim: '#e8b82a', dark: '#1a1a20', belt: '#101014', chev: '#fff4d0', neon: '#ffb21a' },   // black and gold, gold neon
  { body: '#16121c', trim: '#2a2234', dark: '#0c0a10', belt: '#08060c', chev: '#ffffff', neon: '#ff3a5a' },   // black, rainbow neon
];

let glowMat = null;
const glowMaterial = () => (glowMat ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

// the belt: chevrons pointing to the phone, glowing in the neon's colour (or soft lilac)
function beltTexture(look) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = look.belt;
  g.fillRect(0, 0, 128, 256);
  g.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 128, 6);
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.shadowColor = look.neon || '#b48aff'; g.shadowBlur = 18;
  g.strokeStyle = look.chev; g.lineWidth = 14;
  for (const y of [40, 168]) {
    g.beginPath(); g.moveTo(16, y + 44); g.lineTo(64, y); g.lineTo(112, y + 44); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// The phone's home screen, like the video's: a purple night sky with a big moon and stars, three
// game icons (Flappy Bone, Skull Run, Bone Breaker), and a graveyard along the bottom with a bare
// tree, tombstones and a pumpkin.
export function drawPhoneHome(g, W, H) {
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#2a1458'); sky.addColorStop(0.55, '#6a2ab8'); sky.addColorStop(1, '#3a1a6a');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const u = W / 100;
  // stars and the moon
  g.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 40; i++) { const x = (i * 37) % 100, y = (i * 53) % 60; g.fillRect(x * u, y * u, u * 0.6, u * 0.6); }
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(78 * u, 22 * u, 13 * u, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(200,160,80,0.35)'; g.beginPath(); g.arc(74 * u, 19 * u, 3 * u, 0, Math.PI * 2); g.arc(83 * u, 27 * u, 2 * u, 0, Math.PI * 2); g.fill();
  // the status bar
  g.fillStyle = '#ffffff'; g.font = `700 ${4 * u}px sans-serif`; g.textBaseline = 'middle';
  g.fillText('9:41', 7 * u, 5 * u);
  g.fillRect(84 * u, 3.6 * u, 8 * u, 3 * u);
  // the three icons
  const icon = (x, y, label, draw) => {
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.roundRect(x - 13 * u, y - 12 * u, 26 * u, 26 * u, 6 * u); g.fill();
    g.save(); g.beginPath(); g.roundRect(x - 13 * u, y - 13 * u, 26 * u, 26 * u, 6 * u); g.clip();
    draw(x, y); g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 0.6 * u; g.beginPath(); g.roundRect(x - 13 * u, y - 13 * u, 26 * u, 26 * u, 6 * u); g.stroke();
    g.fillStyle = '#ffffff'; g.font = `700 ${3.8 * u}px sans-serif`; g.textAlign = 'center';
    g.fillText(label, x, y + 18 * u); g.textAlign = 'left';
  };
  const skull = (x, y, s, col = '#f4f0ff') => {
    g.fillStyle = col; g.beginPath(); g.arc(x, y, 6 * s * u, Math.PI, 0); g.fill();
    g.fillRect(x - 6 * s * u, y, 12 * s * u, 4 * s * u); g.fillRect(x - 4 * s * u, y + 4 * s * u, 8 * s * u, 3 * s * u);
    g.fillStyle = '#1a1030'; g.fillRect(x - 4 * s * u, y - 1 * s * u, 3 * s * u, 3 * s * u); g.fillRect(x + 1 * s * u, y - 1 * s * u, 3 * s * u, 3 * s * u);
  };
  icon(27 * u, 34 * u, 'Flappy Bone', (x, y) => {
    g.fillStyle = '#6a3ab8'; g.fillRect(x - 13 * u, y - 13 * u, 26 * u, 26 * u);
    g.fillStyle = '#3a1a6a';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 4 * u, y); g.lineTo(x + s * 12 * u, y - 7 * u); g.lineTo(x + s * 11 * u, y + 3 * u); g.fill(); }
    skull(x, y, 0.9);
  });
  icon(73 * u, 34 * u, 'Skull Run', (x, y) => {
    g.fillStyle = '#4a2a9a'; g.fillRect(x - 13 * u, y - 13 * u, 26 * u, 26 * u);
    g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x + 6 * u, y - 6 * u, 5 * u, 0, Math.PI * 2); g.fill();
    skull(x - 1 * u, y + 1 * u, 1.05);
  });
  icon(27 * u, 72 * u, 'Bone Breaker', (x, y) => {
    g.fillStyle = '#241a3a'; g.fillRect(x - 13 * u, y - 13 * u, 26 * u, 26 * u);
    const cols = ['#ff8a2a', '#a05aff', '#5ad84a'];
    for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 4; c2++) { g.fillStyle = cols[r]; g.fillRect(x - 11 * u + c2 * 5.6 * u, y - 11 * u + r * 3.4 * u, 5 * u, 2.8 * u); }
    g.fillStyle = '#ffffff'; g.fillRect(x - 6 * u, y + 7 * u, 12 * u, 1.8 * u);
    for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 6 * u, y + 7.2 * u, 1.4 * u, 0, Math.PI * 2); g.arc(x + s * 6 * u, y + 8.6 * u, 1.4 * u, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.arc(x + 2 * u, y + 2 * u, 1.8 * u, 0, Math.PI * 2); g.fill();
  });
  // the graveyard along the bottom
  const gy = H - 26 * u;
  g.fillStyle = '#1e1036';
  g.beginPath(); g.moveTo(0, gy + 6 * u);
  for (let x = 0; x <= 100; x += 10) g.lineTo(x * u, gy + (x % 20 ? 3 : 7) * u);
  g.lineTo(W, H); g.lineTo(0, H); g.fill();
  // a bare tree
  g.strokeStyle = '#1e1036'; g.lineCap = 'round';
  g.lineWidth = 2.6 * u; g.beginPath(); g.moveTo(14 * u, gy + 6 * u); g.lineTo(16 * u, gy - 14 * u); g.stroke();
  g.lineWidth = 1.4 * u;
  for (const [a, b, c, d] of [[16, -8, 8, -16], [16, -11, 24, -19], [15, -4, 7, -8], [16, -14, 19, -22]]) { g.beginPath(); g.moveTo(a * u, gy + b * u); g.lineTo(c * u, gy + d * u); g.stroke(); }
  // tombstones and a pumpkin
  g.fillStyle = '#4a3a6a';
  for (const [x, h] of [[38, 9], [52, 7], [88, 8]]) { g.beginPath(); g.roundRect((x - 3.5) * u, gy - h * u + 5 * u, 7 * u, h * u, [3 * u, 3 * u, 0, 0]); g.fill(); }
  g.fillStyle = '#ff8a1a'; g.beginPath(); g.ellipse(68 * u, gy + 4 * u, 5 * u, 4 * u, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2a1a0a'; g.fillRect(67.4 * u, gy - 1.2 * u, 1.2 * u, 2 * u);
  g.fillStyle = '#ffe04a'; g.fillRect(66 * u, gy + 3 * u, 1.4 * u, 1.4 * u); g.fillRect(69 * u, gy + 3 * u, 1.4 * u, 1.4 * u);
  // the home bar
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.roundRect(35 * u, H - 4 * u, 30 * u, 1.4 * u, u); g.fill();
}

function phoneTexture() {
  const c = document.createElement('canvas');
  c.width = 300; c.height = 620;
  drawPhoneHome(c.getContext('2d'), 300, 620);
  return canvasTexture(c);
}

// The patterns of the two rings round a treadmill, drawn in white (coloured by the material): the floor
// one a round seal of light (a bright outer band, tick marks, eight diamonds, a dashed inner ring and a
// soft glow filling it), the upper one a band broken into twelve bright pieces with dots between.
function ringTexture(kind) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const C = 256;
  g.translate(C, C);
  g.strokeStyle = g.fillStyle = '#ffffff';
  g.shadowColor = '#ffffff'; g.shadowBlur = 14;
  const ring = (r, w, a = 1) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); };
  if (kind === 'floor') {
    const fill = g.createRadialGradient(0, 0, 60, 0, 0, 240);
    fill.addColorStop(0, 'rgba(255,255,255,0)'); fill.addColorStop(0.75, 'rgba(255,255,255,0.08)'); fill.addColorStop(1, 'rgba(255,255,255,0.28)');
    g.shadowBlur = 0; g.fillStyle = fill; g.beginPath(); g.arc(0, 0, 240, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.shadowBlur = 14;
    ring(244, 9); ring(222, 3, 0.9);
    for (let i = 0; i < 60; i++) {                                   // tick marks between the two lines
      const a = (i / 60) * Math.PI * 2, r0 = i % 5 ? 228 : 225, r1 = i % 5 ? 236 : 240;
      g.globalAlpha = 0.9; g.lineWidth = i % 5 ? 2 : 4;
      g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke();
    }
    for (let i = 0; i < 8; i++) {                                    // eight diamonds on the outer band
      const a = (i / 8) * Math.PI * 2;
      g.save(); g.rotate(a); g.translate(244, 0); g.globalAlpha = 1;
      g.beginPath(); g.moveTo(-14, 0); g.lineTo(0, -9); g.lineTo(14, 0); g.lineTo(0, 9); g.closePath(); g.fill();
      g.restore();
    }
    g.globalAlpha = 0.85; g.lineWidth = 5;                           // the dashed inner ring
    for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; g.beginPath(); g.arc(0, 0, 200, a, a + 0.12); g.stroke(); }
    ring(188, 2, 0.5);
  } else {
    g.lineCap = 'round';
    for (let i = 0; i < 12; i++) {                                   // twelve bright pieces
      const a = (i / 12) * Math.PI * 2;
      g.globalAlpha = 1; g.lineWidth = 16;
      g.beginPath(); g.arc(0, 0, 236, a + 0.06, a + Math.PI / 6 - 0.16); g.stroke();
      const m = a + Math.PI / 6 - 0.05;                              // a dot in each gap
      g.beginPath(); g.arc(Math.cos(m) * 236, Math.sin(m) * 236, 6, 0, Math.PI * 2); g.fill();
    }
    ring(214, 3, 0.7);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.8)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

// ---------------------------------------------------------------- the treadmill

export function buildTreadmill(level = 0) {
  level = Math.max(0, Math.min(TREADMILLS.length - 1, level));
  const d = TREADMILLS[level];
  const look = LOOKS[level] || LOOKS[0];
  const size = treadmillSize(level);
  const { halfW: W0, halfL: L0, top: T0 } = TREADMILL;
  const g = new THREE.Group();
  const body = new THREE.Group();     // the treadmill itself, built at the basic size and grown
  body.scale.setScalar(size.k);
  g.add(body);
  const mats = [];
  const anim = [];
  const vox = new Voxels();           // studded: the deck, walls, holder
  const glow = new Voxels();          // the neon
  const neonCol = look.neon;
  const neon = (x, y, z, w, h, dd, o) => { if (neonCol) glow.box(x, y, z, w, h, dd, neonCol, o); };

  // ---- the deck: the body under the belt, its darker foot, and the ramp at the back
  const DW = W0 * 2 + 0.4, front = L0 + 0.6, back = -L0 - 0.4;
  vox.box(0, 0, (front + back) / 2, DW + 0.4, 0.3, front - back + 0.4, look.dark);
  vox.box(0, 0.3, (front + back) / 2, DW, T0 - 0.36, front - back, look.body);
  const ramp = 2.6;
  vox.box(0, -0.42, back - ramp / 2 + 0.25, W0 * 2 - 0.6, 0.9, ramp, look.trim, { rx: -Math.atan2(T0, ramp) });
  neon(0, 0, (front + back) / 2, DW + 0.7, 0.12, front - back + 0.7);                     // round its foot

  // ---- the side walls, like a boat's: low at the back, rising in steps towards the front
  const WT = 1.1, wx = W0 + WT / 2 + 0.05;
  const SEG = 2.2, nSeg = Math.ceil((front - back) / SEG);
  const wallH = (z) => 0.9 + Math.pow((z - back) / (front - back), 1.6) * 2.2;
  let prevTop = null;
  for (let i = 0; i < nSeg; i++) {
    const z0 = back + i * SEG, z1 = Math.min(front, z0 + SEG), zm = (z0 + z1) / 2, h = wallH(zm);
    for (const s of [-1, 1]) {
      vox.box(s * wx, 0, zm, WT, T0 + h, z1 - z0, look.body);
      vox.box(s * wx, T0 + h, zm, WT + 0.24, 0.3, z1 - z0, look.trim);                   // its cap
      neon(s * wx, T0 + h + 0.3, zm, 0.22, 0.12, z1 - z0);                                // neon along the cap
      if (level >= 2) neon(s * (wx + WT / 2 + 0.02), T0 + h - 0.5, zm, 0.08, 0.12, z1 - z0);   // a second line
      if (prevTop != null && h > prevTop) neon(s * wx, T0 + prevTop + 0.3, z0, 0.22, h - prevTop, 0.12);
    }
    prevTop = h;
  }
  // the back ends of the walls, rounded off with a post each side
  for (const s of [-1, 1]) {
    vox.box(s * wx, 0, back - 0.2, WT + 0.3, T0 + 1.3, 0.8, look.trim);
    neon(s * wx, T0 + 1.3, back - 0.2, 0.5, 0.14, 0.9);
  }
  // fins on the walls (3+): blades sweeping back from the front
  if (level >= 3) {
    for (const s of [-1, 1]) for (let f = 0; f < 3; f++) {
      const z = front - 2 - f * 2.4, h = wallH(z);
      vox.box(s * (wx + WT / 2 + 0.4), T0 + h - 1.2, z, 0.5, 1.4, 1.8, look.trim, { rx: 0.5 });
      neon(s * (wx + WT / 2 + 0.68), T0 + h - 1.1, z, 0.08, 1.2, 1.6, { rx: 0.5 });
    }
  }

  // ---- the hand rails: from the walls near the front, curving up and in towards the holder
  for (const s of [-1, 1]) {
    // a curve from the wall's cap up and in, drawn as a run of small blocks
    const P0 = [wx, T0 + wallH(front - 6) + 0.2, front - 6], P1 = [wx, T0 + 4.4, front - 3.5], P2 = [wx - 1.6, T0 + 4.0, front - 0.8];
    const N = 12;
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t;
      const x = a * P0[0] + b * P1[0] + c * P2[0], y = a * P0[1] + b * P1[1] + c * P2[1], z = a * P0[2] + b * P1[2] + c * P2[2];
      vox.box(s * x, y - 0.35, z, 0.7, 0.7, 0.7, look.trim);
      if (i % 2 === 0) neon(s * x, y + 0.36, z, 0.3, 0.08, 0.5);
    }
  }

  // ---- the phone holder at the front: a block to stand it on, a frame round the phone with horns
  // at its top corners, and a little skull on top
  const HZ = front + 1.2, PW = 4.0, PH = 7.4, baseH = T0 + 2.4;
  vox.box(0, 0, HZ, PW + 1.6, baseH, 2.4, look.body);
  vox.box(0, baseH, HZ, PW + 1.9, 0.3, 2.6, look.trim);
  neon(0, baseH + 0.3, HZ, PW + 2.0, 0.12, 0.22);
  if (level >= 1) {                                                         // a neon panel on its front
    neon(0, 0.6, HZ - 1.22, PW - 0.2, 0.14, 0.06); neon(0, baseH - 0.6, HZ - 1.22, PW - 0.2, 0.14, 0.06);
    for (const s of [-1, 1]) neon(s * (PW / 2 - 0.1), 0.6, HZ - 1.22, 0.14, baseH - 1.06, 0.06);
  }
  const FY = baseH + 0.3, FZ = HZ + 0.5;
  for (const s of [-1, 1]) {
    vox.box(s * (PW / 2 + 0.45), FY, FZ, 0.8, PH + 0.6, 1.2, look.body);                 // the clamps up the sides
    vox.box(s * (PW / 2 + 0.85), FY + PH - 0.4, FZ, 0.8, 1.6, 1.1, look.trim, { rz: -s * 0.45 });  // the horns
    vox.box(s * (PW / 2 + 1.35), FY + PH + 0.8, FZ, 0.6, 1.2, 0.9, look.trim, { rz: -s * 0.2 });
    neon(s * (PW / 2 + 0.87), FY + 0.2, FZ - 0.62, 0.14, PH + 0.2, 0.06);
  }
  vox.box(0, FY + PH + 0.6, FZ, PW + 1.7, 0.9, 1.3, look.body);                        // the top bar
  neon(0, FY + PH + 1.5, FZ, PW + 1.8, 0.12, 0.2);
  vox.box(0, FY, FZ + 0.4, PW + 0.2, PH + 0.6, 0.4, look.dark);                         // the back plate
  // the little skull on top, looking at the runner (-z)
  const SY = FY + PH + 1.5, B = look.trim === '#e8b82a' ? '#fff8e8' : '#f6f2fa';
  vox.box(0, SY, FZ, 2.2, 1.7, 2.0, B);
  vox.box(0, SY + 1.7, FZ, 1.8, 0.4, 1.7, B);
  vox.box(0, SY - 0.05, FZ - 0.3, 1.5, 0.5, 1.4, '#ded8ea');                            // its jaw
  for (const s of [-1, 1]) glow.box(s * 0.48, SY + 0.75, FZ - 1.01, 0.6, 0.55, 0.05, level >= 1 ? neonCol : '#1a1424');
  glow.box(0, SY + 0.42, FZ - 1.01, 0.26, 0.26, 0.05, '#1a1424');
  for (let t = -1; t <= 1; t++) glow.box(t * 0.36, SY + 0.12, FZ - 1.01, 0.22, 0.22, 0.05, '#2a2232');
  if (level >= 5) {                                                         // a crown for the top level
    vox.box(0, SY + 2.1, FZ, 1.9, 0.5, 1.8, '#f2c81e');
    for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7], [0, -0.7]]) vox.box(x, SY + 2.6, FZ + z, 0.4, 0.6, 0.4, '#f2c81e');
  }
  // gold trim (4+): gold caps on the clamps and the corners
  if (level >= 4) for (const s of [-1, 1]) {
    vox.box(s * (PW / 2 + 0.45), FY + PH + 0.6, FZ, 1.0, 0.95, 1.4, '#f2c81e');
    vox.box(s * wx, T0 + wallH(front - 1) + 0.3, front - 1, WT + 0.4, 0.5, 1.4, '#f2c81e');
  }

  // ---- the neon wheels at the front corners (the pictures'), from the first upgrade on
  if (neonCol) {
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.16, 8, 8), new THREE.MeshBasicMaterial({ color: neonCol, toneMapped: false }));
      mats.push(ring.material);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(s * (wx + WT / 2 + 0.06), 1.25, front - 1.6);
      body.add(ring);
      vox.box(s * (wx + WT / 2 + 0.02), 0.25, front - 1.6, 0.1, 2.0, 2.0, look.dark);
    }
  }

  body.add(vox.mesh());
  if (glow.positions.length) body.add(glow.mesh({ material: glowMaterial(), castShadow: false, receiveShadow: false }));

  // ---- the belt with its chevrons, scrolling while someone runs
  const beltMap = beltTexture(look);
  beltMap.repeat.set(1, 2);
  const beltMat = new THREE.MeshBasicMaterial({ map: beltMap, toneMapped: false });
  mats.push(beltMat);
  const belt = new THREE.Mesh(new THREE.PlaneGeometry(W0 * 2 - 0.3, front - back - 0.4), beltMat);
  belt.rotation.x = -Math.PI / 2;
  belt.position.set(0, T0 + 0.01, (front + back) / 2);
  body.add(belt);

  // ---- the phone: a rounded black body, a lit screen of its games facing the runner, and a camera
  const phone = new THREE.Group();
  phone.position.set(0, FY + 0.3 + PH / 2, FZ - 0.25);
  phone.rotation.x = 0.06;
  body.add(phone);
  const caseMat = new THREE.MeshStandardMaterial({ color: '#16141c', roughness: 0.3, metalness: 0.4 });
  mats.push(caseMat);
  const pc = new THREE.Mesh(new RoundedBoxGeometry(PW, PH, 0.42, 4, 0.36), caseMat);
  pc.castShadow = true;
  phone.add(pc);
  const screenTex = phoneTexture();
  const scrMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false });
  mats.push(scrMat);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(PW - 0.36, PH - 0.4), scrMat);
  scr.position.z = -0.22;
  scr.rotation.y = Math.PI;
  phone.add(scr);
  const notch = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.26), new THREE.MeshBasicMaterial({ color: '#000000' }));
  mats.push(notch.material);
  notch.position.set(0, PH / 2 - 0.45, -0.23);
  notch.rotation.y = Math.PI;
  phone.add(notch);
  if (neonCol) {                                                            // its neon edge
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(PW + 0.6, PH + 0.6), new THREE.MeshBasicMaterial({ color: neonCol, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    mats.push(edge.material);
    edge.position.z = 0.24;
    edge.rotation.y = Math.PI;
    phone.add(edge);
  }

  // ---- glow spilling out under it (3+), and sparks rising round it (every upgrade)
  const { halfW: W, halfL: L } = size;
  if (level >= 3) {
    const m = new THREE.MeshBasicMaterial({ color: neonCol, transparent: true, opacity: 0.22 + level * 0.04, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    mats.push(m);
    const under = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 + 5, L * 2 + 7), m);
    under.rotation.x = -Math.PI / 2;
    under.position.set(0, 0.12, size.k * 0.6);
    g.add(under);
  }
  if (level >= 1) {
    const n = 8 + level * 7, sp = new Float32Array(n * 3), speed = [];
    const H = 7 + level * 2.5;
    for (let i = 0; i < n; i++) {
      sp[i * 3] = (Math.random() - 0.5) * (W * 2 + 5);
      sp[i * 3 + 1] = Math.random() * H;
      sp[i * 3 + 2] = (Math.random() - 0.5) * (L * 2 + 5);
      speed.push(2 + Math.random() * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const pm = new THREE.PointsMaterial({ color: neonCol, size: 0.6 + level * 0.1, map: dotTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    mats.push(pm);
    const sparks = new THREE.Points(geo, pm);
    sparks.frustumCulled = false;
    g.add(sparks);
    anim.push((dt) => {
      for (let i = 0; i < n; i++) { sp[i * 3 + 1] += dt * speed[i]; if (sp[i * 3 + 1] > H) sp[i * 3 + 1] = 0; }
      geo.attributes.position.needsUpdate = true;
    });
  }
  // ---- the round of light: a glowing seal on the floor round the whole treadmill, and a ring of light
  // floating a little over it, both in the treadmill's light colour (it changes with every upgrade) and
  // both turning, the upper one the other way; they spin faster while someone runs
  {
    const ringCol = neonCol || '#c8a8ff';
    const R = Math.hypot(W, L) + 2.5;
    const add = (kind, opacity) => {
      const m = new THREE.MeshBasicMaterial({ color: ringCol, map: ringTexture(kind), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      mats.push(m);
      return m;
    };
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), add('floor', 0.8 + level * 0.03));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.1;
    floor.renderOrder = 2;
    const upR = R * 0.92, upY = size.top + 4.6 * size.k;
    const upper = new THREE.Mesh(new THREE.PlaneGeometry(upR * 2, upR * 2), add('upper', 0.75 + level * 0.04));
    upper.rotation.x = -Math.PI / 2;
    upper.position.y = upY;
    upper.renderOrder = 3;
    g.add(floor, upper);
    anim.push((dt, t) => {
      const spin = 0.3 + beltSpeed * 0.22;
      floor.rotation.z += dt * spin;
      upper.rotation.z -= dt * spin * 1.6;
      upper.position.y = upY + Math.sin(t * 1.6) * 0.35;
    });
  }

  // the top level's neon cycles through the rainbow
  if (level >= 5) {
    const tint = new THREE.Color();
    const neonMats = mats.filter((m) => m.color && m !== caseMat && m !== scrMat && m !== beltMat && m !== notch.material);
    anim.push((dt, t) => {
      tint.setHSL((t * 0.12) % 1, 1, 0.6);
      for (const m of neonMats) m.color.copy(tint);
    });
  }

  // what you cannot walk through: the side walls and the holder (in world units, the grown size)
  const k = size.k;
  const solids = [];
  for (const s of [-1, 1]) solids.push({ x0: s * (wx - WT / 2) * k, x1: s * (wx + WT / 2) * k, z0: back * k, z1: front * k });
  solids.push({ x0: -(PW / 2 + 1) * k, x1: (PW / 2 + 1) * k, z0: (HZ - 1.2) * k, z1: (FZ + 0.8) * k });

  let beltSpeed = 0, clock = 0;
  g.userData.size = size;
  g.userData.screen = screenTex;
  g.userData.solids = solids;
  g.userData.name = d.name;
  // (just upgraded: it pops up out of the ground)
  let pop = 1;
  g.userData.intro = () => { pop = 0; };
  g.userData.update = (dt, running, calm = false) => {
    clock += dt;
    beltSpeed += ((running ? 3.2 : 0.4) - beltSpeed) * Math.min(1, dt * 3);
    beltMap.offset.y -= dt * beltSpeed;
    if (pop < 1) {
      pop = Math.min(1, pop + dt / 0.8);
      const e = 1 + Math.sin(pop * Math.PI) * 0.15;
      body.scale.set(size.k * e, size.k * Math.min(1, pop * 1.4) * e, size.k * e);
    }
    if (calm) return; // when the game runs slowly, the surroundings stand still
    for (const f of anim) f(dt, clock);
  };
  g.userData.dispose = () => {
    g.traverse((o) => o.geometry?.dispose());
    for (const m of mats) { m.map?.dispose(); m.dispose(); }
  };
  return g;
}
