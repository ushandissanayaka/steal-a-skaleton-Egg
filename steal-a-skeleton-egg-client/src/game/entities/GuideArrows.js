// The guide arrows that lead the player to their next goal:
//   - a path of chunky 3D chevrons, glowing from green to yellow, laid along the ground all the way
//     from the player to the goal and flowing towards it (a ripple runs along them, a soft glow under
//     each). They are instanced: the whole path costs three draws however long it is.
//   - over the goal: a big bevelled arrow with a dark outline, bouncing and turning, a halo of light
//     behind it and a beam of light down to the goal
//   - on the ground round the goal: a glowing ring with ripples spreading out from it
// set(target) moves them; set(null) hides them.

import * as THREE from 'three';

const TRAIL = 90, GAP = 6; // up to TRAIL chevrons, GAP apart (further apart on a very long way)

let glowTex = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.4, 'rgba(255,255,255,0.45)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

// a fat chevron "V" pointing along +z, extruded so it has thickness and bevelled edges
function chevronGeometry() {
  const sh = new THREE.Shape();
  sh.moveTo(-1.7, -1.0); sh.lineTo(0, 0.55); sh.lineTo(1.7, -1.0); sh.lineTo(1.7, 0.25); sh.lineTo(0, 1.8); sh.lineTo(-1.7, 0.25); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 2 });
  geo.rotateX(-Math.PI / 2);   // lying flat (its tip along -z)…
  geo.rotateY(Math.PI);        // …then turned to point along +z
  return geo;
}

// the big arrow over the goal: shaft and head pointing down, extruded and bevelled
function arrowGeometry(grow = 0) {
  const sh = new THREE.Shape();
  const s = 1 + grow;
  sh.moveTo(-0.7 * s, 2.4 * s); sh.lineTo(0.7 * s, 2.4 * s); sh.lineTo(0.7 * s, 0.4 * s); sh.lineTo(1.6 * s, 0.4 * s);
  sh.lineTo(0, -1.6 * s); sh.lineTo(-1.6 * s, 0.4 * s); sh.lineTo(-0.7 * s, 0.4 * s); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.6 + grow, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.16, bevelSegments: 3 });
  geo.translate(0, 0, -(0.6 + grow) / 2);
  return geo;
}

export class GuideArrows {
  // colors: { a, b (the path, from one to the other), body, emis, glow, ripple } (the trap's red arrows)
  constructor(scene, colors = null) {
    this.scene = scene;
    const K = { a: '#5ff04a', b: '#ffe14a', body: '#5ff04a', emis: '#3fd83a', glow: '#8cff5a', ripple: '#ffe14a', ...(colors || {}) };
    this.c1 = new THREE.Color(K.a); this.c2 = new THREE.Color(K.b);
    const tex = glowTexture();
    // the path: chevrons, their dark outlines and their glows, each one instanced mesh
    const cgeo = chevronGeometry();
    this.chev = new THREE.InstancedMesh(cgeo, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), TRAIL);
    this.edges = new THREE.InstancedMesh(cgeo, new THREE.MeshBasicMaterial({ color: '#16131f', transparent: true, opacity: 0.85 }), TRAIL);
    this.glows = new THREE.InstancedMesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 }), TRAIL);
    for (const m of [this.chev, this.glows]) for (let i = 0; i < TRAIL; i++) m.setColorAt(i, this.c1);
    this.trail = new THREE.Group();
    this.trail.add(this.glows, this.edges, this.chev);
    scene.add(this.trail);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(); this._c = new THREE.Color(); this._up = new THREE.Vector3(0, 1, 0);

    // the marker over the goal
    this.marker = new THREE.Group();
    this.arrow = new THREE.Group();
    const outline = new THREE.Mesh(arrowGeometry(0.16), new THREE.MeshBasicMaterial({ color: '#16131f', side: THREE.BackSide }));
    const body = new THREE.Mesh(arrowGeometry(), new THREE.MeshStandardMaterial({ color: K.body, emissive: K.emis, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.15 }));
    const shine = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }));
    shine.position.set(-0.25, 1.4, 0.56);
    this.arrow.add(outline, body, shine);
    this.arrow.scale.setScalar(1.6);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: K.glow, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(9);
    this.halo = halo;
    this.marker.add(halo, this.arrow);
    // the beam of light down to the goal
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color: K.glow, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    // the ring and its ripples
    this.ring = new THREE.Mesh(new THREE.RingGeometry(3.0, 4.2, 48), new THREE.MeshBasicMaterial({ color: K.glow, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    this.ring.rotation.x = -Math.PI / 2;
    this.ripples = [0, 0.5].map((phase) => {
      const r = new THREE.Mesh(new THREE.RingGeometry(3.9, 4.3, 48), new THREE.MeshBasicMaterial({ color: K.ripple, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      r.rotation.x = -Math.PI / 2;
      r.userData.phase = phase;
      return r;
    });
    scene.add(this.marker, this.beam, this.ring, ...this.ripples);
    for (const o of [this.trail, this.marker, this.beam, this.ring, ...this.ripples]) o.traverse((x) => { x.renderOrder = 4; x.frustumCulled = false; });
    this.target = null;
    this.t = 0;
    this.set(null);
  }

  // target: { x, z, y (ground there), h (how high over it the arrow floats), r (ring size) } or null
  set(target) {
    this.target = target;
    const on = !!target;
    for (const o of [this.trail, this.marker, this.beam, this.ring, ...this.ripples]) o.visible = on;
  }

  update(dt, from, groundAt) {
    this.t += dt;
    const g = this.target;
    if (!g || !from) return;
    const t = this.t, y0 = g.y || 0, h = g.h ?? 10, r = g.r ?? 1;
    // the marker: bouncing (a quick drop and a soft rise), turning, its halo pulsing
    const bounce = Math.abs(Math.sin(t * 2.6));
    const top = y0 + h + 9 + bounce * 2.2; // floating well up over the target, clear of it
    this.marker.position.set(g.x, top, g.z);
    this.arrow.rotation.y += dt * 1.8;
    this.arrow.scale.setScalar(1.6 * (1 + (1 - bounce) * 0.08));
    this.halo.material.opacity = 0.55 + Math.sin(t * 5) * 0.2;
    // the beam from the ground up to the marker
    const beamH = Math.max(1, top - y0 - 2);
    this.beam.scale.set(r, beamH, r);
    this.beam.position.set(g.x, y0 + beamH / 2, g.z);
    this.beam.material.opacity = 0.16 + Math.sin(t * 3) * 0.06;
    // the ring and the ripples spreading out of it
    this.ring.position.set(g.x, y0 + 0.15, g.z);
    this.ring.scale.setScalar(r * (1 + Math.sin(t * 4) * 0.06));
    this.ring.material.opacity = 0.45 + Math.sin(t * 4) * 0.15;
    for (const rp of this.ripples) {
      const k = (t * 0.8 + rp.userData.phase) % 1;
      rp.position.set(g.x, y0 + 0.12, g.z);
      rp.scale.setScalar(r * (1 + k * 1.2));
      rp.material.opacity = (1 - k) * 0.7;
    }
    // the path: chevrons all the way from just ahead of the player to the goal, flowing towards it.
    // With a route (the way up a platform's jump blocks) it follows each leg, the chevrons tilting up
    // the slopes so it reads as steps to climb.
    const ground = (x, z) => (groundAt ? groundAt(x, z) : 0);
    const pts = [{ x: from.x, z: from.z, y: null }, ...(g.route || [{ x: g.x, z: g.z, y: null }])];
    const legs = [];
    let total = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len < 0.01) continue;
      legs.push({ a, b, len, at: total });
      total += len;
    }
    const near = total < 14;
    this.trail.visible = !near;
    if (near) return;
    const gap = Math.max(GAP, (total - 10) / TRAIL);
    const count = Math.max(1, Math.min(TRAIL, Math.floor((total - 10) / gap)));
    const flow = (t * 1.4) % 1;
    const euler = this._e ??= new THREE.Euler(0, 0, 0, 'YXZ');
    let li = 0;
    for (let i = 0; i < count; i++) {
      const k = i + flow;
      const dist = 5 + k * gap;
      while (li < legs.length - 1 && dist > legs[li].at + legs[li].len) li++;
      const L = legs[li], u = Math.min(1, Math.max(0, (dist - L.at) / L.len));
      const x = L.a.x + (L.b.x - L.a.x) * u, z = L.a.z + (L.b.z - L.a.z) * u;
      // its height: the route's own heights where it has them (up the blocks), else the ground's
      const ya = L.a.y ?? ground(L.a.x, L.a.z), yb = L.b.y ?? ground(L.b.x, L.b.z);
      const climbing = L.a.y != null && L.b.y != null && Math.abs(yb - ya) > 0.5;
      const yBase = climbing ? ya + (yb - ya) * u : Math.max(ground(x, z), L.a.y != null && L.b.y != null ? ya + (yb - ya) * u : -1e9);
      const ends = Math.min(1, k) * Math.min(1, (count - k) / 1.5);          // small at both ends
      const wave = Math.sin(k * 0.7 - t * 6) * 0.5 + 0.5;                   // a ripple running along it
      const y = yBase + 0.3 + wave * 0.45;
      const sc = 1.55 * (0.9 + wave * 0.2) * Math.max(0.01, ends);
      euler.set(climbing ? -Math.atan2(yb - ya, L.len) : 0, Math.atan2(L.b.x - L.a.x, L.b.z - L.a.z), 0);
      this._q.setFromEuler(euler);
      this._p.set(x, y, z);
      this._s.setScalar(sc);
      this._m.compose(this._p, this._q, this._s);
      this.chev.setMatrixAt(i, this._m);
      this.glows.setMatrixAt(i, this._m);
      this._s.set(sc * 1.22, sc * 0.6, sc * 1.22);
      this._p.y -= 0.05;
      this._m.compose(this._p, this._q, this._s);
      this.edges.setMatrixAt(i, this._m);
      this._c.copy(this.c1).lerp(this.c2, (i % 12) / 11).multiplyScalar(0.8 + wave * 0.45);
      this.chev.setColorAt(i, this._c);
      this.glows.setColorAt(i, this._c);
    }
    for (const m of [this.chev, this.edges, this.glows]) { m.count = count; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}
