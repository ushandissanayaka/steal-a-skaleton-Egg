// Shared helpers for building the world.

import * as THREE from 'three';

// A small seeded random generator, so the world is laid out the same on every machine.
export function rng(seed = 1) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export const shade = (hex, k) => {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
};

export const mix = (a, b, t) => {
  const c = new THREE.Color(a).lerp(new THREE.Color(b), t);
  return `#${c.getHexString()}`;
};


// A soft round glow ring lying on the ground (shops, the merger, the free reward).
export function glowRing(radius, color, { width = 0.9, opacity = 0.85 } = {}) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius - width, radius, 48),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);
  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(radius - width, 48),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.14, depthWrite: false }),
  );
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.05;
  group.add(inner);
  return group;
}

// A shining two-colour glow on the ground round a shop or machine: a soft wash of the inner colour
// fading out from the middle, a bright band of the inner colour, then a wider band of the outer
// colour with a white sparkle line between them, all glowing (additive) and gently pulsing.
// Call updateShineRings(time) every frame to animate them.
const shineRings = [];
const shineTextures = new Map();

function shineTexture(outer, inner) {
  const key = outer + inner;
  if (shineTextures.has(key)) return shineTextures.get(key);
  const N = 256, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  const col = (hex, a) => { const k = new THREE.Color(hex); return `rgba(${Math.round(k.r * 255)},${Math.round(k.g * 255)},${Math.round(k.b * 255)},${a})`; };
  grd.addColorStop(0, col(inner, 0.25));
  grd.addColorStop(0.5, col(inner, 0.45));
  grd.addColorStop(0.66, col(inner, 1));
  grd.addColorStop(0.76, 'rgba(255,255,255,1)');
  grd.addColorStop(0.8, col(outer, 1));
  grd.addColorStop(0.9, col(outer, 0.9));
  grd.addColorStop(1, col(outer, 0));
  g.fillStyle = grd;
  g.fillRect(0, 0, N, N);
  // little sparkles round the band
  g.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, r = N * 0.39;
    g.fillRect(N / 2 + Math.cos(a) * r - 2, N / 2 + Math.sin(a) * r - 2, 4, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  shineTextures.set(key, tex);
  return tex;
}


let sparkTex = null;
function sparkTexture() {
  if (sparkTex) return sparkTex;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.6)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 32, 32);
  sparkTex = new THREE.CanvasTexture(c);
  return sparkTex;
}

// The glow, plus a soft column of light rising out of it (fading upwards, in both colours) and
// sparkles drifting up inside the column. Returns a group standing on the ground.
// An aurora light column: curtains of light that ripple and flow sideways round it, waver up its
// height and shift between its two colours, brightest at the bottom and fading to nothing at the top.
function auroraMaterial(colA, colB, opacity, phase) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: opacity }, uPhase: { value: phase }, uA: { value: new THREE.Color(colA) }, uB: { value: new THREE.Color(colB) } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime; uniform float uPhase; varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float a = uv.x * 6.2832;
        // the curtain sways in and out, more the higher it goes
        p.xz *= 1.0 + 0.07 * uv.y * sin(a * 3.0 + uTime * 1.6 + uPhase + uv.y * 4.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime; uniform float uOpacity; uniform float uPhase; uniform vec3 uA; uniform vec3 uB; varying vec2 vUv;
      void main() {
        float u = vUv.x * 6.2832, v = vUv.y;
        float w = sin(v * 3.0 - uTime * 1.2 + uPhase) * 0.9;          // the folds waver up the column
        float f1 = sin(u * 5.0 + uTime * 0.9 + w);
        float f2 = sin(u * 9.0 - uTime * 1.4 + w * 1.6 + uPhase);
        float f3 = sin(u * 3.0 + uTime * 0.5 - v * 2.0);
        float curtain = 0.35 + 0.65 * pow(0.5 + 0.5 * (f1 * 0.5 + f2 * 0.3 + f3 * 0.2), 1.6);
        float rays = 0.75 + 0.25 * sin(u * 22.0 + uTime * 2.0 + v * 6.0); // fine streaks running up it
        float fade = pow(1.0 - v, 1.4) * smoothstep(0.0, 0.06, v);
        float mixK = 0.5 + 0.5 * sin(u * 2.0 + v * 2.5 + uTime * 0.7 + uPhase);
        vec3 col = mix(uA, uB, mixK) * (1.0 + 0.35 * curtain);
        gl_FragColor = vec4(col, uOpacity * fade * curtain * rays);
      }`,
  });
}

export function shineRing(radius, outer, inner, { beam = true, beamHeight = radius * 1.6, beamOpacity = 1, additive = true } = {}) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map: shineTexture(outer, inner), transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.07;
  disc.renderOrder = 2;
  group.add(disc);
  const entry = { disc, beams: [], sparks: null, phase: shineRings.length * 0.9, radius, beamHeight };
  if (beam) {
    // two nested columns of aurora light: the outer wide and faint, the inner narrower and brighter
    [[outer, inner, radius * 0.92, 0.55], [inner, outer, radius * 0.7, 0.8]].forEach(([colA, colB, r, o], li) => {
      const m = auroraMaterial(colA, colB, o, li * 1.7 + shineRings.length);
      if (!additive) m.blending = THREE.NormalBlending; // (a grey column: added light could only ever brighten)
      const col = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r, beamHeight, 48, 12, true), m);
      col.position.y = beamHeight / 2 + 0.05;
      col.renderOrder = 3;
      group.add(col);
      entry.beams.push({ mesh: col, base: o * beamOpacity });
    });
    // magic dust spiralling up round and through the light, in its colours and white and gold
    const n = Math.round(24 + radius * 3);
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const palette = [new THREE.Color(inner), new THREE.Color(outer), new THREE.Color('#ffffff'), new THREE.Color('#ffe680'), new THREE.Color('#ff9ad8')];
    const seeds = [];
    for (let i = 0; i < n; i++) {
      seeds.push({ a: Math.random() * Math.PI * 2, d: (0.25 + Math.random() * 0.85) * radius, t: Math.random(), speed: 0.1 + Math.random() * 0.16, spin: (0.5 + Math.random()) * (Math.random() < 0.5 ? -1 : 1), c: palette[i % palette.length] });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
      map: sparkTexture(), vertexColors: true, size: Math.max(0.9, radius * 0.12), transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    pts.renderOrder = 4;
    pts.frustumCulled = false;
    group.add(pts);
    entry.sparks = { pts, seeds };
  }
  shineRings.push(entry);
  // recolour it (the dumbbell's ring takes each upgrade's colours): the disc, both columns of light
  // and the sparkles rising through them
  group.userData.setColors = (o, i) => {
    mat.map = shineTexture(o, i);
    mat.needsUpdate = true;
    entry.beams.forEach((b, li) => {
      b.mesh.material.uniforms.uA.value.set(li ? i : o);
      b.mesh.material.uniforms.uB.value.set(li ? o : i);
    });
    if (entry.sparks) {
      const pal = [new THREE.Color(i), new THREE.Color(o), new THREE.Color('#ffffff'), new THREE.Color(i).lerp(new THREE.Color('#ffffff'), 0.4), new THREE.Color(o).lerp(new THREE.Color('#ffffff'), 0.3)];
      entry.sparks.seeds.forEach((s, k) => { s.c = pal[k % pal.length]; });
    }
  };
  return group;
}

export function updateShineRings(time, dt = 0.016) {
  for (const r of shineRings) {
    const pulse = Math.sin(time * 2.6 + r.phase);
    r.disc.material.opacity = 0.85 + pulse * 0.15;
    r.disc.rotation.z = time * 0.35 + r.phase;   // the sparkles on the ring turn slowly
    for (const b of r.beams) {
      const u = b.mesh.material.uniforms;
      u.uTime.value = time;
      u.uOpacity.value = b.base * (0.85 + pulse * 0.15);
    }
    if (r.sparks) {
      const p = r.sparks.pts.geometry.attributes.position, c = r.sparks.pts.geometry.attributes.color;
      r.sparks.seeds.forEach((s, i) => {
        s.t = (s.t + dt * s.speed) % 1;
        const a = s.a + s.t * 4 * s.spin + time * 0.4 * s.spin;      // spiralling as it rises
        const d = s.d * (1 - s.t * 0.35);
        p.setXYZ(i, Math.cos(a) * d, s.t * r.beamHeight * 1.15, Math.sin(a) * d);
        const b = Math.sin(s.t * Math.PI) * (0.7 + 0.3 * Math.sin(time * 8 + i * 1.3)); // fade in, twinkle, fade out
        c.setXYZ(i, s.c.r * b, s.c.g * b, s.c.b * b);
      });
      p.needsUpdate = true;
      c.needsUpdate = true;
    }
  }
}
