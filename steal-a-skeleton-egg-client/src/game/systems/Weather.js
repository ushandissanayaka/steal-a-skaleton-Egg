// Weather round the camera. Snow is the game's own weather, all the time, day and night (a Christmas
// world), in two layers: big six-armed snowflakes (❄) and small soft flakes. They do not fall: they
// hang in the air up to the walls' tops and twinkle there (see TWINKLE). Boxity events (the 'weather' knob) can change
// it to rain, leaves, confetti, petals or embers for a while (those still fall); when the event ends,
// the snow comes back.
// Each layer is one Points cloud that wraps round the camera (one draw call), and there are fewer
// flakes on the lower graphics tiers, so it never makes the game lag.

import * as THREE from 'three';
import { WORLD } from '../../shared/gameData.js';

// The snow does not fall: its flakes hang in the air from just over the players' heads up to the
// walls' tops, each one fading in where it is, staying a moment, fading out, then coming back
// somewhere else (twinkle). The camera looks down on the player, so a band only at the walls' tops
// was above the top of the screen: the field reaches down into view, and lies mostly ahead of the
// camera (ahead), where it is seen.
const TWINKLE = { y0: 30, y1: (WORLD.trackWallHeight || 72) + 22, box: 320, ahead: 130 };
const KINDS = {
  // Christmas, all the time, day and night: snowflakes falling slowly (not too many), and yellow and
  // white stars high over the track, each one fading on and off
  xmas: [
    { colors: ['#ffffff', '#f2f8ff'], size: 3.4, fall: 5.5, sway: 2.2, count: 130, tex: 'flake' },
    { colors: ['#ffe14a', '#ffffff', '#ffd23a', '#fff6c8'], size: 5.5, sway: 0.3, count: 70, tex: 'star', twinkle: true },
  ],
  snow: [
    { colors: ['#ffffff', '#eef6ff'], size: 6, sway: 0.6, count: 340, tex: 'flake', twinkle: true },    // the big ❄ snowflakes
    { colors: ['#ffffff', '#e8f4ff'], size: 2.4, sway: 0.4, count: 800, twinkle: true },               // the small soft flakes
    { colors: ['#ffffff', '#e6f8ff'], size: 7, sway: 0.5, count: 200, tex: 'ice', twinkle: true },     // little cubes of ice
  ],
  rain: [{ colors: ['#a8c8ff', '#d8e8ff'], size: 0.7, fall: 90, sway: 0, count: 1800, tex: 'streak' }],
  leaves: [{ colors: ['#ff8a1a', '#e8501a', '#ffc21a', '#a85a1a'], size: 1.6, fall: 7, sway: 5, count: 500 }],
  confetti: [{ colors: ['#ff3a5a', '#ffe14a', '#3ae8ff', '#7dff3a', '#b06aff'], size: 1.2, fall: 10, sway: 4, count: 900 }],
  petals: [{ colors: ['#ffb0d8', '#ff8ac8', '#ffe0f0'], size: 1.3, fall: 6, sway: 4, count: 600 }],
  embers: [{ colors: ['#ff8a1a', '#ffd23a', '#ff3a1a'], size: 0.9, fall: -6, sway: 2, count: 600, glow: true }],
};
export const DEFAULT_WEATHER = 'xmas'; // Christmas: gentle snow and twinkling stars (an event can bring other weather for a while)
const BOX = 120, HIGH = 70;
const _fwd = new THREE.Vector3();
// how many of the flakes each graphics tier draws (Lite, Low, Medium, High, Ultra)
const DENSITY = [0.35, 0.55, 0.8, 1, 1];

function texture(kind) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (kind === 'ice') {
    // a little cube of ice seen from a corner: three faces in pale blues, white edges and a shine,
    // in a soft cold glow (so it still reads at night)
    c.width = c.height = 128;
    const glow = g.createRadialGradient(64, 64, 0, 64, 64, 62);
    glow.addColorStop(0, 'rgba(200,240,255,0.55)'); glow.addColorStop(1, 'rgba(200,240,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 128, 128);
    const R = 34, cx = 64, cy = 66, h = R * 0.5;
    const top = [[cx, cy - R], [cx + R * 0.87, cy - h], [cx, cy], [cx - R * 0.87, cy - h]];
    const left = [[cx - R * 0.87, cy - h], [cx, cy], [cx, cy + R], [cx - R * 0.87, cy + h]];
    const right = [[cx, cy], [cx + R * 0.87, cy - h], [cx + R * 0.87, cy + h], [cx, cy + R]];
    const face = (pts, fill) => {
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
      g.fillStyle = fill; g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
    };
    face(top, 'rgba(225,248,255,0.95)');
    face(left, 'rgba(140,212,245,0.92)');
    face(right, 'rgba(100,184,232,0.92)');
    g.fillStyle = 'rgba(255,255,255,0.9)';                         // the shine on its top and side
    g.beginPath(); g.ellipse(cx - 6, cy - R * 0.55, 9, 4, -0.5, 0, Math.PI * 2); g.fill();
    g.fillRect(cx - R * 0.7, cy - h + 8, 4, 14);
  } else if (kind === 'star') {
    // a five-pointed star in a soft glow (white: the colour comes from each star's own), with a thin
    // golden edge so it still reads against a bright day sky
    const glow = g.createRadialGradient(32, 32, 0, 32, 32, 31);
    glow.addColorStop(0, 'rgba(255,255,255,0.6)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 64, 64);
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 9 : 22;
      const x = 32 + Math.cos(a) * r, y = 33 + Math.sin(a) * r;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(214,150,30,0.95)'; g.stroke();
    g.fillStyle = '#ffffff'; g.fill();
  } else if (kind === 'streak') {
    const grd = g.createLinearGradient(32, 0, 32, 64);
    grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(1, 'rgba(255,255,255,0.9)');
    g.fillStyle = grd; g.fillRect(28, 0, 8, 64);
  } else if (kind === 'flake') {
    // a six-armed snowflake: a soft glow, then arms with little branches, white with a pale blue edge
    const glow = g.createRadialGradient(32, 32, 0, 32, 32, 30);
    glow.addColorStop(0, 'rgba(255,255,255,0.55)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 64, 64);
    g.translate(32, 32);
    g.lineCap = 'round';
    for (const [w, col] of [[6, 'rgba(150,200,255,0.9)'], [3.2, '#ffffff']]) {
      g.strokeStyle = col; g.lineWidth = w;
      for (let i = 0; i < 6; i++) {
        g.save(); g.rotate((i * Math.PI) / 3);
        g.beginPath();
        g.moveTo(0, 0); g.lineTo(0, -26);                                         // the arm
        g.moveTo(0, -11); g.lineTo(-7, -18); g.moveTo(0, -11); g.lineTo(7, -18);   // its branches
        g.moveTo(0, -19); g.lineTo(-5, -24); g.moveTo(0, -19); g.lineTo(5, -24);
        g.stroke();
        g.restore();
      }
    }
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(0, 0, 3.5, 0, Math.PI * 2); g.fill();
  } else {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.5, 'rgba(255,255,255,0.8)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Weather {
  constructor(scene, quality = null) {
    this.scene = scene;
    this.quality = quality;
    this.kind = 'none';
    this.layers = [];
    this.time = 0;
    quality?.onChange?.(() => { const k = this.kind; this.kind = ''; this.set(k); }); // a new tier: more or fewer flakes
  }

  // the weather to show: an event's, or clear skies when there is no event weather
  set(kind) {
    if (!kind || kind === 'none') kind = DEFAULT_WEATHER;
    if (kind === this.kind) return;
    this.kind = kind;
    for (const l of this.layers) {
      this.scene.remove(l.points);
      l.points.geometry.dispose();
      l.points.material.map?.dispose();
      l.points.material.dispose();
    }
    this.layers = [];
    const density = DENSITY[this.quality?.tier ?? 3] ?? 1;
    for (const k of KINDS[kind] || []) {
      const count = Math.max(40, Math.round(k.count * density));
      const tw = !!k.twinkle, CS = tw ? 4 : 3;               // twinkling flakes carry their own alpha
      const pos = new Float32Array(count * 3), col = new Float32Array(count * CS), seeds = new Float32Array(count);
      // twinkle: each flake's cycle length (s) and where in it it starts
      const life = tw ? new Float32Array(count) : null, age = tw ? new Float32Array(count) : null;
      const c = new THREE.Color();
      for (let i = 0; i < count; i++) {
        if (tw) {
          pos[i * 3] = (Math.random() - 0.5) * TWINKLE.box;
          pos[i * 3 + 1] = TWINKLE.y0 + Math.random() * (TWINKLE.y1 - TWINKLE.y0);
          pos[i * 3 + 2] = (Math.random() - 0.5) * TWINKLE.box;
          life[i] = 2.2 + Math.random() * 2.8;
          age[i] = Math.random() * life[i];
        } else {
          pos[i * 3] = (Math.random() - 0.5) * BOX;
          pos[i * 3 + 1] = Math.random() * HIGH;
          pos[i * 3 + 2] = (Math.random() - 0.5) * BOX;
        }
        c.set(k.colors[i % k.colors.length]);
        col.set(tw ? [c.r, c.g, c.b, 0] : [c.r, c.g, c.b], i * CS);
        seeds[i] = Math.random() * 100;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, CS));
      const mat = new THREE.PointsMaterial({
        size: k.size, map: texture(k.tex), vertexColors: true, transparent: true, depthWrite: false, fog: false,
        ...(k.glow ? { blending: THREE.AdditiveBlending, toneMapped: false } : {}),
      });
      // a flake that drifts right past the camera must not blow up over the screen: cap a point's
      // size to a small share of the screen's height (scale = half of it, in pixels)
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_SIZEATTENUATION\n  gl_PointSize = min(gl_PointSize, scale * 0.09);\n#endif');
      };
      mat.customProgramCacheKey = () => 'wx-capped';
      const points = new THREE.Points(geo, mat);
      points.frustumCulled = false;
      points.renderOrder = 2;
      this.scene.add(points);
      this.layers.push({ points, seeds, cfg: k, life, age });
    }
  }

  // the clouds stay centred on the camera; each flake falls and sways, and wraps round the box
  update(dt, camera, night = 0) {
    if (!this.layers.length) return;
    this.time += dt;
    const cx = camera.position.x, cy = Math.max(0, camera.position.y - 20), cz = camera.position.z;
    for (const { points, seeds, cfg: k, life, age } of this.layers) {
      const p = points.geometry.attributes.position.array, n = seeds.length;
      if (k.twinkle) {
        // at night (night: 0 day .. 1 night) they show a little bigger, glowing against the dark sky
        points.material.size = k.size * (1 + 0.3 * night);
        // no falling: each flake fades in, stays, fades out, then shows again somewhere else in the
        // band at the walls' tops round the camera
        const col = points.geometry.attributes.color.array, B = TWINKLE.box;
        // the field's centre: out ahead of the camera, the way it looks
        camera.getWorldDirection(_fwd);
        const fl = Math.hypot(_fwd.x, _fwd.z) || 1;
        const tx = cx + (_fwd.x / fl) * TWINKLE.ahead, tz = cz + (_fwd.z / fl) * TWINKLE.ahead;
        for (let i = 0; i < n; i++) {
          const j = i * 3, s = seeds[i];
          age[i] += dt;
          if (age[i] >= life[i]) {
            age[i] -= life[i];
            p[j] = tx + (Math.random() - 0.5) * B;
            p[j + 1] = TWINKLE.y0 + Math.random() * (TWINKLE.y1 - TWINKLE.y0);
            p[j + 2] = tz + (Math.random() - 0.5) * B;
          }
          // a slow gentle drift where it hangs
          p[j] += Math.sin(this.time * 0.8 + s) * k.sway * dt;
          p[j + 2] += Math.cos(this.time * 0.7 + s) * k.sway * dt;
          // keep the field round that centre as the camera moves and turns
          if (p[j] < tx - B / 2) p[j] += B; else if (p[j] > tx + B / 2) p[j] -= B;
          if (p[j + 2] < tz - B / 2) p[j + 2] += B; else if (p[j + 2] > tz + B / 2) p[j + 2] -= B;
          // fade: in over the first quarter, out over the last quarter
          const f = age[i] / life[i];
          col[i * 4 + 3] = f < 0.25 ? f / 0.25 : f > 0.75 ? (1 - f) / 0.25 : 1;
        }
        points.geometry.attributes.position.needsUpdate = true;
        points.geometry.attributes.color.needsUpdate = true;
        continue;
      }
      for (let i = 0; i < n; i++) {
        const j = i * 3, s = seeds[i];
        p[j] += Math.sin(this.time * 1.3 + s) * k.sway * dt;
        p[j + 1] -= k.fall * (0.7 + (s % 1) * 0.6) * dt;
        p[j + 2] += Math.cos(this.time * 1.1 + s) * k.sway * dt * 0.6;
        // wrap round the box centred on the camera
        if (p[j + 1] < cy) p[j + 1] += HIGH; else if (p[j + 1] > cy + HIGH) p[j + 1] -= HIGH;
        if (p[j] < cx - BOX / 2) p[j] += BOX; else if (p[j] > cx + BOX / 2) p[j] -= BOX;
        if (p[j + 2] < cz - BOX / 2) p[j + 2] += BOX; else if (p[j + 2] > cz + BOX / 2) p[j + 2] -= BOX;
      }
      points.geometry.attributes.position.needsUpdate = true;
    }
  }
}
