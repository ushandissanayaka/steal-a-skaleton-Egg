// The walls round the Starting Place, in the reference video's look: tall smooth walls of pale
// lavender studded blocks, with square pillars standing out of the face at even steps and rising
// over the top, a ledge round the top and a darker plinth along the foot. Along the front edge of
// the top runs a black iron railing of upright bars with spiked tips.
//
// Only the look is new: the walls stand where they always stood (round the Starting Place, with the
// opening in the north wall onto the track), as tall and as thick, and block the same ground.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { WORLD } from '../../shared/gameData.js';

// the Starting Place's colours: pale lavender
const LAVENDER = { wall: '#a39ade', top: '#b9b1ea', plinth: '#867cc8', pillar: '#ada4e4', cap: '#c8c0f2' };
const IRON = '#15151c';

const PILLAR_STEP = 64;        // pillars about this far apart along a wall
const PILLAR_W = 7;            // a pillar's width
const PILLAR_OUT = 2.6;        // how far it stands out of the face
const PILLAR_RISE = 9;         // how far it rises over the top of the wall
const BAR_GAP = 2.2;           // the railing's upright bars
const RAIL_H = 7;              // the railing's height
const RAIL_IN = 1.6;           // how far back from the face it stands


// Points along u from a to b, evenly spaced about step apart, both ends included.
function stepsAlong(a, b, step) {
  const n = Math.max(1, Math.round((b - a) / step));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}

// Where the pillars stand along a wall running from..to (their middles), so things hung on the wall
// can sit in the gaps between them.
export function pillarsAlong(from, to) {
  return stepsAlong(from + PILLAR_W / 2, to - PILLAR_W / 2, PILLAR_STEP);
}
export const PILLAR_WIDTH = PILLAR_W;

// Builds every Starting Place wall. Returns { group, update(dt) }.
export function buildPlazaWalls(scene, physics) {
  const { startHalfX: S, southZ, lineZ, openingHalf: O, wallThickness: T } = WORLD;
  // the side walls run the whole depth; the south wall and the two pieces of the north wall either
  // side of the opening reach into the corners (endFrom / endTo), so the corners are solid
  return buildStudWalls(scene, physics, [
    { along: 'z', at: -S, n: 1, from: lineZ, to: southZ, endFrom: T, endTo: T },
    { along: 'z', at: S, n: -1, from: lineZ, to: southZ, endFrom: T, endTo: T },
    { along: 'x', at: southZ, n: -1, from: -S, to: S },
    { along: 'x', at: lineZ, n: 1, from: -S, to: -O },
    { along: 'x', at: lineZ, n: 1, from: O, to: S },
  ], LAVENDER);
}

// Studded walls with pillars and a spiked iron railing along the top, in the colours given
// ({ wall, top, plinth, pillar, cap }): the Starting Place's, and the two bonus stages' (BonusStages.js).
// walls: [{ along, at, n, from, to, endFrom, endTo }] (see wall below). Returns { group, update(dt) }.
export function buildStudWalls(scene, physics, walls, C, { height = WORLD.wallHeight } = {}) {
  const { wallThickness: T } = WORLD, H = height;
  const WALL = C.wall, WALL_TOP = C.top, PLINTH = C.plinth, PILLAR = C.pillar, PILLAR_CAP = C.cap;
  const body = new Voxels();   // studded: the wall, pillars, ledges
  const iron = new Voxels();   // smooth black: the railing
  const spikes = [];           // matrices of the spiked tips

  // One wall. along: 'x' or 'z'; at: where its face is; n: +1 / -1, the way out of the face (into the
  // Starting Place) along the other axis; from..to along it. The body runs back T from the face.
  // pillarsAt: where the pillars stand (u values).
  const wall = ({ along, at, n, from, to, endFrom = 0, endTo = 0 }) => {
    // a box given in wall terms: u along the wall, o out from the face (o < 0 is inside the wall)
    const box = (vox, u, y, o, w, h, d, color, opts) => {
      if (along === 'x') vox.box(u, y, at + n * o, w, h, d, color, opts);
      else vox.box(at + n * o, y, u, d, h, w, color, opts);
    };
    const point = (u, o) => (along === 'x' ? { x: u, z: at + n * o } : { x: at + n * o, z: u });
    const a = from - endFrom, b = to + endTo, len = b - a, mid = (a + b) / 2;

    // the body, its plinth, and the ledge round its top
    box(body, mid, 0, -T / 2, len, H, T, WALL);
    box(body, (from + to) / 2, 0, 0.4, to - from, 2.6, 0.8, PLINTH);
    box(body, mid, H - 2.2, 0.5, len, 2.2, 1.0, WALL_TOP);
    box(body, mid, H, -T / 2 + 0.6, len + 1.2, 0.6, T + 1.2, WALL_TOP);

    // the pillars, standing out of the face and rising over the top
    const us = pillarsAlong(from, to);
    for (const u of us) {
      box(body, u, 0, PILLAR_OUT / 2 - 1, PILLAR_W, H + PILLAR_RISE, PILLAR_OUT + 2, PILLAR);
      box(body, u, 0, PILLAR_OUT / 2 - 1, PILLAR_W + 1.2, 3.2, PILLAR_OUT + 3.2, PLINTH);
      box(body, u, H + PILLAR_RISE, PILLAR_OUT / 2 - 1, PILLAR_W + 1.4, 1.4, PILLAR_OUT + 3.4, PILLAR_CAP);
      box(body, u, H + PILLAR_RISE + 1.4, PILLAR_OUT / 2 - 1, PILLAR_W - 1.6, 0.8, PILLAR_OUT + 0.6, PILLAR_CAP);
      const p0 = point(u - PILLAR_W / 2, 0), p1 = point(u + PILLAR_W / 2, PILLAR_OUT);
      physics.addBox(Math.min(p0.x, p1.x), Math.max(p0.x, p1.x), Math.min(p0.z, p1.z), Math.max(p0.z, p1.z));
    }

    // between every two pillars: the iron railing
    const y0 = H + 0.6;
    for (let i = 0; i < us.length - 1; i++) {
      const u0 = us[i] + PILLAR_W / 2, u1 = us[i + 1] - PILLAR_W / 2, span = u1 - u0;
      if (span < 2) continue;
      const um = (u0 + u1) / 2;
      // two rails along it, and upright bars with spikes
      for (const y of [y0 + 0.8, y0 + RAIL_H - 1.6]) box(iron, um, y, -RAIL_IN, span, 0.45, 0.45, IRON);
      for (const u of stepsAlong(u0 + 0.6, u1 - 0.6, BAR_GAP)) {
        box(iron, u, y0, -RAIL_IN, 0.32, RAIL_H, 0.32, IRON);
        const p = point(u, -RAIL_IN);
        spikes.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, y0 + RAIL_H + 0.5, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 4, 0)), new THREE.Vector3(1, 1, 1)));
      }
    }
  };

  walls.forEach(wall);

  const group = new THREE.Group();
  group.add(body.mesh());
  group.add(iron.mesh({ flat: true }));
  const spikeMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.42, 1.4, 4), new THREE.MeshLambertMaterial({ color: IRON }), spikes.length);
  spikes.forEach((m, i) => spikeMesh.setMatrixAt(i, m));
  spikeMesh.castShadow = true;
  group.add(spikeMesh);
  for (const o of group.children) o.userData.noCull = true;
  scene.add(group);

  return { group, update() {} };
}
