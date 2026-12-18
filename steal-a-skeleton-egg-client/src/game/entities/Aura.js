// The aura a player wears (from the Aura Shop): tongues of flame in the aura's colours licking up
// round the body, a glowing ring on the ground and sparks drifting up. Everyone in the room sees it.

import * as THREE from 'three';

const FLAMES = 22, SPARKS = 14;

export class AuraFx {
  constructor(colors) {
    this.root = new THREE.Group();
    this.flames = [];
    const cols = colors.map((c) => new THREE.Color(c));
    const geo = new THREE.ConeGeometry(0.55, 2.6, 5, 1, true);
    geo.translate(0, 1.3, 0);
    for (let i = 0; i < FLAMES; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const m = new THREE.Mesh(geo, mat);
      const a = (i / FLAMES) * Math.PI * 2;
      this.flames.push({ m, a, r: 1.5 + (i % 3) * 0.35, phase: i / FLAMES + (i % 2) * 0.37, speed: 0.75 + (i % 5) * 0.08 });
      this.root.add(m);
    }
    const sgeo = new THREE.OctahedronGeometry(0.16);
    this.sparks = [];
    for (let i = 0; i < SPARKS; i++) {
      const m = new THREE.Mesh(sgeo, new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : cols[0], transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.sparks.push({ m, a: i * 2.4, phase: i / SPARKS });
      this.root.add(m);
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.4, 40), new THREE.MeshBasicMaterial({ color: cols[0], transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    this.ring = ring;
    this.root.add(ring);
    this.t = Math.random() * 10;
  }

  update(dt) {
    this.t += dt;
    const t = this.t;
    for (const f of this.flames) {
      const k = (t * f.speed + f.phase) % 1;                         // 0..1 through its life
      const a = f.a + Math.sin(t * 0.8 + f.phase * 6) * 0.25;
      f.m.position.set(Math.cos(a) * f.r * (1 - k * 0.35), k * 3.2, Math.sin(a) * f.r * (1 - k * 0.35));
      const s = Math.sin(k * Math.PI);
      f.m.scale.set(0.6 + s * 0.6, 0.5 + s * 1.1, 0.6 + s * 0.6);
      f.m.rotation.set(Math.cos(a) * -0.25, 0, Math.sin(a) * 0.25); // leaning out a little
      f.m.material.opacity = s * 0.55;
    }
    for (const s of this.sparks) {
      const k = (t * 0.45 + s.phase) % 1;
      const a = s.a + t * 1.2;
      s.m.position.set(Math.cos(a) * 1.9, 0.5 + k * 6.5, Math.sin(a) * 1.9);
      s.m.material.opacity = Math.sin(k * Math.PI);
    }
    this.ring.material.opacity = 0.35 + Math.sin(t * 3) * 0.15;
    this.ring.rotation.z += dt * 0.6;
  }

  dispose() {
    this.root.parent?.remove(this.root);
    this.root.traverse((o) => o.material?.dispose?.());
  }
}

// For the shop's picture: a blocky figure standing in a still burst of the aura's flames.
export function buildAuraFigure(colors) {
  const g = new THREE.Group();
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
  const box = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  box(1.2, 1.2, 1.2, '#f2c79a', 0, 4.3, 0);                         // head
  box(0.18, 0.18, 0.05, '#2a1a1a', -0.25, 4.45, 0.61); box(0.18, 0.18, 0.05, '#2a1a1a', 0.25, 4.45, 0.61);
  box(0.6, 0.12, 0.05, '#2a1a1a', 0, 4.05, 0.61);
  box(2.0, 2.0, 1.0, '#3a6ad8', 0, 2.7, 0);                         // body
  box(0.9, 2.0, 0.9, '#f2c79a', -1.5, 2.9, 0).rotation.z = 0.25;    // arms
  box(0.9, 2.0, 0.9, '#f2c79a', 1.5, 2.9, 0).rotation.z = -0.25;
  box(0.95, 1.7, 0.95, '#2a2a3a', -0.5, 0.85, 0); box(0.95, 1.7, 0.95, '#2a2a3a', 0.5, 0.85, 0); // legs
  const cols = colors.map((c) => new THREE.Color(c));
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, r = 1.7 + (i % 3) * 0.4, h = 2.2 + ((i * 7) % 5) * 0.7;
    if (Math.sin(a) > 0.2) continue; // only behind and beside the figure, so its face stays clear
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.42, h, 5), new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(Math.cos(a) * r, h / 2 + 1 + (i % 2) * 0.8, Math.sin(a) * r * 0.6 - 0.4);
    m.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
    g.add(m);
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.5, 32), new THREE.MeshBasicMaterial({ color: cols[0], transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);
  return g;
}
