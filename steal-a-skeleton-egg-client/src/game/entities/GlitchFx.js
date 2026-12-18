// The hacking look round the eggs, the protectors and the hackers that hatch: a cloud of little cubes
// glitching about them (dark ones and glowing ones, popping in and out, jumping now and then, drifting
// up and off like bits of data), and a highlight in their colour (a soft glow of light round them and
// a ring of light on the ground).
//
// makeGlitchFx({ radius, height, color, count }) gives { root, setColor(hex), setHeat(k) }. root goes
// into the thing's group, standing on its feet (y = 0). It animates itself only while it is drawn
// (onBeforeRender), so a hundred eggs cost nothing while they are off the screen.

import * as THREE from 'three';

const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
let haloTex = null;
function haloTexture() {
  if (haloTex) return haloTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  haloTex = new THREE.CanvasTexture(c);
  haloTex.colorSpace = THREE.SRGBColorSpace;
  return haloTex;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const RED = new THREE.Color('#ff2a2a');

// a cheap repeatable random number from a seed
function rnd(seed) { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

// size: a typical cube's edge (in the same units as radius and height)
export function makeGlitchFx({ radius = 3, height = 6, color = '#3aff5a', count = 22, size = 0.5, ground = true } = {}) {
  const root = new THREE.Group();
  root.userData.highlight = true; // (left out of the UI's pictures)
  const base = new THREE.Color(color);
  const col = base.clone();

  // the cubes: about a third glow in the colour, the rest are dark with a faint glow of it
  const nGlow = Math.max(3, Math.round(count * 0.4)), nDark = Math.max(3, count - nGlow);
  const glowMat = new THREE.MeshBasicMaterial({ color: col, toneMapped: false, transparent: true, opacity: 0.95 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#07090a', roughness: 0.4, emissive: col, emissiveIntensity: 0.12 });
  const glow = new THREE.InstancedMesh(cubeGeo, glowMat, nGlow);
  const dark = new THREE.InstancedMesh(cubeGeo, darkMat, nDark);
  // they never leave this sphere, so the renderer can skip them off the screen without measuring
  const sphere = new THREE.Sphere(new THREE.Vector3(0, height * 0.5, 0), Math.max(radius * 1.5, height * 0.8));
  for (const m of [glow, dark]) { m.boundingSphere = sphere.clone(); m.castShadow = false; m.receiveShadow = false; }
  root.add(glow, dark);

  // each cube: where it hangs round the thing, how big, how fast it drifts up, when it pops
  const bits = [];
  const seed0 = Math.random() * 1000;
  for (let i = 0; i < nGlow + nDark; i++) {
    const s = seed0 + i * 7.3;
    bits.push({
      mesh: i < nGlow ? glow : dark, idx: i < nGlow ? i : i - nGlow,
      a: rnd(s) * Math.PI * 2, r: radius * (0.75 + rnd(s + 1) * 0.55), y: rnd(s + 2) * height,
      sz: size * (0.6 + rnd(s + 3) * 0.8) * (i < nGlow ? 0.85 : 1.15), flat: 0.55 + rnd(s + 4) * 0.45,
      up: (0.12 + rnd(s + 5) * 0.3) * height, spin: (rnd(s + 6) - 0.5) * 0.6, ph: rnd(s + 7) * 10, rate: 0.6 + rnd(s + 8) * 1.4,
    });
  }

  // the highlight: a soft glow of light round it and a ring of light on the ground
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), color: col, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  halo.scale.set(radius * 3.4, height * 1.5, 1);
  halo.position.y = height * 0.5;
  root.add(halo);
  let ring = null;
  if (ground) {
    ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.92, radius * 1.05, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
    root.add(ring);
  }

  // the colour into every material (materials keep their own copy of a colour)
  const paint = (c) => {
    glowMat.color.copy(c); darkMat.emissive.copy(c); halo.material.color.copy(c);
    if (ring) ring.material.color.copy(c);
  };

  // moves every cube; once a frame at most (the shadow pass draws it again)
  let last = -1;
  const animate = () => {
    const now = performance.now() / 1000;
    if (now === last) return;
    last = now;
    for (const b of bits) {
      const t = now * b.rate + b.ph;
      const cyc = t % 1;                                   // each cube rises a little, then starts again
      const on = Math.sin(t * 2.3 + b.ph) > -0.35;         // and pops out now and then
      const jump = Math.sin(t * 9.7 + b.ph * 3) > 0.93 ? 0.35 * radius : 0; // a glitch: it jumps sideways
      const a = b.a + now * b.spin + (jump ? 0.4 : 0);
      _p.set(Math.cos(a) * (b.r + jump), (b.y + cyc * b.up) % (height * 1.1), Math.sin(a) * (b.r + jump));
      const k = on ? Math.sin(Math.min(1, cyc * 4) * Math.PI / 2) * (1 - Math.max(0, cyc - 0.8) * 5) : 0;
      _s.set(b.sz, b.sz * b.flat, b.sz).multiplyScalar(Math.max(0.0001, k));
      _q.setFromEuler(_e.set(0, a, 0));
      _m.compose(_p, _q, _s);
      b.mesh.setMatrixAt(b.idx, _m);
    }
    glow.instanceMatrix.needsUpdate = true;
    dark.instanceMatrix.needsUpdate = true;
    const pulse = 0.5 + Math.sin(now * 2.6) * 0.5;
    halo.material.opacity = 0.3 + pulse * 0.25;
    if (ring) ring.material.opacity = 0.55 + pulse * 0.35;
  };
  animate();
  glow.onBeforeRender = animate;
  dark.onBeforeRender = animate;

  return {
    root,
    // a new colour (each hatched hacker its own)
    setColor(hex) { base.set(hex); paint(base); },
    // 0..1: an angry protector's cubes and glow turn red
    setHeat(k) { paint(col.copy(base).lerp(RED, Math.max(0, Math.min(1, k)))); },
  };
}
