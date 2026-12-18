// The big glowing ring on the wall behind every frame: a full circle that turns.
//  - a white-hot rim with a soft coloured halo round it, and a thinner rim inside it,
//  - an outer ring of bright dashes and four flares that turn one way, and an inner ring of rune
//    marks that turns the other,
//  - light streaks running round inside the rim,
//  - a portal in the middle: a soft glow growing to the rim and a swirl of light spinning in it,
//  - sparks circling round the ring.
// Everything is additive and ignores the tone mapping, so it shines in the day and lights up the night.
//
// Built in its own x/y plane, centred on the origin and facing +z; the caller stands it against the
// wall facing out. userData.update(time, night) moves it; userData.setColor(c) tints it.

import * as THREE from 'three';

const SEG = 160;
const TAU = Math.PI * 2;

// a full ring from radius r0 to r1, u running round it (0..1), v from r0 (0) to r1 (1)
function bandGeometry(r0, r1, seg = SEG) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, a = u * TAU, c = Math.cos(a), s = Math.sin(a);
    pos.push(c * r0, s * r0, 0, c * r1, s * r1, 0);
    uv.push(u, 0, u, 1);
    if (i < seg) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const texCache = {};
const cached = (key, make) => (texCache[key] ??= make());

// light dashes along u, bright at the rim (v = 1) and fading in towards the middle
const streaks = () => cached('streaks', () => canvasTex(512, 64, (g, w, h) => {
  for (let i = 0; i < 26; i++) {
    const x = (i / 26) * w + ((i * 37) % 9), len = 6 + ((i * 53) % 13);
    const grd = g.createLinearGradient(0, h, 0, 0);
    grd.addColorStop(0, 'rgba(255,255,255,0)');
    grd.addColorStop(0.55, 'rgba(255,255,255,0.35)');
    grd.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = grd;
    g.fillRect(x, h * (0.15 + ((i * 29) % 5) * 0.06), len, h);
  }
}));

// rune marks: short bars and dots in a band, with gaps, so the inner ring is seen to turn
const runes = () => cached('runes', () => canvasTex(1024, 32, (g, w, h) => {
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.fillRect(0, h * 0.1, w, 2); g.fillRect(0, h * 0.9 - 2, w, 2);
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 48; i++) {
    const x = (i / 48) * w, k = (i * 7) % 5;
    if (k === 0) { g.beginPath(); g.arc(x + 8, h / 2, 5, 0, TAU); g.fill(); }
    else if (k === 1) { g.fillRect(x + 2, h * 0.3, 14, h * 0.4); }
    else if (k === 2) { g.fillRect(x + 6, h * 0.22, 4, h * 0.56); g.fillRect(x + 1, h * 0.46, 14, 3); }
    else if (k === 3) { g.beginPath(); g.moveTo(x + 8, h * 0.2); g.lineTo(x + 15, h * 0.8); g.lineTo(x + 1, h * 0.8); g.closePath(); g.fill(); }
  }
}));

// the portal's fill: nothing in the middle, a soft glow growing to the rim (v = 1)
const fill = () => cached('fill', () => canvasTex(4, 128, (g, w, h) => {
  const grd = g.createLinearGradient(0, h, 0, 0);
  grd.addColorStop(0, 'rgba(255,255,255,0.10)');
  grd.addColorStop(0.55, 'rgba(255,255,255,0.03)');
  grd.addColorStop(0.9, 'rgba(255,255,255,0.32)');
  grd.addColorStop(1, 'rgba(255,255,255,0.8)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
}));

// a swirl of light: curved arms winding in to a bright eye
const swirl = () => cached('swirl', () => canvasTex(512, 512, (g, w) => {
  const c = w / 2;
  g.translate(c, c);
  g.lineCap = 'round';
  for (let arm = 0; arm < 5; arm++) {
    for (let i = 0; i < 90; i++) {
      const t = i / 90, a = (arm / 5) * TAU + t * 4.2, rad = 18 + t * (c - 30);
      g.strokeStyle = `rgba(255,255,255,${(1 - t) * 0.5 + 0.05})`;
      g.lineWidth = 3 + (1 - t) * 14;
      g.beginPath();
      g.arc(0, 0, rad, a, a + 0.09);
      g.stroke();
    }
  }
  const eye = g.createRadialGradient(0, 0, 0, 0, 0, c * 0.4);
  eye.addColorStop(0, 'rgba(255,255,255,0.9)');
  eye.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = eye; g.fillRect(-c, -c, w, w);
}));

const dot = () => cached('dot', () => canvasTex(64, 64, (g) => {
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,250,220,0.85)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
}));

const glowMat = (opts) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, fog: false, ...opts });
const ownMap = (tex, rx) => { const t = tex.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(rx, 1); return t; };

export function buildGlowRing(R, color = '#9ad8ff') {
  const g = new THREE.Group();
  g.name = 'glow-ring';
  const tint = new THREE.Color(color);
  const add = (parent, geo, mat, order, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = order; m.frustumCulled = false; m.position.z = z;
    parent.add(m);
    return m;
  };

  // the turning parts: the outer one turns one way, the inner one the other
  const outer = new THREE.Group(), innerSpin = new THREE.Group(), vortex = new THREE.Group();
  g.add(outer, innerSpin, vortex);

  // the white-hot rim and its coloured halo (two wider, fainter tubes)
  const core = add(g, new THREE.TorusGeometry(R, 0.36, 8, SEG), glowMat({ color: '#ffffff', opacity: 1 }), 12, 0.2);
  const halo1 = add(g, new THREE.TorusGeometry(R, 1.0, 8, SEG), glowMat({ color: tint.clone(), opacity: 0.55 }), 11, 0.2);
  const halo2 = add(g, new THREE.TorusGeometry(R, 2.3, 8, SEG), glowMat({ color: tint.clone(), opacity: 0.18 }), 10, 0.2);
  // a second, thinner rim a little inside the first
  const inner = add(g, new THREE.TorusGeometry(R * 0.86, 0.16, 6, SEG), glowMat({ color: '#ffffff', opacity: 0.65 }), 12, 0.2);

  // the outer ring of dashes, and four flares on it
  const dashMat = glowMat({ color: '#ffffff', opacity: 0.9 });
  const dashGeo = new THREE.PlaneGeometry(3.2, 0.9);
  const DASHES = 24;
  for (let i = 0; i < DASHES; i++) {
    const a = (i / DASHES) * TAU, r = R + 3;
    const d = add(outer, dashGeo, dashMat, 12, 0.3);
    d.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.3);
    d.rotation.z = a + Math.PI / 2;
    if (i % 2) d.scale.set(0.55, 0.8, 1);
  }
  const flareMat = new THREE.SpriteMaterial({ map: dot(), color: '#fff4c8', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false });
  const flares = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const sp = new THREE.Sprite(flareMat);
    sp.position.set(Math.cos(a) * R, Math.sin(a) * R, 0.6);
    sp.scale.setScalar(8);
    sp.renderOrder = 13;
    outer.add(sp); flares.push(sp);
  }

  // the inner ring of rune marks
  const runeMat = glowMat({ map: ownMap(runes(), 2), color: tint.clone(), opacity: 0.85 });
  add(innerSpin, bandGeometry(R * 0.7, R * 0.79), runeMat, 9, 0.25);

  // the streaks running round inside the rim, and a slower layer going the other way
  const sMat = glowMat({ map: ownMap(streaks(), 5), color: '#ffffff', opacity: 0.85 });
  add(g, bandGeometry(R * 0.8, R - 0.2), sMat, 9, 0.15);
  const s2 = glowMat({ map: ownMap(streaks(), 8), color: tint.clone(), opacity: 0.5 });
  add(g, bandGeometry(R * 0.9, R + 1.4), s2, 9, 0.15);

  // the portal: a glow filling the ring and a swirl spinning in it
  const fMat = glowMat({ map: fill(), color: tint.clone(), opacity: 0.55 });
  add(g, bandGeometry(0, R), fMat, 8, 0.05);
  const swMat = glowMat({ map: swirl(), color: tint.clone(), opacity: 0.45 });
  add(vortex, new THREE.PlaneGeometry(R * 1.7, R * 1.7), swMat, 8, 0.1);

  // sparks circling round the ring
  const N = 40;
  const pts = new Float32Array(N * 3);
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const pMat = new THREE.PointsMaterial({ map: dot(), size: 2.2, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
  const sparks = new THREE.Points(pGeo, pMat);
  sparks.frustumCulled = false;
  sparks.renderOrder = 13;
  g.add(sparks);
  const seeds = Array.from({ length: N }, (_, i) => ({ u: i / N, sp: 0.03 + ((i * 7) % 5) * 0.012, r: R * (0.82 + ((i * 13) % 9) * 0.03), dir: i % 3 ? 1 : -1 }));

  g.userData.update = (time, night = 0) => {
    const k = 1 + night * 0.9;                    // brighter at night
    const beat = 0.85 + Math.sin(time * 2.4) * 0.15;
    outer.rotation.z = -time * 0.35;
    innerSpin.rotation.z = time * 0.22;
    vortex.rotation.z = -time * 0.9;
    core.material.opacity = Math.min(1, 0.85 * k * beat + 0.15);
    halo1.material.opacity = 0.45 * k * beat;
    halo2.material.opacity = 0.14 * k * (1.1 - beat * 0.2);
    inner.material.opacity = 0.5 * k * (0.7 + Math.sin(time * 3.1 + 1) * 0.3);
    dashMat.opacity = Math.min(1, 0.75 * k);
    runeMat.opacity = Math.min(1, 0.6 * k * (0.85 + Math.sin(time * 1.7) * 0.15));
    sMat.map.offset.x = -time * 0.12;
    s2.map.offset.x = time * 0.05;
    sMat.opacity = 0.7 * k;
    s2.opacity = 0.35 * k;
    fMat.opacity = 0.4 + night * 0.35;
    swMat.opacity = (0.32 + night * 0.25) * (0.85 + Math.sin(time * 1.3) * 0.15);
    for (const [i, f] of flares.entries()) f.scale.setScalar((7 + night * 4) * (0.9 + Math.sin(time * 4 + i * 2) * 0.12));
    for (let i = 0; i < N; i++) {
      const s = seeds[i];
      const a = (((s.u + time * s.sp * s.dir) % 1) + 1) % 1 * TAU;
      pts[i * 3] = Math.cos(a) * s.r; pts[i * 3 + 1] = Math.sin(a) * s.r; pts[i * 3 + 2] = 0.4;
    }
    pGeo.attributes.position.needsUpdate = true;
    pMat.size = 2 + night * 1.2;
  };
  g.userData.setColor = (c) => {
    tint.set(c);
    for (const m of [halo1.material, halo2.material, s2, fMat, runeMat, swMat]) m.color.copy(tint);
  };
  g.userData.update(0, 0);
  return g;
}
