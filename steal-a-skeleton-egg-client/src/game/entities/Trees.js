// Blocky decoration: round-ish trees made of green cubes on a brown trunk, bushes, grey rocks and
// little flowers. All baked into shared meshes by the caller (pass a Voxels / ChunkedVoxels).

import { shade } from '../util/geometry.js';

const LEAF = ['#43c834', '#4fd23a', '#3bb52e'];

// A tree like the garden's: a short thick trunk and a big leafy block with smaller blocks round it.
export function addTree(vox, x, z, scale = 1, rand = Math.random) {
  const s = scale;
  const leaf = LEAF[Math.floor(rand() * LEAF.length)];
  const trunkH = 6 * s;
  vox.box(x, 0, z, 1.8 * s, trunkH, 1.8 * s, '#7a4a2a');
  vox.box(x, 0, z, 2.6 * s, 1.2 * s, 2.6 * s, '#6a3e22'); // roots
  const y = trunkH - 0.6 * s;
  vox.box(x, y, z, 8 * s, 5.5 * s, 8 * s, leaf);
  vox.box(x, y + 5.5 * s, z, 5.6 * s, 2.2 * s, 5.6 * s, shade(leaf, 1.12));
  vox.box(x + 3.6 * s, y + 0.8 * s, z + 0.6 * s, 2.6 * s, 3.4 * s, 4.4 * s, shade(leaf, 0.93));
  vox.box(x - 3.4 * s, y + 1.2 * s, z - 0.8 * s, 2.4 * s, 3 * s, 4 * s, shade(leaf, 0.95));
  vox.box(x + 0.6 * s, y + 1 * s, z + 3.6 * s, 4.2 * s, 3.2 * s, 2.4 * s, shade(leaf, 0.97));
  vox.box(x - 0.8 * s, y + 0.6 * s, z - 3.6 * s, 4 * s, 3 * s, 2.2 * s, shade(leaf, 0.9));
}

export function addBush(vox, x, z, scale = 1, rand = Math.random) {
  const s = scale;
  const leaf = LEAF[Math.floor(rand() * LEAF.length)];
  vox.box(x, 0, z, 4 * s, 2.6 * s, 3.6 * s, leaf);
  vox.box(x + 1.4 * s, 0, z + 0.8 * s, 2.6 * s, 3.2 * s, 2.4 * s, shade(leaf, 1.1));
  vox.box(x - 1.2 * s, 0, z - 0.6 * s, 2.2 * s, 2 * s, 2.2 * s, shade(leaf, 0.92));
}

export function addRock(vox, x, z, scale = 1) {
  const s = scale;
  vox.box(x, 0, z, 3 * s, 1.6 * s, 2.4 * s, '#c9d1da');
  vox.box(x + 0.5 * s, 1.6 * s, z - 0.2 * s, 1.8 * s, 0.9 * s, 1.6 * s, '#e2e8ee');
  vox.box(x - 1.2 * s, 0, z + 0.6 * s, 1.4 * s, 1 * s, 1.4 * s, '#b4bdc7');
}

export function addFlower(vox, x, z, color) {
  vox.box(x, 0, z, 0.25, 1.1, 0.25, '#2f9e2a');
  vox.box(x, 1.1, z, 0.9, 0.5, 0.9, color);
  vox.box(x, 1.2, z, 0.4, 0.4, 0.4, '#ffe14a');
}

// A tall sunflower: a green stem with two leaves and a big yellow head (brown middle) turned to face
// `facing` (radians about y, 0 = towards +z).
export function addSunflower(vox, x, z, scale = 1, facing = 0) {
  const s = scale;
  const h = 4.6 * s;
  vox.box(x, 0, z, 0.45 * s, h, 0.45 * s, '#3a9e2c');
  vox.box(x + 0.7 * s, h * 0.35, z, 1.2 * s, 0.25 * s, 0.7 * s, '#4cc23a', { rz: 0.4 });
  vox.box(x - 0.7 * s, h * 0.55, z, 1.2 * s, 0.25 * s, 0.7 * s, '#43b834', { rz: -0.4 });
  const fx = Math.sin(facing), fz = Math.cos(facing);
  const cx = x + fx * 0.3 * s, cz = z + fz * 0.3 * s, cy = h - 0.4 * s;
  // petals: a yellow square with four more sticking out of its sides, then the brown middle
  vox.box(cx, cy, cz, 2.6 * s, 2.6 * s, 0.3 * s, '#ffd21f', { ry: facing });
  vox.box(cx, cy - 0.5 * s, cz, 1.4 * s, 3.6 * s, 0.25 * s, '#ffbf1a', { ry: facing });
  vox.box(cx, cy + 0.6 * s, cz, 3.6 * s, 1.4 * s, 0.25 * s, '#ffbf1a', { ry: facing });
  vox.box(cx + fx * 0.15 * s, cy + 0.55 * s, cz + fz * 0.15 * s, 1.5 * s, 1.5 * s, 0.35 * s, '#7a4a1e', { ry: facing });
  vox.box(cx + fx * 0.3 * s, cy + 0.85 * s, cz + fz * 0.3 * s, 0.7 * s, 0.7 * s, 0.2 * s, '#5a3412', { ry: facing });
}

// A lily pad floating on water, sometimes with a pink flower.
export function addLilyPad(vox, x, y, z, rand = Math.random) {
  const r = 1 + rand() * 0.6;
  vox.box(x, y, z, r * 1.6, 0.12, r * 1.6, '#3fb82c', { ry: rand() * 3 });
  if (rand() < 0.5) {
    vox.box(x + 0.2, y + 0.12, z, 0.8, 0.45, 0.8, '#ff7ac0', { ry: 0.6 });
    vox.box(x + 0.2, y + 0.45, z, 0.35, 0.2, 0.35, '#ffe14a');
  }
}
