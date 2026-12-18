// The ground of the whole world (big light/dark checker tiles) and the track's first stage, the
// garden of the Grass Zone: trees and sunflowers, bushes and flowers, and a little canal that zigzags
// across it from wall to wall in blocky steps, with a small arched wooden bridge over the middle.
//
// Like the reference video, one zone does not end in a straight line: near the border the next
// zone's tiles creep in along a wavy, ragged edge and the two mix for a few tiles.

import * as THREE from 'three';
import { ChunkedVoxels } from '../util/bake.js';
import { WORLD, ZONES, canalRuns, canalZ, inCanal } from '../../shared/gameData.js';
import { rng, shade, mix } from '../util/geometry.js';
import { addBush, addRock, addFlower, addSunflower, addLilyPad } from './Trees.js';
import { RealTrees } from './RealTrees.js';
import { onTemple } from './Temple.js';

const ROAD_HALF = 24; // the middle lane kept clear of trees (as on Grow's track)
// The video's ground: big squares in a checker of yellow-lime and bright green.
const GRASS_GROUND = ['#4fa848', '#4ca446']; // the Starting Place's own green, the reference video's even studded green (each stage has its own)
const TILE = 16;  // one big square
const SUB = 4;    // each big square is a 4 x 4 grid of small tiles

// The pattern drawn over every big square (grey, multiplied with its colour), like the reference
// video's ground: rows of little raised plates with rounded corners, each row set half a plate along
// from the last, every plate lit along its top edge and shadowed along its bottom edge.
let detail = null;
function detailTexture() {
  if (detail) return detail;
  const N = 256, U = N / TILE; // pixels per world unit
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = 'rgb(232,232,232)';
  g.fillRect(0, 0, N, N);
  const rand = rng(21);
  // soft light blotches, so the field is not flat
  for (let i = 0; i < 14; i++) {
    const x = rand() * N, y = rand() * N, r = 30 + rand() * 50;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(255,255,255,0.22)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, N, N);
  }
  const PW = 2.7 * U, PD = 1.35 * U, SX = 4 * U, SZ = 2 * U, R = 5;
  const rr = (x, y, w, h) => {
    g.beginPath();
    g.moveTo(x + R, y); g.lineTo(x + w - R, y); g.quadraticCurveTo(x + w, y, x + w, y + R);
    g.lineTo(x + w, y + h - R); g.quadraticCurveTo(x + w, y + h, x + w - R, y + h);
    g.lineTo(x + R, y + h); g.quadraticCurveTo(x, y + h, x, y + h - R);
    g.lineTo(x, y + R); g.quadraticCurveTo(x, y, x + R, y); g.closePath();
  };
  for (let row = 0; row < N / SZ; row++) {
    const off = row % 2 ? SX / 2 : 0;
    for (let col = -1; col < N / SX + 1; col++) {
      const x = col * SX + off + (SX - PW) / 2, y = row * SZ + (SZ - PD) / 2;
      rr(x, y + 3, PW, PD); g.fillStyle = 'rgba(0,50,0,0.28)'; g.fill();      // its shadow
      rr(x, y, PW, PD); g.fillStyle = 'rgb(246,246,246)'; g.fill();
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x + R, y + 1, PW - 2 * R, 3); // the lit top edge
      rr(x, y, PW, PD); g.strokeStyle = 'rgba(0,60,0,0.3)'; g.lineWidth = 2; g.stroke();
    }
  }
  detail = new THREE.CanvasTexture(c);
  detail.wrapS = detail.wrapT = THREE.RepeatWrapping;
  detail.anisotropy = 8;
  return detail;
}

function colorTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

// A ground plane: map holds one pixel per big square; the detail pattern repeats once per square.
function plane(scene, minX, maxX, minZ, maxZ, map, cols, rows) {
  const mat = new THREE.MeshLambertMaterial({ map });
  const detailMap = detailTexture();
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.detailMap = { value: detailMap };
    shader.uniforms.squares = { value: new THREE.Vector2(cols, rows) };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D detailMap;\nuniform vec2 squares;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= texture2D(detailMap, vMapUv * squares).rgb * 1.16;');
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX, maxZ - minZ), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((minX + maxX) / 2, 0, (minZ + maxZ) / 2);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

// One square's colour: its checker colour, each a touch different (some yellower, some greener).
// Like the video: the checker's green and yellow-green, with many squares pulled towards a light
// fresh green or a sunny yellow, so the field reads as a soft mix of the three.
const LIGHT_GREEN = '#8cf24a';
const SUN_YELLOW = '#d8f54e';
// grassy = false (every zone but the grass): each square only a touch lighter or darker, and in
// the desert a few pulled towards a warm orange sand.
function squareColor(color, rand, zone = null) {
  let c = shade(color, 0.96 + rand() * 0.08);
  const r = rand();
  if (!zone || zone.studs) return c; // the green ground of the Starting Place and the first stages: one even green
  if (zone && zone.id !== 1 && !zone.grassy) {
    if (zone.desert && r < 0.25) c = mix(c, '#f6cf8a', 0.25 + rand() * 0.3);
    return c;
  }
  if (r < 0.38) c = mix(c, LIGHT_GREEN, 0.35 + rand() * 0.4);
  else if (r < 0.55) c = mix(c, SUN_YELLOW, 0.2 + rand() * 0.25);
  return c;
}

// The plaza: the same checker, lined up so the track carries straight on from it.
function plazaGround(scene) {
  const { startHalfX: S, southZ, lineZ } = WORLD;
  const half = Math.ceil(S / TILE);
  const cols = half * 2, rows = Math.ceil((southZ - lineZ) / TILE);
  const c = document.createElement('canvas');
  c.width = cols; c.height = rows;
  const g = c.getContext('2d');
  const rand = rng(5);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    // row j counts from the north edge (lineZ)
    g.fillStyle = squareColor(GRASS_GROUND[(i + j) % 2], rand);
    g.fillRect(i, j, 1, 1);
  }
  return plane(scene, -half * TILE, half * TILE, lineZ, lineZ + rows * TILE, colorTexture(c), cols, rows);
}

// Which zone's colours a track square takes: its own, unless it is near a border, where the border
// wanders in a wave across the track and each square is pushed a little either way at random.
function tileZone(x, z, rand) {
  for (const zone of ZONES) {
    if (zone.id === 1) continue;
    const edge = zone.maxZ
      + Math.sin(x / 23 + zone.id * 1.7) * 10
      + Math.sin(x / 9.5 + zone.id) * 5;
    if (Math.abs(z - edge) > 48) continue;
    const jitter = (rand() - 0.5) * TILE * 2.2;
    const inNext = z + jitter < edge;
    const prev = ZONES[zone.id - 2];
    return { zone: inNext ? zone : prev, other: inNext ? prev : zone, near: Math.abs(z + jitter - edge) < TILE * 0.6 };
  }
  const zone = ZONES.find((zn) => z > zn.minZ) || ZONES[ZONES.length - 1];
  return { zone };
}


// The whole track in one texture, one pixel per square, so the borders can mix square by square.
function trackGround(scene) {
  const { halfX: X, lineZ, northZ } = WORLD;
  const half = Math.ceil(X / TILE);
  const cols = half * 2;
  const rows = Math.ceil((lineZ - northZ) / TILE);
  const c = document.createElement('canvas');
  c.width = cols; c.height = rows;
  const g = c.getContext('2d');
  const rand = rng(77);
  const north = lineZ - rows * TILE;
  for (let r = 0; r < rows; r++) {
    const z = north + (r + 0.5) * TILE;
    // the checker counts from lineZ so it runs on from the plaza's without a break
    const row = Math.round((lineZ - z - TILE / 2) / TILE);
    for (let i = 0; i < cols; i++) {
      const x = -half * TILE + (i + 0.5) * TILE;
      const t = tileZone(x, z, rand);
      const k = (i + row + 1) % 2;
      let color = t.zone.ground[k];
      // right on the border some squares are half way between the two
      if (t.near && rand() < 0.5) color = mix(color, t.other.ground[k], 0.45);
      g.fillStyle = squareColor(color, rand, t.zone);
      g.fillRect(i, r, 1, 1);
    }
  }
  return plane(scene, -half * TILE, half * TILE, north, lineZ, colorTexture(c), cols, rows);
}

export function buildGround(scene) {
  return [plazaGround(scene), trackGround(scene)];
}

// ---------------------------------------------------------------- the canal and its bridge

const WATER = '#43b6f7';
const WATER_DEEP = '#2f9ce8';
const BRICK = '#cf6a3d';
const STONE = '#d4e6f2';

// The water's edges, as straight segments a little outside the water ({ x0, z0, x1, z1 }).
function canalBanks(zone) {
  const runs = canalRuns(zone);
  const h = zone.canal.width / 2;
  const e = 0.9;
  const out = [];
  let lowStart = runs[0].x0, highStart = runs[0].x0;
  runs.forEach((r, i) => {
    const n = runs[i + 1];
    let lowEnd = r.x1, highEnd = r.x1;
    if (n) {
      const up = n.z > r.z; // the canal steps towards +z
      lowEnd = up ? r.x1 + h : r.x1 - h;
      highEnd = up ? r.x1 - h : r.x1 + h;
      // the two sides of the short piece joining this run to the next
      if (up) {
        out.push({ x0: r.x1 + h + e, z0: r.z - h - e, x1: r.x1 + h + e, z1: n.z - h - e });
        out.push({ x0: r.x1 - h - e, z0: r.z + h + e, x1: r.x1 - h - e, z1: n.z + h + e });
      } else {
        out.push({ x0: r.x1 - h - e, z0: n.z - h - e, x1: r.x1 - h - e, z1: r.z - h - e });
        out.push({ x0: r.x1 + h + e, z0: n.z + h + e, x1: r.x1 + h + e, z1: r.z + h + e });
      }
    }
    out.push({ x0: lowStart, z0: r.z - h - e, x1: lowEnd, z1: r.z - h - e });
    out.push({ x0: highStart, z0: r.z + h + e, x1: highEnd, z1: r.z + h + e });
    lowStart = lowEnd; highStart = highEnd;
  });
  return out;
}

export function buildCanal(vox, zone, rand) {
  const runs = canalRuns(zone);
  const h = zone.canal.width / 2;
  const rects = [];
  runs.forEach((r, i) => {
    rects.push({ minX: r.x0, maxX: r.x1, minZ: r.z - h, maxZ: r.z + h });
    const n = runs[i + 1];
    if (n) rects.push({ minX: r.x1 - h, maxX: r.x1 + h, minZ: Math.min(r.z, n.z) - h, maxZ: Math.max(r.z, n.z) + h });
  });
  for (const q of rects) {
    vox.box((q.minX + q.maxX) / 2, -0.3, (q.minZ + q.maxZ) / 2, q.maxX - q.minX, 0.4, q.maxZ - q.minZ, zone.canal.water || WATER);
    // a darker channel down the middle
    vox.box((q.minX + q.maxX) / 2, -0.28, (q.minZ + q.maxZ) / 2, q.maxX - q.minX - 4, 0.4, q.maxZ - q.minZ - 5, zone.canal.deep || WATER_DEEP);
  }

  // the edging: chunky orange bricks of uneven lengths, with a pale stone now and then
  for (const s of canalBanks(zone)) {
    const along = s.x0 === s.x1 ? 'z' : 'x';
    const a0 = along === 'x' ? s.x0 : s.z0, a1 = along === 'x' ? s.x1 : s.z1;
    let a = Math.min(a0, a1);
    const end = Math.max(a0, a1);
    while (a < end - 0.2) {
      const len = Math.min(end - a, 2 + rand() * 2.4);
      const stone = rand() < 0.13;
      const color = stone ? (zone.canal.edgeStone || STONE) : shade(zone.canal.edge || BRICK, 0.88 + rand() * 0.2);
      const hgt = stone ? 1.1 : 0.55 + rand() * 0.35;
      const off = (rand() - 0.5) * 0.4;
      const mid = a + len / 2;
      if (along === 'x') vox.box(mid, -0.1, s.z0 + off, len - 0.12, hgt, 1.7, color);
      else vox.box(s.x0 + off, -0.1, mid, 1.7, hgt, len - 0.12, color);
      a += len;
    }
  }

  // pale rocks poking out of the water by the banks, and lily pads
  for (const r of runs) {
    for (let x = r.x0 + 3; x < r.x1 - 3; x += 5 + rand() * 9) {
      const side = rand() < 0.5 ? -1 : 1;
      if (rand() < 0.55) vox.box(x, -0.2, r.z + side * (h - 1.2), 1.6 + rand() * 1.4, 0.7 + rand() * 0.4, 1.4 + rand(), STONE);
      else if (rand() < 0.5 && zone.canal.lilies) addLilyPad(vox, x, 0.12, r.z + (rand() - 0.5) * (h * 1.2), rand);
    }
  }
  return rects;
}

// The little arched wooden bridge: planks across the deck rising and falling in a gentle curve,
// red-brown posts along both sides with rope hanging between them.
export function buildBridge(vox, zone, physics) {
  const b = zone.bridge;
  const cz = canalZ(zone, b.x);
  const z0 = cz + b.span / 2; // south end
  const slices = 16;
  const sliceD = b.span / slices;
  const heightAt = (z) => {
    const t = (z0 - z) / b.span;
    return t <= 0 || t >= 1 ? 0 : Math.sin(t * Math.PI) * b.rise;
  };
  const PLANKS = ['#dca368', '#c98c51', '#e3b07a', '#bf8048'];
  for (let i = 0; i < slices; i++) {
    const za = z0 - i * sliceD;
    const zb = za - sliceD;
    const ya = heightAt(za + 0.001), yb = heightAt(zb - 0.001);
    const y = (ya + yb) / 2;
    const rx = Math.atan2(yb - ya, sliceD);
    const zc = (za + zb) / 2;
    // each plank a little shorter or longer than the next
    vox.box(b.x + ((i * 5) % 3 - 1) * 0.25, y - 0.4, zc, b.width - 0.6 + (i % 3) * 0.4, 0.55, sliceD - 0.22, PLANKS[i % 4], { rx });
    for (const s of [-1, 1]) vox.box(b.x + s * (b.width / 2 - 1.2), y - 1.2, zc, 1, 0.8, sliceD + 0.1, '#8a4f2a', { rx });
  }
  // posts with rope between them
  const post = '#a5462c';
  for (const s of [-1, 1]) {
    const px = b.x + s * (b.width / 2 - 0.2);
    const posts = [];
    for (let i = 0; i <= slices; i += 4) {
      const z = z0 - i * sliceD;
      const top = heightAt(z) + 3.2;
      vox.box(px, heightAt(z) - 1.2, z, 0.9, 4.4, 0.9, post);
      vox.box(px, top, z, 1.1, 0.35, 1.1, shade(post, 1.2));
      posts.push({ z, top });
    }
    for (let p = 0; p < posts.length - 1; p++) {
      const A = posts[p], B = posts[p + 1];
      for (const lift of [0, -1.2]) {
        const n = 8;
        for (let k = 0; k < n; k++) {
          const t0 = k / n, t1 = (k + 1) / n;
          const ya = A.top + (B.top - A.top) * t0 - Math.sin(t0 * Math.PI) * 0.7 + lift;
          const yb = A.top + (B.top - A.top) * t1 - Math.sin(t1 * Math.PI) * 0.7 + lift;
          const za = A.z + (B.z - A.z) * t0, zb = A.z + (B.z - A.z) * t1;
          vox.box(px, (ya + yb) / 2 - 0.12, (za + zb) / 2, 0.22, 0.24, Math.abs(zb - za) + 0.08, '#efd9a7', { rx: Math.atan2(yb - ya, Math.abs(zb - za)) });
        }
      }
    }
  }
  physics.addSurface(b.x - b.width / 2, b.x + b.width / 2, z0 - b.span, z0, (x, z) => heightAt(z));
  physics.addBox(b.x - b.width / 2 - 0.4, b.x - b.width / 2 + 0.3, z0 - b.span + 1.5, z0 - 1.5, b.rise + 3);
  physics.addBox(b.x + b.width / 2 - 0.3, b.x + b.width / 2 + 0.4, z0 - b.span + 1.5, z0 - 1.5, b.rise + 3);
}

// ---------------------------------------------------------------- the garden

export function buildGarden(scene, physics, zone) {
  const vox = new ChunkedVoxels(160);
  const rand = rng(zone.id * 97);
  const H = WORLD.halfX;
  const wet = (x, z, pad) => inCanal(zone, x, z, pad);
  const onBridgeLane = (x, z) => Math.abs(x - zone.bridge.x) < ROAD_HALF / 2 && Math.abs(z - canalZ(zone, zone.bridge.x)) < zone.bridge.span;

  const rects = buildCanal(vox, zone, rand);
  buildBridge(vox, zone, physics);
  const trees = new RealTrees();

  // trees along both walls, with gaps, and a few out in the field
  for (let z = zone.maxZ - 14; z > zone.minZ + 12; z -= 24 + rand() * 18) {
    for (const s of [-1, 1]) {
      if (rand() < 0.2) continue;
      const x = s * (H - 12 - rand() * 14);
      if (wet(x, z, 8) || onTemple(x, z, 10)) continue;
      const scale = 1.3 + rand() * 0.5;
      trees.add(x, z, scale, rand);
      physics.addCircle(x, z, 1.6 * scale);
    }
  }
  for (let n = 0; n < 18; n++) {
    const x = (rand() * 2 - 1) * (H - 30);
    const z = zone.maxZ - 30 - rand() * (zone.depth - 60);
    if (wet(x, z, 10) || Math.abs(x - zone.bridge.x) < ROAD_HALF + 8 || onTemple(x, z, 10)) continue;
    const scale = 1 + rand() * 0.4;
    trees.add(x, z, scale, rand);
    physics.addCircle(x, z, 1.6 * scale);
  }
  // a little jungle round the temple
  for (const [x, z, sc] of [[52, -300, 1.6], [134, -304, 1.5], [136, -262, 1.4], [48, -270, 1.3], [118, -246, 1.2], [70, -308, 1.4]]) {
    if (onTemple(x, z, 4) || wet(x, z, 6)) continue;
    trees.add(x, z, sc, rand);
    physics.addCircle(x, z, 1.6 * sc);
  }

  // sunflowers: rows along the foot of both walls, and a few patches out in the field
  for (const s of [-1, 1]) {
    for (let z = zone.maxZ - 8; z > zone.minZ + 6; z -= 4 + rand() * 7) {
      const x = s * (H - 3.5 - rand() * 3);
      if (wet(x, z, 3) || onTemple(x, z, 3) || rand() < 0.25) continue;
      addSunflower(vox, x, z, 1.1 + rand() * 0.5, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
  }
  for (let p = 0; p < 9; p++) {
    const px = (rand() * 2 - 1) * (H - 30);
    const pz = zone.maxZ - 24 - rand() * (zone.depth - 48);
    if (Math.abs(px) < ROAD_HALF || wet(px, pz, 8)) continue;
    for (let n = 0; n < 6; n++) {
      const x = px + (rand() - 0.5) * 10, z = pz + (rand() - 0.5) * 10;
      if (!wet(x, z, 2) && !onTemple(x, z, 3)) addSunflower(vox, x, z, 0.9 + rand() * 0.5, (rand() - 0.5) * 0.8);
    }
  }

  // bushes, rocks and little flowers scattered over the grass
  for (let n = 0; n < 110; n++) {
    const x = (rand() * 2 - 1) * (H - 6);
    const z = zone.maxZ - 8 - rand() * (zone.depth - 16);
    if (wet(x, z, 2) || Math.abs(x) < ROAD_HALF / 2 || onBridgeLane(x, z) || onTemple(x, z, 3)) continue;
    const r = rand();
    if (r < 0.4) addBush(vox, x, z, 0.7 + rand() * 0.5, rand);
    else if (r < 0.55) addRock(vox, x, z, 0.6 + rand() * 0.6);
    else addFlower(vox, x, z, ['#ff5fa8', '#ffffff', '#ff8a3d', '#b066ff', '#ffd21f'][Math.floor(rand() * 5)]);
  }
  // pink and white flowers along the canal banks
  for (const r of canalRuns(zone)) {
    for (let x = r.x0 + 3; x < r.x1 - 3; x += 4 + rand() * 6) {
      if (Math.abs(x - zone.bridge.x) < zone.bridge.width) continue;
      const s = rand() < 0.5 ? -1 : 1;
      const z = r.z + s * (zone.canal.width / 2 + 2.8);
      if (!wet(x, z, 0.5)) addFlower(vox, x, z, mix('#ff6fb3', '#ffffff', rand()));
    }
  }

  const meshes = vox.meshes((v) => v.mesh({ flat: true }));
  meshes.forEach((m) => scene.add(m));
  meshes.push(...trees.build(scene));

  const sheen = buildSheen(rects);
  scene.add(sheen.mesh);
  return {
    meshes,
    update: sheen.update,
    inWater: (x, z) => wet(x, z, 0) && !(Math.abs(x - zone.bridge.x) < zone.bridge.width / 2),
  };
}

// White streaks drifting over the water, in one mesh of flat quads (one per stretch of water).
export function buildSheen(rects, rgb = '255,255,255') {
  const positions = [], uvs = [], index = [];
  const U = 18; // world units per texture repeat
  rects.forEach((q, i) => {
    const y = 0.14;
    positions.push(q.minX, y, q.minZ, q.maxX, y, q.minZ, q.minX, y, q.maxZ, q.maxX, y, q.maxZ);
    uvs.push(q.minX / U, q.minZ / U, q.maxX / U, q.minZ / U, q.minX / U, q.maxZ / U, q.maxX / U, q.maxZ / U);
    const a = i * 4;
    index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(index);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const rand = rng(4);
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = `rgba(${rgb},${0.35 + rand() * 0.35})`;
    ctx.fillRect(Math.floor(rand() * 128), Math.floor(rand() * 128), 14 + rand() * 26, 4);
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.NearestFilter;
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  mesh.renderOrder = 1;
  return { mesh, update: (dt) => { map.offset.x -= dt * 0.08; } };
}
