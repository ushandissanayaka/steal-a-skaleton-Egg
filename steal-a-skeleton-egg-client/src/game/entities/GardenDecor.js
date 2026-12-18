// Little garden pieces round each frame's lifting spot, as in the reference video: small flowers
// (a stem, two leaves, five petals round a yellow middle), round leafy bushes with flowers on them,
// red-capped mushrooms with white spots, and tufts of grass blades.
//
// Flowers, mushrooms and grass are baked into a Voxels (pass one in); bushes are low-poly meshes
// (faceted, like the video's) added to a group you pass in.

import * as THREE from 'three';
import { shade } from '../util/geometry.js';

export const PETALS = ['#ffffff', '#ff8fd0', '#c58bff', '#ffd6f0', '#ffe14a'];

// A small flower: stem, two leaves, five petals round a yellow middle. size ~ 1 is ankle high.
export function addSmallFlower(vox, x, z, color, size = 1, rand = Math.random) {
  const s = size;
  const h = (0.9 + rand() * 0.5) * s;
  vox.box(x, 0, z, 0.12 * s, h, 0.12 * s, '#3fae2a');
  vox.box(x + 0.18 * s, h * 0.35, z, 0.36 * s, 0.08 * s, 0.18 * s, '#4cc23a', { rz: 0.5 });
  vox.box(x - 0.18 * s, h * 0.55, z, 0.36 * s, 0.08 * s, 0.18 * s, '#4cc23a', { rz: -0.5 });
  const turn = rand() * Math.PI;
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * Math.PI * 2;
    vox.box(x + Math.cos(a) * 0.22 * s, h, z + Math.sin(a) * 0.22 * s, 0.3 * s, 0.07 * s, 0.2 * s, color, { ry: -a, rz: 0.25 });
  }
  vox.box(x, h + 0.02, z, 0.16 * s, 0.1 * s, 0.16 * s, '#ffd21f');
}

// A red mushroom: white stem, a stepped red cap with white spots.
export function addMushroom(vox, x, z, size = 1) {
  const s = size;
  vox.box(x, 0, z, 0.3 * s, 0.55 * s, 0.3 * s, '#f4efe4');
  vox.box(x, 0.5 * s, z, 0.95 * s, 0.3 * s, 0.95 * s, '#e8322e');
  vox.box(x, 0.8 * s, z, 0.65 * s, 0.18 * s, 0.65 * s, '#f0443a');
  vox.box(x + 0.25 * s, 0.68 * s, z + 0.3 * s, 0.18 * s, 0.14 * s, 0.1 * s, '#ffffff');
  vox.box(x - 0.3 * s, 0.68 * s, z - 0.05 * s, 0.1 * s, 0.14 * s, 0.18 * s, '#ffffff');
  vox.box(x + 0.05 * s, 0.98 * s, z - 0.1 * s, 0.16 * s, 0.03 * s, 0.16 * s, '#ffffff');
}

// A tuft of thin grass blades leaning outwards.
export function addGrassTuft(vox, x, z, size = 1, rand = Math.random) {
  const n = 4 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand();
    const h = (0.7 + rand() * 0.8) * size;
    const c = rand() < 0.5 ? '#4fd23a' : '#6fe84a';
    vox.box(x + Math.cos(a) * 0.12, 0, z + Math.sin(a) * 0.12, 0.1 * size, h, 0.05 * size, c, { ry: -a, rz: Math.cos(a) * 0.35, rx: Math.sin(a) * 0.35 });
  }
}

// A round faceted bush with a few flowers resting on it.
const bushMats = new Map();
export function addFlowerBush(group, x, z, size = 1, rand = Math.random) {
  const key = 'bush';
  if (!bushMats.has(key)) bushMats.set(key, new THREE.MeshLambertMaterial({ color: '#4fd84a', flatShading: true }));
  const mat = bushMats.get(key);
  const bush = new THREE.Group();
  const blobs = [[0, 0.7, 0, 1], [0.7, 0.5, 0.3, 0.75], [-0.6, 0.45, -0.2, 0.7]];
  for (const [bx, by, bz, r] of blobs) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * size, 0), mat);
    m.position.set(bx * size, by * size, bz * size);
    m.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    m.scale.y = 0.85;
    m.castShadow = true;
    bush.add(m);
  }
  // flowers on top
  const petalMat = (c) => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.15 });
  const n = 2 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const c = PETALS[Math.floor(rand() * PETALS.length)];
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.28 * size, 5), petalMat(c));
    const a = rand() * Math.PI * 2;
    f.position.set(Math.cos(a) * 0.55 * size, (1.15 + rand() * 0.25) * size, Math.sin(a) * 0.55 * size);
    f.rotation.set(-Math.PI / 2 + (rand() - 0.5) * 0.8, 0, rand() * 3);
    const mid = new THREE.Mesh(new THREE.CircleGeometry(0.09 * size, 8), petalMat('#ffd21f'));
    mid.position.z = 0.01;
    f.add(mid);
    bush.add(f);
  }
  bush.position.set(x, 0, z);
  bush.rotation.y = rand() * Math.PI * 2;
  group.add(bush);
  return bush;
}

export const shadeGrass = (c, k) => shade(c, k);
