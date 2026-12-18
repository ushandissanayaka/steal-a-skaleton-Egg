// Day and night: 5 minutes of day (the last minute of it an orange evening), then 5 minutes of night,
// over and over. The clock is the real time, so every player sees the same time of day.
//
// At each change a huge see-through white wall comes down across the start of the track. Twelve
// seconds before the change every player stops where they are; two seconds later they are taken back
// to the Starting Place, and the last ten seconds count down on the wall under a moon (night is
// coming) or a sun (day is coming). Then the wall lifts away and the new time of day begins.

import * as THREE from 'three';
import { WORLD, PLAZA } from '../../shared/gameData.js';

export const DAY = 300, NIGHT = 300, CYCLE = DAY + NIGHT;
const EVENING = 60;   // the last minute of the day
const COUNT = 10;     // the countdown on the wall
const STOP = 2;       // players stand still this long before they are taken back
const BLEND = 8;      // seconds the light takes to change

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// The time of day now: { night (0..1), evening (0..1), left (seconds to the next change), toNight }
// ?tod=seconds starts the clock that far into the cycle (for checking the evening, the wall and the night)
const TOD = new URLSearchParams(globalThis.location?.search || '').get('tod');
const OFFSET = TOD == null ? 0 : Number(TOD) - ((Date.now() / 1000) % CYCLE);

// ?todfix=seconds holds the clock still there
const FIX = new URLSearchParams(globalThis.location?.search || '').get('todfix');

export function timeOfDay(now = FIX != null ? Number(FIX) : Date.now() / 1000 + OFFSET) {
  const t = ((now % CYCLE) + CYCLE) % CYCLE;
  const isDay = t < DAY;
  const left = isDay ? DAY - t : CYCLE - t;
  // the light changes over the last BLEND seconds before each change
  const night = isDay ? smooth(DAY - BLEND, DAY, t) : 1 - smooth(CYCLE - BLEND, CYCLE, t);
  const evening = isDay ? smooth(DAY - EVENING - 20, DAY - EVENING, t) * (1 - smooth(DAY - BLEND, DAY, t)) : 0;
  const id = Math.floor((now + (isDay ? NIGHT : 0)) / CYCLE) * 2 + (isDay ? 0 : 1); // which change is next
  return { t, isDay, left, night, evening, toNight: isDay, id };
}

// The wall's face: the icon of what is coming and the seconds left, on see-through white.
function drawFace(g, W, H, toNight, secs) {
  g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.fillRect(0, 0, W, H);
  if (secs == null) return;
  const cx = W / 2, cy = H * 0.36, r = H * 0.17;
  if (toNight) { // a crescent moon
    g.fillStyle = '#ffe680';
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(cx + r * 0.45, cy - r * 0.25, r * 0.85, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#3a3a8a'; g.lineWidth = 10;
    g.beginPath(); g.arc(cx, cy, r, 0.35, Math.PI * 2 - 1.2); g.stroke();
  } else { // a sun with rays
    g.fillStyle = '#ffb81a';
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      g.save(); g.translate(cx, cy); g.rotate(a);
      g.fillRect(-r * 0.12, -r * 1.55, r * 0.24, r * 0.45);
      g.restore();
    }
    g.fillStyle = '#ffd23a';
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#e8820a'; g.lineWidth = 10; g.stroke();
  }
  g.font = `900 ${Math.round(H * 0.3)}px Fredoka, Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 22;
  g.strokeStyle = '#16131f';
  g.fillStyle = '#ffffff';
  g.strokeText(String(secs), cx, H * 0.74);
  g.fillText(String(secs), cx, H * 0.74);
  g.font = `800 ${Math.round(H * 0.07)}px Fredoka, Arial, sans-serif`;
  g.lineWidth = 10;
  const label = toNight ? 'NIGHT IS COMING' : 'DAY IS COMING';
  g.strokeText(label, cx, H * 0.1);
  g.fillText(label, cx, H * 0.1);
}

export class DayNight {
  constructor(game) {
    this.game = game;
    const { scene } = game;
    this.hemi = scene.children.find((o) => o.isHemisphereLight);
    this.sun = game.sun;
    this.base = {
      hemi: this.hemi?.intensity ?? 1.9, hemiSky: this.hemi?.color.clone(), hemiGround: this.hemi?.groundColor.clone(),
      sun: this.sun.intensity, sunColor: this.sun.color.clone(), fog: scene.fog.color.clone(),
    };
    // the wall across the start of the track, as wide as the opening and higher than the walls
    const W = WORLD.openingHalf * 2, H = WORLD.trackWallHeight + 40;
    this.H = H;
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = Math.round(1024 * H / W);
    this.cv = cv;
    this.g = cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.wall.position.set(0, H / 2, WORLD.lineZ - 2);
    this.wall.renderOrder = 8;
    this.wall.visible = false;
    scene.add(this.wall);
    this.shown = undefined;
    this.block = null;
    this._c = new THREE.Color();
  }

  update(dt) {
    const game = this.game;
    const d = timeOfDay();
    this.now = d;

    // ---- the light: day, the orange evening, the dark blue night
    const n = d.night, e = d.evening;
    if (this.hemi) {
      this.hemi.intensity = this.base.hemi * (1 - 0.8 * n) * (1 - 0.15 * e);
      this.hemi.color.copy(this.base.hemiSky).lerp(this._c.set('#ffb070'), e * 0.6).lerp(this._c.set('#6a7ae0'), n);
      this.hemi.groundColor.copy(this.base.hemiGround).lerp(this._c.set('#141a3a'), n);
    }
    this.sun.intensity = this.base.sun * (1 - 0.9 * n);
    // brightness: a Boxity event
    const lit = game.knobs?.lightIntensity ?? 1;
    this.sun.intensity *= lit;
    if (this.hemi) this.hemi.intensity *= lit;
    this.sun.color.copy(this.base.sunColor).lerp(this._c.set('#ff8a3a'), e * 0.8).lerp(this._c.set('#9ab0ff'), n);
    game.scene.fog.color.copy(this.base.fog).lerp(this._c.set('#ffb88a'), e * 0.7).lerp(this._c.set('#070a1c'), n);
    game.sky.setTime(n, e);

    // ---- the wall and the countdown
    const left = d.left;
    // it comes down a moment before players stop, and lifts away just after the change (by the clock)
    const since = d.isDay ? d.t : d.t - DAY;
    this.drop = Math.max(smooth(COUNT + STOP + 2, COUNT + STOP + 0.5, left), 1 - smooth(0, 1.5, since));
    this.wall.visible = this.drop > 0.001;
    this.wall.position.y = this.H / 2 + (1 - this.drop) * (this.H + 10);
    const secs = left <= COUNT ? Math.ceil(left) : null;
    const key = `${d.toNight}|${secs}`;
    if (this.wall.visible && key !== this.shown) {
      this.shown = key;
      drawFace(this.g, this.cv.width, this.cv.height, d.toNight, secs);
      this.tex.needsUpdate = true;
    }
    // while it is down nobody can get through it
    if (this.drop > 0.5 && !this.block) {
      this.block = game.physics.addBox(-WORLD.openingHalf, WORLD.openingHalf, WORLD.lineZ - 3, WORLD.lineZ - 1);
    } else if (this.drop <= 0.5 && this.block) {
      game.physics.remove([this.block]);
      this.block = null;
    }

    // ---- players stop where they are, then go back to the Starting Place (once for every change, even
    // if a frame skips past the moment)
    const p = game.player;
    p.frozen = left <= COUNT + STOP && left > COUNT;
    if (left <= COUNT + STOP && this.stoppedFor !== d.id) { this.stoppedFor = d.id; game.hunt?.endRun?.(); }
    // the whole last ten seconds: anyone on the track (just stopped there, joined late, knocked down…)
    // is taken back to the Starting Place
    if (left <= COUNT && p.body.pos.z < WORLD.lineZ + 2) {
      if (this.sentFor !== d.id) { this.sentFor = d.id; game.hunt?.endRun?.(); }
      p.deadT = 0;
      p.body.pos.set(PLAZA.spawn.x + (Math.random() - 0.5) * 16, 8, PLAZA.spawn.z + (Math.random() - 0.5) * 16);
      p.body.vel.set(0, 0, 0);
      game.cameraCtl.yaw = 0;
      game.hunt?.toast?.(d.toNight ? '🌙 Night is coming! Back to the Starting Place' : '☀️ Day is coming! Back to the Starting Place', '#ffe14a');
    }
    // the countdown to the next change, always in the bottom right corner (once a second)
    const whole = Math.ceil(left);
    if (whole !== this.leftShown) { this.leftShown = whole; game.ui.set({ dayLeft: { secs: whole, toNight: d.toNight, evening: d.evening > 0.3 } }); }
    const ui = `${secs}|${d.toNight}|${!!p.frozen}`;
    if (ui !== this.uiKey) { this.uiKey = ui; game.ui.set({ dayClock: { secs, toNight: d.toNight, stop: !!p.frozen } }); }
  }
}
