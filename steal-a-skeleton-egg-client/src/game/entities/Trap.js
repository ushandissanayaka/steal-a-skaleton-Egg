// The trap every player gets two of: a steel bear trap that lies open on the ground, its two toothed
// jaws spread flat, a brass pressure plate in the middle and a red light blinking on it. A player who
// steps on it is caught: the jaws snap up round their feet and hold them there for a minute.
//
// buildTrap(mine) -> group; group.userData.trap.update(dt, time) animates it, .spring() snaps it shut.
// Your own traps have a red ring round them, so you can find them again.

import * as THREE from 'three';

let parts = null;
function trapParts() {
  if (parts) return parts;
  const steel = new THREE.MeshStandardMaterial({ color: '#5b616b', metalness: 0.75, roughness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2a2d33', metalness: 0.6, roughness: 0.5 });
  const tooth = new THREE.MeshStandardMaterial({ color: '#d8dde4', metalness: 0.85, roughness: 0.2 });
  const brass = new THREE.MeshStandardMaterial({ color: '#c8922a', metalness: 0.7, roughness: 0.3, emissive: '#5a3000', emissiveIntensity: 0.3 });
  const red = new THREE.MeshBasicMaterial({ color: '#ff2a2a', toneMapped: false });
  // the glow under the light, and the ring round your own traps
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.35, 'rgba(255,255,255,0.5)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const glowTex = new THREE.CanvasTexture(c);

  // one jaw: a half ring of steel standing up (the arc over the hinge line along x), with teeth
  // pointing in to the middle of the ring
  const R = 2.0;
  const jaw = new THREE.TorusGeometry(R, 0.17, 6, 18, Math.PI);
  const teeth = [];
  const toothGeo = new THREE.ConeGeometry(0.17, 0.62, 4);
  for (let i = 1; i < 10; i++) {
    const a = (i / 10) * Math.PI;
    const t = toothGeo.clone();
    t.rotateZ(a + Math.PI / 2); // pointing in to the middle
    t.translate(Math.cos(a) * (R - 0.32), Math.sin(a) * (R - 0.32), 0);
    teeth.push(t);
  }
  const teethGeo = mergeGeos(teeth);
  parts = {
    steel, dark, tooth, brass, red, glowTex, jaw, teethGeo,
    base: new THREE.CylinderGeometry(2.35, 2.5, 0.28, 20),
    rim: new THREE.TorusGeometry(2.3, 0.12, 6, 24),
    plate: new THREE.CylinderGeometry(0.95, 1.0, 0.22, 16),
    spring: new THREE.CylinderGeometry(0.32, 0.32, 1.3, 10),
    coil: new THREE.TorusGeometry(0.34, 0.07, 4, 10),
    hinge: new THREE.CylinderGeometry(0.16, 0.16, 4.6, 8),
    bulb: new THREE.SphereGeometry(0.22, 10, 8),
    link: new THREE.TorusGeometry(0.28, 0.07, 4, 8),
    stake: new THREE.ConeGeometry(0.22, 1.4, 6),
    ring: new THREE.RingGeometry(2.9, 3.4, 40),
  };
  return parts;
}

// a few small geometries as one (same attributes: they all come from the same kind of geometry)
function mergeGeos(list) {
  const pos = [], nor = [], idx = [];
  let off = 0;
  for (const gm of list) {
    const g = gm.index ? gm : gm;
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    pos.push(...p); nor.push(...n);
    if (g.index) for (const i of g.index.array) idx.push(i + off);
    off += p.length / 3;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (idx.length) out.setIndex(idx);
  return out;
}

const OPEN = Math.PI / 2 - 0.08; // the jaws spread out flat (a touch up off the ground)

export function buildTrap(mine = false) {
  const P = trapParts();
  const group = new THREE.Group();
  const shadowy = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

  const base = shadowy(new THREE.Mesh(P.base, P.dark));
  base.position.y = 0.14;
  const rim = shadowy(new THREE.Mesh(P.rim, P.steel));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.3;
  const plate = shadowy(new THREE.Mesh(P.plate, P.brass));
  plate.position.y = 0.38;
  group.add(base, rim, plate);
  // the hinge bar across, and a spring at each end
  const hinge = shadowy(new THREE.Mesh(P.hinge, P.steel));
  hinge.rotation.z = Math.PI / 2; hinge.position.y = 0.42;
  group.add(hinge);
  for (const sx of [-1, 1]) {
    const sp = shadowy(new THREE.Mesh(P.spring, P.dark));
    sp.rotation.z = Math.PI / 2; sp.position.set(sx * 2.85, 0.42, 0);
    group.add(sp);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(P.coil, P.steel);
      c.rotation.y = Math.PI / 2; c.position.set(sx * (2.45 + i * 0.4), 0.42, 0);
      group.add(c);
    }
  }
  // the two jaws, hinged along x: spread flat when open, standing up together when shut
  const jaws = [1, -1].map((side) => {
    const j = new THREE.Group();
    j.position.y = 0.42;
    j.add(shadowy(new THREE.Mesh(P.jaw, P.steel)), shadowy(new THREE.Mesh(P.teethGeo, P.tooth)));
    j.children.forEach((m) => { m.position.z = side * 0.12; });
    j.rotation.x = side * OPEN;
    group.add(j);
    return { j, side };
  });
  // the chain out to a stake in the ground
  for (let i = 0; i < 4; i++) {
    const l = new THREE.Mesh(P.link, P.steel);
    l.position.set(-3.4 - i * 0.48, 0.12, 0.3);
    l.rotation.set(Math.PI / 2, 0, i % 2 ? Math.PI / 2 : 0);
    if (i % 2) l.rotation.set(0, 0, 0);
    group.add(l);
  }
  const stake = new THREE.Mesh(P.stake, P.dark);
  stake.rotation.x = Math.PI; stake.position.set(-5.4, 0.4, 0.3);
  group.add(stake);
  // the red light on the plate, blinking
  const bulb = new THREE.Mesh(P.bulb, P.red.clone());
  bulb.position.y = 0.58;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.glowTex, color: '#ff2a2a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.setScalar(2.6); glow.position.y = 0.7;
  group.add(bulb, glow);
  // your own traps: a red ring round them on the ground
  let ring = null;
  if (mine) {
    ring = new THREE.Mesh(P.ring, new THREE.MeshBasicMaterial({ color: '#ff3a3a', transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
    group.add(ring);
  }
  group.scale.setScalar(0.85);

  let shut = 0, sprung = false;
  group.userData.trap = {
    spring() { sprung = true; },
    get sprung() { return sprung; },
    update(dt, time) {
      // snap shut fast, with a little bounce at the end
      if (sprung && shut < 1) shut = Math.min(1, shut + dt * 7);
      const k = sprung ? 1 - Math.cos(shut * Math.PI * 0.5) : 0;
      const bounce = sprung && shut >= 1 ? 0 : 0;
      for (const { j, side } of jaws) j.rotation.x = side * (OPEN * (1 - k) + bounce);
      const blink = sprung ? 0.5 + 0.5 * Math.sin(time * 18) : (Math.sin(time * 5) > 0.2 ? 1 : 0.15);
      bulb.material.color.setRGB(1, 0.16 * blink, 0.16 * blink);
      glow.material.opacity = 0.35 + 0.65 * blink;
      if (ring) { ring.material.opacity = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(time * 3)); ring.rotation.z = time * 0.6; }
    },
    dispose() { bulb.material.dispose(); glow.material.dispose(); ring?.material.dispose(); },
  };
  return group;
}
