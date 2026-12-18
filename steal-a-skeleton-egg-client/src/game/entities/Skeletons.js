// The skeletons that hatch out of the track's eggs. Every stage keeps five kinds of egg (ZONE_BOXES):
// its first three kinds hatch skeleton animals, its last two skeleton humans, built like that stage's
// protector (its bones, its rotten flesh, its eyes and its hat).
//
// In your frame the animals walk about. The humans go for the steel tower in the frame's corner and
// climb it, each only as high as its stage lets it: the first stage's a little way, every stage
// further, and only the last stage's to the very top. There it loses its grip, falls, and bursts
// into bones on the floor; the bones fly back together, it gets up, and off it goes again.
//
//   skelize(reward, zone, boxId)  makes a rolled reward hatch into its egg's skeleton (reward.skel)
//   buildSkeleton(r)              the model: a group standing on y = 0, r.height tall
//   SkelBrain                     what one does in a frame (walking, climbing, falling, breaking)

import * as THREE from 'three';
import { ZONES, ZONE_BOXES } from '../../shared/gameData.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { part, joint, fitHeight, V } from '../util/stageKit.js';
import { buildZoneSkeleton } from './BlockStage.js';

export const HUMAN_FROM = 3;              // a stage's egg kinds from this one on hatch humans
export const LAST_ZONE = ZONES.length;    // the last stage's humans climb to the very top

// each stage's bones (as its protector's) and the glow in its eyes
const LOOK = {
  1: { bone: '#efe6cc', bone2: '#d6caa8', eye: '#ff3a2a' }, 2: { bone: '#ece6d0', bone2: '#cfc6a6', eye: '#9aff3a' },
  3: { bone: '#f2ead2', bone2: '#d8ccaa', eye: '#3ac8ff' }, 4: { bone: '#eee6cc', bone2: '#d2c6a2', eye: '#ffd21a' },
  5: { bone: '#cfeefc', bone2: '#a8daf4', eye: '#3ab4ff' }, 6: { bone: '#d0603e', bone2: '#a84430', eye: '#ffb21a' },
  7: { bone: '#e4eef8', bone2: '#c4d4e6', eye: '#3af0ff' }, 8: { bone: '#ecdfc2', bone2: '#cdbd98', eye: '#ff4a1a' },
  9: { bone: '#9a7ae6', bone2: '#7a58cc', eye: '#ff3af0' }, 10: { bone: '#3a3036', bone2: '#241c22', eye: '#ffb21a' },
  11: { bone: '#fbfaf4', bone2: '#e6e2d6', eye: '#5ad8ff' }, 12: { bone: '#fff2f8', bone2: '#ffd0e6', eye: '#ff3a8a' },
};
// the three animals each stage's animal eggs hatch into
const ZONE_ANIMALS = {
  1: ['dog', 'cat', 'raptor'], 2: ['wolf', 'cat', 'bull'], 3: ['cat', 'horse', 'raptor'], 4: ['dog', 'bull', 'raptor'],
  5: ['wolf', 'horse', 'cat'], 6: ['bull', 'raptor', 'wolf'], 7: ['dog', 'horse', 'cat'], 8: ['raptor', 'bull', 'horse'],
  9: ['wolf', 'cat', 'raptor'], 10: ['bull', 'wolf', 'dog'], 11: ['horse', 'cat', 'raptor'], 12: ['dog', 'cat', 'horse'],
};
const ANIMAL_NAME = { dog: 'Bone Hound', cat: 'Bone Cat', wolf: 'Bone Wolf', bull: 'Bone Bull', raptor: 'Bone Raptor', horse: 'Bone Horse' };
const HUMAN_TITLE = {
  Common: 'Bone Walker', Uncommon: 'Bone Climber', Rare: 'Bone Warrior', Epic: 'Bone Knight', Legendary: 'Bone King',
  Mythic: 'Bone Lord', Secret: 'Phantom Bones', Eternal: 'Eternal Bones', Divine: 'Divine Bones',
};

// How tall they stand. A human: a little taller than a player (they climb the frame's tower), the same
// whatever the egg. An animal: its kind's own size times its egg's size, so a large egg hatches a large
// animal and the titan egg (2.2 times the others) a huge one.
export const PLAYER_H = 5.0; // (measured: the player's avatar)
const ANIMAL_H = { dog: 4.6, cat: 3.8, wolf: 5.2, bull: 6.4, horse: 8.2, raptor: 6.6 };
const RARITY_ORDER = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Secret', 'Eternal', 'Divine'];

// a small seeded random: the same skeleton from the same seed (on every screen, after every reload)
function seeded(seed) {
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function skelHeight(human, sp, eggSize, titan, rarity, v) {
  const R = seeded(v * 7 + 3);
  if (human) return +(PLAYER_H * (1.12 + R() * 0.2) * (titan ? 1.2 : 1)).toFixed(2);
  const rare = Math.max(0, RARITY_ORDER.indexOf(rarity));
  return +((ANIMAL_H[sp] || 5) * eggSize * (0.9 + R() * 0.2) * (1 + rare * 0.03)).toFixed(2);
}

// What an egg kind of a stage hatches: { human, sp (its species) }, or null for an egg that is not a
// stage's (the Shop's eggs and the old ones hatch hackers as before).
export function skelKind(zoneId, boxId) {
  const list = ZONE_BOXES[zoneId] || [];
  const i = list.findIndex((k) => k.id === boxId);
  if (i < 0) return null;
  const human = i >= HUMAN_FROM;
  return { human, sp: human ? 'human' : (ZONE_ANIMALS[zoneId] || ZONE_ANIMALS[1])[i % 3] };
}

// A rolled reward (its rarity and $/s stay) made to hatch into the egg's skeleton, named for it.
// eggSize: how big its egg was on the track (the titan egg 2.2); every hatch gets its own seed (v), so no
// two come out the same (their build, their bones' colour, their eyes, horns and spines differ)
export function skelize(r, zoneId, boxId, eggSize = 1, titan = false) {
  const k = skelKind(zoneId, boxId);
  if (!r || !k) return r;
  const v = 1 + Math.floor(Math.random() * 999998), g = +Math.max(0.6, Math.min(2.4, eggSize || 1)).toFixed(2);
  const height = skelHeight(k.human, k.sp, g, titan, r.rarity, v);
  const word = (ZONES[zoneId - 1]?.name || 'Bone').split(' ')[0];
  const name = k.human ? `${word} ${HUMAN_TITLE[r.rarity] || 'Bone Walker'}` : `${word} ${ANIMAL_NAME[k.sp]}`;
  return { ...r, height, skel: { t: k.human ? 'h' : 'a', z: zoneId, sp: k.sp, v, g }, name, model: name, brand: k.human ? 'Skeleton Human' : 'Skeleton Animal' };
}
// (sent to the other players in a short form)
export const skelCode = (s) => (s ? `${s.t}|${s.z}|${s.sp}|${s.v || 0}|${s.g || 1}` : '');
export function skelParse(c) {
  if (!c) return null;
  const [t, z, sp, v, g] = String(c).split('|');
  return t === 'h' || t === 'a' ? { t, z: Math.max(1, Math.min(LAST_ZONE, Number(z) || 1)), sp: sp || 'dog', v: Math.max(0, Math.floor(Number(v) || 0)), g: Math.max(0.6, Math.min(2.4, Number(g) || 1)) } : null;
}

// How high (over its frame's floor) a stage's human can climb before it slips: Infinity = to the top.
export const climbHeight = (zoneId) => (zoneId >= LAST_ZONE ? Infinity : 12 + (zoneId - 1) * 11);

// ------------------------------------------------------------------ the animals

const HOLE = '#140c0c', TOOTH = '#fffaf0';
const eyeMats = new Map();
const eyeMat = (c) => {
  if (!eyeMats.has(c)) eyeMats.set(c, new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  return eyeMats.get(c);
};
function eye(parent, w, h, d, color, pos) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), eyeMat(color));
  m.position.copy(pos);
  parent.add(m);
  return m;
}

// Four-legged ones, built along +z (the head) at their own size, feet on y = 0.
//   len: hips to shoulders; legH: leg length; ribW / ribD: the rib cage's width and depth;
//   neck / up: the neck's length and rise; skull / snout: [w, h, d]; tail: vertebrae; tailUp: its rise
const QUAD = {
  dog: { len: 4.6, legH: 3.0, ribW: 1.5, ribD: 1.5, neck: 1.5, up: 0.6, skull: [1.4, 1.25, 1.5], snout: [0.85, 0.7, 1.4], tail: 7, tailUp: 0.6 },
  cat: { len: 4.0, legH: 2.5, ribW: 1.3, ribD: 1.2, neck: 1.1, up: 0.8, skull: [1.35, 1.2, 1.3], snout: [0.75, 0.6, 0.6], tail: 11, tailUp: 0.25, curl: 0.05 },
  wolf: { len: 5.4, legH: 3.5, ribW: 1.6, ribD: 1.7, neck: 1.8, up: 0.45, skull: [1.55, 1.3, 1.7], snout: [0.9, 0.75, 2.0], tail: 8, tailUp: -0.35 },
  bull: { len: 6.0, legH: 3.2, ribW: 2.4, ribD: 2.3, neck: 1.2, up: 0.15, skull: [2.0, 1.8, 1.9], snout: [1.5, 1.1, 1.5], tail: 6, tailUp: -0.9, horns: true },
  horse: { len: 6.2, legH: 4.6, ribW: 1.9, ribD: 2.2, neck: 3.4, up: 1.25, skull: [1.25, 1.3, 1.5], snout: [1.0, 0.95, 2.4], tail: 6, tailUp: -0.7 },
};

// A bony head on a joint: the skull, the snout, deep eye holes with glowing eyes, a nose hole, a row
// of teeth and a hanging jaw with its own teeth.
function boneHead(k, head, [sx, sy, sz], [nx, ny, nz], L) {
  const B = L.bone, B2 = L.bone2;
  part(head, sx, sy, sz, B, V(0, sy * 0.2, sz * 0.1));
  part(head, nx, ny, nz, B, V(0, -sy * 0.05, sz * 0.6 + nz / 2 - 0.1));
  part(head, sx * 0.9, 0.12, sz * 0.7, B2, V(0, sy * 0.72, 0));                       // a ridge over the top
  const front = sz * 0.6;
  k.eyes = [-1, 1].map((s) => {
    part(head, sx * 0.32, sy * 0.34, 0.06, HOLE, V(s * sx * 0.26, sy * 0.36, front + 0.01));
    part(head, 0.06, sy * 0.34, sz * 0.32, HOLE, V(s * (sx / 2 + 0.01), sy * 0.36, sz * 0.38));
    return eye(head, sx * 0.13, sy * 0.13, 0.08, L.eye, V(s * sx * 0.26, sy * 0.34, front + 0.04));
  });
  part(head, nx * 0.4, ny * 0.3, 0.06, HOLE, V(0, ny * 0.05, sz * 0.6 + nz - 0.07));  // the nose hole
  const teeth = Math.max(3, Math.round(nz / 0.28));
  for (let i = 0; i < teeth; i++) for (const s of [-1, 1]) part(head, 0.1, 0.22, 0.12, TOOTH, V(s * nx * 0.4, -sy * 0.05 - ny / 2 - 0.08, sz * 0.6 + (i + 0.5) * (nz / teeth) - 0.1));
  k.jaw = joint(head, V(0, -sy * 0.3, -sz * 0.15));
  part(k.jaw, nx * 0.9, 0.24, nz + sz * 0.55, B2, V(0, -0.12, (nz + sz * 0.55) / 2 + 0.1));
  for (let i = 0; i < teeth; i++) for (const s of [-1, 1]) part(k.jaw, 0.09, 0.18, 0.1, TOOTH, V(s * nx * 0.36, 0.08, sz * 0.75 + (i + 0.5) * (nz / teeth)));
}

function quadruped(k, p, L) {
  const b = k.body, B = L.bone, B2 = L.bone2;
  const SY = p.legH + 0.45, hz = p.len / 2;
  // the spine from the hips to the shoulders, a little arched, a spike on every vertebra
  const n = Math.round(p.len / 0.5);
  for (let i = 0; i <= n; i++) {
    const t = i / n, z = -hz - 0.2 + t * (p.len + 0.4), y = SY + Math.sin(t * Math.PI) * 0.25;
    part(b, 0.5, 0.46, 0.4, i % 2 ? B : B2, V(0, y, z));
    const sh = (0.34 + Math.sin(t * Math.PI) * 0.2) * (p.spike || 1);
    part(b, 0.16, sh, 0.22, B, V(0, y + 0.19 + sh / 2, z));
  }
  // the pelvis, with its two holes
  part(b, p.ribW * 0.85, 0.6, 1.2, B2, V(0, SY - 0.1, -hz));
  for (const s of [-1, 1]) part(b, 0.06, 0.3, 0.42, HOLE, V(s * (p.ribW * 0.425 + 0.01), SY - 0.12, -hz));
  // the rib cage over the front of the body: each rib down the side and joined underneath
  const nr = 6;
  for (let i = 0; i < nr; i++) {
    const t = i / (nr - 1), z = hz * 0.95 - t * p.len * 0.6;
    const d = p.ribD * (1 - t * 0.35), w = p.ribW * (0.85 + Math.sin(t * Math.PI) * 0.15);
    for (const s of [-1, 1]) {
      part(b, 0.14, d, 0.16, B, V(s * w / 2, SY - d / 2, z));
      part(b, w / 2, 0.14, 0.16, B, V(s * w / 4, SY - 0.08, z));
    }
    part(b, w, 0.14, 0.16, B2, V(0, SY - d, z));
  }
  for (const s of [-1, 1]) part(b, 0.12, 1.0, 0.8, B2, V(s * (p.ribW / 2 + 0.12), SY - 0.35, hz * 0.88), V(0.3, 0, 0)); // shoulder blades
  // the legs: a ball at the top, the long bone, a knee, two bones, and a foot of little toes
  k.legs = [];
  for (const [front, side] of [[1, -1], [1, 1], [-1, -1], [-1, 1]]) {
    const j = joint(b, V(side * p.ribW * 0.42, p.legH, front * hz * 0.92));
    const L1 = p.legH * 0.5, L2 = p.legH * 0.46;
    part(j, 0.46, 0.46, 0.46, B2, V(0, 0, 0));
    part(j, 0.26, L1, 0.26, B, V(0, -L1 / 2, 0));
    part(j, 0.38, 0.34, 0.38, B2, V(0, -L1, 0));
    for (const t of [-1, 1]) part(j, 0.12, L2, 0.14, B, V(t * 0.07, -L1 - L2 / 2, 0));
    part(j, 0.5, 0.16, 0.62, B2, V(0, -p.legH + 0.08, 0.14));
    for (const t of [-1, 0, 1]) part(j, 0.11, 0.12, 0.26, B, V(t * 0.16, -p.legH + 0.06, 0.5));
    j.userData.ph = (front > 0) === (side > 0) ? 0 : Math.PI;   // the legs go in diagonal pairs
    k.legs.push(j);
  }
  // the neck, rising forward from the shoulders, and the head at its end
  const nb = V(0, SY + 0.1, hz + 0.2), dir = V(0, p.up, 1).normalize();
  const nn = Math.max(3, Math.round(p.neck / 0.42));
  for (let i = 0; i < nn; i++) {
    const at = nb.clone().addScaledVector(dir, ((i + 0.5) / nn) * p.neck);
    part(b, 0.42, 0.42, 0.4, i % 2 ? B : B2, at);
  }
  k.head = joint(b, nb.clone().addScaledVector(dir, p.neck + p.skull[2] * 0.25));
  boneHead(k, k.head, p.skull, p.snout, L);
  if (p.horns) for (const s of [-1, 1]) {
    part(k.head, 1.3, 0.32, 0.32, B, V(s * (p.skull[0] / 2 + 0.55), p.skull[1] * 0.55, 0), V(0, 0, s * 0.35));
    part(k.head, 0.26, 0.9, 0.26, B2, V(s * (p.skull[0] / 2 + 1.15), p.skull[1] * 0.55 + 0.6, 0), V(0, 0, -s * 0.35));
  }
  // the tail: vertebrae getting smaller
  k.tail = joint(b, V(0, SY, -hz - 0.35));
  for (let i = 0; i < p.tail; i++) {
    const w = 0.34 * (1 - (i / p.tail) * 0.6);
    part(k.tail, w, w, 0.34, i % 2 ? B : B2, V(0, i * 0.36 * p.tailUp + (p.curl || 0) * i * i, -i * 0.36));
  }
}

// A raptor's skeleton: two long legs with a sickle claw, the spine level from a long tail to the neck,
// ribs hanging under it, two little arms and a big toothy head.
function raptor(k, L) {
  const b = k.body, B = L.bone, B2 = L.bone2, hipY = 4.2;
  k.legs = [-1, 1].map((s) => {
    const j = joint(b, V(s * 0.8, hipY, 0));
    part(j, 0.7, 0.7, 0.8, B2, V(0, 0, 0));
    part(j, 0.42, 2.2, 0.48, B, V(0, -1.0, 0.45), V(-0.45, 0, 0));
    part(j, 0.5, 0.45, 0.5, B2, V(0, -2.0, 0.85));
    part(j, 0.3, 1.9, 0.34, B, V(0, -2.9, 0.4), V(0.5, 0, 0));
    part(j, 0.36, 0.36, 0.36, B2, V(0, -3.8, -0.02));
    for (const t of [-1, 0, 1]) part(j, 0.2, 0.18, 1.0, B, V(t * 0.25, -4.11, 0.4), V(0, t * 0.3, 0));
    part(j, 0.14, 0.5, 0.16, '#8a7a5a', V(0, -3.85, 0.6), V(-0.8, 0, 0));
    j.userData.ph = s > 0 ? 0 : Math.PI;
    return j;
  });
  part(b, 1.6, 0.8, 1.3, B2, V(0, hipY + 0.3, 0));
  for (let i = 0; i <= 7; i++) {
    const t = i / 7, z = -0.4 + t * 3.4, y = hipY + 0.6 + t * 0.6;
    part(b, 0.55, 0.5, 0.48, i % 2 ? B : B2, V(0, y, z));
    part(b, 0.16, 0.4, 0.22, B, V(0, y + 0.4, z));
    if (t > 0.2 && t < 0.9) {
      const d = 0.8 + Math.sin(t * Math.PI) * 0.7;
      for (const s of [-1, 1]) part(b, 0.13, d, 0.15, B, V(s * 0.6, y - d / 2, z));
      part(b, 1.2, 0.13, 0.15, B2, V(0, y - d, z));
    }
  }
  k.arms = [-1, 1].map((s) => {
    const j = joint(b, V(s * 0.55, hipY + 0.9, 2.7));
    part(j, 0.22, 1.0, 0.22, B, V(0, -0.45, 0.15), V(0.5, 0, 0));
    part(j, 0.2, 0.8, 0.2, B, V(0, -0.95, 0.6), V(-0.4, 0, 0));
    for (const t of [-1, 1]) part(j, 0.08, 0.08, 0.4, '#8a7a5a', V(t * 0.08, -1.2, 0.95));
    return j;
  });
  for (let i = 0; i < 3; i++) part(b, 0.42, 0.42, 0.42, i % 2 ? B : B2, V(0, hipY + 1.4 + i * 0.4, 3.3 + i * 0.25));
  k.head = joint(b, V(0, hipY + 2.6, 4.0));
  boneHead(k, k.head, [1.15, 1.05, 1.4], [0.8, 0.6, 1.5], L);
  k.tail = joint(b, V(0, hipY + 0.45, -0.75));
  for (let i = 0; i < 12; i++) {
    const w = 0.5 * (1 - i * 0.065);
    part(k.tail, w, w, 0.5, i % 2 ? B : B2, V(0, -i * 0.06, -i * 0.48));
  }
}

// ------------------------------------------------------------------ the model

// What hatches out of a stage's egg: a group standing on y = 0, r.height tall (an animal a little
// shorter), with userData { height, back (where its label floats), skel, rig, pivot, inner, update }.
// pivot turns it round its middle (it tumbles as it falls); inner holds the scaled model.
export function buildSkeleton(r) {
  const s = r.skel || { t: 'a', z: 1, sp: 'dog' };
  // its own seed: the same egg's skeleton looks the same everywhere, two eggs' never quite alike
  const R = seeded(s.v || 1);
  const L = s.v ? varyLook(LOOK[s.z] || LOOK[1], R) : (LOOK[s.z] || LOOK[1]);
  let k;
  if (s.t === 'h') k = buildZoneSkeleton(s.z);
  else {
    k = { body: new THREE.Group() };
    if (s.sp === 'raptor') raptor(k, L);
    else quadruped(k, s.v ? varyBuild(QUAD[s.sp] || QUAD.dog, R) : (QUAD[s.sp] || QUAD.dog), L);
  }
  // a human's eyes: some glow another colour than their stage's
  if (s.v && s.t === 'h' && R() < 0.45) for (const e of k.eyes || []) if (e.isMesh) e.material = eyeMat(EYE_COLORS[Math.floor(R() * EYE_COLORS.length)]);
  // each one a touch warmer, cooler, lighter or darker than the next
  const tint = new THREE.Color().setHSL(R(), s.v ? 0.25 + R() * 0.3 : 0, s.v ? 0.86 + R() * 0.12 : 1);
  bakeRig(k, tint);
  k.body.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  // (saved before sizes came from the egg: as they were)
  const H = s.v ? (r.height || 6) : (r.height || 15) * (s.t === 'h' ? 1 : 0.8);
  const root = new THREE.Group(), pivot = new THREE.Group(), inner = new THREE.Group();
  inner.add(k.body);
  fitHeight(inner, H);
  // stockier or slimmer, longer or shorter (a human only a little: it still has to fit the tower)
  if (s.v) { const w = s.t === 'h' ? 0.08 : 0.2; inner.scale.x *= 1 - w / 2 + R() * w; inner.scale.z *= 1 - w / 2 + R() * w; }
  pivot.add(inner);
  root.add(pivot);
  pivot.position.y = H / 2;
  inner.position.y = -H / 2;
  // the eyes of the rarer ones glow bigger
  const rare = ['Legendary', 'Mythic', 'Secret', 'Eternal', 'Divine'].includes(r.rarity);
  if (rare) for (const e of k.eyes || []) e.scale.multiplyScalar(1.5);
  let t = Math.random() * 10;
  Object.assign(root.userData, {
    height: H, back: H, skel: s, rig: k, pivot, inner,
    // (on its own, as in a picture, it just breathes; in a frame its SkelBrain moves it)
    update: (dt) => { if (!root.userData.brain) idlePose(k, (t += dt), s.t === 'h'); },
  });
  return root;
}

// ---- variety
const EYE_COLORS = ['#ff3a2a', '#9aff3a', '#3ac8ff', '#ffd21a', '#ff3af0', '#ffffff', '#ff8a1a'];
const BONE_TONES = ['#fff8e6', '#ddd6c4', '#c8b89a', '#e8eef6', '#bfb3a3', '#f4e2c4'];
function varyLook(L, R) {
  const c = new THREE.Color(L.bone).lerp(new THREE.Color(BONE_TONES[Math.floor(R() * BONE_TONES.length)]), 0.15 + R() * 0.3);
  const c2 = c.clone().multiplyScalar(0.86);
  const eye = R() < 0.55 ? L.eye : EYE_COLORS[Math.floor(R() * EYE_COLORS.length)];
  return { bone: `#${c.getHexString()}`, bone2: `#${c2.getHexString()}`, eye };
}
function varyBuild(p, R) {
  const k = (a, b) => a + R() * (b - a);
  return {
    ...p, len: p.len * k(0.86, 1.2), legH: p.legH * k(0.86, 1.18), ribW: p.ribW * k(0.85, 1.25), ribD: p.ribD * k(0.9, 1.18),
    neck: p.neck * k(0.8, 1.25), tail: Math.max(3, p.tail + Math.floor(R() * 5) - 2), tailUp: p.tailUp + (R() - 0.5) * 0.4,
    skull: p.skull.map((x) => x * k(0.9, 1.12)), horns: p.horns || R() < 0.22, spike: k(0.8, 2.0),
  };
}

// ---- fewer draw calls: every bone was its own mesh (well over a hundred a skeleton). The bones that
// move together (one joint's) become one mesh, coloured per vertex; the body's own bones a handful of
// chunks along it (so it still bursts into pieces when it falls). Anything the rig moves on its own
// (eyes, flames, lids...) stays as it is.
const bakeMats = new Map();
function bakeMat(m) {
  const key = `${m.roughness}|${m.metalness}|${m.emissive?.getHex()}|${m.emissiveIntensity}|${m.flatShading}`;
  if (!bakeMats.has(key)) bakeMats.set(key, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: m.roughness, metalness: m.metalness, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, flatShading: m.flatShading }));
  return bakeMats.get(key);
}
const _c = new THREE.Color(), _center = new THREE.Vector3();
function bakeRig(k, tint) {
  const keep = new Set();
  for (const val of Object.values(k)) for (const o of Array.isArray(val) ? val : [val]) if (o?.isMesh) keep.add(o);
  const groups = [];
  k.body.traverse((o) => { if (!o.isMesh) groups.push(o); });
  for (const g of groups) {
    const meshes = g.children.filter((c) => c.isMesh && !keep.has(c) && !c.isInstancedMesh && !c.isSkinnedMesh && c.material?.isMeshStandardMaterial
      && !c.material.map && !c.material.transparent && !c.material.vertexColors && c.geometry?.attributes.position && c.visible);
    if (meshes.length < 2) continue;
    const byKey = new Map();
    for (const m of meshes) { const key = bakeMat(m.material).uuid; if (!byKey.has(key)) byKey.set(key, []); byKey.get(key).push(m); }
    for (const list of byKey.values()) {
      let chunks = [list];
      if (g === k.body && list.length > 12) {
        const sorted = list.slice().sort((a, b) => a.position.z - b.position.z || a.position.y - b.position.y);
        chunks = [];
        for (let i = 0; i < sorted.length; i += 10) chunks.push(sorted.slice(i, i + 10));
      }
      for (const ch of chunks) {
        if (ch.length < 2) continue;
        const geos = [];
        _center.set(0, 0, 0);
        for (const m of ch) _center.add(m.position);
        _center.divideScalar(ch.length);
        for (const m of ch) {
          m.updateMatrix();
          let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
          for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name);
          geo.applyMatrix4(m.matrix);
          geo.translate(-_center.x, -_center.y, -_center.z);
          _c.copy(m.material.color).multiply(tint);
          const n = geo.attributes.position.count, col = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
          geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
          geos.push(geo);
        }
        const merged = mergeGeometries(geos);
        for (const gg of geos) gg.dispose();
        if (!merged) continue;
        const mesh = new THREE.Mesh(merged, bakeMat(ch[0].material));
        mesh.position.copy(_center);
        const at = g.children.indexOf(ch[0]);
        for (const m of ch) g.remove(m); // (their geometry may be shared with other models: left alone)
        g.add(mesh);
        if (at >= 0) { g.children.pop(); g.children.splice(Math.min(at, g.children.length), 0, mesh); }
      }
    }
  }
}

function idlePose(k, t, human) {
  if (k.jaw) k.jaw.rotation.x = 0.05 + Math.max(0, Math.sin(t * 2.3)) * 0.1;
  if (k.head) k.head.rotation.y = Math.sin(t * 0.6) * 0.25;
  if (!human && k.tail) k.tail.rotation.y = Math.sin(t * 3) * 0.3;
}

// ------------------------------------------------------------------ in a frame

const G = 70, PIECE_G = 48;
const _v = new THREE.Vector3(), _box = new THREE.Box3(), _m = new THREE.Matrix4(), _inv = new THREE.Matrix4();
let looseGeo = null;

// What one skeleton does in its frame. opts: { floor() (the frame's floor height), tower() (its steel
// tower, PlayerBase towerOf, or null), spot() (a random free spot in the frame), on(event, brain) }.
// Events: 'top' (made it to the very top), 'slip', 'break' (hit the floor and burst into bones),
// 'rebuild'. Call update(dt) every frame; reset() puts it back together at once.
export class SkelBrain {
  constructor(root, opts) {
    this.root = root;
    this.o = opts;
    const u = root.userData;
    this.k = u.rig; this.pivot = u.pivot; this.inner = u.inner; this.H = u.height; this.s = u.skel;
    this.human = this.s.t === 'h';
    this.max = climbHeight(this.s.z);
    this.state = 'wait';
    this.t = 0.6 + Math.random() * 1.8;
    this.time = Math.random() * 10;
    this.lat = (Math.random() * 2 - 1) * 0.55;    // where along the tower's side it climbs
    this.ph = 0;
    this.v = new THREE.Vector3();
    this.pieces = null;
    u.brain = this;
  }

  get pos() { return this.root.position; }
  emit(ev) { this.o.on?.(ev, this); }

  update(dt) {
    dt = Math.min(dt, 0.1);
    this.time += dt;
    const fl = this.o.floor();
    switch (this.state) {
      case 'wait':
        this.pos.y = fl;
        this.pose('idle');
        if ((this.t -= dt) <= 0) this.next(fl);
        break;
      case 'walk': this.walk(dt, fl); break;
      case 'climb': this.climb(dt, fl); break;
      case 'top':
        this.pose('cheer');
        if ((this.t -= dt) <= 0) this.slip();
        break;
      case 'slip': this.slipStep(dt); break;
      case 'fall': this.fall(dt, fl); break;
      case 'broken':
        this.bones(dt);
        if ((this.t -= dt) <= 0) this.rebuild();
        break;
      case 'rebuild': this.rebuildStep(dt); break;
    }
  }

  // off to the tower (a human), or to somewhere else in the frame (an animal)
  next(fl) {
    const tw = this.human && this.o.tower();
    this.goClimb = !!tw;
    this.target = tw ? this.climbSpot(tw, fl) : this.o.spot();
    this.state = 'walk';
  }

  // the spot in front of the tower's climbing side at height y (it leans in as it rises)
  climbSpot(tw, y) {
    const h = tw.half(y), off = h + 1.0 + this.H * 0.07, lat = this.lat * h;
    return { x: tw.x + tw.nx * off + tw.tx * lat, z: tw.z + tw.nz * off + tw.tz * lat };
  }

  turnTo(ry, dt, rate = 8) {
    const r = this.root.rotation;
    r.y += Math.atan2(Math.sin(ry - r.y), Math.cos(ry - r.y)) * Math.min(1, dt * rate);
  }

  walk(dt, fl) {
    const p = this.pos;
    p.y = fl;
    const dx = this.target.x - p.x, dz = this.target.z - p.z, d = Math.hypot(dx, dz);
    const sp = this.human ? 9 : 6.5;
    if (d < 0.6) {
      const tw = this.goClimb && this.o.tower();
      if (tw) { this.state = 'climb'; this.y = fl; this.from = fl; return; }
      this.state = 'wait';
      this.t = 1.5 + Math.random() * 3.5;
      return;
    }
    const step = Math.min(d, sp * dt);
    p.x += (dx / d) * step;
    p.z += (dz / d) * step;
    this.turnTo(Math.atan2(dx, dz), dt);
    this.ph += dt * sp * 0.55;
    this.pose('walk');
  }

  climb(dt, fl) {
    const tw = this.o.tower();
    if (!tw) { this.state = 'wait'; this.t = 1; return; }
    const top = tw.height - this.H * 0.55;              // its hands on the deck's edge
    const lim = Math.min(top, fl + this.max);
    const speed = 5 + this.s.z * 0.6;
    this.y = Math.min(lim, this.y + speed * dt);
    this.ph += dt * speed * 0.35;
    const at = this.climbSpot(tw, this.y + this.H * 0.5);
    this.pos.set(at.x, this.y, at.z);
    this.turnTo(Math.atan2(-tw.nx, -tw.nz), dt, 12);
    this.pose('climb');
    if (this.y >= lim) {
      if (lim >= top - 0.01) { this.state = 'top'; this.t = 2.4; this.emit('top'); }
      else this.slip();
    }
  }

  // its grip goes: it hangs on by one hand, kicking, slides a little, then lets go
  slip() {
    this.state = 'slip';
    this.st = 0;
    this.emit('slip');
  }

  slipStep(dt) {
    const tw = this.o.tower();
    this.st += dt;
    this.y -= dt * this.st * 5;
    if (tw) {
      const at = this.climbSpot(tw, this.y + this.H * 0.5);
      this.pos.set(at.x, this.y, at.z);
    }
    this.pivot.rotation.z = Math.sin(this.time * 30) * 0.06;
    this.pose('slip');
    if (this.st >= 0.9) {
      this.state = 'fall';
      const n = tw ? [tw.nx, tw.nz] : [0, 0];
      this.v.set(n[0] * 6, 5, n[1] * 6);
      this.spin = -(2.2 + Math.random() * 1.8);
      this.pivot.rotation.z = 0;
    }
  }

  fall(dt, fl) {
    this.v.y -= G * dt;
    this.pos.addScaledVector(this.v, dt);
    this.pivot.rotation.x += this.spin * dt;
    this.pose('flail');
    if (this.pos.y <= fl) {
      this.pos.y = fl;
      this.breakApart();
    }
  }

  // ---- bursting into bones, and back together

  // Every part of it (each leg, the body, each arm, the head) comes off and flies out over the floor
  // with a few loose bones, tumbling and bouncing, and lies there a moment.
  breakApart() {
    const root = this.root, P = root.parent, k = this.k;
    this.state = 'broken';
    this.t = 2.2 + Math.random() * 0.6;
    if (!P) { this.pivot.rotation.set(0, 0, 0); this.state = 'wait'; this.t = 1; return; }
    root.updateMatrixWorld(true);
    this.pieces = k.body.children.slice().map((o) => ({ o, pos: o.position.clone(), quat: o.quaternion.clone(), scl: o.scale.clone() }));
    for (const p of this.pieces) P.attach(p.o);          // (keeping where they are in the world...)
    this.pivot.rotation.set(0, 0, 0);
    root.updateMatrixWorld(true);
    const H = this.H;
    let boneMat = null;
    for (const p of this.pieces) {
      root.attach(p.o);                                    // (...while it stands up again, empty)
      // a holder at the piece's middle: it tumbles round its middle and lies on its flattest side
      _box.setFromObject(p.o);
      const c = root.worldToLocal(_box.getCenter(new THREE.Vector3()));
      const size = _box.getSize(new THREE.Vector3()), dims = [size.x, size.y, size.z].sort((a, b) => a - b);
      p.h = new THREE.Group();
      p.h.position.copy(c);
      root.add(p.h);
      p.h.updateMatrixWorld(true);
      p.h.attach(p.o);
      p.r = dims[0] * 0.5 + dims[2] * 0.08;
      if (!boneMat) p.o.traverse((m) => { if (!boneMat && m.isMesh && m.material?.color) boneMat = m.material; });
      this.fling(p, H);
    }
    // a few loose little bones
    looseGeo ??= new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 6 && boneMat; i++) {
      const h = new THREE.Group();
      const m = new THREE.Mesh(looseGeo, boneMat);
      m.scale.set(H * 0.025, H * (0.07 + Math.random() * 0.06), H * 0.025);
      m.castShadow = true;
      h.add(m);
      h.position.set(0, H * 0.45, 0);
      root.add(h);
      const p = { h, loose: true, r: H * 0.0125 };
      this.fling(p, H);
      this.pieces.push(p);
    }
    this.emit('break');
  }

  fling(p, H) {
    const a = Math.random() * Math.PI * 2, out = (0.22 + Math.random() * 0.4) * H * (p.loose ? 1.2 : 0.8);
    p.v = new THREE.Vector3(Math.cos(a) * out, (0.35 + Math.random() * 0.45) * H, Math.sin(a) * out);
    p.w = new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 14);
    p.rest = false;
  }

  bones(dt) {
    for (const p of this.pieces || []) {
      if (p.rest) continue;
      const h = p.h;
      p.v.y -= PIECE_G * dt;
      h.position.addScaledVector(p.v, dt);
      h.rotation.x += p.w.x * dt; h.rotation.y += p.w.y * dt; h.rotation.z += p.w.z * dt;
      if (h.position.y < p.r) {
        h.position.y = p.r;
        if (Math.abs(p.v.y) < 4) { p.rest = true; p.v.set(0, 0, 0); }
        else { p.v.y = -p.v.y * 0.32; p.v.x *= 0.5; p.v.z *= 0.5; p.w.multiplyScalar(0.45); }
      }
    }
  }

  // The bones fly back up to where they belong, spinning into place, and it stands again.
  rebuild() {
    this.state = 'rebuild';
    this.rt = 0;
    const root = this.root;
    root.updateMatrixWorld(true);
    _inv.copy(root.matrixWorld).invert();
    const bodyM = this.k.body.matrixWorld;
    for (const p of this.pieces) {
      if (p.loose) {
        p.from = { pos: p.h.position.clone(), quat: p.h.quaternion.clone() };
        continue;
      }
      root.attach(p.o);
      root.remove(p.h);
      p.from = { pos: p.o.position.clone(), quat: p.o.quaternion.clone(), scl: p.o.scale.clone() };
      _m.compose(p.pos, p.quat, p.scl).premultiply(bodyM).premultiply(_inv);
      p.to = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scl: new THREE.Vector3() };
      _m.decompose(p.to.pos, p.to.quat, p.to.scl);
    }
    this.emit('rebuild');
  }

  rebuildStep(dt) {
    this.rt += dt;
    const k = Math.min(1, this.rt / 0.9), e = k * k * (3 - 2 * k), arc = Math.sin(k * Math.PI) * this.H * 0.22;
    for (const p of this.pieces) {
      if (p.loose) {
        p.h.position.lerpVectors(p.from.pos, _v.set(0, this.H * 0.5, 0), e);
        p.h.position.y += arc;
        p.h.scale.setScalar(Math.max(0.001, 1 - e));
        continue;
      }
      p.o.position.lerpVectors(p.from.pos, p.to.pos, e);
      p.o.position.y += arc;
      p.o.quaternion.slerpQuaternions(p.from.quat, p.to.quat, e);
      p.o.scale.lerpVectors(p.from.scl, p.to.scl, e);
    }
    this.pose('idle');
    if (k >= 1) {
      this.assemble();
      this.state = 'wait';
      this.t = 0.8 + Math.random() * 1.4;
    }
  }

  // every part back on its joint, exactly as built
  assemble() {
    for (const p of this.pieces || []) {
      if (p.loose) { p.h.parent?.remove(p.h); continue; }
      p.h?.parent?.remove(p.h);
      this.k.body.add(p.o);
      p.o.position.copy(p.pos);
      p.o.quaternion.copy(p.quat);
      p.o.scale.copy(p.scl);
    }
    this.pieces = null;
    this.pivot.rotation.set(0, 0, 0);
  }

  // back in one piece on its feet at once (it was moved to another frame)
  reset() {
    if (this.pieces) this.assemble();
    this.pivot.rotation.set(0, 0, 0);
    this.state = 'wait';
    this.t = 0.5 + Math.random();
  }

  // ---- how it holds itself

  pose(kind) {
    const k = this.k, t = this.time;
    if (!this.human) return this.animalPose(kind);
    const A = k.arms || [], Lg = k.legs || [];
    let a0 = 0, a1 = 0, a0z = -0.06, a1z = 0.06, l0 = 0, l1 = 0, hx = 0, hz = 0, jaw = 0.05, flap = 0;
    if (kind === 'idle') {
      const s = Math.sin(t * 1.3) * 0.06;
      a0 = s; a1 = -s; hz = Math.sin(t * 0.7) * 0.08;
      jaw = 0.05 + Math.max(0, Math.sin(t * 2.3)) * 0.1;
    } else if (kind === 'walk') {
      const s = Math.sin(this.ph * 2);
      l0 = s * 0.6; l1 = -s * 0.6; a0 = -s * 0.5; a1 = s * 0.5;
    } else if (kind === 'climb') {                     // hand over hand, knees up, looking up the tower
      const s = Math.sin(this.ph * 2.2);
      a0 = -2.8 + s * 0.45; a1 = -2.8 - s * 0.45;
      l0 = -0.5 - Math.max(0, s) * 0.8; l1 = -0.5 - Math.max(0, -s) * 0.8;
      hx = -0.3;
    } else if (kind === 'cheer') {                     // at the very top: both arms up, jaw clacking
      a0 = -2.9 + Math.sin(t * 10) * 0.3; a1 = -2.9 - Math.sin(t * 10) * 0.3; a0z = -0.6; a1z = 0.6;
      jaw = 0.3 + Math.abs(Math.sin(t * 12)) * 0.2; hx = -0.35; flap = 1;
    } else if (kind === 'slip') {                      // one hand still holding, the other flailing
      a0 = -2.8 + Math.sin(t * 9) * 0.15; a1 = -1.4 + Math.sin(t * 17) * 0.9; a1z = 0.4 + Math.sin(t * 13) * 0.3;
      l0 = Math.sin(t * 19) * 0.6; l1 = -Math.sin(t * 19) * 0.6;
      jaw = 0.45; hx = 0.2; hz = Math.sin(t * 25) * 0.2;
    } else if (kind === 'flail') {                     // falling: arms and legs everywhere
      a0 = -3 + Math.sin(t * 28) * 0.5; a1 = -3 - Math.sin(t * 28) * 0.5; a0z = -0.9; a1z = 0.9;
      l0 = Math.sin(t * 24) * 0.7; l1 = -l0; jaw = 0.55; flap = 1;
    }
    if (A[0]) { A[0].rotation.x = a0; A[0].rotation.z = a0z; }
    if (A[1]) { A[1].rotation.x = a1; A[1].rotation.z = a1z; }
    if (Lg[0]) Lg[0].rotation.x = l0;
    if (Lg[1]) Lg[1].rotation.x = l1;
    if (k.head) { k.head.rotation.x = hx; k.head.rotation.z = hz; k.head.rotation.y = kind === 'idle' ? Math.sin(t * 0.5) * 0.3 : 0; }
    if (k.jaw) k.jaw.rotation.x = jaw;
    k.wings?.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (0.2 + Math.sin(t * (flap ? 14 : 1.5)) * (flap ? 0.5 : 0.08)); });
    k.flames?.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 9 + i * 1.7) * 0.25; });
    for (const e of k.eyes || []) e.scale.y = Math.max(0.2, e.scale.x * (kind === 'idle' && Math.sin(t * 0.9) > 0.97 ? 0.2 : 1));
  }

  animalPose(kind) {
    const k = this.k, t = this.time, walk = kind === 'walk';
    for (const l of k.legs || []) l.rotation.x = walk ? Math.sin(this.ph * 2.4 + (l.userData.ph || 0)) * 0.55 : 0;
    k.arms?.forEach((a, i) => { a.rotation.x = Math.sin(t * 3 + i) * 0.2; });
    if (k.tail) {
      k.tail.rotation.y = Math.sin(t * (walk ? 7 : 3.2)) * (walk ? 0.3 : 0.4);
      k.tail.rotation.x = Math.sin(t * 1.3) * 0.08;
    }
    if (k.head) {
      k.head.rotation.x = walk ? Math.sin(this.ph * 4.8) * 0.06 : Math.sin(t * 0.8) * 0.12;
      k.head.rotation.y = walk ? 0 : Math.sin(t * 0.45) * 0.45;
    }
    if (k.jaw) k.jaw.rotation.x = Math.max(0, Math.sin(t * 1.7)) * (walk ? 0.12 : 0.3);   // now and then a snap
    this.inner.position.y = -this.H / 2 + (walk ? Math.abs(Math.sin(this.ph * 2.4)) * this.H * 0.015 : 0);
  }
}
