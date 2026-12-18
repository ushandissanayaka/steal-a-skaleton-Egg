// Shared pieces for the realistic props (the temple, the stone faces, the torches, the trees, the
// tiger and the bee): procedural textures (stone, bark, leaves), a geometry builder that keeps uvs
// and vertex colours, torch fire, and soft additive glows. Everything is generated in code, once.

import * as THREE from 'three';
import { rng } from './geometry.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C = (hex) => new THREE.Color(hex);
export const UP = V(0, 1, 0);
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------------ noise

function valueNoise(seed) {
  const N = 256;
  const r = rng(seed);
  const perm = new Float32Array(N * N);
  for (let i = 0; i < perm.length; i++) perm[i] = r();
  const at = (x, y) => perm[((y & (N - 1)) * N) + (x & (N - 1))];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}
// tiling fbm on a size x size canvas (period = size / cell)
function fbm(noise, x, y, oct = 5) {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { v += amp * noise(x * f, y * f); f *= 2; amp *= 0.5; }
  return v;
}

function texture(canvas, { repeat = true, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// ------------------------------------------------------------------ textures

const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };

// Weathered stone: light grey grain with darker pits, fine cracks and pale lichen spots. The map is
// near white so each block's vertex colour tints it; the same picture is the bump map.
export function stoneTextures() {
  return once('stone', () => {
    const S = 512;
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d');
    const img = g.createImageData(S, S);
    const n1 = valueNoise(11), n2 = valueNoise(23);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const u = x / S * 8, v = y / S * 8;
        let k = 0.62 + 0.38 * fbm(n1, u, v, 5);
        const pits = fbm(n2, u * 3.1, v * 3.1, 3);
        if (pits > 0.66) k -= (pits - 0.66) * 1.6;
        k += (n2(x * 0.9, y * 0.9) - 0.5) * 0.12; // grain
        const c = Math.max(0, Math.min(255, k * 255));
        const i = (y * S + x) * 4;
        img.data[i] = c; img.data[i + 1] = c; img.data[i + 2] = c * 0.98; img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // cracks
    const r = rng(7);
    g.strokeStyle = 'rgba(40,40,40,0.55)';
    for (let i = 0; i < 18; i++) {
      g.lineWidth = 0.6 + r() * 1.2;
      g.beginPath();
      let x = r() * S, y = r() * S;
      g.moveTo(x, y);
      for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 40; y += (r() - 0.3) * 30; g.lineTo(x, y); }
      g.stroke();
    }
    // lichen
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(${200 + r() * 40},${210 + r() * 30},${150 + r() * 40},${0.12 + r() * 0.2})`;
      g.beginPath(); g.arc(r() * S, r() * S, 2 + r() * 9, 0, Math.PI * 2); g.fill();
    }
    const map = texture(cv);
    const bump = texture(cv, { srgb: false });
    return { map, bump };
  });
}

// Bark: long vertical ridges and furrows in browns.
export function barkTexture() {
  return once('bark', () => {
    const W = 256, H = 512;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const img = g.createImageData(W, H);
    const n = valueNoise(5), m = valueNoise(9);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const ridge = fbm(n, x / W * 16, y / H * 3, 4);
        const fine = m(x * 0.5, y * 0.12);
        let k = 0.45 + ridge * 0.75 + (fine - 0.5) * 0.2;
        if (ridge < 0.42) k *= 0.55; // deep furrows
        const i = (y * W + x) * 4;
        img.data[i] = Math.min(255, k * 150); img.data[i + 1] = Math.min(255, k * 112); img.data[i + 2] = Math.min(255, k * 78); img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return texture(cv);
  });
}

// A cluster of leaves on a transparent background, for the tree canopies (tinted per card).
export function leafClusterTexture() {
  return once('leaves', () => {
    const S = 256;
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d');
    const r = rng(31);
    for (let i = 0; i < 110; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * S * 0.4;
      const x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d;
      const len = 14 + r() * 16, wid = len * (0.38 + r() * 0.12);
      const rot = r() * Math.PI * 2;
      const l = 0.55 + r() * 0.45;
      g.save(); g.translate(x, y); g.rotate(rot);
      g.fillStyle = `rgb(${Math.round(70 * l + r() * 20)},${Math.round(150 * l + r() * 25)},${Math.round(45 * l)})`;
      g.beginPath(); g.ellipse(0, 0, len / 2, wid / 2, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = `rgba(200,240,150,${0.35 * l})`; g.lineWidth = 1;
      g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2, 0); g.stroke();
      g.restore();
    }
    return texture(cv, { repeat: false });
  });
}

// Pale veined membrane for the bee's wings.
export function wingTexture() {
  return once('wing', () => {
    const W = 256, H = 128;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = 'rgba(225,236,255,0.5)';
    g.beginPath(); g.ellipse(W / 2, H / 2, W / 2 - 2, H / 2 - 2, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(60,45,30,0.85)'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(2, H / 2); g.lineTo(W - 10, H / 2 - 6); g.stroke();
    g.lineWidth = 1.3;
    const r = rng(3);
    for (let i = 0; i < 9; i++) {
      const x0 = 20 + i * 24;
      g.beginPath(); g.moveTo(x0, H / 2 - 4); g.quadraticCurveTo(x0 + 20, H * (0.15 + r() * 0.2), x0 + 34, 8 + r() * 10); g.stroke();
      g.beginPath(); g.moveTo(x0, H / 2 + 2); g.quadraticCurveTo(x0 + 18, H * (0.75 + r() * 0.1), x0 + 30, H - 10 - r() * 10); g.stroke();
    }
    g.strokeStyle = 'rgba(60,45,30,0.7)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(W / 2, H / 2, W / 2 - 3, H / 2 - 3, 0, 0, Math.PI * 2); g.stroke();
    return texture(cv, { repeat: false });
  });
}

// A soft round glow (white; tinted by the sprite's colour).
export function glowTexture() {
  return once('glow', () => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.3, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    return texture(cv, { repeat: false });
  });
}

export function glowSprite(color, size, opacity = 0.6) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  sp.scale.setScalar(size);
  sp.userData.base = opacity;
  return sp;
}

// ------------------------------------------------------------------ geometry

// Collects triangles with normals, uvs and vertex colours into one BufferGeometry.
export class Geo {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; this.extra = {}; }
  get count() { return this.pos.length / 3; }

  vert(p, n, u, v, c) {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.uv.push(u, v);
    this.col.push(c.r, c.g, c.b);
  }

  // A tube through pts: radius(t), color(t, around); uv: u round it (uRepeat times), v along it
  // (one repeat every vUnit world units).
  tube(pts, radius, color, { radial = 8, uRepeat = 1, vUnit = 8 } = {}) {
    const n = pts.length;
    if (n < 2) return;
    const tan = pts.map((p, i) => pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
    const nrm = Math.abs(tan[0].y) < 0.9 ? V().crossVectors(tan[0], UP).normalize() : V(1, 0, 0);
    const axis = V(), bin = V(), dir = V(), p = V();
    const base = this.count;
    let dist = 0;
    for (let i = 0; i < n; i++) {
      if (i > 0) {
        dist += pts[i].distanceTo(pts[i - 1]);
        axis.crossVectors(tan[i - 1], tan[i]);
        const len = axis.length();
        if (len > 1e-6) nrm.applyAxisAngle(axis.divideScalar(len), Math.acos(Math.min(1, Math.max(-1, tan[i - 1].dot(tan[i])))));
        nrm.addScaledVector(tan[i], -nrm.dot(tan[i])).normalize();
      }
      bin.crossVectors(tan[i], nrm);
      const t = i / (n - 1);
      const r = radius(t);
      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * Math.PI * 2;
        dir.copy(nrm).multiplyScalar(Math.cos(a)).addScaledVector(bin, Math.sin(a));
        p.copy(pts[i]).addScaledVector(dir, r);
        this.vert(p, dir, (j / radial) * uRepeat, dist / vUnit, color(t, j / radial));
      }
    }
    const row = radial + 1;
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < radial; j++) {
        const a = base + i * row + j, b = a + row;
        this.idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  // Any geometry, placed by matrix. color(localPos, localNormal) -> Color. uv: 'own' keeps the
  // geometry's uvs; a number maps the texture over the world position (box mapping by the normal),
  // one repeat per that many units, offset by uvOffset.
  add(geo, matrix, color, uv = 'own', uvOffset = [0, 0]) {
    const P = geo.getAttribute('position'), N = geo.getAttribute('normal'), U = geo.getAttribute('uv');
    const nm = new THREE.Matrix3().getNormalMatrix(matrix);
    const base = this.count;
    const lp = V(), ln = V(), wp = V(), wn = V();
    for (let i = 0; i < P.count; i++) {
      lp.fromBufferAttribute(P, i); ln.fromBufferAttribute(N, i);
      wp.copy(lp).applyMatrix4(matrix);
      wn.copy(ln).applyMatrix3(nm).normalize();
      let u = 0, v = 0;
      if (uv === 'own' && U) { u = U.getX(i); v = U.getY(i); }
      else if (typeof uv === 'number') {
        const ax = Math.abs(wn.x), ay = Math.abs(wn.y), az = Math.abs(wn.z);
        if (ay >= ax && ay >= az) { u = wp.x; v = wp.z; }
        else if (ax >= az) { u = wp.z; v = wp.y; }
        else { u = wp.x; v = wp.y; }
        u = u / uv + uvOffset[0]; v = v / uv + uvOffset[1];
      }
      this.vert(wp, wn, u, v, color(lp, ln));
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(base + geo.index.getX(i));
    else for (let i = 0; i < P.count; i++) this.idx.push(base + i);
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    return g;
  }
}

export const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

// A matrix placing a unit shape: centre c, size s (Vector3), rotation (Euler angles).
export function place(c, s, rx = 0, ry = 0, rz = 0) {
  return new THREE.Matrix4().compose(c, new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), s);
}

// ------------------------------------------------------------------ fire

// Many torch flames in one mesh: each a camera-facing quad with flickering fire drawn by noise,
// plus a few embers rising from it. add(position, size); then mesh().
export class Flames {
  constructor() { this.centers = []; this.sizes = []; this.seeds = []; this.corners = []; this.idx = []; }

  add(p, size = 1) {
    const base = this.centers.length / 3;
    const seed = Math.random() * 100;
    for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      this.centers.push(p.x, p.y, p.z);
      this.sizes.push(size);
      this.seeds.push(seed);
      this.corners.push(u, v);
    }
    this.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }

  mesh() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.centers, 3));
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(this.sizes, 1));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(this.seeds, 1));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.corners, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    g.boundingSphere.radius += 10;
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aSize; attribute float aSeed;
        uniform float uTime;
        varying vec2 vUv; varying float vSeed;
        void main() {
          vUv = uv; vSeed = aSeed;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float sway = sin(uTime * 3.1 + aSeed) * 0.12 * uv.y;
          mv.xy += vec2((uv.x - 0.5) * 1.1 + sway, uv.y * 1.9 - 0.15) * aSize;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv; varying float vSeed;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          vec2 p = vec2(vUv.x * 3.0, vUv.y * 2.4 - uTime * 2.6 + vSeed);
          float noise = n(p) * 0.6 + n(p * 2.3) * 0.3 + n(p * 5.0) * 0.1;
          float w = abs(vUv.x - 0.5) * 2.0;
          float body = (1.0 - vUv.y) * 1.25 - w * w * (1.1 + vUv.y * 1.6);
          float f = body + (noise - 0.5) * 0.9 * (0.3 + vUv.y);
          float a = smoothstep(0.02, 0.32, f);
          vec3 col = mix(vec3(0.85, 0.16, 0.02), vec3(1.0, 0.62, 0.12), smoothstep(0.15, 0.55, f));
          col = mix(col, vec3(1.0, 0.95, 0.75), smoothstep(0.6, 1.0, f));
          gl_FragColor = vec4(col * a * 1.25, a);
        }`,
    });
    const mesh = new THREE.Mesh(g, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    mesh.userData.update = (t) => { material.uniforms.uTime.value = t; };
    return mesh;
  }
}
