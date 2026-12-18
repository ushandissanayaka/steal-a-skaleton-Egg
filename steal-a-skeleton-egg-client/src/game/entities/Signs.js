// Navy notice boards in a wooden frame on two legs ("Upgrade Pen / Empty plot"), with an optional
// bouncing green arrow above them, and the hanging banner signs of the archways.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { canvasTexture, drawOutlinedText, FONT_UI } from '../util/canvasText.js';

const FRAME = '#e8973a';
const FRAME_DARK = '#b8682a';

function boardTexture(title, subtitle, button) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#1d2b6b';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(255,255,255,0.05)';
  g.fillRect(0, 0, c.width, c.height / 2);
  drawOutlinedText(g, title, 256, button ? 62 : subtitle ? 100 : 128, { size: 64, font: FONT_UI, weight: 700, fill: '#ffffff', stroke: '#0b1030', strokeWidth: 7 });
  if (subtitle) drawOutlinedText(g, subtitle, 256, button ? 130 : 176, { size: 46, font: FONT_UI, weight: 700, fill: '#b6ff4a', stroke: '#0b1030', strokeWidth: 6 });
  return canvasTexture(c);
}

// A board facing +Z (rotate the group to face elsewhere). width in world units.
// The green button on an upgrade board: "UPGRADE" over the price, or "MAX".
function buttonTexture(text, sub) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 160);
  grad.addColorStop(0, '#8cff5a'); grad.addColorStop(0.5, '#3fd83a'); grad.addColorStop(1, '#1f9a2a');
  g.fillStyle = '#0d4a14';
  g.beginPath(); g.roundRect(0, 0, 512, 160, 40); g.fill();
  g.fillStyle = grad;
  g.beginPath(); g.roundRect(10, 8, 492, 138, 34); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.28)';
  g.beginPath(); g.roundRect(28, 16, 456, 46, 22); g.fill();
  drawOutlinedText(g, text, 256, sub ? 62 : 80, { size: sub ? 56 : 70, font: FONT_UI, weight: 800, fill: '#ffffff', stroke: '#0d4a14', strokeWidth: 8 });
  if (sub) drawOutlinedText(g, sub, 256, 120, { size: 44, font: FONT_UI, weight: 800, fill: '#fff36a', stroke: '#0d4a14', strokeWidth: 7 });
  return canvasTexture(c);
}

export function makeSignBoard(title, subtitle = '', { width = 6.4, legHeight = 1.6, arrow = true, button = false } = {}) {
  const group = new THREE.Group();
  const h = width / 2;
  const vox = new Voxels();
  vox.box(-width / 2 + 0.5, 0, 0, 0.45, legHeight + 0.4, 0.45, '#cfd6de');   // legs
  vox.box(width / 2 - 0.5, 0, 0, 0.45, legHeight + 0.4, 0.45, '#cfd6de');
  vox.box(0, 0, 0, width * 0.35, 0.25, 1.4, '#e4e9ee');                       // little foot
  vox.box(0, legHeight, -0.12, width + 0.7, h + 0.7, 0.5, FRAME);              // frame
  vox.box(0, legHeight + h + 0.55, -0.12, width + 0.9, 0.3, 0.6, FRAME_DARK);
  group.add(vox.mesh({ flat: true }));

  const material = new THREE.MeshBasicMaterial({ map: boardTexture(title, subtitle, button) });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, h), material);
  face.position.set(0, legHeight + 0.35 + h / 2, 0.15);
  group.add(face);
  group.userData.setText = (t, s) => {
    material.map.dispose();
    material.map = boardTexture(t, s, button);
  };

  if (button) {
    // a raised green button on the lower part of the board: click it to upgrade
    const bw = width * 0.62, bh = bw * (160 / 512);
    const bmat = new THREE.MeshBasicMaterial({ map: buttonTexture('UPGRADE', ''), transparent: true });
    const btn = new THREE.Group();
    const back = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.96, bh * 0.9, 0.3), new THREE.MeshLambertMaterial({ color: '#1f9a2a' }));
    const front = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), bmat);
    front.position.z = 0.16;
    btn.add(back, front);
    btn.position.set(0, legHeight + 0.35 + bh / 2 + 0.2, 0.3);
    group.add(btn);
    back.userData.isButton = front.userData.isButton = true;
    group.userData.button = btn;
    group.userData.setButton = (t, sub) => {
      bmat.map.dispose();
      bmat.map = buttonTexture(t, sub);
    };
  }

  if (arrow) {
    const a = makeArrow('#3fe04a');
    a.position.set(0, legHeight + h + 2.6, 0);
    group.add(a);
    group.userData.arrow = a;
  }
  return group;
}

// ---------------------------------------------------------------- the two upgrade boards of a base
// info: { title, line (green: "Level 1 > Level 2"), sub (small: what it gives), price (the button's
// text, or 'MAX'), empty (a base nobody owns) }

// the button: a chunky bar, red bricks (treadmill) or green (frame), with the price on it
function priceTexture(text, red) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  const [top, mid, bot, edge] = red ? ['#ff6a5a', '#e8282a', '#b01818', '#5a0a0a'] : ['#8cff5a', '#3fd83a', '#1f9a2a', '#0d4a14'];
  g.fillStyle = edge;
  g.beginPath(); g.roundRect(0, 0, 512, 128, 18); g.fill();
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, top); grad.addColorStop(0.5, mid); grad.addColorStop(1, bot);
  g.fillStyle = grad;
  g.beginPath(); g.roundRect(8, 7, 496, 112, 14); g.fill();
  if (red) { // brick joints
    g.strokeStyle = 'rgba(90,10,10,0.35)'; g.lineWidth = 3;
    for (let r = 0; r < 4; r++) {
      const y = 7 + r * 28;
      g.beginPath(); g.moveTo(8, y); g.lineTo(504, y); g.stroke();
      for (let x = (r % 2) * 40 + 8; x < 504; x += 80) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 28); g.stroke(); }
    }
  }
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath(); g.roundRect(20, 12, 472, 30, 12); g.fill();
  drawOutlinedText(g, text, 256, 68, { size: 76, font: FONT_UI, weight: 800, fill: '#ffffff', stroke: edge, strokeWidth: 10 });
  return canvasTexture(c);
}

function addPriceButton(group, w, h, x, y, z, rx, red) {
  const mat = new THREE.MeshBasicMaterial({ map: priceTexture('UPGRADE', red), transparent: true });
  const btn = new THREE.Group();
  const back = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, h * 0.92, 0.35), new THREE.MeshLambertMaterial({ color: red ? '#8a1414' : '#1f9a2a' }));
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  front.position.z = 0.19;
  btn.add(back, front);
  btn.position.set(x, y, z);
  btn.rotation.x = rx;
  back.userData.isButton = front.userData.isButton = true;
  group.add(btn);
  group.userData.button = btn;
  return (text) => { mat.map.dispose(); mat.map = priceTexture(text, red); };
}

// The treadmill's board: a chunky wooden sign on one post, leaning back, like a shop sign.
function treadFace(info) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#6e4224';
  g.fillRect(0, 0, 512, 320);
  for (let y = 0; y < 320; y += 40) {
    g.fillStyle = (y / 40) % 2 ? '#7a4a28' : '#704426';
    g.fillRect(0, y, 512, 38);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(0, y + 38, 512, 2);
  }
  g.fillStyle = 'rgba(255,255,255,0.06)';
  g.fillRect(0, 0, 512, 6);
  drawOutlinedText(g, info.title, 256, 58, { size: 66, font: FONT_UI, weight: 800, fill: '#ffffff', stroke: '#2a1408', strokeWidth: 10 });
  if (info.line) drawOutlinedText(g, info.line, 256, 128, { size: 50, font: FONT_UI, weight: 800, fill: '#7dff5a', stroke: '#16300a', strokeWidth: 8 });
  if (info.sub) drawOutlinedText(g, info.sub, 256, 182, { size: 32, font: FONT_UI, weight: 700, fill: '#e8f4ff', stroke: '#2a1408', strokeWidth: 6 });
  return canvasTexture(c);
}

export function makeTreadBoard({ width = 9.5 } = {}) {
  const group = new THREE.Group();
  const H = width * (320 / 512), POST = 2.6, TILT = -0.28;
  const vox = new Voxels();
  vox.box(0, 0, -0.6, 2.4, 0.5, 2.4, '#4a2a14');                     // foot
  vox.box(0, 0, -0.6, 1.3, POST + 1.2, 1.3, '#6a3e1e');              // the post
  group.add(vox.mesh({ flat: true }));
  const board = new THREE.Group();
  board.position.set(0, POST, 0);
  board.rotation.x = TILT;
  group.add(board);
  const back = new THREE.Mesh(new THREE.BoxGeometry(width + 0.8, H + 0.8, 0.6), new THREE.MeshLambertMaterial({ color: '#4a2a14' }));
  back.position.set(0, H / 2, -0.25);
  board.add(back);
  const mat = new THREE.MeshBasicMaterial({ map: treadFace({ title: 'Upgrade Treadmill' }) });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, H), mat);
  face.position.set(0, H / 2, 0.06);
  board.add(face);
  const bw = width * 0.8, bh = bw * 0.25;
  const setPrice = addPriceButton(board, bw, bh, 0, bh / 2 + 0.25, 0.25, 0, true);
  group.userData.button = board.userData.button;
  group.userData.setInfo = (info) => {
    mat.map.dispose();
    mat.map = treadFace(info);
    setPrice(info.price || 'UPGRADE');
  };
  return group;
}

// The frame's board: a dark screen on two thick wooden posts, a glowing cyan bar along its top.
function frameFace(info) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 300;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 300);
  grad.addColorStop(0, '#1c2444'); grad.addColorStop(1, '#10162c');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 300);
  g.strokeStyle = 'rgba(90,232,255,0.07)'; g.lineWidth = 2;
  for (let x = 0; x < 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 300); g.stroke(); }
  for (let y = 0; y < 300; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  drawOutlinedText(g, info.title, 256, 56, { size: 62, font: FONT_UI, weight: 800, fill: '#ffffff', stroke: '#060a18', strokeWidth: 9 });
  if (info.line) drawOutlinedText(g, info.line, 256, 122, { size: 50, font: FONT_UI, weight: 800, fill: '#7dff5a', stroke: '#060a18', strokeWidth: 8 });
  if (info.sub) drawOutlinedText(g, info.sub, 256, 178, { size: 36, font: FONT_UI, weight: 800, fill: '#ffe14a', stroke: '#060a18', strokeWidth: 7 });
  return canvasTexture(c);
}

export function makeFrameBoard({ width = 12 } = {}) {
  const group = new THREE.Group();
  const H = width * (300 / 512), LEG = 3.4;
  const vox = new Voxels();
  for (const s of [-1, 1]) {
    vox.box(s * (width / 2 - 1.4), 0, -0.4, 1.5, LEG + H * 0.7, 1.5, '#5a321a');
    vox.box(s * (width / 2 - 1.4), 0, -0.4, 2.1, 0.5, 2.1, '#3e2210');
  }
  vox.box(0, LEG - 0.2, -0.45, width + 0.7, H + 0.7, 0.5, '#0a0e1c');   // the screen's body
  group.add(vox.mesh({ flat: true }));
  const bar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.9, 0.45, 0.7), new THREE.MeshBasicMaterial({ color: '#5ae8ff', toneMapped: false }));
  bar.position.set(0, LEG + H + 0.55, -0.3);
  group.add(bar);
  const mat = new THREE.MeshBasicMaterial({ map: frameFace({ title: 'Upgrade Frame' }) });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, H), mat);
  face.position.set(0, LEG + 0.15 + H / 2, -0.15);
  group.add(face);
  const bw = width * 0.72, bh = bw * 0.22;
  const setPrice = addPriceButton(group, bw, bh, 0, LEG + 0.15 + bh / 2 + 0.35, 0.05, 0, false);
  group.userData.setInfo = (info) => {
    mat.map.dispose();
    mat.map = frameFace(info);
    setPrice(info.price || 'UPGRADE');
  };
  return group;
}

// A fat 3D arrow pointing down, which bobs (call bobArrows each frame).
export function makeArrow(color) {
  const group = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.25 });
  const head = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.6, 4), mat);
  head.rotation.y = Math.PI / 4;
  head.position.y = 1.6;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.6), mat);
  shaft.position.y = 0.4;
  group.add(head, shaft);
  group.userData.baseY = null;
  return group;
}

export function bobArrow(arrow, time) {
  if (arrow.userData.baseY === null) arrow.userData.baseY = arrow.position.y;
  arrow.position.y = arrow.userData.baseY + Math.sin(time * 3) * 0.35;
}
