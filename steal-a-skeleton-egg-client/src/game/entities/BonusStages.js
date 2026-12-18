// The track's twelve stages, in the reference videos' look (their studded walls with pillars are
// built in Walls.js):
//
//   Stage 1, JUNGLE BONUS: deep, strong colours. Deep green ground, olive-gold block trees on pink
//   birch trunks, dark bamboo, deep green bushes, pink rib cages.
//   Stage 2, SWAMP BONUS: light, soft colours. Pale green ground, pale lime trees, light reeds and
//   bushes, light pink rib cages, shallow light-blue puddles with lily pads.
//   Stage 3, DESERT TOMB: orange sand, big stepped sandstone pyramids, giant skulls (pink, lilac,
//   cream, white) with black eye holes, green block cacti.
//   Stage 4, JUNGLE BONES: bright green ground, a big blue pond with lily pads, pink lotus flowers and
//   mossy stone idols, big rib cage arches (pink, lilac, cream), coconut trees growing three or four
//   together, bamboo.
//   Stage 5, FROST CRYPT: white snow with a lilac tint, pale lilac walls, towers and clusters of blue
//   ice, little ice spires, cream rib cages and skulls.
//   Stage 6, LAVA BONES: dark charcoal ground, black walls with glowing cracks of lava, stepped black
//   volcanoes with fire on top and lava running down them into glowing pools, burnt dead trees with
//   embers, old tombstones.
//   Stage 7, SUNKEN BONES: the sea floor. Deep blue ground with patches of sand, navy walls with
//   seaweed growing up them, branching coral trees, tube corals, sunken stone ruins, the huge skeleton
//   of a sea beast, and drowned human skeletons (nothing floating overhead).
//   Stage 8, FOSSIL PIT: orange sand, brown walls with old bones set in them and huge brown ribs
//   leaning against them, a dinosaur skeleton lying in the sand, great pink rib arches, a giant skull,
//   green bushes and blue flowers.
//   Stage 9, VOID BONES: outer space (its sky: Sky.js uSpace). A violet floor, starry purple walls with
//   little planets on them, giant skulls and ringed planets floating overhead, purple crystals and
//   tombstones; a purple skeleton in a witch's hat.
//   Stage 10, GRAVE BONES: hell, under a blood red sky and a blood moon (Sky.js uHell). A dark blood
//   red floor and walls cracked in black, crypts with glowing red doors, graves, crosses, burnt trees,
//   candles; a black skeleton with its skull on fire.
//   Stage 11, HEAVEN BONES: white and gold under a bright sky (Sky.js uHeaven). Clouds low and high,
//   giant skulls with halos, marble columns, white steps, gold halos over the walls' pillars; an
//   angel's skeleton with wings.
//   Stage 12, CANDY BONES: the last stage, all candy under a pastel sky (Sky.js uCandy). A pink floor,
//   pink walls with peppermints and a candy-striped fence, a candy cane arch, lollipops, candy canes,
//   gumdrops, donuts, candy-floss clouds; a candy skeleton in a pink top hat. Its far wall closes the
//   track (Walls.js).
//
// All have human skulls and bones lying here and there, and one egg place each: a patch where a
// skeleton zombie protector sleeps among its eggs (a titan egg and four small ones, on a red splat),
// with a red board by it giving the Speed to escape with. A place works like any other stage's
// protector patch: buildBonusStage returns the same shape of stage as buildBlockStage (spots, top,
// home, y, heightAt, update ...), so BoxSpawner fills it with eggs and its zombie chases whoever steals.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { WORLD, ZONES, formatMoney } from '../../shared/gameData.js';
import { rng, shade } from '../util/geometry.js';
import { makeTextPlane } from '../util/canvasText.js';
import { pillarsAlong } from './PlazaWalls.js';
import { buildWallFlood } from './TowerLights.js';

const STAGE_LOOKS = {
  jungle: {
    title: 'JUNGLE BONUS', sign: '#2f8a2a', sign2: '#1f6a1c', text: '#ffe45a', bone: '#efe4cc',
    crown: ['#9a8612', '#a89418', '#8c7a0e'], bark: ['#d8968c', '#cc8a80', '#e0a096'], mark: '#3a201c',
    rib: ['#d8786a'], bush: ['#2c8226', '#257420', '#33902c'], stalk: ['#1f5f1c', '#1a521a', '#246a20'], node: '#3f8a2e', leaf: '#2a7a22',
    counts: { birches: 7, ribs: 3, stalks: 6, bushes: 9, skulls: 12, piles: 2, bones: 12 },
  },
  swamp: {
    title: 'SWAMP BONUS', sign: '#7ec8a8', sign2: '#5aa888', text: '#ffffff', bone: '#f6f0e2',
    crown: ['#d6ea8c', '#e2f29a', '#cae080'], bark: ['#f8e2da', '#f2d8d0', '#fce8e2'], mark: '#9a7a72',
    rib: ['#f6c6ba'], bush: ['#a4e28e', '#98d882', '#b0ec9a'], stalk: ['#86cc72', '#7cc068', '#90d67c'], node: '#c2eeae', leaf: '#96dc80',
    counts: { puddles: 5, birches: 8, ribs: 3, stalks: 7, bushes: 10, skulls: 14, piles: 3, bones: 12 },
  },
  desert: {
    title: 'DESERT TOMB', sign: '#d89a3a', sign2: '#a86e22', text: '#fff2c8', bone: '#f4ead2',
    stone: ['#f2b23e', '#e8a636', '#f8bc48'], giant: ['#f2a8c0', '#d8b8f0', '#f2e2c0', '#f6f4ee'],
    cactus: ['#3caa3a', '#349a32', '#46b844'],
    counts: { pyramids: 3, giants: 4, cacti: 12, skulls: 10, piles: 2, bones: 12 },
  },
  junglebones: {
    title: 'JUNGLE BONES', sign: '#2a8a3a', sign2: '#1a6a2a', text: '#ffffff', bone: '#f2ead6',
    rib: ['#f2a8c0', '#d8b8f0', '#f2e2c0'], palm: ['#8a3a22', '#7a3220', '#9a4426'], frond: ['#1f7a24', '#2a8a2c', '#196a1e'],
    bush: ['#2aa02a', '#239024', '#30b030'], stalk: ['#2f8f2c', '#2a7f28', '#349a30'], node: '#5ab83e', leaf: '#3f9a32',
    counts: { ribs: 4, palms: 5, stalks: 7, bushes: 10, skulls: 10, piles: 2, bones: 10 },
    pond: true,
  },
  frost: {
    title: 'FROST CRYPT', sign: '#7ab8e8', sign2: '#4a8ac8', text: '#ffffff', bone: '#f4eedc',
    rib: ['#efe2c4', '#e6d6b4'], counts: { iceTowers: 8, spires: 14, ribs: 4, skulls: 12, piles: 3, bones: 12, snowdrifts: 8 },
  },
  lava: {
    title: 'LAVA BONES', sign: '#3a1a16', sign2: '#22100c', text: '#ff9a2a', bone: '#d8ccb4',
    counts: { volcanoes: 4, pools: 7, deadTrees: 7, tombs: 8, skulls: 10, piles: 2, bones: 10 }, cracks: true,
  },
  sunken: {
    title: 'SUNKEN BONES', sign: '#2a4ab8', sign2: '#1a2e88', text: '#9af0ff', bone: '#f2f0ea',
    counts: { sands: 5, ruins: 5, beasts: 2, corals: 9, tubes: 8, people: 5, weeds: 16, skulls: 8, bones: 10 },
    wallWeed: true,
  },
  fossil: {
    title: 'FOSSIL PIT', sign: '#a85a30', sign2: '#7a3e1e', text: '#fff0c8', bone: '#f6f2e8',
    rib: ['#e6b0b4', '#dca4aa'],
    counts: { dinos: 2, arches: 3, giants: 2, mounds: 6, flowers: 14, skulls: 12, piles: 2, bones: 14 },
    giant: ['#f2c0d8', '#f2e8d8'], wallBones: true,
  },
  void: {
    title: 'VOID BONES', sign: '#3a2a9a', sign2: '#241a70', text: '#e8c8ff', bone: '#ece4fa',
    giant: ['#f2d8f4', '#e8d4fa', '#f6e8f8'],
    counts: { floaters: 7, planets: 6, giants: 2, tombs: 10, crystals: 10, skulls: 12, piles: 2, bones: 10 },
    wallStars: true,
  },
  grave: {
    title: 'GRAVE BONES', sign: '#6a1018', sign2: '#3a080c', text: '#ff9a8a', bone: '#e8c8c8',
    giant: ['#f2a8b4', '#e898a8'],
    counts: { crypts: 5, graves: 26, crosses: 12, deadTrees: 8, giants: 3, floaters: 3, candles: 14, skulls: 12, piles: 3, bones: 12 },
    wallDark: true,
  },
  heaven: {
    title: 'HEAVEN BONES', sign: '#f6f2ea', sign2: '#f2c81e', text: '#e8a812', bone: '#fff8e8',
    counts: { clouds: 30, haloSkulls: 5, columns: 12, steps: 8, skulls: 10, piles: 2, bones: 10 },
    halos: true,
  },
  candy: {
    title: 'CANDY BONES', sign: '#ff5a9a', sign2: '#ff2a3a', text: '#ffffff', bone: '#fff0f6',
    giant: ['#f8c4e0', '#f2b0d8'],
    counts: { giants: 3, lollipops: 22, canes: 18, gumdrops: 16, donuts: 6, cotton: 16, skulls: 10, piles: 2, bones: 8 },
    candy: true,
  },
};
// what glows (lava, fire, embers): drawn unlit, at full brightness; ice: shiny, with a cold glow
let glowMat = null, iceMat = null;
const glowMaterial = () => (glowMat ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
const iceMaterial = () => (iceMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.05, emissive: '#3a7ea8', emissiveIntensity: 0.3 }));

// The stages. place: where the zombie sleeps (at: how far into the stage, 0..1 of its depth; x; side:
// the wall it is by, -1 left, +1 right).
export const BONUS_STAGES = [
  { zone: ZONES[0], look: 'jungle', place: { at: 0.28, x: -100, side: -1 } },       // the farmer zombie
  { zone: ZONES[1], look: 'swamp', place: { at: 0.5, x: 100, side: 1 } },           // the swamp zombie
  { zone: ZONES[2], look: 'desert', place: { at: 0.55, x: 100, side: 1 } },         // the mummy zombie
  { zone: ZONES[3], look: 'junglebones', place: { at: 0.6, x: -100, side: -1 } },   // the jungle zombie
  { zone: ZONES[4], look: 'frost', place: { at: 0.62, x: 100, side: 1 } },          // the ice zombie
  { zone: ZONES[5], look: 'lava', place: { at: 0.7, x: -100, side: -1 } },          // the lava zombie
  { zone: ZONES[6], look: 'sunken', place: { at: 0.6, x: 100, side: 1 } },          // the pirate skeleton
  { zone: ZONES[7], look: 'fossil', place: { at: 0.72, x: -100, side: -1 } },        // the T-rex skeleton
  { zone: ZONES[8], look: 'void', place: { at: 0.62, x: 100, side: 1 } },           // the witch-hat guardian
  { zone: ZONES[9], look: 'grave', place: { at: 0.66, x: -100, side: -1 } },        // the fire-headed guardian
  { zone: ZONES[10], look: 'heaven', place: { at: 0.6, x: 100, side: 1 } },         // the angel skeleton
  { zone: ZONES[11], look: 'candy', place: { at: 0.7, x: 100, side: 1 } },          // the candy skeleton
].map((s) => ({ ...s, home: { x: s.place.x, z: s.zone.maxZ - s.zone.depth * s.place.at } }));
const PLACE_R = 34;   // how far round a place is kept clear of trees and things

// Eggs round the zombie, as (u, v): u out from the wall towards the middle of the track, v along it
// (+v towards the Starting Place). The first is the titan egg, big, beside the zombie.
const EGG_SPOTS = [[18, 0], [4, 20], [24, 19], [6, -19], [-16, 10]];

// One stage: its egg place, its name boards and all its things. Returns a stage (see buildBlockStage
// in BlockStage.js).
export function buildBonusStage(group, physics, i) {
  const S = BONUS_STAGES[i], { zone, home } = S, side = S.place.side;
  const L = STAGE_LOOKS[S.look];
  const toward = -side;                                    // towards the middle of the track
  const vox = new Voxels(), glow = new Voxels(), ice = new Voxels();
  const spots = EGG_SPOTS.map(([u, v]) => ({ x: home.x + toward * u, z: home.z + v }));

  // a wide dark red splat on the ground under the zombie and its titan egg
  splat(vox, home.x + toward * 9, home.z, 17, rng(home.x * 7 + zone.id));
  // the red board by the place, facing the way players come: the Speed to escape with
  escapeSign(group, vox, physics, home.x + toward * 36, home.z + 26, Math.max(5, zone.strength));

  decorate({ vox, glow, ice }, physics, zone, S, L);
  // a big floodlight on top of the wall by the egg place, its yellow light pouring down onto the eggs
  const flood = buildWallFlood(group, new THREE.Vector3(side * (WORLD.halfX - 3), WORLD.trackWallHeight + 6, home.z), { x: home.x + toward * 9, y: 0, z: home.z }, 30);

  group.add(vox.mesh());
  if (glow.positions.length) group.add(glow.mesh({ material: glowMaterial(), castShadow: false, receiveShadow: false }));
  if (ice.positions.length) group.add(ice.mesh({ material: iceMaterial() }));
  const top = { x0: home.x - 30, x1: home.x + 30, z0: home.z - 30, z1: home.z + 30 };
  return {
    spots, top, pillars: [], heightAt: () => 0, home: { x: home.x, z: home.z }, y: 0, flood,
    avoid: (x, z, pad = 0) => x > top.x0 - pad && x < top.x1 + pad && z > top.z0 - pad && z < top.z1 + pad,
    inWater: () => false,
    update() {},
  };
}

// ------------------------------------------------------------------ the egg place's things

// A ragged splat of dark red, flat on the ground: rings of little slabs, reaching out further here
// and there, with drips flung out round it.
function splat(vox, x, z, R, rand) {
  const RED = ['#8e0c14', '#a8121a', '#7a0a10', '#b0161e'];
  const C = 2.2;
  const ph = rand() * 6;
  for (let i = -Math.ceil(R / C) - 2; i <= Math.ceil(R / C) + 2; i++) {
    for (let k = -Math.ceil(R / C) - 2; k <= Math.ceil(R / C) + 2; k++) {
      const px = i * C, pz = k * C, a = Math.atan2(pz, px);
      const reach = R * (0.75 + 0.18 * Math.sin(a * 3 + ph) + 0.12 * Math.sin(a * 7 - ph));
      if (Math.hypot(px, pz) > reach) continue;
      vox.box(x + px, 0, z + pz, C, 0.14 + rand() * 0.06, C, RED[Math.floor(rand() * RED.length)]);
    }
  }
  for (let d = 0; d < 9; d++) {                            // drips round the edge
    const a = rand() * Math.PI * 2, r = R * (0.95 + rand() * 0.35), s = 1 + rand() * 1.6;
    vox.box(x + Math.cos(a) * r, 0, z + Math.sin(a) * r, s, 0.15, s, RED[d % RED.length]);
  }
}

// The video's red board: a thick red block standing on two legs, the Speed on it in white.
function escapeSign(group, vox, physics, x, z, need) {
  const RED = '#d8242a', RED2 = '#b81c22';
  for (const lx of [-4, 4]) vox.box(x + lx, 0, z, 2, 4, 2, RED2);
  vox.box(x, 4, z, 13, 8, 2.4, RED);
  vox.box(x, 12, z, 13.6, 0.6, 3, RED2);
  physics.addBox(x - 6.8, x + 6.8, z - 1.4, z + 1.4, 12.6);
  const n = formatMoney(need).slice(1);
  const text = makeTextPlane([
    { text: `⚡ ${n}`, size: 70, fill: '#ffffff', stroke: 'rgba(60,0,0,0.9)' },
    { text: `ESCAPE: ${n}`, size: 56, fill: '#ffffff', stroke: 'rgba(60,0,0,0.9)' },
    { text: 'MIN SPEED', size: 74, fill: '#ffe0e0', stroke: 'rgba(60,0,0,0.9)' },
  ], 7);
  text.position.set(x, 8, z + 1.25);
  group.add(text);
}

// The stage's name on a long board held up on two bone posts, facing players coming up the track,
// with a skull on top of each post.

// ------------------------------------------------------------------ the stage's things

function decorate({ vox, glow, ice }, physics, zone, S, L) {
  const rand = rng(zone.id * 131 + 7);
  const H = WORLD.halfX, N = L.counts;
  const { home, place } = S;
  const taken = [
    { x: home.x - place.side * 10, z: home.z + 4, r: PLACE_R + 6 },
    { x: home.x - place.side * 36, z: home.z + 26, r: 10 },                 // the escape board
  ];
  // the pond (Jungle Bones) lies on the far side from the egg place, its things kept off it
  const pond = L.pond ? { x: -place.side * 70, z: zone.minZ + zone.depth * 0.42, rx: 58, rz: 105 } : null;
  if (pond) taken.push({ x: pond.x, z: pond.z, r: 0, pond: true });
  const inPond = (x, z, r) => pond && ((x - pond.x) / (pond.rx + r)) ** 2 + ((z - pond.z) / (pond.rz + r)) ** 2 < 1;
  const free = (x, z, r) => Math.abs(x) < H - 6 - r && Math.abs(x) > 22 + r
    && z < zone.maxZ - 14 - r && z > zone.minZ + 6 + r && !inPond(x, z, r)
    && !taken.some((t) => !t.pond && Math.hypot(t.x - x, t.z - z) < t.r + r);
  // put n things of radius r, each where fn wants it (fn(k, rand) -> {x, z}), or anywhere free
  const put = (n = 0, r, build, where = null) => {
    for (let k = 0, tries = 0; k < n && tries < 800; tries++) {
      const p = where ? where(k, rand) : { x: (rand() * 2 - 1) * (H - 10), z: zone.minZ + 10 + rand() * (zone.depth - 30) };
      if (!free(p.x, p.z, r)) continue;
      taken.push({ x: p.x, z: p.z, r });
      build(p.x, p.z, k);
      k++;
    }
  };
  const nearWall = (k, r) => ({ x: (k % 2 ? 1 : -1) * (H - 14 - r() * 18), z: zone.minZ + 12 + r() * (zone.depth - 40) });
  const pick = (list) => list[Math.floor(rand() * list.length)];

  if (pond) bigPond(vox, pond, rand);
  // shallow puddles with lily pads (the swamp)
  put(N.puddles, 14, (x, z) => puddle(vox, x, z, 8 + rand() * 5, rand));
  // big stepped sandstone pyramids (the desert): you can climb them
  put(N.pyramids, 34, (x, z) => pyramid(vox, physics, x, z, 0.95 + rand() * 0.3, L, rand));
  // giant skulls lying on the sand
  put(N.giants, 12, (x, z, k) => {
    const s = 3.6 + rand() * 1.4, c = L.giant[k % L.giant.length];
    humanSkull(vox, x, z, s, (rand() - 0.5) * 1.6, c, 0, { shades: true });
    physics.addBox(x - 1.5 * s, x + 1.5 * s, z - 1.5 * s, z + 1.5 * s, 3.5 * s);
  });
  // cacti
  put(N.cacti, 7, (x, z) => { const s = 1.6 + rand() * 0.7; cactus(vox, x, z, s, rand, L); physics.addCircle(x, z, 1.4 * s); });
  // block trees on birch trunks, mostly by the walls
  put(N.birches, 16, (x, z) => { const s = 1.3 + rand() * 0.35; birchTree(vox, x, z, s, rand, L, 2.1); physics.addCircle(x, z, 1.8 * s); }, nearWall);
  // coconut trees, three or four growing together
  put(N.palms, 16, (x, z) => palmClump(vox, physics, x, z, rand, L));
  // big rib cages lying on the ground (in Jungle Bones, standing tall like arches)
  put(N.ribs, L.pond ? 18 : 13, (x, z) => ribcage(vox, x, z, (L.pond ? 1.6 : 1) + rand() * 0.3, rand() * Math.PI, pick(L.rib)));
  // clumps of bamboo (reeds in the swamp) along the walls
  put(N.stalks, 6, (x, z) => { bamboo(vox, x, z, rand, L); physics.addCircle(x, z, 3); }, nearWall);
  // block bushes
  put(N.bushes, 6, (x, z) => bush(vox, x, z, 0.9 + rand() * 0.5, rand, L));
  // Frost Crypt: towers of blue ice, little ice spires, snowdrifts
  put(N.iceTowers, 22, (x, z) => { const s = 2.3 + rand() * 0.8; iceTower(ice, vox, x, z, s, rand); physics.addCircle(x, z, 4.5 * s); });
  put(N.spires, 6, (x, z) => { const s = 1.1 + rand() * 0.6; iceSpire(ice, x, z, s, rand); physics.addCircle(x, z, 1.6 * s); });
  put(N.snowdrifts, 9, (x, z) => snowdrift(vox, x, z, 0.9 + rand() * 0.5, rand));
  // Lava Bones: volcanoes, lava pools, burnt trees, tombstones, and cracks of lava down the walls
  put(N.volcanoes, 38, (x, z) => volcano(vox, glow, physics, x, z, 1.05 + rand() * 0.25, rand));
  put(N.pools, 10, (x, z) => lavaPool(glow, vox, x, z, 6 + rand() * 6, rand));
  put(N.deadTrees, 9, (x, z) => { const s = 1.8 + rand() * 0.5; deadTree(vox, glow, x, z, s, rand); physics.addCircle(x, z, 1.4 * s); }, nearWall);
  put(N.tombs, 4, (x, z) => { tombstone(vox, x, z, 0.9 + rand() * 0.4, rand, L.wallStars ? ['#7a5ac8', '#4a3290', '#3a2470'] : undefined); physics.addCircle(x, z, 2); });
  if (L.cracks) wallCracks(glow, zone, rand);
  // Sunken Bones: sand, ruins, the sea beast's skeleton, coral, drowned people, seaweed, and things
  // floating overhead (the sand first, so the rest stands on it)
  put(N.sands, 0, (x, z) => sandPatch(vox, x, z, 20 + rand() * 14, rand));
  put(N.beasts, 26, (x, z) => seaBeast(vox, x, z, 1.1 + rand() * 0.3, (rand() - 0.5) * 0.8 + (rand() < 0.5 ? 0 : Math.PI), L.bone));
  put(N.ruins, 12, (x, z) => ruin(vox, physics, x, z, 0.9 + rand() * 0.5, rand));
  put(N.corals, 11, (x, z) => { const s = 1.8 + rand() * 0.6; coralTree(vox, x, z, s, rand); physics.addCircle(x, z, 1.3 * s); }, nearWall);
  put(N.tubes, 5, (x, z) => tubeCoral(vox, x, z, 0.9 + rand() * 0.5, rand));
  put(N.people, 6, (x, z) => lyingSkeleton(vox, x, z, 1 + rand() * 0.3, rand() * Math.PI * 2, L.bone, rand));
  put(N.weeds, 3, (x, z) => seaweed(vox, x, z, 0.8 + rand() * 0.6, rand));
  for (let k = 0; k < (N.jellies || 0); k++) jelly(glow, (rand() * 2 - 1) * (H - 20), 18 + rand() * 30, zone.minZ + 20 + rand() * (zone.depth - 40), 0.8 + rand() * 0.8);
  for (let k = 0; k < (N.fish || 0); k++) fish(vox, (rand() * 2 - 1) * (H - 20), 14 + rand() * 34, zone.minZ + 20 + rand() * (zone.depth - 40), 0.8 + rand() * 0.6, rand() * Math.PI * 2, rand);
  if (L.wallWeed) wallSeaweed(vox, zone, rand);
  // Fossil Pit: dinosaur skeletons, rib arches, giant skulls, bushes, flowers, bones in the walls
  put(N.dinos, 30, (x, z) => dinoFossil(vox, x, z, 1.1 + rand() * 0.3, (rand() - 0.5) * 0.6 + (rand() < 0.5 ? 0 : Math.PI), L.bone));
  put(N.arches, 18, (x, z) => { const ry = rand() * Math.PI; ribArches(vox, x, z, 1.1 + rand() * 0.3, ry, pick(L.rib)); });
  put(N.mounds, 8, (x, z) => bushMound(vox, x, z, 1 + rand() * 0.5, rand), nearWall);
  put(N.flowers, 2, (x, z) => blueFlower(vox, x, z, 0.9 + rand() * 0.5, rand));
  if (L.wallBones) wallFossils(vox, zone, rand);
  // Void Bones: giant skulls floating in the air, planets with rings, purple crystals, little purple
  // tombstones, and stars twinkling on the walls (Grave Bones has a few floating skulls too)
  for (let k = 0; k < (N.floaters || 0); k++) {
    const sx = (rand() * 2 - 1) * (H - 30), sz = zone.minZ + 30 + rand() * (zone.depth - 60);
    if (Math.hypot(sx - home.x, sz - home.z) < 50) continue;
    humanSkull(vox, sx, sz, 3 + rand() * 2.4, (rand() - 0.5) * 1.4, pick(L.giant), 14 + rand() * 22, { shades: rand() < 0.5 });
  }
  for (let k = 0; k < (N.planets || 0); k++) planet(vox, glow, (rand() * 2 - 1) * (H - 30), 30 + rand() * 34, zone.minZ + 30 + rand() * (zone.depth - 60), 3 + rand() * 4, rand);
  put(N.crystals, 4, (x, z) => { voidCrystal(glow, vox, x, z, 0.9 + rand() * 0.7, rand); physics.addCircle(x, z, 2); });
  if (L.wallStars) wallStars(glow, zone, rand);
  // Grave Bones: crypts with glowing red doors, tombstones and crosses, candles, cracks in the walls
  put(N.crypts, 18, (x, z) => crypt(vox, glow, physics, x, z, 1 + rand() * 0.3, x > 0 ? -Math.PI / 2 : Math.PI / 2));
  put(N.graves, 4, (x, z) => { graveStone(vox, x, z, 0.8 + rand() * 0.5, rand); physics.addCircle(x, z, 1.6); });
  put(N.crosses, 3, (x, z) => { graveCross(vox, x, z, 0.9 + rand() * 0.4, rand); physics.addCircle(x, z, 0.8); });
  put(N.candles, 2, (x, z) => candles(vox, glow, x, z, rand));
  if (L.wallDark) darkCracks(vox, zone, rand);
  // Heaven Bones: clouds floating low and high, giant skulls with halos, marble columns, white steps,
  // and gold halos over the walls' pillars
  for (let k = 0; k < (N.clouds || 0); k++) {
    const high = k % 3 !== 0;
    cloudPuff(vox, (rand() * 2 - 1) * (H - 20), high ? 40 + rand() * 40 : 18 + rand() * 10, zone.minZ + 20 + rand() * (zone.depth - 40), 1 + rand() * 0.8, rand);
  }
  put(N.haloSkulls, 14, (x, z) => haloSkull(vox, glow, physics, x, z, 3.4 + rand() * 1.2, (rand() - 0.5) * 1.6));
  put(N.columns, 6, (x, z) => marbleColumn(vox, physics, x, z, 1 + rand() * 0.3, rand), nearWall);
  put(N.steps, 12, (x, z) => whiteSteps(vox, physics, x, z, 1 + rand() * 0.3, rand));
  if (L.halos) pillarHalos(glow, zone);
  // Candy Bones: the candy cane arch, lollipops, candy canes, gumdrops, donuts, cotton candy clouds,
  // peppermints on the walls and a candy-striped fence along them
  if (L.candy) {
    caneArch(vox, physics, zone.minZ + 60);
    taken.push({ x: -70, z: zone.minZ + 60, r: 6 }, { x: 70, z: zone.minZ + 60, r: 6 });
    wallPeppermints(vox, zone, rand);
    candyFence(vox, zone);
  }
  put(N.lollipops, 3, (x, z) => lollipop(vox, physics, x, z, 1 + rand() * 0.5, rand), nearWall);
  put(N.canes, 3, (x, z) => candyCane(vox, physics, x, z, 0.9 + rand() * 0.4, rand), nearWall);
  put(N.gumdrops, 4, (x, z) => gumdrops(vox, x, z, rand));
  put(N.donuts, 7, (x, z) => donut(vox, x, z, 0.9 + rand() * 0.4, rand));
  for (let k = 0; k < (N.cotton || 0); k++) {
    cloudPuff(vox, (rand() * 2 - 1) * (H - 20), 30 + rand() * 40, zone.minZ + 20 + rand() * (zone.depth - 40), 0.8 + rand() * 0.6, rand, [['#ffc8e8', '#ffb0dc'], ['#d8c8ff', '#c4b0f8'], ['#c0e8ff', '#a8dcfa']][k % 3]);
  }
  // human skulls here and there, a few heaped up in piles, and bones
  put(N.skulls, 3, (x, z) => humanSkull(vox, x, z, 0.9 + rand() * 0.6, rand() * Math.PI * 2, L.bone));
  put(N.piles, 6, (x, z) => skullPile(vox, x, z, rand, L.bone));
  put(N.bones, 3, (x, z) => bone(vox, x, z, 0.9 + rand() * 0.5, rand() * Math.PI, L.bone));
}

// A tree like the video's: a pink birch trunk with dark marks, and a crown of stacked flat tiers of
// blocks, each smaller than the one under it.
function birchTree(vox, x, z, s, rand, L, tall = 1) {
  const th = (15 + rand() * 5) * s * tall, w = 3 * s;
  for (let y = 0, k = 0; y < th - 0.01; y += 3 * s, k++) vox.box(x, y, z, w, Math.min(3 * s, th - y), w, L.bark[k % L.bark.length]);
  // the dark marks round the trunk
  for (let m = 0; m < 7; m++) {
    const y = (1.5 + rand() * (th / s - 3)) * s, mw = (0.6 + rand() * 0.8) * s, o = w / 2 + 0.04, slide = (rand() - 0.5) * s;
    const side = rand() < 0.5 ? 1 : -1;
    if (rand() < 0.5) vox.box(x + side * o, y, z + slide, 0.12, 0.35 * s, mw, L.mark);   // on an east or west face
    else vox.box(x + slide, y, z + side * o, mw, 0.35 * s, 0.12, L.mark);                // on a north or south face
  }
  // the crown: three tiers
  const C = 2.6 * s;
  let y = th;
  for (const [R, h] of [[10, 3.4], [7.2, 3.4], [4.2, 3]]) {
    const r = R * s, n = Math.ceil(r / C);
    for (let i = -n; i <= n; i++) for (let k = -n; k <= n; k++) {
      const px = i * C, pz = k * C;
      if (Math.hypot(px, pz) > r + C * 0.3) continue;
      vox.box(x + px, y, z + pz, C, h * s, C, L.crown[(Math.abs(i * 3 + k * 5)) % L.crown.length]);
    }
    vox.box(x, y - 0.5 * s, z, (r + 0.6) * 1.2, 0.5 * s, (r + 0.6) * 1.2, shade(L.crown[2], 0.8));   // its dark underside
    y += h * s;
  }
}

// A big rib cage: a spine of knobbly blocks along the ground, ribs arching up and over from it.
function ribcage(vox, x, z, s, ry, color) {
  const c = Math.cos(ry), sn = Math.sin(ry);
  // local (along the spine, up, across) -> world
  const at = (a, y, b, w, h, d, col) => vox.box(x + a * c + b * sn, y, z - a * sn + b * c, w, h, d, col, { ry });
  const L = 22 * s, light = shade(color, 1.08), dark = shade(color, 0.86);
  for (let a = -L / 2; a <= L / 2; a += 1.8 * s) at(a, 0, 0, 1.6 * s, 1.5 * s, 1.6 * s, Math.round(a) % 2 ? color : dark);
  at(L / 2 + 1.6 * s, 0, 0, 3 * s, 2.6 * s, 3 * s, light);                // the hip bone at one end
  // the ribs: arches over the spine, tallest in the middle
  const n = 6;
  for (let r = 0; r < n; r++) {
    const a = -L / 2 + 3 * s + (r * (L - 6 * s)) / (n - 1);
    const t = r / (n - 1), tall = (7 + 3 * Math.sin(t * Math.PI)) * s, wide = (5.5 + 1.5 * Math.sin(t * Math.PI)) * s;
    for (let q = 0; q <= 12; q++) {
      const ang = (q / 12) * Math.PI;
      at(a, Math.sin(ang) * tall, Math.cos(ang) * wide, 1.1 * s, 1.1 * s, 1.3 * s, q % 3 ? color : light);
    }
  }
}

// A clump of bamboo (or reeds): a few tall stalks of stacked blocks with paler joints and little leaves.
function bamboo(vox, x, z, rand, L) {
  const n = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, d = i ? 1.5 + rand() * 2 : 0;
    const sx = x + Math.cos(a) * d, sz = z + Math.sin(a) * d;
    const h = 12 + rand() * 14, w = 1.5;
    for (let y = 0, k = 0; y < h; y += 3, k++) {
      vox.box(sx, y, sz, w, Math.min(3, h - y), w, L.stalk[k % L.stalk.length]);
      vox.box(sx, y + 2.8, sz, w + 0.3, 0.3, w + 0.3, L.node);
      if (rand() < 0.35) {                                   // a leaf sticking out
        const la = rand() * Math.PI * 2;
        vox.box(sx + Math.cos(la) * 1.4, y + 2.6, sz + Math.sin(la) * 1.4, 1.6, 0.3, 0.8, L.leaf, { ry: -la });
      }
    }
  }
}

// A bush of stacked blocks, like the video's: a wide bottom, a smaller block or two on top.
function bush(vox, x, z, s, rand, L) {
  vox.box(x, 0, z, 6 * s, 2.6 * s, 4.5 * s, L.bush[0], { ry: rand() * 0.6 });
  vox.box(x + (rand() - 0.5) * 2 * s, 2.6 * s, z + (rand() - 0.5) * s, 4 * s, 2.2 * s, 3.4 * s, L.bush[1]);
  if (rand() < 0.6) vox.box(x + (rand() - 0.5) * 2 * s, 4.8 * s, z, 2.4 * s, 1.8 * s, 2.2 * s, L.bush[2]);
}

// A shallow light-blue puddle with a rim of darker green and a few lily pads (the swamp).
function puddle(vox, x, z, R, rand) {
  const C = 2;
  for (let i = -Math.ceil(R / C) - 1; i <= Math.ceil(R / C) + 1; i++) {
    for (let k = -Math.ceil(R / C) - 1; k <= Math.ceil(R / C) + 1; k++) {
      const d = Math.hypot(i * C, k * C * 1.3);
      if (d > R + C * 0.6) continue;
      vox.box(x + i * C, 0, z + k * C, C, d > R - C ? 0.22 : 0.16, C, d > R - C ? '#6cc292' : (i + k) % 2 ? '#a6e4f4' : '#9adcee');
    }
  }
  for (let p = 0; p < 3; p++) {
    const a = rand() * Math.PI * 2, r = rand() * R * 0.6;
    vox.box(x + Math.cos(a) * r, 0.18, z + Math.sin(a) * r * 0.75, 2.4, 0.2, 2.4, '#5cb84a', { ry: a });
    if (p === 0) vox.box(x + Math.cos(a) * r, 0.38, z + Math.sin(a) * r * 0.75, 0.8, 0.5, 0.8, '#ff9ac8');
  }
}

// A human skull: a big round-ish cranium, deep black eye sockets, a nose hole, a row of teeth and a
// jaw. y: what it sits on. shades: the giant skulls' eye holes, big and black like sunglasses, with
// a crack down the brow.
function humanSkull(vox, x, z, s, ry, color, y = 0, { shades = false } = {}) {
  const c = Math.cos(ry), sn = Math.sin(ry);
  // local (across, up, forward) -> world
  const at = (a, yy, b, w, h, d, col) => vox.box(x + a * c + b * sn, y + yy, z - a * sn + b * c, w, h, d, col, { ry });
  const dark = shade(color, 0.86), HOLE = '#1a1010';
  at(0, 0, -0.1 * s, 2.0 * s, 0.6 * s, 2.0 * s, dark);                    // the jaw
  at(0, 0.6 * s, 0, 2.4 * s, 1.0 * s, 2.4 * s, color);                     // the face
  at(0, 1.6 * s, -0.15 * s, 2.8 * s, 1.5 * s, 2.7 * s, color);             // the cranium
  at(0, 3.1 * s, -0.15 * s, 2.2 * s, 0.4 * s, 2.1 * s, color);             // its round top
  const F = 1.21 * s;
  if (shades) {
    for (const e of [-0.62, 0.62]) at(e * s, 1.2 * s, F, 1.05 * s, 0.85 * s, 0.1 * s, HOLE);
    at(0, 1.7 * s, F, 2.3 * s, 0.22 * s, 0.1 * s, HOLE);                   // the brow line over both
    at(0.15 * s, 2.3 * s, F, 0.14 * s, 0.5 * s, 0.08 * s, HOLE);           // the crack down the brow
    at(-0.05 * s, 2.7 * s, F, 0.14 * s, 0.4 * s, 0.08 * s, HOLE);
  } else {
    for (const e of [-0.55, 0.55]) at(e * s, 1.35 * s, F, 0.85 * s, 0.75 * s, 0.08, HOLE);   // the eye sockets
  }
  at(0, 0.95 * s, F, 0.36 * s, 0.4 * s, shades ? 0.1 * s : 0.08, HOLE);    // the nose hole
  for (let t = -2; t <= 2; t++) at(t * 0.34 * s, 0.6 * s, F, 0.24 * s, 0.3 * s, shades ? 0.1 * s : 0.1, '#fffaf0');   // the teeth
  if (shades) at(0, 0.58 * s, F - 0.02 * s, 1.8 * s, 0.08 * s, 0.1 * s, HOLE);   // the line between the teeth
  else at(0.6 * s, 2.5 * s, F - 0.1 * s, 0.1 * s, 0.6 * s, 0.1, '#6a5a4a');     // a crack
}

// A little heap of skulls: three at the bottom and one on top.
function skullPile(vox, x, z, rand, color) {
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + rand();
    humanSkull(vox, x + Math.cos(a) * 1.8, z + Math.sin(a) * 1.8, 0.75, a + Math.PI / 2 + (rand() - 0.5), color);
  }
  humanSkull(vox, x, z, 0.8, rand() * 6, color, 2.5);
}

// A bone: a shaft with a pair of knobs at each end.
function bone(vox, x, z, s, ry, color) {
  const c = Math.cos(ry), sn = Math.sin(ry);
  const at = (a, b, w, h, d) => vox.box(x + a * c + b * sn, 0, z - a * sn + b * c, w, h, d, color, { ry });
  at(0, 0, 3.6 * s, 0.7 * s, 0.7 * s);
  for (const e of [-1, 1]) for (const k of [-0.45, 0.45]) at(e * 1.9 * s, k * s, 0.9 * s, 0.9 * s, 0.9 * s);
}

// ---- Desert Tomb

// A stepped pyramid of sandstone blocks, like the video's: five square tiers, each a step in from the
// one below, every tier laid in rows of bricks, with a small block on the top. Each tier stands on
// the ground as a box you can climb.
function pyramid(vox, physics, x, z, s, L, rand) {
  const TIERS = 10, STEP = 2.9 * s, TH = 4.4 * s, BW = 3.2 * s; // (tall: about 45 high, near the walls' height)
  for (let t = 0; t < TIERS; t++) {
    const half = (TIERS - t) * STEP + 2 * s, y = t * TH;
    // the tier, a little darker underneath, and its rows of bricks round the sides
    vox.box(x, y, z, half * 2, TH, half * 2, L.stone[t % 2]);
    for (let row = 0; row < 2; row++) {
      const yy = y + row * TH / 2 + 0.05, off = row ? BW / 2 : 0;
      for (let u = -half + off; u < half - 0.5; u += BW) {
        const col = L.stone[(Math.floor(u / BW) + row + t) % L.stone.length];
        const w = Math.min(BW - 0.25, half - u - 0.1);
        if (w < 0.5) continue;
        for (const sd of [-1, 1]) {
          vox.box(x + u + w / 2, yy, z + sd * (half + 0.02), w, TH / 2 - 0.25, 0.25, shade(col, 0.96 + rand() * 0.08));
          vox.box(x + sd * (half + 0.02), yy, z + u + w / 2, 0.25, TH / 2 - 0.25, w, shade(col, 0.96 + rand() * 0.08));
        }
      }
    }
    physics.addBox(x - half, x + half, z - half, z + half, y + TH);
  }
  vox.box(x, TIERS * TH, z, 3 * s, 2.4 * s, 3 * s, L.stone[2]);
}

// A green block cactus: a tall stem of stacked blocks, an arm or two turning up, little light spines.
function cactus(vox, x, z, s, rand, L) {
  const h = (9 + rand() * 6) * s, w = 2.2 * s;
  for (let y = 0, k = 0; y < h; y += 2.2 * s, k++) vox.box(x, y, z, w, Math.min(2.2 * s, h - y), w, L.cactus[k % 2]);
  const arms = 1 + (rand() < 0.6 ? 1 : 0), ry = rand() * Math.PI;
  for (let a = 0; a < arms; a++) {
    const sd = a ? -1 : 1, y0 = h * (0.35 + rand() * 0.2), out = 2.6 * s, up = (3 + rand() * 3) * s;
    const dx = Math.cos(ry) * sd, dz = Math.sin(ry) * sd;
    vox.box(x + dx * out * 0.6, y0, z + dz * out * 0.6, Math.abs(dx) * out + 1.6 * s, 1.6 * s, Math.abs(dz) * out + 1.6 * s, L.cactus[2]);
    vox.box(x + dx * out, y0, z + dz * out, 1.6 * s, up, 1.6 * s, L.cactus[a % 2]);
  }
  for (let p = 0; p < 6; p++) {                              // spines
    const yy = rand() * h, sd = rand() < 0.5 ? 1 : -1;
    if (rand() < 0.5) vox.box(x + sd * (w / 2 + 0.1), yy, z, 0.2, 0.2, 0.2, '#e8f4c8');
    else vox.box(x, yy, z + sd * (w / 2 + 0.1), 0.2, 0.2, 0.2, '#e8f4c8');
  }
}

// ---- Jungle Bones

// The big blue pond: rows of studded blue tiles in a rough oval, a green rim, big lily pads, pink lotus
// flowers, and mossy stone idols standing in the water.
function bigPond(vox, p, rand) {
  const C = 4;
  const nx = Math.ceil(p.rx / C) + 1, nz = Math.ceil(p.rz / C) + 1;
  const ph = rand() * 6;
  const edge = (i, k) => {
    const a = Math.atan2(k * C / p.rz, i * C / p.rx);
    return 1 + 0.08 * Math.sin(a * 3 + ph) + 0.05 * Math.sin(a * 5 - ph);
  };
  for (let i = -nx; i <= nx; i++) for (let k = -nz; k <= nz; k++) {
    const d = Math.hypot((i * C) / p.rx, (k * C) / p.rz) / edge(i, k);
    if (d > 1.04) continue;
    const rim = d > 0.95;
    vox.box(p.x + i * C, 0, p.z + k * C, C, rim ? 0.3 : 0.18, C, rim ? '#2a8a3a' : (i + k) % 2 ? '#2f74e8' : '#3a80ee');
  }
  // lily pads, some with a pink lotus flower on them
  for (let l = 0; l < 16; l++) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.82;
    const x = p.x + Math.cos(a) * p.rx * r, z = p.z + Math.sin(a) * p.rz * r, sz = 4 + rand() * 4;
    vox.box(x, 0.2, z, sz, 0.25, sz, l % 2 ? '#2f7a2a' : '#3a8a30', { ry: rand() * 1.5 });
    vox.box(x + sz * 0.25, 0.22, z, sz * 0.5, 0.26, 0.5, '#24601f', { ry: rand() * 1.5 });   // the notch
    if (l % 3 === 0) lotus(vox, x, z, 0.8 + rand() * 0.4);
  }
  // mossy stone idols standing in the water
  for (let m = 0; m < 4; m++) {
    const a = rand() * Math.PI * 2, r = 0.25 + rand() * 0.45;
    idol(vox, p.x + Math.cos(a) * p.rx * r, p.z + Math.sin(a) * p.rz * r, 1 + rand() * 0.5, rand);
  }
}

// A pink lotus: a ring of pink petals round a yellow middle, a smaller ring standing up inside.
function lotus(vox, x, z, s) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    vox.box(x + Math.cos(a) * 1.1 * s, 0.4, z + Math.sin(a) * 1.1 * s, 1.2 * s, 0.6 * s, 0.7 * s, '#ff6ab8', { ry: -a });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    vox.box(x + Math.cos(a) * 0.55 * s, 0.6, z + Math.sin(a) * 0.55 * s, 0.7 * s, 1.1 * s, 0.4 * s, '#ff9ad0', { ry: -a });
  }
  vox.box(x, 0.8, z, 0.6 * s, 0.5 * s, 0.6 * s, '#ffe04a');
}

// A mossy stone idol: a squat block body, a block head with dark eyes and a mouth, moss on its top.
function idol(vox, x, z, s, rand) {
  const ST = ['#9a9a8a', '#8a8a7a', '#a8a898'], MOSS = '#4f8a2e';
  vox.box(x, 0, z, 3.6 * s, 1 * s, 3.6 * s, ST[1]);
  vox.box(x, 1 * s, z, 3 * s, 3.2 * s, 2.6 * s, ST[0]);
  vox.box(x, 4.2 * s, z, 3.4 * s, 2.8 * s, 3 * s, ST[2]);
  for (const e of [-0.7, 0.7]) vox.box(x + e * s, 5.4 * s, z + 1.52 * s, 0.7 * s, 0.6 * s, 0.1, '#2a2a22');
  vox.box(x, 4.6 * s, z + 1.52 * s, 1.6 * s, 0.4 * s, 0.1, '#2a2a22');
  vox.box(x, 7 * s, z, 3.5 * s, 0.4 * s, 3.1 * s, MOSS);
  for (let m = 0; m < 3; m++) vox.box(x + (rand() - 0.5) * 2.6 * s, (2 + rand() * 3) * s, z + 1.32 * s, 0.8 * s, (0.6 + rand()) * s, 0.12, MOSS);
}

// Coconut trees growing three or four together, like the video's: tall red-brown trunks of stacked
// blocks leaning out from the clump, flared roots at the foot, a crown of long drooping green fronds
// and a few brown coconuts under it.
function palmClump(vox, physics, x, z, rand, L) {
  const n = 3 + (rand() < 0.5 ? 1 : 0), a0 = rand() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.5;
    const bx = x + Math.cos(a) * 3, bz = z + Math.sin(a) * 3;
    const lean = 0.12 + rand() * 0.1, h = 52 + rand() * 22;
    // the roots flaring out round the foot
    for (let r = 0; r < 5; r++) {
      const ra = (r / 5) * Math.PI * 2 + rand();
      vox.box(bx + Math.cos(ra) * 1.6, 0, bz + Math.sin(ra) * 1.6, 1.0, 2.2, 2.6, L.palm[1], { ry: -ra });
    }
    // the trunk, leaning out
    let tx = bx, tz = bz;
    const SEG = 2.4;
    for (let y = 0, k = 0; y < h; y += SEG, k++) {
      const t = y / h, w = 3.4 - t * 0.9;
      tx = bx + Math.cos(a) * lean * y * (0.6 + t * 0.8);
      tz = bz + Math.sin(a) * lean * y * (0.6 + t * 0.8);
      vox.box(tx, y, tz, w, SEG, w, L.palm[k % L.palm.length]);
      vox.box(tx, y + SEG - 0.3, tz, w + 0.35, 0.3, w + 0.35, shade(L.palm[0], 0.8));   // the rings
    }
    physics.addCircle(bx, bz, 1.4);
    // the fronds: long strips going out and drooping down, from the top
    for (let f = 0; f < 7; f++) {
      const fa = (f / 7) * Math.PI * 2 + rand() * 0.4;
      for (let q = 0; q < 8; q++) {
        const d = 2 + q * 2.3, droop = q * q * 0.2;
        vox.box(tx + Math.cos(fa) * d, h - droop, tz + Math.sin(fa) * d, 3, 0.7, 3 - q * 0.2, L.frond[(f + q) % L.frond.length], { ry: -fa });
      }
    }
    vox.box(tx, h - 0.4, tz, 4.4, 1.8, 4.4, L.frond[2]);
    for (let c = 0; c < 3; c++) vox.box(tx + (c - 1) * 1.1, h - 2.2, tz + (c % 2 ? 1 : -1) * 0.8, 1.2, 1.2, 1.2, '#6a3e1e');
  }
}

// ---- Frost Crypt

const ICE = ['#9ad8f6', '#b4e4fa', '#7ec8f0', '#c8eefc'];

// A tower of blue ice like the video's: a wide stepped base of ice blocks, a tall body narrowing
// upward with a pointed top, and smaller crystals leaning out from its foot, on a patch of snow.
function iceTower(ice, vox, x, z, s, rand) {
  vox.box(x, 0, z, 11 * s, 0.4, 11 * s, '#f6f6fc');
  ice.box(x, 0, z, 8 * s, 2.4 * s, 7 * s, ICE[2]);
  ice.box(x - 0.6 * s, 2.4 * s, z + 0.4 * s, 6 * s, 2.4 * s, 5.4 * s, ICE[0]);
  let y = 4.8 * s, w = 4.4 * s;
  for (let k = 0; k < 4; k++) {
    const h = (3 + rand() * 1.4) * s;
    ice.box(x + (rand() - 0.5) * 0.8 * s, y, z + (rand() - 0.5) * 0.8 * s, w, h, w * 0.85, ICE[(k + 1) % ICE.length]);
    // lighter edges down two corners, like the lit faces of the video's ice
    ice.box(x + w / 2 - 0.3 * s, y, z + w * 0.42 - 0.3 * s, 0.5 * s, h, 0.5 * s, '#e4f8ff');
    y += h; w *= 0.74;
  }
  ice.box(x, y, z, w * 0.7, 2.4 * s, w * 0.7, ICE[3], { ry: 0.785 });       // the point
  // crystals leaning out round the foot
  for (let c = 0; c < 5; c++) {
    const a = rand() * Math.PI * 2, d = (4 + rand() * 2) * s, h = (2.5 + rand() * 4) * s;
    ice.box(x + Math.cos(a) * d, 0, z + Math.sin(a) * d, 1.4 * s, h, 1.4 * s, ICE[c % ICE.length], { rx: Math.sin(a) * 0.35, rz: -Math.cos(a) * 0.35 });
  }
}

// A little spike of ice: three or four thin crystals pointing up from one spot.
function iceSpire(ice, x, z, s, rand) {
  const n = 3 + Math.floor(rand() * 2);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, tilt = i ? 0.3 : 0, h = (i ? 4 + rand() * 3 : 8 + rand() * 3) * s, w = (i ? 1.2 : 1.8) * s;
    ice.box(x + Math.cos(a) * (i ? 0.8 : 0) * s, 0, z + Math.sin(a) * (i ? 0.8 : 0) * s, w, h, w, ICE[i % ICE.length], { rx: Math.sin(a) * tilt, rz: -Math.cos(a) * tilt });
  }
}

// A low drift of snow: a few white slabs stacked into a soft mound.
function snowdrift(vox, x, z, s, rand) {
  const SNOW = ['#ffffff', '#f4f4fc', '#eceaf8'];
  vox.box(x, 0, z, 9 * s, 1.2 * s, 6 * s, SNOW[0], { ry: rand() });
  vox.box(x + (rand() - 0.5) * 2 * s, 1.2 * s, z, 6 * s, 1 * s, 4 * s, SNOW[1], { ry: rand() });
  vox.box(x + (rand() - 0.5) * 2 * s, 2.2 * s, z, 3 * s, 0.8 * s, 2.4 * s, SNOW[2]);
}

// ---- Lava Bones

const LAVA = ['#ffb21e', '#ff8a14', '#ffd23a', '#ff6a10'];
const ROCK = ['#2a2226', '#342a2c', '#221c20', '#3e3030'];

// A volcano like the video's: stepped tiers of black rock, each a step in from the one below, a
// crater of lava on the top with a ball of fire rising from it, and streams of lava running down the
// steps on two sides and out across the ground. You can climb it.
function volcano(vox, glow, physics, x, z, s, rand) {
  const TIERS = 8, STEP = 3.1 * s, TH = 7.4 * s; // (a mountain: about 60 high, up near the top of the walls)
  for (let t = 0; t < TIERS; t++) {
    const half = (TIERS - t) * STEP + 3 * s, y = t * TH;
    vox.box(x, y, z, half * 2, TH, half * 2 * 0.9, ROCK[t % ROCK.length]);
    // a few rough blocks round each step
    for (let b = 0; b < 4; b++) {
      const a = rand() * Math.PI * 2;
      vox.box(x + Math.cos(a) * half * 0.85, y + TH, z + Math.sin(a) * half * 0.75, 2.6 * s, 1.2 * s, 2.6 * s, ROCK[(b + 1) % ROCK.length]);
    }
    physics.addBox(x - half, x + half, z - half * 0.9, z + half * 0.9, y + TH);
  }
  const topY = TIERS * TH, crater = STEP + 3 * s;
  // the crater: a rim of rock round a pool of lava, and the fire over it
  glow.box(x, topY, z, crater * 1.1, 0.6, crater, LAVA[0]);
  for (const sd of [-1, 1]) {
    vox.box(x + sd * crater * 0.6, topY, z, 1.6 * s, 1.6 * s, crater * 1.1, ROCK[1]);
    vox.box(x, topY, z + sd * crater * 0.55, crater * 1.2, 1.6 * s, 1.6 * s, ROCK[1]);
  }
  for (let f = 0; f < 9; f++) {
    const r = (3 + rand() * 3) * s;
    glow.box(x + (rand() - 0.5) * 3 * s, topY + 1 + f * 1.6 * s, z + (rand() - 0.5) * 3 * s, r, r, r, f < 2 ? LAVA[3] : f < 5 ? LAVA[1] : LAVA[2], { ry: rand() * 1.5 });
  }
  // the streams: down the front and one side, step by step, zigzagging, then out over the ground
  for (const [dx, dz] of [[0, 1], [rand() < 0.5 ? 1 : -1, 0]]) {
    let off = 0;
    for (let t = TIERS - 1; t >= 0; t--) {
      const half = (TIERS - t) * STEP + 3 * s, y = t * TH;
      off += (rand() - 0.5) * 3 * s;
      const ex = x + dx * (half * (dz ? 1 : 1) + 0.05) + dz * off, ez = z + dz * (half * 0.9 + 0.05) + dx * off;
      if (dz) glow.box(ex, y, ez, 2 * s, TH + 0.1, 0.3, LAVA[t % 2]);
      else glow.box(ex, y, ez, 0.3, TH + 0.1, 2 * s, LAVA[t % 2]);
      // across the top of the step below, to where the next fall starts
      if (t > 0) {
        if (dz) glow.box(ex, y, ez + STEP * 0.45, 2 * s, 0.3, STEP * 0.9, LAVA[0]);
        else glow.box(ex + dx * STEP * 0.45, y, ez, STEP * 0.9, 0.3, 2 * s, LAVA[0]);
      }
    }
    // and the pool where it runs out at the foot
    const fx = x + dx * (TIERS * STEP + 3 * s + 6 * s) + dz * off, fz = z + dz * (TIERS * STEP * 0.9 + 3 * s + 6 * s) + dx * off;
    lavaPool(glow, vox, fx, fz, 5 * s, rand);
  }
}

// A flat glowing pool of lava in a ragged shape, with a dark crust round its edge.
function lavaPool(glow, vox, x, z, R, rand) {
  const C = 2;
  const ph = rand() * 6;
  for (let i = -Math.ceil(R / C) - 1; i <= Math.ceil(R / C) + 1; i++) {
    for (let k = -Math.ceil(R / C) - 1; k <= Math.ceil(R / C) + 1; k++) {
      const a = Math.atan2(k, i), reach = R * (0.8 + 0.2 * Math.sin(a * 3 + ph));
      const d = Math.hypot(i * C, k * C);
      if (d > reach + C) continue;
      if (d > reach) vox.box(x + i * C, 0, z + k * C, C, 0.3, C, ROCK[(i + k + 8) % 2]);
      else glow.box(x + i * C, 0, z + k * C, C, 0.25, C, LAVA[(Math.abs(i * 3 + k)) % 3]);
    }
  }
}

// A burnt dead tree: a dark twisted trunk, bare branches, and embers glowing in its cracks.
function deadTree(vox, glow, x, z, s, rand) {
  const BARK = ['#3a2a24', '#2e221e', '#46322a'];
  const h = (16 + rand() * 6) * s;
  for (let y = 0, k = 0; y < h; y += 2.5 * s, k++) vox.box(x + Math.sin(k) * 0.3 * s, y, z, 2.4 * s, 2.5 * s, 2.4 * s, BARK[k % 3]);
  for (let r = 0; r < 4; r++) {                                // roots
    const a = (r / 4) * Math.PI * 2 + 0.4;
    vox.box(x + Math.cos(a) * 1.6 * s, 0, z + Math.sin(a) * 1.6 * s, 1.2 * s, 1.8 * s, 2.4 * s, BARK[1], { ry: -a });
  }
  for (let b = 0; b < 5; b++) {                                // branches, angled up and out
    const a = rand() * Math.PI * 2, y = h * (0.5 + rand() * 0.45), L = (4 + rand() * 4) * s;
    vox.box(x + Math.cos(a) * L / 2, y, z + Math.sin(a) * L / 2, L, 0.9 * s, 0.9 * s, BARK[b % 3], { ry: -a, rz: 0.5 });
  }
  for (let e = 0; e < 6; e++) {                                // embers in the cracks
    const sd = rand() < 0.5 ? 1 : -1, y = rand() * h;
    if (rand() < 0.5) glow.box(x + sd * 1.22 * s, y, z, 0.1, (0.6 + rand()) * s, 0.4 * s, LAVA[e % 2]);
    else glow.box(x, y, z + sd * 1.22 * s, 0.4 * s, (0.6 + rand()) * s, 0.1, LAVA[e % 2]);
  }
  glow.box(x + 0.5 * s, h * 0.6, z + 1.22 * s, 0.5 * s, 0.4 * s, 0.1, '#ffe24a');   // two glowing eyes
  glow.box(x - 0.5 * s, h * 0.6, z + 1.22 * s, 0.5 * s, 0.4 * s, 0.1, '#ffe24a');
}

// An old tombstone of pale stone, a little sunk and tilted, with a cross cut in it.
function tombstone(vox, x, z, s, rand, [ST, BASE, CUT] = ['#b8aa98', '#4a3e3a', '#5a4e46']) {
  const ry = (rand() - 0.5) * 0.6, rz = (rand() - 0.5) * 0.2;
  vox.box(x, 0, z, 4.6 * s, 0.6 * s, 2.4 * s, BASE, { ry });
  vox.box(x, 0.6 * s, z, 3.6 * s, 4.6 * s, 1.4 * s, ST, { ry, rz });
  vox.box(x, 5.2 * s, z, 2.6 * s, 0.8 * s, 1.4 * s, ST, { ry, rz });
  const c = Math.cos(ry), sn = Math.sin(ry), f = 0.72 * s;
  vox.box(x + f * sn, 2 * s, z + f * c, 0.5 * s, 2.4 * s, 0.1, CUT, { ry });
  vox.box(x + f * sn, 3.4 * s, z + f * c, 1.6 * s, 0.5 * s, 0.1, CUT, { ry });
}

// Glowing cracks of lava zigzagging down the black walls, both sides, all along the stage.
function wallCracks(glow, zone, rand) {
  const X = WORLD.halfX - 0.05, H = WORLD.trackWallHeight;
  for (const sd of [-1, 1]) {
    for (let z = zone.maxZ - 8; z > zone.minZ + 6; z -= 10 + rand() * 14) {
      let y = H * (0.3 + rand() * 0.5), cz = z;
      while (y > 1) {
        const seg = 2 + rand() * 4;
        glow.box(sd * X, Math.max(0, y - seg), cz, 0.2, seg, 0.5, LAVA[Math.floor(rand() * 2)]);
        y -= seg; cz += (rand() - 0.5) * 2.4;
        glow.box(sd * X, y, (cz + z) / 2, 0.2, 0.5, Math.abs(cz - z) + 0.5, LAVA[1]);
      }
    }
  }
}

// ---- Sunken Bones

// A patch of sea-floor sand, low and flat, in a ragged round shape of studded tiles.
function sandPatch(vox, x, z, R, rand) {
  const C = 4, SAND = ['#b07c4e', '#a87448', '#b88654'];
  const ph = rand() * 6;
  for (let i = -Math.ceil(R / C) - 1; i <= Math.ceil(R / C) + 1; i++) {
    for (let k = -Math.ceil(R / C) - 1; k <= Math.ceil(R / C) + 1; k++) {
      const a = Math.atan2(k, i), reach = R * (0.85 + 0.15 * Math.sin(a * 3 + ph));
      if (Math.hypot(i * C, k * C * 0.8) > reach) continue;
      vox.box(x + i * C, 0, z + k * C, C, 0.1, C, SAND[(Math.abs(i + k * 3)) % 3]);
    }
  }
}

// The huge skeleton of a sea beast lying on the floor, like the video's: a long spine of knobbly
// white blocks with spikes standing up along it, ribs curving out and down either side, fins of
// bone, and a great blocky skull with a dark eye hole at the front end.
function seaBeast(vox, x, z, s, ry, color) {
  const c = Math.cos(ry), sn = Math.sin(ry);
  const at = (a, y, b, w, h, d, col, o = {}) => vox.box(x + a * c + b * sn, y, z - a * sn + b * c, w, h, d, col, { ry, ...o });
  const dark = shade(color, 0.88), L = 40 * s;
  for (let a = -L / 2; a < L / 2 - 4 * s; a += 2.2 * s) {
    const t = (a + L / 2) / L, th = 1.6 * s * (0.5 + Math.sin(t * Math.PI) * 0.7);
    at(a, 0, 0, 1.8 * s, th, 1.8 * s, Math.round(a / (2.2 * s)) % 2 ? color : dark);
    at(a, th, 0, 0.5 * s, (1 + Math.sin(t * Math.PI) * 1.8) * s, 0.5 * s, color);              // a spike
    if (t > 0.25 && t < 0.8) for (const sd of [-1, 1]) {                                        // the ribs
      const w = (3 + Math.sin(t * Math.PI) * 2.5) * s;
      at(a, 0, sd * w / 2, 0.6 * s, 0.6 * s, w, color, { rx: sd * 0.25 });
      at(a, 0, sd * w, 0.6 * s, 1.6 * s * Math.sin(t * Math.PI), 0.6 * s, dark);
    }
  }
  for (const sd of [-1, 1]) at(L * 0.2, 0, sd * 4 * s, 5 * s, 0.6 * s, 2.2 * s, color, { ry: ry + sd * 0.5 });   // the fins
  // the skull, its snout reaching forward, a dark eye hole each side, a jaw underneath
  const hx = L / 2;
  at(hx, 0, 0, 7 * s, 1.4 * s, 5 * s, dark);
  at(hx, 1.4 * s, 0, 8 * s, 3.2 * s, 5.4 * s, color);
  at(hx + 5 * s, 0.6 * s, 0, 4 * s, 2.4 * s, 4 * s, color);
  at(hx + 7.5 * s, 0.4 * s, 0, 2 * s, 1.6 * s, 3 * s, dark);
  for (const sd of [-1, 1]) at(hx - 0.5 * s, 2.4 * s, sd * 2.72 * s, 1.8 * s, 1.4 * s, 0.1, '#1a1e2a');
}

// A sunken stone ruin: a broken grey slab, a stone chest with its lid ajar, and a few tumbled blocks.
function ruin(vox, physics, x, z, s, rand) {
  const ST = ['#6a7088', '#5c6278', '#787e96'];
  const ry = rand() * Math.PI;
  vox.box(x, 0, z, 10 * s, 1.6 * s, 7 * s, ST[1], { ry });
  vox.box(x, 1.6 * s, z, 7 * s, 3 * s, 5 * s, ST[0], { ry });
  vox.box(x + 0.4 * s, 4.6 * s, z, 7.4 * s, 0.9 * s, 5.4 * s, ST[2], { ry: ry + 0.12, rz: 0.08 });   // the lid, pushed askew
  vox.box(x, 5.5 * s, z, 1.2 * s, 0.6 * s, 1.2 * s, '#2a2e3a', { ry });
  for (let b = 0; b < 3; b++) {
    const a = rand() * Math.PI * 2, d = (6 + rand() * 3) * s, bs = (1.6 + rand() * 1.6) * s;
    vox.box(x + Math.cos(a) * d, 0, z + Math.sin(a) * d, bs * 1.4, bs, bs, ST[b % 3], { ry: rand() });
  }
  physics.addBox(x - 4 * s, x + 4 * s, z - 4 * s, z + 4 * s, 5.4 * s);
}

// A branching coral tree, purple, red or pink: a thick stem dividing into arms that bend upward.
function coralTree(vox, x, z, s, rand) {
  const COL = [['#b42ab0', '#c43ac0'], ['#d82a3a', '#e83a4a'], ['#e85ab8', '#f06ac8']][Math.floor(rand() * 3)];
  const grow = (px, py, pz, ang, tilt, len, w, depth) => {
    const segs = Math.max(2, Math.round(len / (1.4 * s)));
    let cx = px, cy = py, cz = pz;
    for (let i = 0; i < segs; i++) {
      const t = tilt * (1 - i / segs * 0.6);
      cx += Math.cos(ang) * Math.sin(t) * 1.4 * s; cz += Math.sin(ang) * Math.sin(t) * 1.4 * s;
      vox.box(cx, cy, cz, w, 1.5 * s, w, COL[i % 2]);
      cy += Math.cos(t) * 1.4 * s;
    }
    if (depth > 0) for (let b = 0; b < 2; b++) grow(cx, cy, cz, ang + (b ? 1 : -1) * (0.6 + rand() * 0.8), 0.5 + rand() * 0.4, len * 0.7, w * 0.75, depth - 1);
  };
  grow(x, 0, z, rand() * 6, 0.05, 8 * s, 1.5 * s, 2);
}

// Orange tube corals on a little rock: a cluster of upright tubes of different heights, open at the top.
function tubeCoral(vox, x, z, s, rand) {
  vox.box(x, 0, z, 4 * s, 1.2 * s, 3.4 * s, '#5c6278', { ry: rand() });
  for (let t = 0; t < 5; t++) {
    const a = rand() * Math.PI * 2, d = rand() * 1.4 * s, h = (2 + rand() * 4) * s;
    const tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d;
    vox.box(tx, 1.2 * s, tz, 0.9 * s, h, 0.9 * s, t % 2 ? '#f09a2a' : '#e88420', { rx: (rand() - 0.5) * 0.4, rz: (rand() - 0.5) * 0.4 });
    vox.box(tx, 1.2 * s + h, tz, 1.1 * s, 0.3 * s, 1.1 * s, '#ffc25a');
  }
}

// A drowned human skeleton lying on its back: skull, spine, ribs, pelvis, arms and legs out.
function lyingSkeleton(vox, x, z, s, ry, color, rand) {
  const c = Math.cos(ry), sn = Math.sin(ry);
  const at = (a, y, b, w, h, d, col = color, o = {}) => vox.box(x + a * c + b * sn, y, z - a * sn + b * c, w, h, d, col, { ry, ...o });
  humanSkull(vox, x + 4.2 * s * c, z - 4.2 * s * sn, 0.55 * s, ry + Math.PI / 2 + 0.3, color);
  at(1, 0, 0, 5.4 * s, 0.4 * s, 0.4 * s);                                      // the spine
  for (let r = 0; r < 4; r++) at(1.4 * s + r * 0.7 * s, 0, 0, 0.3 * s, 0.6 * s, 2.4 * s);   // ribs
  at(-1.6 * s, 0, 0, 1 * s, 0.6 * s, 2 * s, shade(color, 0.9));                // the pelvis
  for (const sd of [-1, 1]) {
    at(2.2 * s, 0, sd * 1.8 * s, 3.6 * s, 0.35 * s, 0.35 * s, color, { ry: ry + sd * (0.3 + rand() * 0.6) });   // arms
    at(-4 * s, 0, sd * 0.8 * s, 4.4 * s, 0.4 * s, 0.4 * s, color, { ry: ry + sd * 0.15 });                    // legs
    at(-6.4 * s, 0, sd * 1.1 * s, 0.9 * s, 0.3 * s, 0.8 * s);                                                  // feet
  }
}

// Seaweed: a few tall green strands of stacked blocks, each leaning a little more the higher it goes.
function seaweed(vox, x, z, s, rand) {
  const G = ['#2f9a3a', '#3aaa44', '#268a32'];
  for (let n = 0; n < 3; n++) {
    let sx = x + (rand() - 0.5) * 2 * s, sz = z + (rand() - 0.5) * 2 * s;
    const h = (8 + rand() * 10) * s, lean = (rand() - 0.5) * 0.25;
    for (let y = 0, k = 0; y < h; y += 1.6 * s, k++) {
      sx += lean; vox.box(sx, y, sz, 0.9 * s, 1.6 * s, 0.5 * s, G[k % 3], { ry: k * 0.3 });
    }
  }
}

// Seaweed growing up the walls on both sides, here and there in clumps.
function wallSeaweed(vox, zone, rand) {
  const X = WORLD.halfX - 0.3;
  const G = ['#2f9a3a', '#3aaa44', '#268a32'];
  for (const sd of [-1, 1]) {
    for (let z = zone.maxZ - 6; z > zone.minZ + 4; z -= 8 + rand() * 16) {
      for (let n = 0; n < 3; n++) {
        const h = 8 + rand() * 22, zz = z + (rand() - 0.5) * 4;
        for (let y = 0, k = 0; y < h; y += 2, k++) vox.box(sd * X, y, zz + Math.sin(k * 0.8) * 0.5, 0.5, 2, 1, G[k % 3]);
      }
    }
  }
}

// A jellyfish floating overhead: a glowing blue bell and short trailing tentacles.
function jelly(glow, x, y, z, s) {
  glow.box(x, y, z, 3.4 * s, 2.2 * s, 3.4 * s, '#4ac8f8');
  glow.box(x, y + 2.2 * s, z, 2.4 * s, 0.8 * s, 2.4 * s, '#7ad8ff');
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) glow.box(x + dx * 0.9 * s, y - 2 * s, z + dz * 0.9 * s, 0.3 * s, 2 * s, 0.3 * s, '#9ae4ff');
}

// A little orange-and-white block fish floating overhead.
function fish(vox, x, y, z, s, ry, rand) {
  const O = rand() < 0.7 ? '#f08a1a' : '#f2c81a';
  vox.box(x, y, z, 3 * s, 2 * s, 1.2 * s, O, { ry });
  vox.box(x, y, z, 0.5 * s, 2.05 * s, 1.25 * s, '#ffffff', { ry });
  const c = Math.cos(ry), sn = Math.sin(ry);
  vox.box(x - c * 1.9 * s, y + 0.2 * s, z + sn * 1.9 * s, 1 * s, 1.6 * s, 0.4 * s, O, { ry });   // the tail
  vox.box(x + c * 1.2 * s, y + 1.1 * s, z - sn * 1.2 * s, 0.3 * s, 0.3 * s, 1.3 * s, '#111111', { ry });   // the eyes
}

// ---- Fossil Pit

// A dinosaur skeleton lying in the sand, like the video's: a long spine of white blocks with spikes
// along it, ribs, short legs folded under, a long tail tapering away, and a big blocky skull with a
// dark eye hole and a row of teeth.
function dinoFossil(vox, x, z, s, ry, color) {
  const c = Math.cos(ry), sn = Math.sin(ry);
  const at = (a, y, b, w, h, d, col, o = {}) => vox.box(x + a * c + b * sn, y, z - a * sn + b * c, w, h, d, col, { ry, ...o });
  const dark = shade(color, 0.88), L = 34 * s;
  for (let a = -L / 2; a < L / 2 - 4 * s; a += 2 * s) {
    const t = (a + L / 2) / L, w = (0.6 + t * 1.2) * s;
    at(a, 0, 0, 1.6 * s, w * 1.1, w * 1.3, Math.round(a / (2 * s)) % 2 ? color : dark);
    at(a, w * 1.1, 0, 0.4 * s, (0.6 + t * 1.6) * s, 0.4 * s, color);
    if (t > 0.45 && t < 0.85) for (const sd of [-1, 1]) {
      at(a, 0, sd * 1.4 * s, 0.5 * s, 2.8 * s, 0.5 * s, color, { rx: -sd * 0.6 });
    }
  }
  for (const [ax, sd] of [[0.3, -1], [0.3, 1], [-0.05, -1], [-0.05, 1]]) {
    at(ax * L, 0, sd * 2.6 * s, 4 * s, 0.6 * s, 0.6 * s, dark, { ry: ry + sd * 0.5 });   // the legs
    at(ax * L - 1.8 * s, 0, sd * 3.8 * s, 1.4 * s, 0.4 * s, 1.4 * s, color);              // the feet
  }
  const hx = L / 2;
  at(hx, 0, 0, 7 * s, 1.2 * s, 4 * s, dark);
  at(hx, 1.2 * s, 0, 7.6 * s, 3.4 * s, 4.4 * s, color);
  at(hx + 4.6 * s, 0.6 * s, 0, 3.4 * s, 2.4 * s, 3.4 * s, color);
  for (const sd of [-1, 1]) at(hx - 1 * s, 2.6 * s, sd * 2.22 * s, 1.6 * s, 1.4 * s, 0.1, '#1a1410');
  for (let t = 0; t < 5; t++) for (const sd of [-1, 1]) at(hx + (t - 1) * 1.1 * s, 1.0 * s, sd * 2.22 * s, 0.4 * s, 0.6 * s, 0.1, '#fffaf0');
}

// Great pink rib arches standing in the sand, like the video's: pairs of long curved ribs rising
// from either side, leaning in towards each other, each a row of blocks.
function ribArches(vox, x, z, s, ry, color) {
  const c = Math.cos(ry), sn = Math.sin(ry);
  const at = (a, y, b, w, h, d, col) => vox.box(x + a * c + b * sn, y, z - a * sn + b * c, w, h, d, col, { ry });
  const light = shade(color, 1.06), dark = shade(color, 0.9);
  for (let r = 0; r < 4; r++) {
    const a = (r - 1.5) * 5 * s, tall = (16 - Math.abs(r - 1.5) * 2) * s, wide = 9 * s;
    for (const sd of [-1, 1]) {
      for (let q = 0; q <= 14; q++) {
        const t = q / 14, b = sd * wide * (1 - t * 0.85) + sd * Math.sin(t * Math.PI) * 2 * s;
        at(a, t * tall, b, 1.6 * s, 1.4 * s, 1.8 * s, q % 3 ? color : (q % 2 ? light : dark));
      }
    }
  }
}

// A low mound of green bush: a heap of green blocks, big ones underneath, little ones on top.
function bushMound(vox, x, z, s, rand) {
  const G = ['#2aa02a', '#239424', '#33b034', '#1f8a20'];
  for (let n = 0; n < 14; n++) {
    const a = rand() * Math.PI * 2, d = rand() * 4 * s, b = (1.6 + rand() * 1.6) * s;
    vox.box(x + Math.cos(a) * d * 1.4, rand() * 2 * s * (1 - d / (4 * s)), z + Math.sin(a) * d, b, b, b, G[n % 4], { ry: rand() });
  }
}

// A blue flower on a green stem, with two leaves.
function blueFlower(vox, x, z, s, rand) {
  const h = (2.6 + rand() * 1.6) * s;
  vox.box(x, 0, z, 0.3 * s, h, 0.3 * s, '#2f9a2a');
  vox.box(x + 0.5 * s, h * 0.4, z, 1 * s, 0.2 * s, 0.5 * s, '#3aaa34', { ry: rand() });
  for (let p = 0; p < 4; p++) {
    const a = (p / 4) * Math.PI * 2 + 0.4;
    vox.box(x + Math.cos(a) * 0.6 * s, h, z + Math.sin(a) * 0.6 * s, 0.9 * s, 0.3 * s, 0.9 * s, p % 2 ? '#3a7af0' : '#4a8af8');
  }
  vox.box(x, h + 0.1, z, 0.5 * s, 0.4 * s, 0.5 * s, '#ffe04a');
}

// The walls: old bones set into their faces, white against the brown, and huge brown ribs leaning
// against them from the sand.
function wallFossils(vox, zone, rand) {
  const X = WORLD.halfX - 0.2, H = WORLD.trackWallHeight;
  for (const sd of [-1, 1]) {
    for (let z = zone.maxZ - 10; z > zone.minZ + 8; z -= 12 + rand() * 18) {
      // a bone set in the wall: a shaft and a knob at each end
      const y = 10 + rand() * (H - 24), len = 5 + rand() * 4;
      vox.box(sd * X, y, z, 0.6, 1, len, '#f2eee2');
      for (const e of [-1, 1]) vox.box(sd * X, y - 0.5, z + e * len / 2, 0.7, 2, 1.6, '#f2eee2');
    }
    // the big ribs leaning against the wall
    for (let z = zone.maxZ - 30; z > zone.minZ + 20; z -= 50 + rand() * 40) {
      const R = 26 + rand() * 10;
      for (let q = 0; q <= 16; q++) {
        // from the sand out in front of the wall, curving up to rest its tip against the wall
        const t = q / 16, out = R * 0.45 * (1 - Math.sin(t * Math.PI / 2));
        vox.box(sd * (X - 1 - out), t * R * 0.9, z, 2, 2.4, 2, q % 2 ? '#7a4a30' : '#6a3e28');
      }
    }
  }
}

// ---- Void Bones

const PLANETS = [['#ff9a3a', '#ffcf6a', '#ff6ad8'], ['#3ac8e8', '#8af0ff', '#ffd23a'], ['#c86aff', '#e8b0ff', '#5af0ff'], ['#ff5a8a', '#ffb0c8', '#9a6aff']];

// A planet floating high over the stage: a ball of studded blocks in two shades, banded, with a
// glowing ring round it.
function planet(vox, glow, x, y, z, R, rand) {
  const [c1, c2, ringC] = PLANETS[Math.floor(rand() * PLANETS.length)];
  const STEP = Math.max(0.8, R / 4);
  for (let yy = -R; yy <= R + 0.01; yy += STEP) {
    const r = Math.sqrt(Math.max(0, R * R - yy * yy));
    if (r < 0.4) continue;
    const col = Math.floor((yy + R) / STEP) % 3 === 1 ? c2 : c1;
    vox.box(x, y + yy - STEP / 2, z, r * 2, STEP, r * 1.4, col);
    vox.box(x, y + yy - STEP / 2, z, r * 1.4, STEP, r * 2, col);
  }
  const tilt = (rand() - 0.5) * 0.5, n = 28, RR = R * 1.75;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const px = Math.cos(a) * RR, pz = Math.sin(a) * RR;
    glow.box(x + px, y + px * tilt - 0.2, z + pz, 0.9 + R * 0.12, 0.3, 0.9 + R * 0.12, ringC, { ry: -a });
  }
}

// A cluster of glowing purple crystals growing out of a dark rock.
function voidCrystal(glow, vox, x, z, s, rand) {
  vox.box(x, 0, z, 3.4 * s, 1 * s, 3 * s, '#2a1a50', { ry: rand() * 3 });
  const n = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, d = rand() * 0.9 * s, h = (2 + rand() * 3.5) * s;
    glow.box(x + Math.cos(a) * d, 0.6 * s, z + Math.sin(a) * d, 0.8 * s, h, 0.8 * s, i % 2 ? '#c86aff' : '#9a4aff',
      { rx: Math.sin(a) * 0.35, rz: -Math.cos(a) * 0.35, ry: a });
  }
}

// Stars twinkling on the walls (the video's): little crosses of light, white, yellow and pink, and
// a few small purple planets with rings, all along both walls.
function wallStars(glow, zone, rand) {
  const X = WORLD.halfX - 0.1, H = WORLD.trackWallHeight;
  const COLS = ['#ffffff', '#fff4b0', '#ffc8f4', '#c8e8ff'];
  for (const sd of [-1, 1]) {
    for (let z = zone.maxZ - 4; z > zone.minZ + 4; z -= 3 + rand() * 7) {
      const y = 3 + rand() * (H - 8), s = 0.25 + rand() * 0.6, c = COLS[Math.floor(rand() * COLS.length)];
      glow.box(sd * X, y, z, 0.12, s * 2.6, s * 0.6, c);
      glow.box(sd * X, y + s * 1.0, z, 0.12, s * 0.6, s * 2.6, c);
    }
    for (let z = zone.maxZ - 20; z > zone.minZ + 10; z -= 40 + rand() * 30) {
      const y = 20 + rand() * (H - 36), r = 2 + rand() * 1.6;
      glow.box(sd * X, y - r, z, 0.14, r * 2, r * 1.2, '#7a4ae0');
      glow.box(sd * X, y - r * 0.6, z, 0.14, r * 1.2, r * 2, '#7a4ae0');
      glow.box(sd * (X - 0.05), y - 0.2, z, 0.16, 0.4, r * 3.4, '#b88aff');
    }
  }
}

// ---- Grave Bones

// A little stone crypt (the video's): a block of pink-grey stone on a step, two pillars at the front
// holding up a pointed roof, and a black doorway with a red glow inside. ry: the way its door faces.
function crypt(vox, glow, physics, x, z, s, ry) {
  const ST = '#8a6470', ST2 = '#74505c', ROOF = '#9a7480';
  const c = Math.cos(ry), sn = Math.sin(ry);
  // local (across, up, forward) -> world
  const at = (a, y, b, w, h, d, col, v = vox) => v.box(x + a * c + b * sn, y, z - a * sn + b * c, w, h, d, col, { ry });
  at(0, 0, 0, 12 * s, 0.8 * s, 14 * s, ST2);                                    // the step
  at(0, 0.8 * s, -1 * s, 10 * s, 7 * s, 10 * s, ST);                            // the body
  for (const e of [-1, 1]) {
    at(e * 4.2 * s, 0.8 * s, 5 * s, 1.4 * s, 7 * s, 1.4 * s, ST2);             // the pillars
    at(e * 4.2 * s, 7.8 * s, 5 * s, 1.8 * s, 0.5 * s, 1.8 * s, ROOF);
  }
  at(0, 7.8 * s, 1 * s, 11 * s, 0.8 * s, 13.5 * s, ROOF);                       // the roof, stepping up to a ridge
  at(0, 8.6 * s, 1 * s, 8 * s, 0.9 * s, 13.5 * s, ROOF);
  at(0, 9.5 * s, 1 * s, 5 * s, 0.9 * s, 13.5 * s, ROOF);
  at(0, 10.4 * s, 1 * s, 2 * s, 0.8 * s, 13.5 * s, ST2);
  at(0, 0.8 * s, 4.02 * s, 3.6 * s, 5 * s, 0.1, '#0e0608');                     // the doorway
  at(0, 1.2 * s, 4.1 * s, 2.4 * s, 2.6 * s, 0.1, '#ff1a2a', glow);              // the red glow inside
  at(0, 3.8 * s, 4.1 * s, 1.4 * s, 0.6 * s, 0.1, '#ff4a3a', glow);
  const hw = 6 * s, hd = 7 * s;
  const ex = Math.abs(c) * hw + Math.abs(sn) * hd, ez = Math.abs(sn) * hw + Math.abs(c) * hd;
  physics.addBox(x - ex, x + ex, z - ez, z + ez, 8.6 * s);
}

// A grave: a rounded tombstone of dark pink-grey stone, tilted, on a little mound of earth.
function graveStone(vox, x, z, s, rand) {
  vox.box(x, 0, z + 2 * s, 3 * s, 0.4 * s, 4.5 * s, '#24100e');               // the mound
  tombstone(vox, x, z, s, rand, ['#7a5a64', '#2a1418', '#3a2228']);
}

// A grave cross of dark wood-grey stone, leaning a little.
function graveCross(vox, x, z, s, rand) {
  const COL = '#6a4a54', rz = (rand() - 0.5) * 0.3, ry = rand() * 0.6;
  vox.box(x, 0, z, 0.8 * s, 5.2 * s, 0.8 * s, COL, { rz, ry });
  vox.box(x - rz * 3.6 * s, 3.4 * s, z, 3 * s, 0.7 * s, 0.8 * s, COL, { rz, ry });
}

// A few red candles standing together, flames burning on them.
function candles(vox, glow, x, z, rand) {
  for (let i = 0; i < 3; i++) {
    const a = rand() * Math.PI * 2, d = rand() * 1.2, h = 0.8 + rand() * 1.4;
    const cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d;
    vox.box(cx, 0, cz, 0.6, h, 0.6, '#8a1a22');
    glow.box(cx, h, cz, 0.3, 0.6, 0.3, '#ffb21a');
    glow.box(cx, h + 0.6, cz, 0.16, 0.3, 0.16, '#fff0a0');
  }
}

// Black cracks zigzagging down the dark red walls, both sides, all along the stage.
function darkCracks(vox, zone, rand) {
  const X = WORLD.halfX - 0.05, H = WORLD.trackWallHeight;
  for (const sd of [-1, 1]) {
    for (let z = zone.maxZ - 8; z > zone.minZ + 6; z -= 12 + rand() * 18) {
      let y = H * (0.4 + rand() * 0.5), cz = z;
      const bottom = y - 8 - rand() * 18;
      while (y > Math.max(1, bottom)) {
        const seg = 2 + rand() * 4;
        vox.box(sd * X, Math.max(0, y - seg), cz, 0.2, seg, 0.5, '#120a0e');
        y -= seg; const nz = cz + (rand() - 0.5) * 2.4;
        vox.box(sd * X, y, (cz + nz) / 2, 0.2, 0.5, Math.abs(nz - cz) + 0.5, '#120a0e');
        cz = nz;
      }
    }
  }
}

// ---- Heaven Bones

// A puffy block cloud: a few white blocks heaped together, a little blue-grey underneath.
function cloudPuff(vox, x, y, z, s, rand, cols = ['#ffffff', '#f6f8ff', '#eef2fc']) {
  const n = 4 + Math.floor(rand() * 4);
  for (let i = 0; i < n; i++) {
    const w = (4 + rand() * 5) * s, h = (2 + rand() * 2.4) * s, d = (4 + rand() * 4) * s;
    vox.box(x + (rand() - 0.5) * 9 * s, y + rand() * 2 * s, z + (rand() - 0.5) * 6 * s, w, h, d, cols[i % cols.length]);
  }
  vox.box(x, y - 0.6 * s, z, 8 * s, 0.8 * s, 5 * s, cols[cols.length - 1]);
}

// A ring of light (a halo), flat, floating at y.
function halo(glow, x, y, z, R, color = '#ffd23a') {
  const n = Math.max(12, Math.round(R * 8));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    glow.box(x + Math.cos(a) * R, y, z + Math.sin(a) * R, R * 0.5, R * 0.14, R * 0.5, color, { ry: -a });
  }
}

// A giant cream skull lying on the clouds-white floor, its eyes in black shades (the video's), with
// a gold halo floating over it.
function haloSkull(vox, glow, physics, x, z, s, ry) {
  humanSkull(vox, x, z, s, ry, '#fff4d8', 0, { shades: true });
  halo(glow, x, 4.6 * s, z, 1.4 * s);
  physics.addBox(x - 1.5 * s, x + 1.5 * s, z - 1.5 * s, z + 1.5 * s, 3.5 * s);
}

// A white marble column with gold bands, standing on a stepped base, some of them broken off.
function marbleColumn(vox, physics, x, z, s, rand) {
  const W = '#f8f6f0', W2 = '#ebe6dc', GOLD = '#f2c81e';
  const h = (rand() < 0.35 ? 6 + rand() * 6 : 14 + rand() * 6) * s;
  vox.box(x, 0, z, 5.6 * s, 1 * s, 5.6 * s, W2);
  vox.box(x, 1 * s, z, 4.6 * s, 0.6 * s, 4.6 * s, GOLD);
  vox.box(x, 1.6 * s, z, 3.4 * s, h, 3.4 * s, W);
  for (const y of [h * 0.35, h * 0.7]) vox.box(x, 1.6 * s + y, z, 3.6 * s, 0.5 * s, 3.6 * s, GOLD);
  if (h > 12 * s) {
    vox.box(x, 1.6 * s + h, z, 4.8 * s, 0.6 * s, 4.8 * s, GOLD);
    vox.box(x, 2.2 * s + h, z, 5.4 * s, 1 * s, 5.4 * s, W2);
  } else {
    vox.box(x + 2.6 * s, 0, z + 1.4 * s, 3.4 * s, 3.4 * s, 4 * s, W, { rz: Math.PI / 2, ry: rand() });   // its broken top, lying by it
  }
  physics.addBox(x - 2.8 * s, x + 2.8 * s, z - 2.8 * s, z + 2.8 * s, 2.2 * s + h + 1 * s);
}

// A low run of white steps lying on the floor (the video's), with gold edges.
function whiteSteps(vox, physics, x, z, s, rand) {
  const ry = rand() < 0.5 ? 0 : Math.PI / 2;
  const L = (8 + rand() * 8) * s;
  for (let i = 0; i < 3; i++) {
    const w = L - i * 2.4 * s, d = (6 - i * 1.6) * s;
    vox.box(x, i * 1.2 * s, z, ry ? d : w, 1.2 * s, ry ? w : d, i % 2 ? '#f4f2ee' : '#fbfaf6');
  }
  vox.box(x, 3.6 * s, z, ry ? 1.6 * s : L - 6 * s, 0.2 * s, ry ? L - 6 * s : 1.6 * s, '#f2c81e');
  const hx = (ry ? 6 * s : L) / 2, hz = (ry ? L : 6 * s) / 2;
  physics.addBox(x - hx, x + hx, z - hz, z + hz, 1.2 * s);
}

// Gold halos floating over every pillar of the stage's walls (the video's).
function pillarHalos(glow, zone) {
  const X = WORLD.halfX, y = WORLD.trackWallHeight + 9 + 4;
  for (const u of pillarsAlong(zone.minZ, zone.maxZ)) for (const sd of [-1, 1]) halo(glow, sd * (X - 0.3), y, u, 3.2);
}

// ---- Candy Bones

const CANDY = ['#ff5a8a', '#ffd23a', '#5ad8ff', '#9a6aff', '#5ae87a', '#ff8a3a'];

// A lollipop: a tall white stick, and a round sweet on top swirled in two colours, facing down the
// track.
function lollipop(vox, physics, x, z, s, rand) {
  const H = (9 + rand() * 6) * s, R = (2.6 + rand() * 1.4) * s;
  const c1 = CANDY[Math.floor(rand() * CANDY.length)], c2 = rand() < 0.5 ? '#ffffff' : CANDY[Math.floor(rand() * CANDY.length)];
  vox.box(x, 0, z, 0.6 * s, H, 0.6 * s, '#fbf6f2');
  const C = Math.max(0.5, R / 5), cy = H + R;
  for (let i = -Math.ceil(R / C); i <= Math.ceil(R / C); i++) {
    for (let j = -Math.ceil(R / C); j <= Math.ceil(R / C); j++) {
      const px = i * C, py = j * C, r = Math.hypot(px, py);
      if (r > R) continue;
      const k = Math.floor((Math.atan2(py, px) / (Math.PI * 2) + r / R * 1.6) * 4);
      vox.box(x + px, cy + py - C / 2, z, C, C, 0.9 * s, ((k % 2) + 2) % 2 ? c1 : c2);
    }
  }
  physics.addCircle(x, z, 0.8 * s);
}

// A candy cane, red and white striped, its hook curling over at the top.
function candyCane(vox, physics, x, z, s, rand) {
  const H = (10 + rand() * 6) * s, SEG = 1.2 * s, W = 1.4 * s;
  const ry = rand() * Math.PI * 2, c = Math.cos(ry), sn = Math.sin(ry);
  let k = 0;
  for (let y = 0; y < H; y += SEG, k++) vox.box(x, y, z, W, SEG, W, k % 2 ? '#ffffff' : '#ff2a3a', { ry });
  // the hook: round over the top and down a little on the other side
  const R = 2 * s;
  for (let i = 1; i <= 7; i++, k++) {
    const a = (i / 7) * Math.PI;
    const ox = R - Math.cos(a) * R, oy = Math.sin(a) * R;
    vox.box(x + ox * c, H + oy - SEG / 2, z - ox * sn, W, SEG, W, k % 2 ? '#ffffff' : '#ff2a3a', { ry });
  }
  for (let i = 0; i < 2; i++, k++) vox.box(x + 2 * R * c, H - SEG * (i + 1.4), z - 2 * R * sn, W, SEG, W, k % 2 ? '#ffffff' : '#ff2a3a', { ry });
  physics.addCircle(x, z, W);
}

// The big candy cane arch over the track (the video's), striped red and white, near the stage's end.
function caneArch(vox, physics, z) {
  const A = 70, SEG = 5, W = 4;
  let k = 0;
  for (const sd of [-1, 1]) {
    for (let y = 0; y < 40; y += SEG, k++) vox.box(sd * A, y, z, W, SEG, W, k % 2 ? '#ffffff' : '#ff2a3a');
    physics.addCircle(sd * A, z, W / 2 + 0.5);
  }
  const N = 34;
  for (let i = 0; i <= N; i++, k++) {
    const a = (i / N) * Math.PI;
    vox.box(-Math.cos(a) * A, 40 + Math.sin(a) * 34 - SEG / 2, z, W + 1.6, SEG, W, k % 2 ? '#ffffff' : '#ff2a3a', { rz: Math.PI / 2 - a });
  }
}

// A little heap of gumdrops in bright colours.
function gumdrops(vox, x, z, rand) {
  const n = 3 + Math.floor(rand() * 4);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, d = rand() * 2.4, s = 0.8 + rand() * 0.7, col = CANDY[Math.floor(rand() * CANDY.length)];
    const gx = x + Math.cos(a) * d, gz = z + Math.sin(a) * d;
    vox.box(gx, 0, gz, 2 * s, 0.9 * s, 2 * s, col);
    vox.box(gx, 0.9 * s, gz, 1.4 * s, 0.7 * s, 1.4 * s, col);
    vox.box(gx, 1.6 * s, gz, 0.7 * s, 0.4 * s, 0.7 * s, col);
  }
}

// A big donut lying flat: a ring of golden dough, pink icing on top, sprinkles on the icing.
function donut(vox, x, z, s, rand) {
  const R = 4 * s, n = 16, ICE = ['#ff8ac8', '#b07aff', '#7ad8ff'][Math.floor(rand() * 3)];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R;
    vox.box(px, 0, pz, 3 * s, 1.4 * s, 3 * s, '#e0a050', { ry: -a });
    vox.box(px, 1.4 * s, pz, 2.6 * s, 0.5 * s, 2.6 * s, ICE, { ry: -a });
    if (i % 2) vox.box(px + (rand() - 0.5) * s, 1.9 * s, pz + (rand() - 0.5) * s, 0.5 * s, 0.2 * s, 0.2 * s, CANDY[i % CANDY.length], { ry: rand() * 3 });
  }
}

// Peppermint swirls on the pink walls (the video's): red and white pinwheels, all along both walls.
function wallPeppermints(vox, zone, rand) {
  const X = WORLD.halfX - 0.05, H = WORLD.trackWallHeight;
  for (const sd of [-1, 1]) {
    for (let z = zone.maxZ - 10; z > zone.minZ + 8; z -= 14 + rand() * 12) {
      const y = 10 + rand() * (H - 22), R = 2 + rand() * 1.2, C = R / 3;
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        const pz = i * C, py = j * C;
        if (Math.hypot(pz, py) > R) continue;
        const sector = Math.floor(((Math.atan2(py, pz) + Math.PI) / (Math.PI * 2)) * 8);
        vox.box(sd * X, y + py, z + pz, 0.2, C, C, sector % 2 ? '#ffffff' : '#ff2a3a');
      }
    }
  }
}

// A low candy-striped fence along the foot of both walls: white rails with red stripes slanting
// across them.
function candyFence(vox, zone) {
  const X = WORLD.halfX - 4;
  for (const sd of [-1, 1]) {
    vox.box(sd * X, 0, (zone.minZ + zone.maxZ) / 2, 1.2, 3.4, zone.depth - 12, '#ffffff');
    for (let z = zone.maxZ - 8; z > zone.minZ + 8; z -= 3) vox.box(sd * (X + 0.05), 0.3, z, 1.3, 2.8, 1.1, '#ff2a3a', { rx: 0.6 });
  }
}
