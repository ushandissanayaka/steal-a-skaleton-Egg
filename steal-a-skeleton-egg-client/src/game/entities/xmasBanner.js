// The big Christmas banner on the Starting Place walls, painted on a canvas: a deep blue winter night
// with a big glowing full moon and stars, snow falling, snowy hills and pine forests, a little snowed-in
// village with warm lit windows and a church, and Santa's sleigh flying up over it pulled by six
// reindeer in red harness with gold bells, a trail of golden sparkles behind it. The game's skull eggs
// ride in the sleigh among the presents, the big one in a Santa hat; "STEAL A SKELETON EGG!" across the top.

import { drawOutlinedText, FONT_TITLE } from '../util/canvasText.js';

export const XMAS_W = 2048, XMAS_H = 1100;

function rand(seed) {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

function ellipse(g, x, y, rx, ry, rot = 0) {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

function glow(g, x, y, r, color, a = 1) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, color.replace('A', a));
  gr.addColorStop(1, color.replace('A', 0));
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

// ---- the night: sky, stars, moon
function sky(g, r) {
  const W = XMAS_W, H = XMAS_H;
  const s = g.createLinearGradient(0, 0, 0, H);
  s.addColorStop(0, '#07102e'); s.addColorStop(0.35, '#13286a'); s.addColorStop(0.62, '#2e57a8'); s.addColorStop(0.8, '#7da2dc');
  g.fillStyle = s; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    const x = r() * W, y = r() * H * 0.62, a = 0.35 + r() * 0.65, sz = 0.8 + r() * 2.2;
    g.fillStyle = `rgba(255,255,255,${a})`;
    g.beginPath(); g.arc(x, y, sz, 0, Math.PI * 2); g.fill();
    if (r() < 0.08) { // a twinkle: a little cross of light
      g.strokeStyle = `rgba(255,255,255,${a * 0.8})`; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.moveTo(x, y - 9); g.lineTo(x, y + 9); g.stroke();
    }
  }
  // the moon: a wide soft halo, then the disc with faint grey seas
  const mx = 250, my = 420, mr = 140;
  glow(g, mx, my, 520, 'rgba(210,225,255,A)', 0.35);
  glow(g, mx, my, 260, 'rgba(255,250,225,A)', 0.55);
  const md = g.createRadialGradient(mx - 40, my - 40, 10, mx, my, mr);
  md.addColorStop(0, '#fffef4'); md.addColorStop(0.8, '#f8f0cf'); md.addColorStop(1, '#eadfae');
  g.fillStyle = md; ellipse(g, mx, my, mr, mr); g.fill();
  g.fillStyle = 'rgba(200,190,150,0.22)';
  for (const [dx, dy, rr] of [[-50, -30, 34], [30, 20, 46], [-10, 70, 22], [60, -60, 18], [-70, 50, 16]]) { ellipse(g, mx + dx, my + dy, rr, rr * 0.85); g.fill(); }
}

// ---- the land: hills, pines, village, snow
function pine(g, x, y, h, dark, snow) {
  const w = h * 0.46;
  g.fillStyle = '#4a3020'; g.fillRect(x - w * 0.07, y - h * 0.12, w * 0.14, h * 0.14);
  for (let k = 0; k < 4; k++) {
    const ty = y - h * 0.1 - k * h * 0.22, tw = w * (1 - k * 0.2);
    g.fillStyle = dark;
    g.beginPath(); g.moveTo(x - tw / 2, ty); g.lineTo(x, ty - h * 0.36); g.lineTo(x + tw / 2, ty); g.closePath(); g.fill();
    // snow lying on each tier
    g.fillStyle = snow;
    g.beginPath(); g.moveTo(x - tw / 2, ty); g.quadraticCurveTo(x - tw * 0.2, ty - h * 0.06, x, ty - h * 0.36);
    g.quadraticCurveTo(x + tw * 0.05, ty - h * 0.12, x + tw * 0.25, ty - h * 0.04); g.quadraticCurveTo(x, ty + h * 0.01, x - tw / 2, ty); g.fill();
  }
}

function hills(g, r) {
  const W = XMAS_W, H = XMAS_H;
  const layer = (base, amp, c0, c1, seed) => {
    const gr = g.createLinearGradient(0, base - amp, 0, H);
    gr.addColorStop(0, c0); gr.addColorStop(1, c1);
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 32) g.lineTo(x, base - Math.sin(x / 260 + seed) * amp - Math.sin(x / 97 + seed * 2) * amp * 0.25);
    g.lineTo(W, H); g.closePath(); g.fill();
  };
  layer(735, 46, '#b8cdf0', '#e6eefc', 1);
  for (let i = 0; i < 70; i++) { const x = r() * W; pine(g, x, 730 + r() * 40, 50 + r() * 40, '#4d6f9e', '#dbe6f8'); }
  layer(820, 34, '#d6e3f8', '#f4f8ff', 4);
  for (let i = 0; i < 26; i++) { const x = 900 + r() * 1148; pine(g, x, 830 + r() * 60, 90 + r() * 70, '#2c5a4a', '#f2f7ff'); }
}

function house(g, x, y, w, h, wall, roof, r) {
  // the wall with its glowing windows and a door
  g.fillStyle = wall; g.fillRect(x, y - h, w, h);
  g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(x + w * 0.62, y - h, w * 0.38, h);
  const wins = Math.max(1, Math.floor(w / 46));
  for (let i = 0; i < wins; i++) {
    const wx = x + (i + 0.5) * (w / wins) - 11, wy = y - h * 0.62;
    glow(g, wx + 11, wy + 13, 46, 'rgba(255,190,80,A)', 0.55);
    g.fillStyle = '#ffd36a'; g.fillRect(wx, wy, 22, 26);
    g.fillStyle = '#7a4a1a'; g.fillRect(wx + 10, wy, 2.5, 26); g.fillRect(wx, wy + 12, 22, 2.5);
  }
  g.fillStyle = '#6a3a1c'; g.fillRect(x + w * 0.42, y - h * 0.36, w * 0.16, h * 0.36);
  // the roof, thick with snow hanging over the eaves
  const peak = y - h - h * 0.75;
  g.fillStyle = roof;
  g.beginPath(); g.moveTo(x - 12, y - h); g.lineTo(x + w / 2, peak); g.lineTo(x + w + 12, y - h); g.closePath(); g.fill();
  g.fillStyle = '#f6f9ff';
  g.beginPath(); g.moveTo(x - 18, y - h + 6); g.lineTo(x + w / 2, peak - 8); g.lineTo(x + w + 18, y - h + 6);
  g.quadraticCurveTo(x + w * 0.8, y - h - 10, x + w * 0.62, y - h + 2); g.quadraticCurveTo(x + w * 0.4, y - h - 14, x + w * 0.2, y - h + 4);
  g.quadraticCurveTo(x, y - h - 6, x - 18, y - h + 6); g.fill();
  // a chimney with smoke
  const cx = x + w * 0.7;
  g.fillStyle = '#8a4a3a'; g.fillRect(cx, peak + (y - h - peak) * 0.25 - 30, 18, 44);
  g.fillStyle = '#f6f9ff'; g.fillRect(cx - 3, peak + (y - h - peak) * 0.25 - 36, 24, 9);
  for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(220,230,250,${0.32 - k * 0.07})`; ellipse(g, cx + 9 + k * 14 + r() * 6, peak - 50 - k * 30, 14 + k * 7, 11 + k * 5); g.fill(); }
}

function village(g, r) {
  const y0 = 1000;
  // the church with its steeple at the back
  g.fillStyle = '#d9cbb2'; g.fillRect(120, 820, 70, 140);
  g.fillStyle = '#9a4a3a'; g.beginPath(); g.moveTo(108, 822); g.lineTo(155, 690); g.lineTo(202, 822); g.fill();
  g.fillStyle = '#f6f9ff'; g.beginPath(); g.moveTo(104, 828); g.lineTo(155, 696); g.lineTo(166, 730); g.lineTo(128, 828); g.fill();
  glow(g, 155, 860, 40, 'rgba(255,190,80,A)', 0.6);
  g.fillStyle = '#ffd36a'; g.beginPath(); g.arc(155, 862, 14, Math.PI, 0); g.fillRect(141, 862, 28, 22); g.fill();
  g.fillStyle = '#c8a050'; g.fillRect(152, 660, 6, 34); g.fillRect(143, 670, 24, 6);
  const homes = [
    [20, 990, 150, 110, '#e8d2b8', '#8a3a2e'], [210, 960, 130, 100, '#c96e4e', '#4a5a7a'], [330, 1010, 170, 120, '#efe2c8', '#6a3a2a'],
    [520, 975, 120, 92, '#a8c0d8', '#8a3a2e'], [650, 1030, 150, 110, '#e0b896', '#4a5a7a'], [-30, 1100, 190, 120, '#d8b89a', '#5a3a30'],
    [180, 1100, 170, 130, '#f0dcc0', '#8a3a2e'], [400, 1100, 160, 115, '#c9845e', '#3a4a6a'], [600, 1100, 190, 125, '#e8d8c0', '#7a3a2e'],
  ];
  for (const [x, y, w, h, wall, roof] of homes) house(g, x, y, w, h, wall, roof, r);
  // snow lying deep in front, with a few pines
  const sn = g.createLinearGradient(0, y0, 0, XMAS_H);
  sn.addColorStop(0, '#eef4ff'); sn.addColorStop(1, '#c6d6f0');
  g.fillStyle = sn;
  g.beginPath(); g.moveTo(0, XMAS_H); g.lineTo(0, 1060);
  for (let x = 0; x <= XMAS_W; x += 40) g.lineTo(x, 1062 + Math.sin(x / 140) * 10);
  g.lineTo(XMAS_W, XMAS_H); g.fill();
  for (const [x, h] of [[1560, 230], [1080, 190]]) pine(g, x, XMAS_H - 40, h, '#285a44', '#f4f8ff');
  for (const [x, h] of [[1820, 330], [1960, 400], [1700, 250], [880, 220]]) pine(g, x, XMAS_H + 10, h, '#1f4a3a', '#f4f8ff');
  g.save(); g.translate(1390, 1078); g.scale(0.68, 0.68); snowman(g, 0, 0); g.restore();
}

// a snowman with a skull face (this is a skeleton game), a scarf, a top hat and stick arms
function snowman(g, x, y) {
  g.fillStyle = 'rgba(90,120,170,0.25)'; ellipse(g, x + 20, y + 4, 110, 18); g.fill();
  const ball = (cy, r) => {
    const gr = g.createRadialGradient(x - r * 0.35, cy - r * 0.35, r * 0.1, x, cy, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#c4d4ee');
    g.fillStyle = gr; ellipse(g, x, cy, r, r * 0.94); g.fill();
  };
  ball(y - 60, 70); ball(y - 168, 52); ball(y - 250, 40);
  g.strokeStyle = '#5a3a20'; g.lineWidth = 7; g.lineCap = 'round';
  for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(x + sg * 46, y - 180); g.lineTo(x + sg * 110, y - 236); g.lineTo(x + sg * 124, y - 262); g.moveTo(x + sg * 92, y - 220); g.lineTo(x + sg * 118, y - 214); g.stroke(); }
  // the skull face: dark eye holes, a nose hole, a stitched grin
  g.fillStyle = '#1a1420';
  ellipse(g, x - 15, y - 258, 10, 12); g.fill(); ellipse(g, x + 15, y - 258, 10, 12); g.fill();
  g.beginPath(); g.moveTo(x, y - 248); g.lineTo(x - 5, y - 238); g.lineTo(x + 5, y - 238); g.fill();
  g.strokeStyle = '#1a1420'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(x - 18, y - 228); g.lineTo(x + 18, y - 228); g.stroke();
  for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * 7, y - 233); g.lineTo(x + k * 7, y - 223); g.stroke(); }
  for (const cy of [y - 180, y - 150, y - 90, y - 50]) { g.fillStyle = '#1a1420'; ellipse(g, x, cy, 7, 7); g.fill(); }
  // the scarf and the hat
  g.fillStyle = '#d8141e'; g.fillRect(x - 46, y - 222, 92, 18); g.fillRect(x + 16, y - 214, 20, 60);
  g.fillStyle = '#2ad84a'; for (let k = 0; k < 4; k++) g.fillRect(x - 40 + k * 24, y - 222, 8, 18);
  g.fillStyle = '#16131f'; g.fillRect(x - 50, y - 290, 100, 12); g.fillRect(x - 32, y - 352, 64, 64);
  g.fillStyle = '#d8141e'; g.fillRect(x - 32, y - 304, 64, 12);
}

// ---- Santa's sleigh and the reindeer
function reindeer(g, x, y, s, phase, lead) {
  g.save(); g.translate(x, y); g.rotate(-0.32); g.scale(s, s);
  const fur = g.createLinearGradient(0, -30, 0, 30);
  fur.addColorStop(0, '#a4683a'); fur.addColorStop(1, '#6a3a1c');
  const legs = (back) => {
    g.strokeStyle = back ? '#5a3018' : '#7a4624'; g.lineWidth = 9; g.lineCap = 'round';
    const sw = Math.sin(phase) * 0.3;
    // front legs reaching forward, back legs kicking back: a flying gallop
    g.beginPath(); g.moveTo(-34, 10); g.lineTo(-62, 30 + sw * 20); g.lineTo(-74, 20 + sw * 20); g.stroke();
    g.beginPath(); g.moveTo(34, 12); g.lineTo(66, 26 - sw * 20); g.lineTo(84, 34 - sw * 20); g.stroke();
    g.fillStyle = '#2a1a10';
    ellipse(g, -76, 19 + sw * 20, 6, 5); g.fill(); ellipse(g, 87, 35 - sw * 20, 6, 5); g.fill();
  };
  legs(true);
  g.fillStyle = '#f4efe6'; ellipse(g, 54, -10, 12, 8, -0.5); g.fill();     // the tail
  g.fillStyle = fur; ellipse(g, 0, 0, 52, 26); g.fill();                  // the body
  g.fillStyle = '#d8b48a'; ellipse(g, -6, 12, 34, 11); g.fill();            // the pale belly
  // the neck and head, looking forward and up
  g.fillStyle = fur;
  g.beginPath(); g.moveTo(-30, -12); g.quadraticCurveTo(-56, -40, -60, -62); g.lineTo(-40, -66); g.quadraticCurveTo(-30, -30, -10, -14); g.fill();
  ellipse(g, -58, -70, 22, 15, -0.3); g.fill();
  ellipse(g, -78, -64, 12, 9, -0.2); g.fill();                              // the muzzle
  g.fillStyle = lead ? '#ff3a2a' : '#2a1a10'; ellipse(g, -89, -66, 5.5, 5); g.fill();
  if (lead) glow(g, -89, -66, 18, 'rgba(255,80,60,A)', 0.6);
  g.fillStyle = '#1a0e08'; ellipse(g, -60, -74, 3.4, 3.4); g.fill();
  g.fillStyle = '#8a5a34'; ellipse(g, -46, -82, 9, 5, -0.8); g.fill();       // an ear
  // the antlers: branching tines
  g.strokeStyle = '#e8d2a8'; g.lineWidth = 5; g.lineCap = 'round';
  for (const [bx, sg] of [[-54, 1], [-44, 0.8]]) {
    g.beginPath(); g.moveTo(bx, -82); g.quadraticCurveTo(bx + 4 * sg, -110, bx + 22 * sg, -126); g.stroke();
    g.beginPath(); g.moveTo(bx + 2, -100); g.lineTo(bx - 14, -114); g.stroke();
    g.beginPath(); g.moveTo(bx + 10 * sg, -116); g.lineTo(bx + 4 * sg, -134); g.stroke();
    g.beginPath(); g.moveTo(bx + 16 * sg, -122); g.lineTo(bx + 30 * sg, -134); g.stroke();
  }
  // the red harness with gold bells
  g.strokeStyle = '#c8141e'; g.lineWidth = 9;
  g.beginPath(); g.moveTo(-36, -18); g.quadraticCurveTo(-30, 6, -22, 22); g.stroke();
  g.beginPath(); g.moveTo(-22, -24); g.lineTo(30, -24); g.stroke();
  g.strokeStyle = '#ffd24a'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(-36, -18); g.quadraticCurveTo(-30, 6, -22, 22); g.stroke();
  for (const [bx, by] of [[-34, -6], [-28, 10], [-6, -24], [14, -24]]) {
    const bg = g.createRadialGradient(bx - 2, by - 2, 1, bx, by, 7);
    bg.addColorStop(0, '#fff6b0'); bg.addColorStop(1, '#c8901a');
    g.fillStyle = bg; ellipse(g, bx, by + 3, 6.5, 6.5); g.fill();
  }
  legs(false);
  g.restore();
}

function sleigh(g, x, y, s, drawSkullEgg) {
  g.save(); g.translate(x, y); g.rotate(-0.2); g.scale(s, s);
  // the presents and the sack piled at the back
  g.fillStyle = '#8a5a30'; ellipse(g, 110, -70, 70, 56, 0.3); g.fill();
  g.fillStyle = '#6a4220'; ellipse(g, 70, -112, 22, 14); g.fill();
  const box = (bx, by, w, h, c, rib) => {
    g.fillStyle = c; g.fillRect(bx, by, w, h);
    g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(bx + w * 0.65, by, w * 0.35, h);
    g.fillStyle = rib; g.fillRect(bx + w / 2 - 5, by, 10, h); g.fillRect(bx, by + h / 2 - 5, w, 10);
    g.beginPath(); ellipse(g, bx + w / 2 - 12, by - 6, 12, 8, -0.4); ellipse(g, bx + w / 2 + 12, by - 6, 12, 8, 0.4); g.fill();
  };
  box(150, -110, 70, 60, '#2a9a4a', '#ffd24a');
  box(90, -150, 60, 52, '#3a6ae8', '#ffffff');
  box(170, -170, 50, 48, '#e83a8a', '#ffd24a');
  // the skull eggs riding with the presents, the big one in a Santa hat
  drawSkullEgg(g, 40, -120, 40, ['#ffe0f0', '#ff6ab0']);
  drawSkullEgg(g, 230, -100, 36, ['#e0ffe8', '#3ad86a']);
  drawSkullEgg(g, 120, -190, 56, ['#ffffff', '#c8ccd8'], { hat: true });
  // Santa on the front seat
  g.fillStyle = '#c8141e'; ellipse(g, -40, -92, 52, 58); g.fill();         // his coat
  g.fillStyle = '#ffffff'; g.fillRect(-48, -150, 14, 104);                   // the fur down the front
  g.fillStyle = '#2a1a10'; g.fillRect(-92, -74, 104, 14);                    // the belt
  g.fillStyle = '#ffd24a'; g.fillRect(-52, -76, 22, 18); g.fillStyle = '#2a1a10'; g.fillRect(-46, -71, 10, 8);
  g.fillStyle = '#f2c8a8'; ellipse(g, -52, -176, 30, 30); g.fill();         // his face
  g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(-82, -178); g.quadraticCurveTo(-90, -110, -54, -104); g.quadraticCurveTo(-22, -110, -24, -176);
  g.quadraticCurveTo(-52, -160, -82, -178); g.fill();                         // the beard
  ellipse(g, -60, -164, 16, 7, 0.2); g.fill(); ellipse(g, -42, -164, 16, 7, -0.2); g.fill(); // the moustache
  g.fillStyle = '#ef9a86'; ellipse(g, -52, -170, 7, 6); g.fill();            // the nose
  g.fillStyle = '#1a0e08'; ellipse(g, -62, -184, 3.4, 3.4); g.fill(); ellipse(g, -42, -184, 3.4, 3.4); g.fill();
  g.fillStyle = '#c8141e';
  g.beginPath(); g.moveTo(-86, -196); g.quadraticCurveTo(-60, -260, -2, -236); g.lineTo(-20, -196); g.fill(); // the hat
  g.fillStyle = '#ffffff'; g.fillRect(-90, -204, 74, 16); ellipse(g, 2, -234, 12, 12); g.fill();
  // his arm out holding the reins
  g.strokeStyle = '#c8141e'; g.lineWidth = 22; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-60, -120); g.lineTo(-110, -96); g.stroke();
  g.fillStyle = '#2a1a10'; ellipse(g, -116, -94, 12, 11); g.fill();
  // the sleigh: a deep red body curling up into a scroll at the front, gold trim and gold runners
  const body = g.createLinearGradient(0, -80, 0, 30);
  body.addColorStop(0, '#e8242e'); body.addColorStop(1, '#8a0a14');
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(-150, -40); g.bezierCurveTo(-190, -70, -170, -120, -140, -110); g.bezierCurveTo(-118, -102, -126, -78, -146, -80);
  g.bezierCurveTo(-120, -40, -40, -50, 60, -56); g.bezierCurveTo(160, -62, 240, -80, 270, -130);
  g.bezierCurveTo(300, -110, 300, -20, 250, 10); g.lineTo(-110, 14); g.bezierCurveTo(-140, 6, -150, -20, -150, -40);
  g.fill();
  g.strokeStyle = '#ffcc3a'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(-140, -30); g.bezierCurveTo(-60, -40, 120, -40, 262, -20); g.stroke();
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(-150, -40); g.bezierCurveTo(-190, -70, -170, -120, -140, -110); g.bezierCurveTo(-118, -102, -126, -78, -146, -80); g.stroke();
  for (const [sx, sy] of [[40, -14], [140, -16]]) { g.beginPath(); g.arc(sx, sy, 14, 0, Math.PI * 1.6); g.stroke(); }
  // the runners
  g.lineWidth = 9;
  g.beginPath(); g.moveTo(-220, 30); g.bezierCurveTo(-260, 26, -260, -14, -224, -6); g.lineTo(280, 46); g.stroke();
  g.lineWidth = 6;
  for (const sx of [-80, 60, 200]) { g.beginPath(); g.moveTo(sx, 12); g.lineTo(sx + 8, 34 + sx * 0.06); g.stroke(); }
  g.restore();
}

function sparkles(g, r, path) {
  // a golden trail of magic dust behind the sleigh, thinning out
  for (let i = 0; i < 900; i++) {
    const t = r();
    const [x, y] = path(t);
    const spread = 20 + t * 110;
    const px = x + (r() - 0.5) * spread, py = y + (r() - 0.5) * spread;
    const a = (1 - t) * (0.4 + r() * 0.6);
    g.fillStyle = `rgba(255,${200 + Math.floor(r() * 55)},${120 + Math.floor(r() * 100)},${a})`;
    g.beginPath(); g.arc(px, py, 1 + r() * 3.4 * (1 - t * 0.5), 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 26; i++) {
    const t = r() * 0.8; const [x, y] = path(t);
    const px = x + (r() - 0.5) * 80, py = y + (r() - 0.5) * 80, z = 8 + r() * 16;
    glow(g, px, py, z * 2, 'rgba(255,230,150,A)', 0.7);
    g.strokeStyle = 'rgba(255,250,220,0.95)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(px - z, py); g.lineTo(px + z, py); g.moveTo(px, py - z); g.lineTo(px, py + z); g.stroke();
  }
}

function snowfall(g, r) {
  for (let i = 0; i < 420; i++) {
    const x = r() * XMAS_W, y = r() * XMAS_H, sz = 1.2 + r() * 4.2;
    g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.6})`;
    g.beginPath(); g.arc(x, y, sz, 0, Math.PI * 2); g.fill();
  }
}

export function paintXmasBanner(g, drawSkullEgg) {
  const r = rand(4242);
  sky(g, r);
  hills(g, r);
  village(g, r);
  // the sleigh's flight: up from the right, over the village, toward the moon
  const SX = 1440, SY = 730;
  const trail = (t) => [SX + 330 + t * 380, SY - 60 + t * 330 - t * t * 60];
  sparkles(g, r, trail);
  // the reins from the sleigh to the lead pair
  g.strokeStyle = '#7a1a14'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(SX - 160, SY - 130); g.quadraticCurveTo(SX - 480, SY - 200, SX - 900, SY - 380); g.stroke();
  g.beginPath(); g.moveTo(SX - 150, SY - 120); g.quadraticCurveTo(SX - 460, SY - 160, SX - 860, SY - 320); g.stroke();
  // three pairs of reindeer, the far one of each pair a little smaller and darker
  const pairs = [[SX - 380, SY - 150], [SX - 640, SY - 255], [SX - 900, SY - 360]];
  pairs.forEach(([x, y], i) => {
    g.save(); g.filter = 'brightness(0.78)'; reindeer(g, x + 40, y - 46, 1.24, i * 1.4 + 1, false); g.restore();
    reindeer(g, x, y, 1.4, i * 1.4, i === pairs.length - 1);
  });
  sleigh(g, SX, SY, 1.38, drawSkullEgg);
  snowfall(g, r);
  // the title across the top, with a soft dark band behind it so it reads over the sky
  const band = g.createLinearGradient(0, 0, 0, 230);
  band.addColorStop(0, 'rgba(4,8,30,0.55)'); band.addColorStop(1, 'rgba(4,8,30,0)');
  g.fillStyle = band; g.fillRect(0, 0, XMAS_W, 230);
  drawOutlinedText(g, 'STEAL A SKELETON EGG!', XMAS_W / 2, 118, { size: 140, font: FONT_TITLE, weight: 400, fill: { gradient: [[0, '#ffffff'], [1, '#ffe6a0']] }, stroke: '#c8141e', strokeWidth: 22 });
  drawOutlinedText(g, 'MERRY CHRISTMAS!', XMAS_W / 2 + 160, 236, { size: 78, font: FONT_TITLE, weight: 400, fill: '#7dff6a', stroke: '#0d3a10', strokeWidth: 12 });
}
