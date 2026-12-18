// The location pin floating over the front of a claimed frame: a big map pin with the owner's
// profile picture in its round window and their name on a ribbon under it, bobbing gently and always
// turned to the camera. Your own pin is gold; other players' are blue.

import * as THREE from 'three';
import { FONT_UI } from '../util/canvasText.js';

const W = 320, H = 440;

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// pic: a loaded <img>, or null (then the first letter of the name)
function draw(canvas, { name, mine, pic }) {
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, W, H);
  const cx = W / 2, cy = 140, R = 112;
  const [c0, c1, c2] = mine ? ['#fff27a', '#ffb21a', '#c8641a'] : ['#8ad8ff', '#2a8af0', '#1a3aa8'];
  // the pin: a circle with a point under it, outlined and shaded
  const pinPath = () => {
    g.beginPath();
    g.arc(cx, cy, R, Math.PI * 0.8, Math.PI * 0.2, false);
    g.lineTo(cx, cy + R + 92);
    g.closePath();
  };
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 14; g.shadowOffsetY = 6;
  pinPath();
  const grad = g.createLinearGradient(0, cy - R, 0, cy + R + 92);
  grad.addColorStop(0, c0); grad.addColorStop(0.55, c1); grad.addColorStop(1, c2);
  g.fillStyle = grad; g.fill();
  g.restore();
  pinPath();
  g.lineWidth = 9; g.strokeStyle = '#1a1424'; g.stroke();
  // a shine across its top
  g.save(); pinPath(); g.clip();
  g.fillStyle = 'rgba(255,255,255,0.28)';
  g.beginPath(); g.ellipse(cx - 30, cy - 70, 70, 34, -0.35, 0, Math.PI * 2); g.fill();
  g.restore();
  // the round window with the picture
  const r = 84;
  g.save();
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.closePath();
  g.fillStyle = '#ffffff'; g.fill();
  g.clip();
  if (pic) {
    const s = Math.max((r * 2) / pic.width, (r * 2) / pic.height);
    g.drawImage(pic, cx - (pic.width * s) / 2, cy - (pic.height * s) / 2, pic.width * s, pic.height * s);
  } else {
    const bg = g.createLinearGradient(0, cy - r, 0, cy + r);
    bg.addColorStop(0, c0); bg.addColorStop(1, c1);
    g.fillStyle = bg; g.fillRect(cx - r, cy - r, r * 2, r * 2);
    g.font = `800 110px ${FONT_UI}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.strokeStyle = '#1a1424'; g.fillStyle = '#ffffff';
    const ch = (name || '?').trim().charAt(0).toUpperCase() || '?';
    g.strokeText(ch, cx, cy + 6); g.fillText(ch, cx, cy + 6);
  }
  g.restore();
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
  g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke();
  g.lineWidth = 4; g.strokeStyle = '#1a1424'; g.beginPath(); g.arc(cx, cy, r + 5, 0, Math.PI * 2); g.stroke();
  // the name ribbon
  let text = name || 'Player';
  g.font = `800 40px ${FONT_UI}`;
  while (g.measureText(text).width > W - 60 && text.length > 3) text = text.slice(0, -2) + '…';
  const tw = Math.min(W - 16, g.measureText(text).width + 48), ty = H - 64;
  roundRect(g, cx - tw / 2, ty, tw, 54, 24);
  g.fillStyle = mine ? '#22306e' : '#1a1424'; g.fill();
  g.lineWidth = 5; g.strokeStyle = c1; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 7; g.strokeStyle = '#0b0814'; g.fillStyle = mine ? '#ffe14a' : '#ffffff';
  g.strokeText(text, cx, ty + 29); g.fillText(text, cx, ty + 29);
}

const pics = new Map(); // url -> Promise<img | null>
function loadPic(url) {
  if (!url) return Promise.resolve(null);
  if (!pics.has(url)) {
    pics.set(url, new Promise((done) => {
      const img = new Image();
      img.crossOrigin = 'anonymous'; // without CORS the picture can't go on a texture: show the letter instead
      img.onload = () => done(img);
      img.onerror = () => done(null);
      img.src = url;
    }));
  }
  return pics.get(url);
}

export class OwnerPin {
  constructor(scene) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W; this.canvas.height = H;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texture, transparent: true, depthWrite: false }));
    const h = 15;
    this.sprite.scale.set(h * (W / H), h, 1);
    this.sprite.center.set(0.5, 0); // its point at the bottom
    this.sprite.renderOrder = 5;
    this.sprite.visible = false;
    scene.add(this.sprite);
    this.key = '';
    this.baseY = 0;
  }

  set(owner) {
    if (!owner) { this.sprite.visible = false; this.key = ''; return; }
    const key = `${owner.name}|${owner.pfp}|${owner.mine}`;
    this.sprite.visible = true;
    if (key === this.key) return;
    this.key = key;
    draw(this.canvas, { ...owner, pic: null });
    this.texture.needsUpdate = true;
    loadPic(owner.pfp).then((pic) => {
      if (!pic || this.key !== key) return;
      try { draw(this.canvas, { ...owner, pic }); this.texture.needsUpdate = true; } catch { /* a picture that can't be drawn keeps the letter */ }
    });
  }

  place(x, y, z) { this.sprite.position.set(x, y, z); this.baseY = y; }

  update(time) {
    if (!this.sprite.visible) return;
    this.sprite.position.y = this.baseY + Math.sin(time * 1.8) * 0.6;
  }
}
