// A Boxity chat message over a player's head: a white speech bubble just above their name tag, for
// Boxity's bubbleSeconds; a newer message from the same player replaces it. (Boxity draws the chat box
// itself; the game only shows each player's latest message.)

import * as THREE from 'three';

const FONT = "600 34px 'Fredoka', 'Segoe UI', system-ui, sans-serif";
const PAD = 22, LINE = 42, MAX_W = 520;

function wrap(ctx, text) {
  const lines = [];
  for (const para of String(text || '').split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > MAX_W && line) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
  }
  return lines.slice(0, 3);
}

export function makeChatBubble(text) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = FONT;
  const lines = wrap(ctx, text);
  const w = Math.ceil(Math.min(MAX_W, Math.max(60, ...lines.map((l) => ctx.measureText(l).width))) + PAD * 2);
  const h = lines.length * LINE + PAD * 2 - 8;
  c.width = w; c.height = h + 22;
  ctx.font = FONT;
  // the bubble, with a little tail pointing down at the player
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.strokeStyle = 'rgba(20,22,32,0.9)';
  ctx.lineWidth = 4;
  const r = 22;
  ctx.beginPath();
  ctx.moveTo(r, 2); ctx.lineTo(w - r, 2); ctx.quadraticCurveTo(w - 2, 2, w - 2, r);
  ctx.lineTo(w - 2, h - r); ctx.quadraticCurveTo(w - 2, h, w - r, h);
  ctx.lineTo(w / 2 + 14, h); ctx.lineTo(w / 2, h + 18); ctx.lineTo(w / 2 - 14, h);
  ctx.lineTo(r, h); ctx.quadraticCurveTo(2, h, 2, h - r);
  ctx.lineTo(2, r); ctx.quadraticCurveTo(2, 2, r, 2);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1a1c28';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, w / 2, PAD - 4 + LINE / 2 + i * LINE));

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, toneMapped: false });
  const sprite = new THREE.Sprite(mat);
  const k = 0.016; // canvas pixels -> world units
  sprite.scale.set(c.width * k, c.height * k, 1);
  sprite.center.set(0.5, 0); // its tail sits on the point it is placed at
  sprite.renderOrder = 20;
  return sprite;
}

export function disposeChatBubble(sprite) {
  sprite.parent?.remove(sprite);
  sprite.material.map?.dispose();
  sprite.material.dispose();
}
