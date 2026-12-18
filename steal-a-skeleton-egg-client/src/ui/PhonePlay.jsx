// "Play on Phone": while you run on your treadmill a big button shows in the middle; it opens the big
// phone from the front of the treadmill, with its three games (Flappy Bone, Skull Run, Bone Breaker).
// You keep running while you play, and every point you score is extra Speed (BoxHunt.phoneScore).
// Leave the treadmill and the phone closes by itself.

import { useEffect, useRef, useState } from 'react';
import { drawPhoneHome } from '../game/entities/Treadmill.js';
import './phone.css';

const W = 300, H = 560;
const SHARP = 2; // the phone's screen is drawn at twice its size, so it stays sharp when the phone is big
const GAMES = [
  { id: 'flappy', name: 'Flappy Bone', help: 'Tap to flap · fly through the gaps' },
  { id: 'run', name: 'Skull Run', help: 'Tap to jump · leap over the tombstones' },
  { id: 'breaker', name: 'Bone Breaker', help: 'Drag to move · tap to launch' },
];
const best = {};

function skull(g, x, y, r, col = '#f4f0ff') {
  g.fillStyle = col;
  g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.fill();
  g.fillRect(x - r, y - 0.5, r * 2, r * 0.7);
  g.fillRect(x - r * 0.65, y + r * 0.6, r * 1.3, r * 0.45);
  g.fillStyle = '#1a1030';
  g.fillRect(x - r * 0.65, y - r * 0.2, r * 0.5, r * 0.5);
  g.fillRect(x + r * 0.15, y - r * 0.2, r * 0.5, r * 0.5);
}
function night(g) {
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1e0e44'); sky.addColorStop(1, '#5a24a8');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.6)';
  for (let i = 0; i < 30; i++) g.fillRect((i * 97) % W, (i * 53) % (H * 0.6), 2, 2);
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(230, 80, 30, 0, Math.PI * 2); g.fill();
}
function text(g, t, x, y, size = 22, col = '#fff') {
  g.font = `800 ${size}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.strokeText(t, x, y);
  g.fillStyle = col; g.fillText(t, x, y);
}

// Each game: make(score) returns { step(dt), draw(g), tap(), move(x), over }.
const MAKE = {
  flappy(score) {
    const s = { y: H / 2, v: 0, pipes: [], t: 0, pts: 0, over: false, started: false };
    s.tap = () => { s.started = true; s.v = -330; };
    s.step = (dt) => {
      if (!s.started || s.over) return;
      s.t += dt; s.v += 900 * dt; s.y += s.v * dt;
      if (s.t > 1.5) { s.t = 0; s.pipes.push({ x: W + 30, gap: 130 + Math.random() * (H - 300), done: false }); }
      for (const p of s.pipes) {
        p.x -= 130 * dt;
        if (!p.done && p.x < 70) { p.done = true; s.pts++; score(1); }
        if (Math.abs(p.x - 80) < 34 && Math.abs(s.y - p.gap) > 62) s.over = true;
      }
      s.pipes = s.pipes.filter((p) => p.x > -60);
      if (s.y > H - 40 || s.y < 0) s.over = true;
    };
    s.draw = (g) => {
      night(g);
      for (const p of s.pipes) {           // bone columns
        g.fillStyle = '#efe8f8';
        g.fillRect(p.x - 18, 0, 36, p.gap - 70); g.fillRect(p.x - 18, p.gap + 70, 36, H);
        g.fillStyle = '#d4c8ee';
        g.fillRect(p.x - 24, p.gap - 88, 48, 18); g.fillRect(p.x - 24, p.gap + 70, 48, 18);
      }
      g.fillStyle = '#2a1650'; g.fillRect(0, H - 40, W, 40);
      g.fillStyle = '#7a4ad8';               // wings
      g.beginPath(); g.moveTo(70, s.y); g.lineTo(50, s.y - 14 + (s.v < 0 ? -6 : 6)); g.lineTo(62, s.y + 6); g.fill();
      g.beginPath(); g.moveTo(90, s.y); g.lineTo(110, s.y - 14 + (s.v < 0 ? -6 : 6)); g.lineTo(98, s.y + 6); g.fill();
      skull(g, 80, s.y, 14);
      text(g, String(s.pts), W / 2, 60, 40);
    };
    return s;
  },

  run(score) {
    const G = H - 90;
    const s = { y: G, v: 0, obs: [], t: 1, pts: 0, over: false, started: false, sp: 190, dist: 0 };
    s.tap = () => { s.started = true; if (s.y >= G) s.v = -520; };
    s.step = (dt) => {
      if (!s.started || s.over) return;
      s.v += 1400 * dt; s.y = Math.min(G, s.y + s.v * dt);
      s.sp += dt * 6; s.dist += s.sp * dt;
      s.t -= dt;
      if (s.t <= 0) { s.t = 0.9 + Math.random() * 1.1; s.obs.push({ x: W + 20, h: 30 + Math.random() * 26, done: false }); }
      for (const o of s.obs) {
        o.x -= s.sp * dt;
        if (!o.done && o.x < 50) { o.done = true; s.pts++; score(1); }
        if (Math.abs(o.x - 70) < 26 && s.y > G - o.h + 4) s.over = true;
      }
      s.obs = s.obs.filter((o) => o.x > -40);
    };
    s.draw = (g) => {
      night(g);
      g.fillStyle = '#2a1650'; g.fillRect(0, G + 18, W, H);
      g.fillStyle = '#4a3a6a';
      for (let x = -(s.dist % 80); x < W; x += 80) g.fillRect(x, G + 18, 40, 4);
      for (const o of s.obs) {
        g.fillStyle = '#8a7aaa'; g.beginPath(); g.roundRect(o.x - 15, G + 18 - o.h, 30, o.h, [12, 12, 0, 0]); g.fill();
        g.fillStyle = '#5a4a7a'; g.fillRect(o.x - 2, G + 26 - o.h, 4, 14); g.fillRect(o.x - 7, G + 30 - o.h, 14, 4);
      }
      skull(g, 70, s.y, 18);
      const leg = s.y >= G ? Math.sin(s.dist / 12) * 6 : 0;
      g.fillStyle = '#f4f0ff'; g.fillRect(64 + leg, s.y + 12, 4, 8); g.fillRect(72 - leg, s.y + 12, 4, 8);
      text(g, String(s.pts), W / 2, 60, 40);
    };
    return s;
  },

  breaker(score) {
    const cols = ['#ff8a2a', '#ff8a2a', '#a05aff', '#a05aff', '#5ad84a', '#5ad84a'];
    const bricks = [];
    const fill = () => { for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) bricks.push({ x: 12 + c * 40, y: 90 + r * 22, col: cols[r], alive: true }); };
    fill();
    const s = { px: W / 2, bx: W / 2, by: H - 90, vx: 0, vy: 0, stuck: true, pts: 0, over: false, started: true, lives: 3 };
    s.tap = () => { if (s.stuck) { s.stuck = false; s.vx = (Math.random() - 0.5) * 240; s.vy = -330; } };
    s.move = (x) => { s.px = Math.max(40, Math.min(W - 40, x)); };
    s.step = (dt) => {
      if (s.over) return;
      if (s.stuck) { s.bx = s.px; s.by = H - 90; return; }
      s.bx += s.vx * dt; s.by += s.vy * dt;
      if (s.bx < 8 || s.bx > W - 8) { s.vx *= -1; s.bx = Math.max(8, Math.min(W - 8, s.bx)); }
      if (s.by < 40) { s.vy = Math.abs(s.vy); }
      if (s.vy > 0 && s.by > H - 86 && s.by < H - 66 && Math.abs(s.bx - s.px) < 46) {
        s.vy = -Math.abs(s.vy) * 1.02; s.vx = (s.bx - s.px) * 7;
      }
      if (s.by > H) { s.lives--; s.stuck = true; if (s.lives <= 0) s.over = true; }
      for (const b of bricks) {
        if (!b.alive) continue;
        if (s.bx > b.x - 6 && s.bx < b.x + 42 && s.by > b.y - 6 && s.by < b.y + 24) {
          b.alive = false; s.vy *= -1; s.pts++; score(1); break;
        }
      }
      if (!bricks.some((b) => b.alive)) { bricks.length = 0; fill(); s.stuck = true; }
    };
    s.draw = (g) => {
      g.fillStyle = '#1a1230'; g.fillRect(0, 0, W, H);
      for (const b of bricks) if (b.alive) {
        g.fillStyle = b.col; g.beginPath(); g.roundRect(b.x, b.y, 36, 18, 4); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(b.x + 3, b.y + 3, 30, 4);
      }
      // the bone paddle
      g.fillStyle = '#f4f0ff';
      g.fillRect(s.px - 34, H - 80, 68, 10);
      for (const d of [-1, 1]) { g.beginPath(); g.arc(s.px + d * 36, H - 80, 7, 0, Math.PI * 2); g.arc(s.px + d * 36, H - 70, 7, 0, Math.PI * 2); g.fill(); }
      skull(g, s.bx, s.by, 8);
      text(g, `Score ${s.pts}`, W / 2, 40, 24);
      for (let i = 0; i < s.lives; i++) skull(g, W - 22 - i * 22, 40, 7, '#ff8a2a');
    };
    return s;
  },
};

function Game({ id, onScore, onBack }) {
  const ref = useRef(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    const cv = ref.current, g = cv.getContext('2d');
    g.setTransform(SHARP, 0, 0, SHARP, 0, 0);
    const st = MAKE[id]((n) => onScore(n));
    let raf, last = performance.now(), overShown = false, started = false;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      st.step(dt);
      st.draw(g);
      if (!st.started || (id === 'breaker' && st.stuck && !started)) {
        text(g, GAMES.find((x) => x.id === id).name, W / 2, H / 2 - 30, 30, '#ffe04a');
        text(g, GAMES.find((x) => x.id === id).help, W / 2, H / 2 + 10, 15);
      }
      if (st.over) {
        best[id] = Math.max(best[id] || 0, st.pts);
        g.fillStyle = 'rgba(10,0,30,0.6)'; g.fillRect(0, 0, W, H);
        text(g, 'Game Over', W / 2, H / 2 - 50, 34, '#ff5a7a');
        text(g, `Score ${st.pts}`, W / 2, H / 2, 24);
        text(g, `Best ${best[id]}`, W / 2, H / 2 + 32, 20, '#ffe04a');
        text(g, 'tap to play again', W / 2, H / 2 + 74, 16);
        overShown = true;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const pos = (e) => { const r = cv.getBoundingClientRect(); return ((e.touches?.[0] || e).clientX - r.left) * (W / r.width); };
    const down = (e) => { e.preventDefault(); if (overShown) { setRound((n) => n + 1); return; } started = true; st.move?.(pos(e)); st.tap(); };
    const move = (e) => { if (st.move) st.move(pos(e)); };
    const key = (e) => { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); down(e); } };
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    window.addEventListener('keydown', key, true);
    return () => { cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); window.removeEventListener('keydown', key, true); };
  }, [id, round]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="phone-game">
      <canvas ref={ref} width={W * SHARP} height={H * SHARP} />
      <button type="button" className="phone-back" onClick={onBack}>‹ Apps</button>
    </div>
  );
}

function Home({ onOpen }) {
  const ref = useRef(null);
  useEffect(() => { const g = ref.current.getContext('2d'); g.setTransform(SHARP, 0, 0, SHARP, 0, 0); drawPhoneHome(g, W, H); }, []);
  // the icons sit where drawPhoneHome draws them (in units of W/100)
  const spots = [[27, 34, 'flappy'], [73, 34, 'run'], [27, 72, 'breaker']];
  return (
    <div className="phone-game">
      <canvas ref={ref} width={W * SHARP} height={H * SHARP} />
      {spots.map(([x, y, id]) => (
        <button type="button" key={id} className="phone-icon" title={GAMES.find((x2) => x2.id === id).name}
          style={{ left: `${x - 13}%`, top: `${((y - 13) * W / 100 / H) * 100}%`, width: '26%', height: `${(26 * W / 100 / H) * 100}%` }}
          onClick={() => onOpen(id)} />
      ))}
    </div>
  );
}

export function PhonePlay({ ui, act }) {
  const [open, setOpen] = useState(false);
  const [app, setApp] = useState(null);
  const on = !!ui.onTread;
  useEffect(() => { if (!on) { setOpen(false); setApp(null); } }, [on]);
  // while the phone is open the touch controls (joystick, E, Jump) step aside: the phone needs the room
  // and you keep running on the treadmill anyway (stepping off closes the phone)
  useEffect(() => {
    document.documentElement.classList.toggle('phone-open', open);
    return () => document.documentElement.classList.remove('phone-open');
  }, [open]);
  if (!on && !open) return null;
  const toggle = () => { setOpen(!open); setApp(null); };
  // closed: a big glowing button in the middle of the screen. Open: the phone as big as the screen
  // allows, and the Exit button under it (beside it on a phone held sideways).
  if (!open) {
    return (
      <button type="button" className="phone-btn" onClick={toggle}>
        <span className="phone-btn-icon">☠</span>Play on Phone
      </button>
    );
  }
  return (
    <div className="phone-wrap">
      <div className="phone-body">
        <div className="phone-notch" />
        <div className="phone-screen">
          {app ? <Game id={app} onScore={(n) => act('phoneScore', n)} onBack={() => setApp(null)} /> : <Home onOpen={setApp} />}
        </div>
        {ui.phonePop && <div className="phone-pop" key={ui.phonePop.at}>+{ui.phonePop.amount} Speed</div>}
      </div>
      <button type="button" className="phone-btn exit" onClick={toggle}>
        <span className="phone-btn-icon">✕</span>Exit Phone
      </button>
    </div>
  );
}
