// The lights on the steel tower by every player's frame: on its top deck a big red rotating beacon
// (a red glass dome on a steel base, with two red beams sweeping round inside it like a warning light),
// and beside it a big floodlight on a bracket, aimed down into the frame, always on: a wide cone of
// warm yellow light pouring down onto the floor of the frame, where it lights a glowing yellow pool.
// The beams and pools are glow (additive, unlit); one real spotlight a frame (no shadows) lights the
// floor of the frame and everything standing in it, so the whole frame is bright inside.

import * as THREE from 'three';

const RED = new THREE.Color('#ff2a1a');
const YELLOW = new THREE.Color('#ffd23a');

// soft textures drawn once: a beam fading out along its length, a round pool fading at its edge
let tex = null;
function textures() {
  if (tex) return tex;
  const beam = document.createElement('canvas');
  beam.width = 4; beam.height = 128;
  let g = beam.getContext('2d');
  let grad = g.createLinearGradient(0, 0, 0, 128);   // canvas top = the cone's top (the lamp: v = 1)
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0.08)');
  g.fillStyle = grad; g.fillRect(0, 0, 4, 128);
  const pool = document.createElement('canvas');
  pool.width = pool.height = 128;
  g = pool.getContext('2d');
  grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  tex = { beam: new THREE.CanvasTexture(beam), pool: new THREE.CanvasTexture(pool) };
  return tex;
}

const glowMat = (map, opacity, color = RED) => new THREE.MeshBasicMaterial({
  color, map, transparent: true, opacity, blending: THREE.AdditiveBlending,
  depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
});

// shared by every tower: they all turn and flash together, like one set of lights on one switch
let shared = null;
function sharedParts() {
  if (shared) return shared;
  const t = textures();
  shared = {
    steel: new THREE.MeshLambertMaterial({ color: '#3a3f47' }),
    steelL: new THREE.MeshLambertMaterial({ color: '#8a939e' }),
    dome: new THREE.MeshBasicMaterial({ color: '#ff3a2a', transparent: true, opacity: 0.72, toneMapped: false, fog: false }),
    core: new THREE.MeshBasicMaterial({ color: '#ffd0c0', toneMapped: false }),
    sweep: glowMat(t.beam, 0.55),
    lens: new THREE.MeshBasicMaterial({ color: '#fff2a8', toneMapped: false }),
    flood: glowMat(t.beam, 0.36, YELLOW),
    pool: glowMat(t.pool, 0.8, YELLOW),
    lensGlow: new THREE.SpriteMaterial({ color: YELLOW, map: t.pool, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }),
    halo: new THREE.SpriteMaterial({ color: RED, map: t.pool, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }),
  };
  return shared;
}

// Builds the lights for one tower whose deck top is at `top`, the flood aimed at the frame's middle
// `aim` (x, z; its floor height comes in update). Returns { group, update(time, floorY) }.
export function buildTowerLights(scene, top, aim, reach = 4.6) {
  const P = sharedParts();
  const group = new THREE.Group();
  group.position.copy(top);
  scene.add(group);

  // ---- the rotating beacon: a steel base, a red glass dome, a hot core, two beams sweeping round
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3, 1.6, 16), P.steel);
  base.position.y = 0.8;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.4, 16), P.steelL);
  ring.position.y = 1.8;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), P.dome);
  dome.position.y = 2;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 1.2, 20, 1, true), P.dome);
  wall.position.y = 1.4;
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), P.core);
  core.position.y = 2.6;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.6, 10), P.steel);
  cap.position.y = 4.6;
  const spin = new THREE.Group();
  spin.position.y = 2.6;
  // a beam: a long cone lying on its side, wide end out, both ways round
  const beamGeo = new THREE.ConeGeometry(7, 34, 20, 1, true);
  beamGeo.translate(0, -17, 0);          // its tip at the origin, opening along -y
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(beamGeo, P.sweep);
    b.rotation.z = s * Math.PI / 2;      // lie it down: pointing out along +x / -x
    b.renderOrder = 3;
    spin.add(b);
  }
  // a glow round the whole beacon
  const halo = new THREE.Sprite(P.halo);
  halo.scale.set(13, 13, 1);
  halo.position.y = 2.6;
  halo.renderOrder = 3;
  // the beacon is big, to suit the tall tower
  const beacon = new THREE.Group();
  beacon.scale.setScalar(1.5);
  beacon.add(base, ring, wall, dome, core, cap, spin, halo);
  group.add(beacon);

  // ---- the floodlight: a bracket off the deck's edge toward the frame, a lamp head aimed down at it
  const toAim = new THREE.Vector3(aim.x - top.x, 0, aim.z - top.z);
  toAim.normalize();
  const lamp = new THREE.Group();
  lamp.position.set(toAim.x * reach, -0.6, toAim.z * reach);
  lamp.scale.setScalar(1.6);
  group.add(lamp);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, reach / 1.6), P.steel);
  arm.position.set(-toAim.x * reach / 3.2, 0, -toAim.z * reach / 3.2);
  arm.rotation.y = Math.atan2(toAim.x, toAim.z);
  lamp.add(arm);
  // the head turns to point at the frame's middle (set each frame as the floor rises with upgrades)
  const head = new THREE.Group();
  lamp.add(head);
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.4, 3), P.steel);
  body.position.z = -0.6;
  const rim = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.8, 0.5), P.steelL);
  rim.position.z = 1;
  const lens = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), P.lens);
  lens.position.z = 1.3;
  for (let k = -1; k <= 1; k++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, 1.6), P.steelL);
    fin.position.set(0, k * 0.8, -2.6);
    head.add(fin);
  }
  const lensGlow = new THREE.Sprite(P.lensGlow);
  lensGlow.scale.set(9, 9, 1);
  lensGlow.position.z = 1.6;
  head.add(body, rim, lens, lensGlow);
  // the cone of light from the lamp to the floor (its length set in update)
  const floodGeo = new THREE.CylinderGeometry(1.4, 26, 1, 28, 1, true);
  floodGeo.translate(0, -0.5, 0);        // top at the origin, hanging down to y = -1
  floodGeo.rotateX(-Math.PI / 2);        // now running along +z: from the lens forward
  const flood = new THREE.Mesh(floodGeo, P.flood);
  flood.position.z = 1.3;
  flood.renderOrder = 3;
  head.add(flood);
  // the pool of light it throws on the floor
  const pool = new THREE.Mesh(new THREE.CircleGeometry(44, 48), P.pool);
  pool.rotation.x = -Math.PI / 2;
  pool.renderOrder = 2;
  scene.add(pool);
  // the real light: a warm yellow spotlight from the lamp, its cone just covering the frame
  const spot = new THREE.SpotLight('#ffd76a', 2.2, 0, 0.3, 0.5, 0);
  spot.castShadow = false;
  scene.add(spot, spot.target);
  for (const o of [group, pool]) o.traverse((m) => { m.frustumCulled = false; m.userData.noCull = true; });

  const lampWorld = new THREE.Vector3(), target = new THREE.Vector3();
  let lastFloor = null;
  return {
    group,
    update(time, floorY = 0) {
      spin.rotation.y = time * 4.2;
      if (floorY !== lastFloor) {
        lastFloor = floorY;
        pool.position.set(aim.x, floorY + 0.15, aim.z);
        group.updateMatrixWorld(true);
        lamp.getWorldPosition(lampWorld);
        target.set(aim.x, floorY, aim.z);
        head.lookAt(target);
        spot.position.copy(lampWorld);
        spot.target.position.copy(target);
        spot.angle = Math.atan2(47, lampWorld.distanceTo(target));
        flood.scale.set(1, 1, Math.max(1, lampWorld.distanceTo(target) / 1.6 - 1.3)); // (the lamp is scaled 1.6)
      }
    },
  };
}

// Set once a frame for all of them together: the beacon's glow pulses as its beams sweep round, and
// the yellow floodlight stays on, only shimmering a little like a hot lamp.
export function flashTowerLights(time) {
  if (!shared) return;
  const shimmer = 0.94 + 0.06 * Math.sin(time * 11) * Math.sin(time * 3.7);
  shared.flood.opacity = 0.36 * shimmer;
  shared.pool.opacity = 0.8 * shimmer;
  const pulse = 0.6 + 0.4 * Math.abs(Math.sin(time * 4.2));
  shared.halo.opacity = 0.5 + 0.5 * pulse;
  shared.core.color.setRGB(1, 0.6 + 0.3 * pulse, 0.5 + 0.3 * pulse);
}

// A big floodlight on top of a track wall, aimed down at a stage's egg place: a steel arm out from the
// wall top, a lamp head turned to the eggs, a wide cone of the same warm yellow light pouring down and
// a bright pool round the eggs. Built into parent (the stage's group, so it hides with the stage).
// Returns where the lamp is and what it aims at (the stage's one real spotlight uses them).
export function buildWallFlood(parent, from, aim, radius = 30) {
  const P = sharedParts();
  const group = new THREE.Group();
  group.position.copy(from);
  parent.add(group);
  const dir = new THREE.Vector3(aim.x - from.x, 0, aim.z - from.z).normalize();
  // the arm out from the wall and a post under it
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 6), P.steel);
  arm.position.set(dir.x * 3, 0, dir.z * 3);
  arm.rotation.y = Math.atan2(dir.x, dir.z);
  const post = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6, 1.4), P.steel);
  post.position.y = -3;
  group.add(arm, post);
  // the lamp head at the arm's end, turned to the eggs
  const head = new THREE.Group();
  head.position.set(dir.x * 6, 0, dir.z * 6);
  group.add(head);
  const body = new THREE.Mesh(new THREE.BoxGeometry(5.5, 5.5, 4.4), P.steel);
  body.position.z = -1;
  const rim = new THREE.Mesh(new THREE.BoxGeometry(6.2, 6.2, 0.8), P.steelL);
  rim.position.z = 1.5;
  const lens = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), P.lens);
  lens.position.z = 1.95;
  const glow = new THREE.Sprite(P.lensGlow);
  glow.scale.set(16, 16, 1);
  glow.position.z = 2.3;
  for (let k = -1; k <= 1; k++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.3, 2.4), P.steelL);
    fin.position.set(0, k * 1.4, -4);
    head.add(fin);
  }
  head.add(body, rim, lens, glow);
  group.updateMatrixWorld(true);
  const lampWorld = new THREE.Vector3();
  head.getWorldPosition(lampWorld);
  const target = new THREE.Vector3(aim.x, aim.y || 0, aim.z);
  head.lookAt(target);
  // the cone of light down to the eggs, and its pool round them
  const len = lampWorld.distanceTo(target) - 2;
  const coneGeo = new THREE.CylinderGeometry(2.2, radius * 0.85, 1, 32, 1, true);
  coneGeo.translate(0, -0.5, 0);
  coneGeo.rotateX(-Math.PI / 2);
  const cone = new THREE.Mesh(coneGeo, P.flood);
  cone.position.z = 2;
  cone.scale.set(1, 1, len);
  cone.renderOrder = 3;
  head.add(cone);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), P.pool);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(aim.x, (aim.y || 0) + 0.18, aim.z);
  pool.renderOrder = 2;
  parent.add(pool);
  return { lamp: lampWorld, target, radius };
}
