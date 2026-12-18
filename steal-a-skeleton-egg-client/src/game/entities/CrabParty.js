// The Crab Event: five block crabs in rainbow sunglasses that come to the player and stay round
// them for a minute, wherever they go (the Starting Place, their base, out on the track). They
// circle the player walking sideways like crabs do, always facing them, snapping their claws up
// and down in a dance, bobbing and shuffling their legs. They catch up when the player runs, and
// pop straight back to them if the player teleports.
//
// And a DJ party goes with them, on the beat of the Crab Rave Mix (Sound.js): a mirror disco ball
// spinning over the player with laser lines turning out of it, six moving-head beams of coloured light
// sweeping over the ground round them with a coloured spot where each one lands, and a dance floor of
// light-up tiles under them that changes colour on every beat.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { sound } from '../systems/Sound.js';

const DJ_COLORS = ['#ff2a8a', '#2ae0ff', '#7aff2a', '#ffe02a', '#a04aff', '#ff6a1a'];
const BPM = 138;

let djTex = null;
function djTextures() {
  if (djTex) return djTex;
  const beam = document.createElement('canvas');
  beam.width = 4; beam.height = 128;
  let g = beam.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0.12)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
  const spot = document.createElement('canvas');
  spot.width = spot.height = 64;
  g = spot.getContext('2d');
  gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  djTex = { beam: new THREE.CanvasTexture(beam), spot: new THREE.CanvasTexture(spot) };
  return djTex;
}
const additive = (color, map, opacity) => new THREE.MeshBasicMaterial({
  color, map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
  side: THREE.DoubleSide, toneMapped: false, fog: false,
});

// The DJ lights, built once, following the player while the crabs dance.
class DjLights {
  constructor(scene) {
    const T = djTextures();
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    // ---- the disco ball: a ball of little mirror tiles on a chain, a glow round it
    const BALL_Y = 24; // high over the player, out of their way
    this.ball = new THREE.Group();
    this.ball.position.y = BALL_Y;
    const tiles = new THREE.IcosahedronGeometry(2.2, 2).toNonIndexed();
    const cols = [];
    const c = new THREE.Color();
    for (let i = 0; i < tiles.attributes.position.count; i += 3) {
      const v = 0.45 + Math.random() * 0.55;               // mirror tiles, each catching the light differently
      c.setRGB(v, v, v * 1.05);
      if (Math.random() < 0.12) c.set(DJ_COLORS[i % DJ_COLORS.length]);  // a few tiles catching coloured light
      for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b);
    }
    tiles.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    tiles.computeVertexNormals();
    // (unlit: the ball shines by itself, bright at night)
    this.ballMesh = new THREE.Mesh(tiles, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }));
    this.ball.add(this.ballMesh);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 8, 6), new THREE.MeshBasicMaterial({ color: '#9aa0aa' }));
    chain.position.y = 6;
    this.ball.add(chain);
    this.ballGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.spot, color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
    this.ballGlow.scale.set(6, 6, 1);
    this.ball.add(this.ballGlow);
    // laser lines turning out of the ball, flat round it, tilting up and down
    this.lasers = new THREE.Group();
    this.laserMats = [];
    for (let i = 0; i < 12; i++) {
      const m = additive(DJ_COLORS[i % DJ_COLORS.length], null, 0.8);
      this.laserMats.push(m);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 40), m);
      l.position.z = 20;
      const arm = new THREE.Group();
      arm.rotation.y = (i / 12) * Math.PI * 2;
      arm.add(l);
      this.lasers.add(arm);
    }
    this.ball.add(this.lasers);
    this.group.add(this.ball);

    // ---- six moving heads high round the player, beams sweeping over the ground, a spot where each lands
    const beamGeo = new THREE.CylinderGeometry(0.35, 3.6, 1, 20, 1, true);
    beamGeo.translate(0, -0.5, 0);
    beamGeo.rotateX(-Math.PI / 2);                    // from its lamp forward along +z
    this.heads = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pivot = new THREE.Object3D();
      pivot.position.set(Math.cos(a) * 20, 26, Math.sin(a) * 20);
      const mat = additive(DJ_COLORS[i], T.beam, 0.42);
      const beam = new THREE.Mesh(beamGeo, mat);
      beam.renderOrder = 4;
      pivot.add(beam);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), new THREE.MeshBasicMaterial({ color: DJ_COLORS[i], toneMapped: false }));
      pivot.add(lamp);
      const spotMat = additive(DJ_COLORS[i], T.spot, 0.85);
      const spot = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24), spotMat);
      spot.rotation.x = -Math.PI / 2;
      spot.renderOrder = 3;
      this.group.add(pivot, spot);
      this.heads.push({ pivot, beam, mat, lamp, spot, spotMat, a, target: new THREE.Vector3() });
    }

    // ---- the dance floor: a 6 x 6 of light-up tiles under the player
    this.tiles = [];
    const TS = 3.2, NT = 6;
    for (let i = 0; i < NT; i++) for (let k = 0; k < NT; k++) {
      const m = additive(DJ_COLORS[(i + k) % DJ_COLORS.length], null, 0.4);
      const t = new THREE.Mesh(new THREE.PlaneGeometry(TS - 0.25, TS - 0.25), m);
      t.rotation.x = -Math.PI / 2;
      t.position.set((i - NT / 2 + 0.5) * TS, 0.14, (k - NT / 2 + 0.5) * TS);
      if (i >= 2 && i <= 3 && k >= 2 && k <= 3) t.visible = false; // no light right under the player
      t.renderOrder = 2;
      this.group.add(t);
      this.tiles.push({ m, i, k });
    }
    this.group.traverse((o) => { o.frustumCulled = false; });
    this.lastBeat = -1;
    this.t = 0;
  }

  // on/off fades in and out (off near the eggs on the track, so the lights never get in the way)
  set(on) { this.want = on; }

  update(dt, at, groundAt) {
    this.k = Math.max(0, Math.min(1, (this.k || 0) + (this.want ? dt * 2 : -dt * 3)));
    this.group.visible = this.k > 0.01;
    if (!this.group.visible) return;
    const K = this.k;
    this.t += dt;
    // the beat: from the music when it is playing (so the lights hit with the kick), else the clock
    const b = sound.raveBeat?.() ?? (this.t * BPM) / 60;
    const beat = Math.floor(b), frac = b - beat;
    const hit = Math.pow(1 - Math.max(0, frac), 3);  // 1 on the kick, dying away
    const g = groundAt ? groundAt(at.x, at.z) : 0;
    const floorY = Math.abs(g - at.y) < 4 ? g : at.y;
    this.group.position.set(at.x, floorY, at.z);
    // the ball spins and pulses, its lasers turn and tilt
    this.ballMesh.rotation.y += dt * 1.4;
    this.ballGlow.material.opacity = (0.12 + hit * 0.15) * K;
    this.lasers.rotation.y -= dt * (0.9 + hit * 2);
    this.lasers.rotation.x = Math.sin(this.t * 0.8) * 0.35;
    this.laserMats.forEach((m, i) => { m.opacity = ((i + beat) % 2 ? 0.2 + hit * 0.45 : 0.1) * K; });
    this.ballMesh.visible = K > 0.3;
    // the moving heads sweep in figure eights, each a different way; every bar they swap colours
    const bar = Math.floor(b / 4);
    this.heads.forEach((h, i) => {
      const s = this.t * (0.9 + i * 0.13) + i;
      // they sweep a ring round the player (16 to 28 out), never across the player themselves
      const ang = h.a + Math.sin(s * 0.6) * 0.9, rad = 22 + 6 * Math.sin(s * 1.1);
      h.target.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
      h.pivot.lookAt(h.target.x + this.group.position.x, this.group.position.y, h.target.z + this.group.position.z);
      const len = h.pivot.position.distanceTo(h.target);
      h.beam.scale.set(1, 1, len);
      const col = DJ_COLORS[(i + bar) % DJ_COLORS.length];
      h.mat.color.set(col); h.spotMat.color.set(col); h.lamp.material.color.set(col);
      h.mat.opacity = (0.1 + hit * 0.14) * K;
      h.lamp.material.opacity = K; h.lamp.material.transparent = true;
      h.spot.position.set(h.target.x, 0.16, h.target.z);
      h.spotMat.opacity = (0.35 + hit * 0.35) * K;
    });
    // the dance floor: a new pattern of colours on every beat, flashing with the kick
    if (beat !== this.lastBeat) {
      this.lastBeat = beat;
      const pat = beat % 4;
      for (const t of this.tiles) {
        const n = pat === 0 ? t.i + t.k : pat === 1 ? t.i : pat === 2 ? Math.abs(t.i - 2.5) + Math.abs(t.k - 2.5) : t.i * t.k + beat;
        t.m.color.set(DJ_COLORS[Math.floor(n + beat) % DJ_COLORS.length]);
      }
    }
    for (const t of this.tiles) t.m.opacity = (0.1 + hit * 0.18) * K;
  }
}

const COUNT = 5;
const RADIUS = 6.5;

// the parts are built once and shared by all five crabs
let parts = null;
function buildParts() {
  const body = new Voxels(), claw = new Voxels(), leg = new Voxels();
  const R = '#ff4a2a', R2 = '#d8301a', R3 = '#ffb08a';
  // the shell: a wide, low dome of blocks, lighter on top, a pale belly
  body.box(0, 0.5, 0, 3.6, 1.1, 2.6, R2);
  body.box(0, 1.6, 0, 3.4, 0.7, 2.4, R);
  body.box(0, 2.3, 0, 2.6, 0.4, 1.8, '#ff6a3a');
  body.box(0, 0.35, 0.2, 2.8, 0.2, 2.2, R3);
  // spots on the shell
  for (const [x, z] of [[-0.9, -0.4], [0.8, 0.3], [0.1, -0.7]]) body.box(x, 2.68, z, 0.4, 0.1, 0.4, '#ff8a5a');
  // eyes on stalks, and rainbow sunglasses across them (the crab rave)
  for (const s of [-1, 1]) {
    body.box(s * 0.6, 2.3, 0.9, 0.25, 0.9, 0.25, R2);
    body.box(s * 0.6, 3.1, 0.95, 0.6, 0.6, 0.55, '#ffffff');
    body.box(s * 0.6, 3.2, 1.25, 0.25, 0.3, 0.1, '#16131f');
  }
  const SHADES = ['#ff3a5a', '#ffb21a', '#ffe84a', '#4aff6a', '#3ac8ff', '#a85aff'];
  SHADES.forEach((c, i) => body.box(-1.05 + i * 0.42, 3.1, 1.3, 0.42, 0.5, 0.12, c));
  body.box(0, 3.55, 1.3, 2.5, 0.1, 0.14, '#16131f');
  // a smile
  body.box(0, 1.15, 1.32, 0.9, 0.15, 0.1, '#7a1a0a');
  // a claw: an arm and a big pincer, built pointing up (+y) from the shoulder at the origin
  claw.box(0, 0, 0, 0.45, 1.3, 0.45, R2);
  claw.box(0, 1.2, 0, 1.2, 1.1, 0.9, R);
  claw.box(-0.28, 2.3, 0, 0.5, 0.9, 0.8, R);
  claw.box(0.32, 2.3, 0, 0.45, 0.7, 0.8, '#ff6a3a');
  claw.box(0.04, 2.3, 0, 0.12, 0.6, 0.82, '#7a1a0a');
  // a leg: two thin pieces bending down to the ground, from the hip at the origin
  leg.box(0.45, -0.1, 0, 0.9, 0.3, 0.3, R2);
  leg.box(0.95, -0.75, 0, 0.28, 0.8, 0.28, R2);
  // a little glow of their own, so they stay bright red at night too
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#6a1a0c', emissiveIntensity: 0.9 });
  parts = { body: body.geometry(), claw: claw.geometry(), leg: leg.geometry(), mat };
  return parts;
}

function makeCrab() {
  const p = parts || buildParts();
  const root = new THREE.Group();
  const lift = new THREE.Group();          // bobs up and down with the dance
  root.add(lift);
  const body = new THREE.Mesh(p.body, p.mat);
  body.castShadow = true;
  lift.add(body);
  const claws = [], legs = [];
  for (const s of [-1, 1]) {
    const c = new THREE.Group();
    c.position.set(s * 1.9, 1.3, 0.6);
    const m = new THREE.Mesh(p.claw, p.mat);
    m.castShadow = true;
    m.scale.x = s;
    c.add(m);
    lift.add(c);
    claws.push(c);
    for (let k = 0; k < 3; k++) {
      const l = new THREE.Group();
      l.position.set(s * 1.6, 0.85, -0.7 + k * 0.6);
      const lm = new THREE.Mesh(p.leg, p.mat);
      lm.scale.x = s;
      l.add(lm);
      lift.add(l);
      legs.push({ g: l, s, k });
    }
  }
  root.scale.setScalar(0.62);
  return { root, lift, claws, legs };
}

export class CrabParty {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.crabs = Array.from({ length: COUNT }, (_, i) => {
      const c = makeCrab();
      c.phase = i * 1.3;
      this.group.add(c.root);
      return c;
    });
    this.active = false;
    this.t = 0;
    this.orbit = 0;
    this.dj = new DjLights(scene);
  }

  // the crabs arrive round the player (in a ring a little further out, walking in)
  start(at) {
    if (this.active) return;
    this.active = true;
    this.group.visible = true;
    this.djOn = null;
    this.setDj(true);
    this.crabs.forEach((c, i) => {
      const a = (i / COUNT) * Math.PI * 2;
      c.root.position.set(at.x + Math.cos(a) * RADIUS * 2.2, at.y, at.z + Math.sin(a) * RADIUS * 2.2);
    });
  }

  stop() {
    this.active = false;
    this.group.visible = false;
    this.dj.set(false);
    this.djOn = false;
    sound.setRave?.(false);
  }

  // the DJ on or off while the crabs stay (off by the eggs on the track). The party is the DJ track
  // and the colours flashing over the screen to its beat (DjScreen.jsx): no disco lights in the world.
  // The DJ: 'on' (the DJ beat, and the colours on the screen: DjScreen.jsx), 'near' (by the eggs:
  // the beat only turns down, no colours) or 'off' (the player switched the DJ off with the button
  // by the Crab Event timer: no DJ at all, the normal music plays on while the crabs still dance).
  // (true / false still mean 'on' / 'near'.)
  setDj(mode) {
    if (mode === true) mode = 'on'; else if (mode === false) mode = 'near';
    if (this.djOn === mode) return;
    this.djOn = mode;
    this.dj.set(false);
    sound.setRave?.(mode !== 'off');
    sound.duckRave?.(mode === 'near');
  }

  // follow the player: each crab has its own spot on a slowly turning ring round them
  update(dt, at, groundAt) {
    this.dj.update(dt, at, groundAt); // (fading out too, after the event)
    if (!this.active) return;
    this.t += dt;
    this.orbit += dt * 0.55;
    this.crabs.forEach((c, i) => {
      const a = this.orbit + (i / COUNT) * Math.PI * 2;
      const tx = at.x + Math.cos(a) * RADIUS, tz = at.z + Math.sin(a) * RADIUS;
      const p = c.root.position;
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      if (d > 60) { p.x = tx; p.z = tz; }  // the player teleported: pop straight there
      else {
        // walk to their spot: faster the further behind they are
        const step = Math.min(d, (10 + d * 3) * dt);
        if (d > 0.001) { p.x += (dx / d) * step; p.z += (dz / d) * step; }
      }
      // stand on the ground near them; over a gap or up on the track, walk at the player's height
      const g = groundAt ? groundAt(p.x, p.z) : 0;
      p.y = Math.abs(g - at.y) < 4 ? g : at.y;
      // always facing the player
      c.root.rotation.y = Math.atan2(at.x - p.x, at.z - p.z);
      // the dance: bob, sway, claws snapping up and down in turn, legs shuffling
      const t = this.t * 7 + c.phase;
      c.lift.position.y = Math.abs(Math.sin(t)) * 0.45;
      c.lift.rotation.z = Math.sin(t * 0.5) * 0.12;
      c.claws[0].rotation.z = 0.35 + Math.sin(t) * 0.55;
      c.claws[1].rotation.z = -0.35 + Math.sin(t + Math.PI) * 0.55;
      c.claws[0].rotation.x = c.claws[1].rotation.x = -0.25;
      for (const l of c.legs) l.g.rotation.z = l.s * Math.sin(t * 2 + l.k) * 0.3;
    });
  }

  dispose() {
    this.scene.remove(this.group);
    this.scene.remove(this.dj.group);
    sound.setRave?.(false);
  }
}
