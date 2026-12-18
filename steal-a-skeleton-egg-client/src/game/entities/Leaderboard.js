// The two big leaderboards by the plaza, in the reference video's look: a dark navy screen in a gold
// frame between two chunky purple pillars (gold edges and bands, gold coins with cyan gems on their
// fronts, gold rails down their outer sides, a gold urn on each top), a big gold crown with gems over
// the middle and purple steps with a gold edge at the foot. On the screen: a slanted coloured banner
// with the title and "TOP 50 PLAYERS - updates in 24s", then the top 10 with rank badges and avatar
// circles, and your own row in green at the bottom.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { shineRing } from '../util/geometry.js';
import { canvasTexture, drawOutlinedText, FONT_TITLE, FONT_UI } from '../util/canvasText.js';

const W = 13;   // screen width
const H = 16;   // screen height
const BASE = 2; // steps
const PW = 2.6; // pillar width

const PURPLE = '#8a2fe0';
const PURPLE_DARK = '#6a1fb8';
const GOLD = '#ffc928';
const GOLD_LIGHT = '#ffe27a';
const CYAN = '#5fe8ff';

function compact(n) {
  if (n >= 1e15) return `${(n / 1e15).toFixed(1)}Qa`;
  if (n >= 1e12) return `${(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return `${Math.floor(n)}`;
}

const AVATAR = ['#ff6a5a', '#5ab0ff', '#8cff5a', '#ffd23a', '#c87aff', '#ff8ad8', '#5ae8d8', '#ffa83a'];
const hue = (name) => AVATAR[[...String(name)].reduce((a, ch) => a + ch.charCodeAt(0), 0) % AVATAR.length];

function drawBoard(canvas, { title, color, unit }, rows, updatesIn, you) {
  const g = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  g.fillStyle = '#0e1430';
  g.fillRect(0, 0, w, h);
  // the coloured border round the screen
  g.strokeStyle = color;
  g.lineWidth = 10;
  g.strokeRect(5, 5, w - 10, h - 10);

  // the slanted title banner
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(22, 22); g.lineTo(w - 22, 22); g.lineTo(w - 22, 120); g.lineTo(22, 150);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.25)';
  g.fillRect(22, 22, w - 44, 14);
  // a small icon in a circle at the left of the banner
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(70, 72, 30, 0, Math.PI * 2); g.fill();
  drawOutlinedText(g, unit === '/s' ? '$' : '★', 70, 74, { size: 38, font: FONT_UI, weight: 700, fill: color, stroke: '#0a0d24', strokeWidth: 3 });
  drawOutlinedText(g, title + (unit === '/s' ? ' / S' : ''), w / 2 + 36, 66, { size: 60, font: FONT_TITLE, weight: 400, fill: '#ffffff', stroke: '#0a0d24', strokeWidth: 9 });
  drawOutlinedText(g, `TOP 50 PLAYERS - updates in ${updatesIn}`, w / 2 + 36, 112, { size: 24, font: FONT_UI, weight: 700, fill: '#ffffff', stroke: '#0a0d24', strokeWidth: 4 });

  const top = 168, bottom = h - 80, rowH = (bottom - top) / 10;
  const BADGE = ['#ffd21f', '#d9e2ec', '#e8913a'];
  const ROWTOP = ['rgba(255,210,31,0.28)', 'rgba(217,226,236,0.22)', 'rgba(232,145,58,0.24)'];
  const money = (v) => `${unit === '/s' ? '$' : ''}${compact(v)}${unit}`;
  for (let i = 0; i < 10; i++) {
    const y = top + i * rowH, cy = y + rowH / 2;
    const r = rows[i];
    g.fillStyle = r?.me ? 'rgba(95,240,74,0.35)' : ROWTOP[i] && r ? ROWTOP[i] : i % 2 ? '#182250' : '#1d2a60';
    g.fillRect(18, y + 3, w - 36, rowH - 6);
    if (r?.me) { g.strokeStyle = '#5ff04a'; g.lineWidth = 4; g.strokeRect(20, y + 5, w - 40, rowH - 10); }
    // rank badge (a crown over number 1)
    g.fillStyle = BADGE[i] || '#2f3d80';
    g.beginPath(); g.arc(50, cy, 18, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#0a0d24'; g.lineWidth = 3; g.stroke();
    drawOutlinedText(g, `${i + 1}`, 50, cy + 1, { size: 24, font: FONT_UI, weight: 700, fill: '#ffffff', stroke: '#0a0d24', strokeWidth: 4 });
    if (i === 0 && r) { g.fillStyle = '#ffd21f'; g.beginPath(); g.moveTo(36, cy - 20); g.lineTo(40, cy - 32); g.lineTo(46, cy - 24); g.lineTo(50, cy - 34); g.lineTo(54, cy - 24); g.lineTo(60, cy - 32); g.lineTo(64, cy - 20); g.closePath(); g.fill(); g.stroke(); }
    // avatar: the first letter of the name in a coloured circle
    g.fillStyle = r ? hue(r.name) : '#3a4478';
    g.beginPath(); g.arc(94, cy, 18, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.stroke();
    if (r) drawOutlinedText(g, (r.name || '?').trim().charAt(0).toUpperCase(), 94, cy + 1, { size: 22, font: FONT_UI, weight: 700, fill: '#ffffff', stroke: '#0a0d24', strokeWidth: 3 });
    let name = r ? r.name : '---';
    if (name.length > 14) name = name.slice(0, 13) + '…';
    drawOutlinedText(g, name, 122, cy, { size: 30, font: FONT_UI, weight: 700, fill: r?.me ? '#b6ff7a' : '#ffffff', stroke: '#0a0d24', strokeWidth: 4, align: 'left' });
    if (r) drawOutlinedText(g, money(r.value), w - 36, cy, { size: 30, font: FONT_UI, weight: 700, fill: color, stroke: '#0a0d24', strokeWidth: 4, align: 'right' });
  }
  // your own row: your place and your number right now
  g.fillStyle = color;
  g.fillRect(18, h - 70, w - 36, 52);
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.fillRect(18, h - 70, w - 36, 14);
  const place = you?.rank ? `#${you.rank}` : 'unranked';
  drawOutlinedText(g, `YOU (${place})`, 40, h - 44, { size: 28, font: FONT_UI, weight: 700, fill: '#ffffff', stroke: '#0a0d24', strokeWidth: 4, align: 'left' });
  drawOutlinedText(g, money(you?.value || 0), w - 36, h - 44, { size: 28, font: FONT_UI, weight: 700, fill: '#ffffff', stroke: '#0a0d24', strokeWidth: 4, align: 'right' });
}

// ------------------------------------------------------------------ the wall style

// The tall board against the Starting Place wall (the reference video's): a navy screen, "updates in"
// at the top, then the top 10 as white rows (a rank, an avatar square, the name, and the number on a
// green badge), and your own row along the bottom.
const WALL_W = 12, WALL_H = 24;   // its screen
const WALL_BASE = 2.2;            // the glowing pedestal under it

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}

function drawWallBoard(canvas, { unit }, rows, updatesIn, you) {
  const g = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#101a52'); bg.addColorStop(1, '#0a1036');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  drawOutlinedText(g, `updates in ${updatesIn}`, w / 2, 34, { size: 26, font: FONT_UI, weight: 700, fill: '#bfe6ff', stroke: '#050a24', strokeWidth: 4 });

  const top = 66, bottom = h - 104, rowH = (bottom - top) / 10;
  const RANK = ['#ffd21f', '#d9e2ec', '#e8913a'];
  const money = (v) => `${unit === '/s' ? '$' : ''}${compact(v)}${unit}`;
  for (let i = 0; i < 10; i++) {
    const y = top + i * rowH + 5, rh = rowH - 10, cy = y + rh / 2;
    const r = rows[i];
    // the row: white, a little grey under its top, green if it is yours
    g.fillStyle = r?.me ? '#c8ffb0' : '#f4f7ff';
    roundRect(g, 18, y, w - 36, rh, 12); g.fill();
    g.fillStyle = 'rgba(20,40,120,0.10)';
    roundRect(g, 18, y + rh * 0.62, w - 36, rh * 0.38, 12); g.fill();
    // the avatar square with the name's first letter
    const ax = 30, as = rh - 16;
    g.fillStyle = r ? hue(r.name) : '#b8c0d8';
    roundRect(g, ax, y + 8, as, as, 8); g.fill();
    g.strokeStyle = '#1a2460'; g.lineWidth = 3; g.stroke();
    drawOutlinedText(g, r ? (r.name || '?').trim().charAt(0).toUpperCase() : `${i + 1}`, ax + as / 2, cy + 1, { size: as * 0.55, font: FONT_UI, weight: 700, fill: '#ffffff', stroke: '#1a2460', strokeWidth: 4 });
    // the rank, small, by the avatar
    if (i < 3 && r) {
      g.fillStyle = RANK[i];
      g.beginPath(); g.arc(ax + as - 2, y + 12, 13, 0, Math.PI * 2); g.fill();
      drawOutlinedText(g, `${i + 1}`, ax + as - 2, y + 13, { size: 18, font: FONT_UI, weight: 700, fill: '#ffffff', stroke: '#1a2460', strokeWidth: 3 });
    }
    let name = r ? r.name : '---';
    if (name.length > 11) name = name.slice(0, 10) + '…';
    g.font = `700 34px ${FONT_UI}`;
    g.fillStyle = '#141a3a';
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(name, ax + as + 14, cy + 2);
    // the green badge with the number
    if (r) {
      const text = money(r.value);
      g.font = `700 26px ${FONT_UI}`;
      const bw = Math.max(86, g.measureText(text).width + 26), bx = w - 30 - bw;
      g.fillStyle = '#1f9a2a';
      roundRect(g, bx, cy - 20, bw, 40, 10); g.fill();
      g.fillStyle = '#3fd83a';
      roundRect(g, bx + 2, cy - 18, bw - 4, 22, 9); g.fill();
      drawOutlinedText(g, text, bx + bw / 2, cy + 1, { size: 26, font: FONT_UI, weight: 700, fill: '#ffffff', stroke: '#0d4a14', strokeWidth: 4 });
    }
  }
  // your own row
  g.fillStyle = '#2a8cff';
  roundRect(g, 14, h - 90, w - 28, 72, 14); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(g, 18, h - 86, w - 36, 26, 10); g.fill();
  const place = you?.rank ? `#${you.rank}` : 'unranked';
  drawOutlinedText(g, `YOU (${place})`, 34, h - 54, { size: 30, font: FONT_UI, weight: 700, fill: '#ffffff', stroke: '#0a1a50', strokeWidth: 5, align: 'left' });
  drawOutlinedText(g, money(you?.value || 0), w - 34, h - 54, { size: 30, font: FONT_UI, weight: 700, fill: '#b6ff7a', stroke: '#0a1a50', strokeWidth: 5, align: 'right' });
}

// The title on the board's header: slanted green letters with a dark outline.
function makeWallTitle(title, unit) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 220;
  const g = c.getContext('2d');
  drawOutlinedText(g, title + (unit === '/s' ? '/S' : ''), 512, 116, { size: 124, font: FONT_TITLE, weight: 400, fill: { gradient: [[0, '#b6ff6a'], [1, '#2fd84a']] }, stroke: '#0a2a10', strokeWidth: 14, skewX: -0.18 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(WALL_W + 1, (WALL_W + 1) * 220 / 1024), new THREE.MeshBasicMaterial({ map: canvasTexture(c), transparent: true, depthWrite: false }));
  m.renderOrder = 3;
  return m;
}

// ------------------------------------------------------------------ the wood style

// The plank board's screen: dark wood with grain, the top 10 painted on it (a rank, an avatar circle,
// the name in cream and the number in the board's colour), and your own row along the bottom.
function drawWoodBoard(canvas, { color, unit }, rows, updatesIn, you) {
  const g = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  g.fillStyle = '#5a3416';
  g.fillRect(0, 0, w, h);
  // planks across, each its own shade, with grain lines
  const PL = 8, ph = h / PL;
  for (let i = 0; i < PL; i++) {
    g.fillStyle = ['#6a3e1a', '#5e3616', '#724420', '#643a18'][i % 4];
    g.fillRect(0, i * ph, w, ph - 3);
    g.strokeStyle = 'rgba(30,14,4,0.25)'; g.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      const y = i * ph + 10 + k * (ph / 4);
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 40) g.lineTo(x, y + Math.sin(x * 0.02 + i * 3 + k) * 3);
      g.stroke();
    }
  }
  drawOutlinedText(g, `updates in ${updatesIn}`, w / 2, 30, { size: 24, font: FONT_UI, weight: 700, fill: '#ffe9c0', stroke: '#2a1408', strokeWidth: 4 });

  const top = 56, bottom = h - 84, rowH = (bottom - top) / 10;
  const BADGE = ['#ffd21f', '#d9e2ec', '#e8913a'];
  const money = (v) => `${unit === '/s' ? '$' : ''}${compact(v)}${unit}`;
  for (let i = 0; i < 10; i++) {
    const y = top + i * rowH, cy = y + rowH / 2;
    const r = rows[i];
    g.fillStyle = r?.me ? 'rgba(95,240,74,0.3)' : i % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,230,190,0.07)';
    g.fillRect(16, y + 3, w - 32, rowH - 6);
    drawOutlinedText(g, `#${i + 1}`, 52, cy + 1, { size: 28, font: FONT_UI, weight: 700, fill: BADGE[i] || '#ffe9c0', stroke: '#2a1408', strokeWidth: 4 });
    g.fillStyle = r ? hue(r.name) : '#7a5a3a';
    g.beginPath(); g.arc(104, cy, 18, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffe9c0'; g.lineWidth = 3; g.stroke();
    if (r) drawOutlinedText(g, (r.name || '?').trim().charAt(0).toUpperCase(), 104, cy + 1, { size: 22, font: FONT_UI, weight: 700, fill: '#ffffff', stroke: '#2a1408', strokeWidth: 3 });
    let name = r ? r.name : '---';
    if (name.length > 14) name = name.slice(0, 13) + '…';
    drawOutlinedText(g, name, 132, cy, { size: 30, font: FONT_UI, weight: 700, fill: r?.me ? '#b6ff7a' : '#fff3dc', stroke: '#2a1408', strokeWidth: 4, align: 'left' });
    if (r) drawOutlinedText(g, money(r.value), w - 32, cy, { size: 30, font: FONT_UI, weight: 700, fill: color, stroke: '#2a1408', strokeWidth: 5, align: 'right' });
  }
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(16, h - 74, w - 32, 56);
  g.strokeStyle = color; g.lineWidth = 4; g.strokeRect(18, h - 72, w - 36, 52);
  const place = you?.rank ? `#${you.rank}` : 'unranked';
  drawOutlinedText(g, `YOU (${place})`, 36, h - 46, { size: 28, font: FONT_UI, weight: 700, fill: '#ffffff', stroke: '#2a1408', strokeWidth: 4, align: 'left' });
  drawOutlinedText(g, money(you?.value || 0), w - 36, h - 46, { size: 28, font: FONT_UI, weight: 700, fill: color, stroke: '#2a1408', strokeWidth: 4, align: 'right' });
}

// The title painted on the header plank (a separate plane, so it stays crisp).
function makeTitlePlank(title, unit, color) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 200;
  const g = c.getContext('2d');
  drawOutlinedText(g, title + (unit === '/s' ? ' / S' : ''), 512, 104, { size: 120, font: FONT_TITLE, weight: 400, fill: color, stroke: '#2a1408', strokeWidth: 14 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W - 1.4, (W - 1.4) * 200 / 1024), new THREE.MeshBasicMaterial({ map: canvasTexture(c), transparent: true, depthWrite: false }));
  m.renderOrder = 3;
  return m;
}

// A gold urn (a round pot with a lid and knob) for the top of a pillar.
function urn() {
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const r = t < 0.15 ? 0.7 + t * 2 : 1.25 * Math.sin(Math.PI * (0.15 + t * 0.75)) + 0.25;
    pts.push(new THREE.Vector2(Math.max(0.3, r), t * 2.4));
  }
  pts.push(new THREE.Vector2(0.55, 2.5), new THREE.Vector2(0.35, 2.9), new THREE.Vector2(0.01, 3));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), new THREE.MeshLambertMaterial({ color: GOLD, emissive: '#6a4a00', emissiveIntensity: 0.25 }));
  m.castShadow = true;
  return m;
}

// A gold coin with a cyan gem in the middle, facing +z.
function gemCoin(r = 0.75) {
  const g = new THREE.Group();
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.25, 16), new THREE.MeshLambertMaterial({ color: GOLD, emissive: '#6a4a00', emissiveIntensity: 0.25 }));
  coin.rotation.x = Math.PI / 2;
  const gem = new THREE.Mesh(new THREE.SphereGeometry(r * 0.35, 10, 8), new THREE.MeshLambertMaterial({ color: CYAN, emissive: CYAN, emissiveIntensity: 0.4 }));
  gem.position.z = 0.15;
  g.add(coin, gem);
  return g;
}

export class Leaderboard {
  // facing: the y rotation (0 = the screen looks towards +Z)
  constructor(scene, { x, z, title, color, unit = '', facing = 0, style = 'ornate' }) {
    this.info = { title, color, unit };
    this.root = new THREE.Group();
    this.root.position.set(x, 0, z);
    this.root.rotation.y = facing;
    scene.add(this.root);
    this.style = style;
    this.t = Math.random() * 10;

    // the screen's size and where its foot is
    this.sw = style === 'wall' ? WALL_W : W;
    this.sh = style === 'wall' ? WALL_H : H;
    this.sy = style === 'wall' ? WALL_BASE + 1.2 : BASE + 0.3;

    if (style === 'wall') this.wallFrame(color);
    else if (style === 'neon') this.neonFrame(color);
    else if (style === 'wood') this.woodFrame(color);
    else {
      const vox = new Voxels();
      // steps: purple with a gold edge
      vox.box(0, 0, 0, W + 2 * PW + 3, 0.9, 5.4, PURPLE_DARK);
      vox.box(0, 0.9, -0.3, W + 2 * PW + 1.6, 0.8, 4.2, PURPLE);
      vox.box(0, 0.75, 2.65, W + 2 * PW + 3.1, 0.25, 0.25, GOLD);
      vox.box(0, 1.55, 1.75, W + 2 * PW + 1.7, 0.25, 0.25, GOLD);
      // pillars
      const ph = H + 2.4;
      for (const s of [-1, 1]) {
        const px = s * (W / 2 + 0.6 + PW / 2);
        vox.box(px, BASE - 0.3, -0.5, PW + 0.5, 0.8, PW + 0.5, GOLD);            // foot
        vox.box(px, BASE, -0.5, PW, ph, PW, PURPLE);
        // gold edges down the front corners and bands across
        for (const e of [-1, 1]) vox.box(px + e * (PW / 2 - 0.12), BASE, -0.5 + PW / 2 - 0.1, 0.3, ph, 0.3, GOLD);
        for (const y of [BASE + 0.4, BASE + ph * 0.5, BASE + ph - 0.6]) vox.box(px, y, -0.5, PW + 0.25, 0.45, PW + 0.25, GOLD);
        // the cap the urn stands on
        vox.box(px, BASE + ph, -0.5, PW + 0.9, 0.7, PW + 0.9, GOLD);
        vox.box(px, BASE + ph + 0.7, -0.5, PW + 0.3, 0.3, PW + 0.3, GOLD_LIGHT);
        // a gold rail like a ladder down the outer side
        const rx = px + s * (PW / 2 + 0.55);
        vox.box(rx, BASE + 1.5, -0.5, 0.3, ph - 3, 0.3, GOLD);
        for (const y of [BASE + 2, BASE + ph * 0.5, BASE + ph - 2]) vox.box(px + s * (PW / 2 + 0.3), y, -0.5, 0.6, 0.3, 0.3, GOLD);
        const u = urn();
        u.position.set(px, BASE + ph + 1, -0.5);
        u.scale.setScalar(0.75);
        this.root.add(u);
        for (const y of [BASE + ph * 0.27, BASE + ph * 0.73]) {
          const c = gemCoin();
          c.position.set(px, y, -0.5 + PW / 2 + 0.15);
          this.root.add(c);
        }
      }
      // the gold frame and the back of the screen
      vox.box(0, BASE - 0.4, -0.9, W + 1.4, H + 1.4, 1, GOLD);
      vox.box(0, BASE - 0.1, -0.5, W + 0.4, H + 0.6, 0.5, '#7a5200');
      // little gold studs along the top and bottom of the frame
      for (let i = 0; i < 9; i++) for (const y of [BASE - 0.25, BASE + H + 0.55]) vox.box(-W / 2 + 0.2 + i * (W - 0.4) / 8, y, -0.35, 0.35, 0.35, 0.2, GOLD_LIGHT);
      // the crown: a band with five points
      const cy = BASE + H + 1.1;
      vox.box(0, cy, -0.7, 7, 1.6, 1.6, GOLD);
      vox.box(0, cy + 0.2, -0.2, 7.2, 0.3, 0.7, GOLD_LIGHT);
      [-3, -1.5, 0, 1.5, 3].forEach((px, i) => {
        const h = i === 2 ? 2.6 : i % 2 ? 2 : 1.6;
        vox.box(px, cy + 1.6, -0.7, 0.9, h, 0.9, GOLD);
        vox.box(px, cy + 1.6 + h, -0.7, 0.5, 0.4, 0.5, GOLD);
      });
      this.root.add(vox.mesh({ flat: true }));
      // gems on the crown: cyan on the points, pink and cyan on the band
      const gem = (c, r, px, py, pz) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 }));
        m.position.set(px, py, pz);
        this.root.add(m);
      };
      [-3, -1.5, 0, 1.5, 3].forEach((px, i) => gem(CYAN, 0.38, px, cy + 1.6 + (i === 2 ? 2.6 : i % 2 ? 2 : 1.6) + 0.55, -0.7));
      [-2.4, 0, 2.4].forEach((px, i) => gem(i === 1 ? '#ff4fa8' : CYAN, i === 1 ? 0.5 : 0.35, px, cy + 0.8, 0.15));

      const glow = shineRing(W / 2 + PW + 3, '#8a2fe0', color);
      glow.position.z = 2;
      this.root.add(glow);
    }

    this.canvas = document.createElement('canvas');
    this.canvas.width = style === 'wall' ? 560 : 640;
    this.canvas.height = style === 'wall' ? 1120 : 780;
    this.texture = canvasTexture(this.canvas);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(this.sw, this.sh), new THREE.MeshBasicMaterial({ map: this.texture }));
    screen.position.set(0, this.sy + this.sh / 2, -0.2);
    this.root.add(screen);

    this.rows = [];
    this.nextRefresh = 60;
    this.redraw();
  }

  // The reference video's board: a chunky blue frame (a bright bevel round the screen, a deeper
  // blue behind) with a slanted header carrying the title in green, standing on a white pedestal
  // that glows light blue along its foot and front.
  wallFrame(color) {
    const vox = new Voxels(), glow = new Voxels();
    const SW = WALL_W, SH = WALL_H, y0 = this.sy;
    const BLUE = '#2f8cff', BLUE_DARK = '#1a5fd8', BLUE_LIGHT = '#8fd8ff';
    // the pedestal: a white slab stepping forward, lit underneath
    vox.box(0, 0, 0.2, SW + 6, WALL_BASE * 0.55, 6.4, '#e6f2ff');
    vox.box(0, WALL_BASE * 0.55, -0.2, SW + 4.4, WALL_BASE * 0.45, 5.0, '#ffffff');
    glow.box(0, 0.05, 0.2, SW + 6.4, 0.35, 6.8, '#9ae0ff');
    glow.box(0, WALL_BASE - 0.05, 2.35, SW + 4.4, 0.18, 0.18, '#c8f0ff');
    // the frame: a deep blue back, a bright blue border round the screen with a light bevel inside it
    const FW = SW + 2.6, FH = SH + 2.4;
    vox.box(0, y0 - 1.2, -1.0, FW, FH, 1.4, BLUE_DARK);
    for (const [x, y, w, h] of [[0, y0 - 1.2, FW, 1.2], [0, y0 + SH, FW, 1.2], [-(SW / 2 + 0.65), y0 - 1.2, 1.3, FH], [SW / 2 + 0.65, y0 - 1.2, 1.3, FH]]) {
      vox.box(x, y, -0.4, w, h, 0.8, BLUE);
    }
    for (const [x, y, w, h] of [[0, y0 - 0.25, SW + 0.5, 0.25], [0, y0 + SH, SW + 0.5, 0.25], [-(SW / 2 + 0.12), y0, 0.25, SH], [SW / 2 + 0.12, y0, 0.25, SH]]) {
      glow.box(x, y, -0.05, w, h, 0.3, BLUE_LIGHT);
    }
    // the header: a slanted blue band over the top, deeper at its back, with a light edge
    const hy = y0 + SH + 1.2;
    vox.box(0, hy, -0.9, FW + 1.2, 3.6, 1.6, BLUE_DARK, { rx: -0.12 });
    vox.box(0, hy + 0.2, -0.2, FW + 0.6, 3.0, 0.6, BLUE, { rx: -0.12 });
    glow.box(0, hy + 3.15, 0.05, FW + 0.6, 0.22, 0.3, BLUE_LIGHT, { rx: -0.12 });
    this.root.add(vox.mesh());
    this.root.add(glow.mesh({ castShadow: false, receiveShadow: false, material: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) }));
    const title = makeWallTitle(this.info.title, this.info.unit);
    title.position.set(0, hy + 1.75, 0.35);
    title.rotation.x = -0.12;
    this.root.add(title);
    // a soft light-blue glow on the ground in front
    const g = shineRing(SW / 2 + 3, '#5ac8ff', '#ffffff', { beam: false });
    g.position.z = 3;
    this.root.add(g);
  }

  // A PC-case frame: a dark case round the screen with neon edges in the board's colour, a fan in
  // each top corner, a dark step at the foot and a glow on the ground.
  neonFrame(color) {
    const vox = new Voxels(), glow = new Voxels();
    const FW = W + 2.4, FH = H + 2.6;
    vox.box(0, 0, -0.3, FW + 3, BASE, 5, '#14171d');
    glow.box(0, BASE - 0.1, 2.25, FW + 3, 0.12, 0.12, color);
    vox.box(0, BASE - 0.6, -0.9, FW, FH, 1.4, '#0d0f14');
    for (const [x, y, w, h] of [[0, BASE - 0.7, FW + 0.3, 0.45], [0, BASE - 0.6 + FH - 0.2, FW + 0.3, 0.45], [-(FW / 2), BASE - 0.6, 0.45, FH], [FW / 2, BASE - 0.6, 0.45, FH]]) {
      glow.box(x, y, -0.1, w, h, 0.25, color);
    }
    // a slanted header over the screen, in the board's colour
    vox.box(0, BASE - 0.6 + FH, -0.9, FW - 2, 1.6, 1.4, '#0d0f14');
    glow.box(0, BASE - 0.6 + FH + 1.5, -0.1, FW - 2, 0.2, 0.25, color);
    this.root.add(vox.mesh({ flat: true }));
    const gm = glow.mesh({ castShadow: false, receiveShadow: false, material: new THREE.MeshBasicMaterial({ vertexColors: true }) });
    this.root.add(gm);
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 32), new THREE.MeshBasicMaterial({ color }));
      ring.position.set(s * (FW / 2 - 1.6), BASE + FH - 0.2, -0.15);
      this.root.add(ring);
    }
    const g = shineRing(W / 2 + 4, color, '#ffffff', { beam: false });
    g.position.z = 2;
    this.root.add(g);
  }

  // A board of planks: a thick plank frame round the screen on two posts, a header plank over it,
  // crossed planks nailed over each corner, and a soft glow on the ground in the board's colour.
  woodFrame(color) {
    const vox = new Voxels();
    const FW = W + 2.2, FH = H + 2.2, PLANK = ['#b97a3e', '#a96d36', '#c98a4b', '#9a6230'];
    const DARK = '#6a3e1a';
    // the posts, sunk in the ground
    for (const s of [-1, 1]) vox.box(s * (FW / 2 - 0.4), 0, -1, 1.1, BASE + FH + 1.4, 1.1, DARK);
    // the backing: planks across
    for (let i = 0; i < 9; i++) vox.box(0, BASE - 0.6 + i * (FH / 9), -0.75, FW - 0.4, FH / 9 + 0.02, 0.5, PLANK[i % 4]);
    // the frame round the screen
    for (const [x, y, w, h] of [[0, BASE - 0.9, FW, 0.9], [0, BASE + H + 0.2, FW, 0.9], [-(W / 2 + 0.55), BASE - 0.4, 0.9, H + 1], [W / 2 + 0.55, BASE - 0.4, 0.9, H + 1]]) {
      vox.box(x, y, -0.3, w, h, 0.5, DARK);
    }
    // the header plank the title is painted on, and its two hangers
    vox.box(0, BASE + H + 1.4, -0.2, W - 1, 2.4, 0.5, '#c98a4b');
    vox.box(0, BASE + H + 1.4, -0.05, W - 0.6, 0.3, 0.3, DARK);
    vox.box(0, BASE + H + 3.5, -0.05, W - 0.6, 0.3, 0.3, DARK);
    // crossed planks over each corner
    for (const sx of [-1, 1]) for (const sy of [0, 1]) {
      const x = sx * (FW / 2 - 0.9), y = sy ? BASE + FH - 2.6 : BASE - 1.4;
      for (const k of [-1, 1]) vox.box(x, y, 0.05, 0.7, 3.6, 0.3, k > 0 ? '#d39555' : '#b97a3e', { rz: k * 0.75 });
      vox.box(x, y + 1.6, 0.25, 0.3, 0.3, 0.1, '#3a3a3a');
    }
    this.root.add(vox.mesh({ flat: true }));
    const title = makeTitlePlank(this.info.title, this.info.unit, color);
    title.position.set(0, BASE + H + 2.6, 0.08);
    this.root.add(title);
    const g = shineRing(W / 2 + 4, color, '#ffffff', { beam: false });
    g.position.z = 2;
    this.root.add(g);
  }

  setRows(rows) {
    this.rows = rows.slice(0, 10);
    this.redraw();
  }

  // your own row (rank 0 = not ranked yet); redrawn only when it changes
  setYou(you) {
    const k = `${you?.rank}|${Math.floor(you?.value || 0)}`;
    if (k === this.youKey) return;
    this.youKey = k;
    this.you = you;
    this.redraw();
  }

  // seconds until the next update from the server
  setNext(s) { this.nextRefresh = s; this.redraw(); }

  redraw() {
    const s = Math.max(0, Math.ceil(this.nextRefresh));
    (this.style === 'wall' ? drawWallBoard : this.style === 'wood' ? drawWoodBoard : drawBoard)(this.canvas, this.info, this.rows, `${s}s`, this.you);
    this.texture.needsUpdate = true;
  }

  update(dt) {
    this.t += dt;
    if (this.halo) this.halo.material.opacity = 0.75 + Math.sin(this.t * 2.2) * 0.25; // the neon glow breathes
    const before = Math.ceil(this.nextRefresh);
    this.nextRefresh -= dt;
    if (this.nextRefresh <= 0) this.nextRefresh = 60;
    if (Math.ceil(this.nextRefresh) !== before) this.redraw();
  }

  // for collision: the footprint in world space (turned by facing, in right angles)
  footprint() {
    const p = this.root.position;
    const across = this.style === 'wall' ? WALL_W / 2 + 3.2 : W / 2 + PW + 2, deep = this.style === 'wall' ? 3.4 : 2.7;
    const sideways = Math.abs(Math.sin(this.root.rotation.y)) > 0.5;
    const hx = sideways ? deep : across, hz = sideways ? across : deep;
    return { minX: p.x - hx, maxX: p.x + hx, minZ: p.z - hz, maxZ: p.z + hz };
  }
}
