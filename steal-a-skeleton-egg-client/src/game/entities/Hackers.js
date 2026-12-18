// The hackers that hatch out of the eggs: blocky Bloxity characters, each in its own clothes and
// colours. The reward's variant picks the outfit, its colours (color: the clothes, body: the accent)
// and its key pick the skin tone, the hair and the little details, so every hacker looks its own.
//
//   button  a T-shirt and jeans            slab    a hoodie, the hood down on its back
//   mini    a small one in a cap           flip    a punk: a leather jacket and a mohawk
//   brick   a big builder: hard hat, vest  pro     an agent: a suit, a tie and dark glasses
//   gaming  a gamer: headset, glowing hoodie stripes
//   ultra   a cyborg: armour plates, a glowing visor
//   fold    a wizard: a long robe, a pointed hat with a star
//   angel   a white robe, wings and a halo   demon  horns, bat wings and a tail
//
// Rarer ones get more: a gold chain (Legendary), a crown (Mythic), glowing eyes (Secret and up) and
// clothes that shift through the rainbow (Divine).
//
// buildHacker(r) gives a group standing on y = 0, r.height tall, with userData.height / back (for the
// label), userData.update(dt) (idle: breathing, waving) and userData.hop(k) (k 0..1 through a jump).

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const SKINS = ['#f6d2b0', '#f0c090', '#d89a6a', '#b8784a', '#8a5a3a', '#5a3a26', '#ffd23a', '#ffe0c8'];
const HAIRS = ['#2a1a12', '#5a3a1e', '#8a5a2a', '#e8c060', '#c8401e', '#141418', '#e8e8ec', '#3a2a5a'];
const JEANS = ['#2a4a8a', '#1a2a4a', '#3a3e48', '#5a6a8a', '#2a2a30'];

const mats = new Map();
const mat = (c, rough = 0.6, metal = 0.05) => {
  const k = `${c}|${rough}|${metal}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal }));
  return mats.get(k);
};
const glowMat = (c) => { const k = `g${c}`; if (!mats.has(k)) mats.set(k, new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); return mats.get(k); };
const geos = new Map();
const box = (w, h, d) => {
  const k = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`;
  if (!geos.has(k)) geos.set(k, new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.12));
  return geos.get(k);
};
const cone = (r, h, n = 4) => { const k = `c${r}|${h}|${n}`; if (!geos.has(k)) geos.set(k, new THREE.ConeGeometry(r, h, n)); return geos.get(k); };

function part(parent, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(box(w, h, d), typeof m === 'string' ? mat(m) : m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.castShadow = true;
  parent.add(o);
  return o;
}
function joint(parent, x, y, z) { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; }

// a number 0..1 from a string, so the same hacker always looks the same
function hashRand(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return `#${c.getHexString()}`; };

// Proportions in units: legs 2 tall, torso 2 x 2 x 1, arms 1 x 2 x 1, head 1.25 cube (the Bloxity shape)
const LEG = 2, TORSO = 2;

export function buildHacker(r) {
  const rand = hashRand(`${r.variant}|${r.color}|${r.body}`); // (the same on every player's screen)
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const C = r.color || '#3a8aff', A = r.body || '#ffd23a';
  const skin = r.variant === 'demon' ? '#c81e2a' : pick(SKINS);
  const hair = pick(HAIRS), jeans = pick(JEANS);
  const rar = r.rarity || 'Common';
  const rareIdx = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Secret', 'Eternal', 'Divine'].indexOf(rar);
  const shiny = [];                                   // the Divine one's clothes: their hue shifts

  const root = new THREE.Group();
  const inner = new THREE.Group();
  root.add(inner);
  const body = joint(inner, 0, 0, 0);

  // what it wears
  const v = r.variant;
  const look = {
    shirt: C, sleeve: C, pants: jeans, shoes: '#2a2a30', sole: '#ffffff',
    shortSleeve: v === 'button' || v === 'mini',
  };
  if (v === 'pro') Object.assign(look, { shirt: shade(C, 0.55), sleeve: shade(C, 0.55), pants: shade(C, 0.45), shoes: '#141418', sole: '#141418' });
  if (v === 'flip') Object.assign(look, { sleeve: '#1a1a1e', pants: '#1a1a22', shoes: '#141418', sole: '#c8ccd8' });
  if (v === 'brick') Object.assign(look, { shirt: '#e8e8ec', sleeve: '#e8e8ec', pants: '#3a5a8a', shoes: '#6a4a2a', sole: '#3a2616' });
  if (v === 'ultra') Object.assign(look, { pants: shade(C, 0.5), shoes: '#2a2e38', sole: A });
  if (v === 'fold' || v === 'angel') Object.assign(look, { pants: v === 'angel' ? '#f4f4f8' : C, shoes: v === 'angel' ? '#ffd23a' : shade(C, 0.5) });
  if (v === 'demon') Object.assign(look, { shirt: '#1a0a0e', sleeve: '#1a0a0e', pants: '#2a0a10', shoes: '#0a0a0c', sole: '#ff2a3a' });
  if (v === 'gaming') Object.assign(look, { pants: '#1a1a22' });

  // legs
  const legs = [-1, 1].map((s) => {
    const j = joint(body, s * 0.5, LEG, 0);
    part(j, 0.96, 1.6, 0.96, look.pants, 0, -0.8, 0);
    part(j, 1.0, 0.3, 1.1, look.shoes, 0, -1.72, 0.05);
    part(j, 1.02, 0.12, 1.12, look.sole, 0, -1.93, 0.05);
    return j;
  });
  // torso (it breathes on its own joint)
  const torso = joint(body, 0, LEG, 0);
  const shirt = part(torso, 2, 2, 1, look.shirt, 0, 1, 0);
  if (v === 'divine' || r.rgb) shiny.push(shirt);
  // arms (shoulder joints, so they can swing)
  const arms = [-1, 1].map((s) => {
    const j = joint(body, s * 1.5, LEG + TORSO - 0.25, 0);
    if (look.shortSleeve) {
      part(j, 0.98, 0.7, 0.98, look.sleeve, 0, -0.2, 0);
      part(j, 0.94, 1.3, 0.94, skin, 0, -1.2, 0);
    } else {
      const sl = part(j, 0.98, 1.5, 0.98, look.sleeve, 0, -0.6, 0);
      if (r.rgb) shiny.push(sl);
      part(j, 0.94, 0.5, 0.94, skin, 0, -1.6, 0);
    }
    return j;
  });
  // head
  const head = joint(body, 0, LEG + TORSO, 0);
  part(head, 0.6, 0.2, 0.6, skin, 0, 0.1, 0);
  part(head, 1.25, 1.25, 1.25, skin, 0, 0.82, 0);
  const F = 0.63;                                        // the face's front
  const eyeCol = rareIdx >= 6 ? glowMat(A) : mat('#16131f', 0.4);
  for (const s of [-1, 1]) {
    part(head, 0.2, 0.28, 0.06, eyeCol, s * 0.26, 0.9, F);
    if (rareIdx < 6) part(head, 0.07, 0.08, 0.04, '#ffffff', s * 0.26 + 0.04, 0.97, F + 0.03);
  }
  part(head, 0.42, 0.08, 0.05, '#16131f', 0, 0.56, F);                     // the smile
  part(head, 0.1, 0.08, 0.05, '#16131f', -0.24, 0.62, F);
  part(head, 0.1, 0.08, 0.05, '#16131f', 0.24, 0.62, F);

  // hair (most outfits): a cap over the top and the back
  const hairTop = () => {
    part(head, 1.32, 0.32, 1.32, hair, 0, 1.5, -0.02);
    part(head, 1.32, 0.8, 0.28, hair, 0, 1.1, -0.56);
    if (rand() < 0.5) part(head, 1.32, 0.22, 0.26, shade(hair, 1.15), 0, 1.33, 0.56);   // a fringe
  };

  // ---------------------------------------------------------------- the outfits
  switch (v) {
    case 'slab': {                                      // a hoodie: hood down, a pouch pocket, drawstrings
      hairTop();
      part(torso, 2.1, 0.6, 0.9, shade(C, 0.85), 0, 2.05, -0.35);
      part(torso, 1.2, 0.55, 0.06, shade(C, 0.8), 0, 0.5, 0.52);
      for (const s of [-1, 1]) part(torso, 0.07, 0.6, 0.05, A, s * 0.25, 1.55, 0.53);
      part(torso, 0.5, 0.5, 0.05, A, 0, 1.25, 0.52);    // a logo on the front
      break;
    }
    case 'button': {                                    // a T-shirt with a stripe, jeans
      hairTop();
      part(torso, 2.02, 0.3, 1.02, A, 0, 1.2, 0);
      break;
    }
    case 'mini': {                                      // a cap worn backwards or forwards
      hairTop();
      part(head, 1.36, 0.42, 1.36, A, 0, 1.6, 0);
      part(head, 1.0, 0.1, 0.7, A, 0, 1.42, rand() < 0.5 ? 0.9 : -0.9);
      part(head, 0.2, 0.12, 0.2, shade(A, 0.7), 0, 1.86, 0);
      part(torso, 0.6, 0.6, 0.05, '#ffffff', 0, 1.1, 0.52);
      break;
    }
    case 'flip': {                                      // a punk: a black jacket open over a coloured shirt, a mohawk
      part(torso, 0.72, 2.02, 1.04, '#1a1a1e', -0.66, 1, 0);
      part(torso, 0.72, 2.02, 1.04, '#1a1a1e', 0.66, 1, 0);
      for (const s of [-1, 1]) part(torso, 0.1, 0.1, 0.05, '#c8ccd8', s * 0.5, 1.6, 0.54);
      for (let i = 0; i < 4; i++) part(head, 0.3, 0.5 + (i === 1 || i === 2 ? 0.2 : 0), 0.3, A, 0, 1.6 + (i === 1 || i === 2 ? 0.1 : 0), 0.45 - i * 0.32);
      part(head, 1.3, 0.2, 1.3, '#16131f', 0, 1.47, 0);
      break;
    }
    case 'brick': {                                     // a builder: hard hat, a hi-vis vest, a tool belt
      part(head, 1.5, 0.16, 1.62, '#ffd23a', 0, 1.47, 0.08);
      part(head, 1.32, 0.45, 1.32, '#ffd23a', 0, 1.74, 0);
      part(head, 0.2, 0.5, 1.36, '#f0b21a', 0, 1.74, 0);
      for (const s of [-1, 1]) part(torso, 0.72, 2.02, 1.04, C, s * 0.66, 1, 0);
      part(torso, 2.06, 0.18, 1.06, '#e8f0f4', 0, 1.25, 0);
      part(torso, 2.08, 0.3, 1.08, '#6a4a2a', 0, 0.15, 0);
      part(torso, 0.4, 0.45, 0.3, '#8a6a3a', 0.7, 0.05, 0.6);
      break;
    }
    case 'pro': {                                       // an agent: suit, white shirt, a tie, dark glasses
      hairTop();
      part(torso, 0.6, 2.02, 0.06, '#f4f4f8', 0, 1, 0.5);
      part(torso, 0.24, 1.4, 0.08, A, 0, 1.2, 0.54);
      part(torso, 0.34, 0.22, 0.08, A, 0, 1.88, 0.54);
      part(head, 1.3, 0.3, 0.08, '#0a0a0e', 0, 0.92, F + 0.02);
      for (const s of [-1, 1]) part(head, 0.46, 0.34, 0.08, '#141418', s * 0.3, 0.88, F + 0.04);
      break;
    }
    case 'gaming': {                                    // a gamer: headset with a mic, glowing stripes
      hairTop();
      part(head, 1.5, 0.2, 0.3, '#1a1a22', 0, 1.62, 0);
      for (const s of [-1, 1]) { part(head, 0.22, 0.6, 0.6, '#1a1a22', s * 0.72, 0.9, 0); part(head, 0.06, 0.4, 0.4, glowMat(A), s * 0.84, 0.9, 0); }
      part(head, 0.08, 0.08, 0.6, '#1a1a22', -0.72, 0.6, 0.35);
      part(head, 0.14, 0.14, 0.14, '#3a3a44', -0.6, 0.56, 0.66);
      for (const y of [0.6, 1.4]) shiny.push(part(torso, 2.04, 0.14, 1.04, glowMat(A), 0, y, 0));
      for (const s of [-1, 1]) part(arms[(s + 1) / 2], 1.0, 0.12, 1.0, glowMat(A), 0, -0.9, 0);
      break;
    }
    case 'ultra': {                                     // a cyborg: armour plates, a glowing visor
      part(head, 1.32, 0.3, 1.32, shade(C, 0.6), 0, 1.5, 0);
      part(head, 1.3, 0.3, 0.1, glowMat(A), 0, 0.92, F + 0.04);
      for (const s of [-1, 1]) part(head, 0.1, 0.6, 0.6, '#c8ccd8', s * 0.67, 0.9, 0);
      part(torso, 1.4, 1.1, 0.1, '#c8ccd8', 0, 1.35, 0.52);
      part(torso, 0.4, 0.4, 0.06, glowMat(A), 0, 1.35, 0.58);
      for (const s of [-1, 1]) part(arms[(s + 1) / 2], 1.2, 0.5, 1.2, '#9aa0ab', 0, 0, 0);
      break;
    }
    case 'fold': {                                      // a wizard: a robe down to the ground, a pointed hat
      for (const s of [-1, 1]) part(legs[(s + 1) / 2], 1.0, 1.7, 1.02, C, 0, -0.9, 0);
      part(torso, 2.06, 0.22, 1.06, A, 0, 0.2, 0);
      part(torso, 0.3, 1.8, 0.06, A, 0, 1.05, 0.52);
      part(head, 1.7, 0.16, 1.7, C, 0, 1.5, 0);
      part(head, 1.2, 0.6, 1.2, C, 0, 1.85, 0);
      part(head, 0.8, 0.6, 0.8, C, 0.05, 2.4, -0.05, 0, 0, -0.1);
      part(head, 0.4, 0.6, 0.4, C, 0.15, 2.9, -0.1, 0, 0, -0.2);
      part(head, 0.3, 0.3, 0.06, glowMat(A), 0, 1.85, 0.62, 0, 0, Math.PI / 4);
      part(head, 0.9, 0.7, 0.3, '#e8e8ec', 0, 0.3, 0.62);   // a beard
      break;
    }
    case 'angel': {                                     // a white robe, gold trim, wings and a halo
      hairTop();
      part(torso, 2.06, 0.2, 1.06, '#ffd23a', 0, 0.2, 0);
      break;
    }
    case 'demon': {                                     // horns, a dark cloak
      part(head, 1.32, 0.3, 1.32, '#141418', 0, 1.5, 0);
      for (const s of [-1, 1]) {
        const h = joint(head, s * 0.5, 1.6, 0);
        part(h, 0.3, 0.5, 0.3, '#ece4d6', 0, 0.2, 0, 0, 0, -s * 0.3);
        part(h, 0.2, 0.4, 0.2, '#ece4d6', s * 0.15, 0.55, 0, 0, 0, -s * 0.6);
      }
      part(torso, 2.06, 0.3, 1.06, '#ff2a3a', 0, 1.9, 0);
      break;
    }
    default: hairTop();
  }

  // ---------------------------------------------------------------- wings, halos, tails
  const wings = [];
  let halo = null;
  if (v === 'angel' || v === 'demon') {
    const w1 = v === 'angel' ? mat('#ffffff', 0.7) : mat('#2a0408', 0.5), w2 = v === 'angel' ? mat('#ffe9a8', 0.6) : mat('#b0101e', 0.6);
    for (const s of [-1, 1]) {
      const w = joint(torso, s * 0.5, 1.6, -0.55);
      for (let i = 0; i < 4; i++) {
        const len = 2.6 - i * 0.4, a = 0.2 + i * 0.32;
        part(w, len, 0.4, 0.12, i % 2 ? w2 : w1, s * (len / 2) * Math.cos(a), -Math.sin(a) * (len / 2) - i * 0.1, -i * 0.02, 0, 0, -s * a);
      }
      w.rotation.y = -s * 0.4;
      wings.push({ w, s });
    }
    if (v === 'angel') {
      halo = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.1, 8, 32), glowMat('#ffd23a'));
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 2.1, 0);
      head.add(halo);
    } else {
      const tail = joint(torso, 0, 0.3, -0.5);
      for (let i = 0; i < 5; i++) part(tail, 0.22, 0.22, 0.5, '#8a0a14', 0, -0.1 + i * 0.1, -0.25 - i * 0.42, 0.25, 0, 0);
      const tip = new THREE.Mesh(cone(0.3, 0.5), glowMat('#ff2a3a'));
      tip.position.set(0, 0.45, -2.35); tip.rotation.x = -Math.PI / 2;
      tail.add(tip);
    }
  }

  // ---------------------------------------------------------------- rarity extras
  if (rareIdx >= 4 && v !== 'pro') {                    // Legendary and up: a gold chain
    part(torso, 1.2, 0.14, 0.06, '#ffd23a', 0, 1.82, 0.52);
    part(torso, 0.3, 0.3, 0.08, '#ffe066', 0, 1.6, 0.55);
  }
  if (rareIdx >= 5 && !['brick', 'fold', 'mini', 'angel', 'demon'].includes(v)) {  // Mythic and up: a crown
    const crown = joint(head, 0, 1.68 + (v === 'ultra' ? 0.12 : 0), 0);
    part(crown, 1.0, 0.3, 1.0, '#ffd23a', 0, 0.15, 0);
    for (const [x, z] of [[-0.4, 0.4], [0.4, 0.4], [-0.4, -0.4], [0.4, -0.4], [0, 0.4]]) part(crown, 0.18, 0.3, 0.18, '#ffd23a', x, 0.42, z);
    part(crown, 0.18, 0.18, 0.06, glowMat('#ff3a5a'), 0, 0.18, 0.52);
  }

  // stand it r.height tall
  const bb = new THREE.Box3().setFromObject(inner);
  const unit = bb.max.y || 6;
  const k = r.variant === 'mini' ? 0.85 : r.variant === 'brick' ? 1.08 : 1;
  inner.scale.setScalar((r.height / unit) * k);
  // (the mini and the builder come out a little smaller / bigger than r.height)

  // the Divine one's rainbow clothes get materials of their own (their colour changes every frame)
  if (rar === 'Divine') for (const m of shiny) m.material = m.material.clone();
  let t = rand() * 10, air = 0;
  const hue = { h: rand() };
  root.userData.height = r.height;
  root.userData.back = r.height;
  root.userData.phone = true;   // (the game's other code treats every hatched hacker alike through this flag)
  root.userData.update = (dt) => {
    t += dt;
    for (const { w, s } of wings) w.rotation.y = -s * (0.4 + Math.sin(t * 2.2) * 0.25);
    if (halo) halo.position.y = 2.1 + Math.sin(t * 1.8) * 0.08;
    if (rar === 'Divine' && shiny.length) {             // its clothes shift through the rainbow
      hue.h = (hue.h + dt * 0.08) % 1;
      for (const m of shiny) m.material.color.setHSL(hue.h, 0.85, 0.55);
    }
    if (air > 0) return;
    torso.position.y = LEG + Math.sin(t * 2.2) * 0.03;
    head.position.y = LEG + TORSO + Math.sin(t * 2.2) * 0.04;
    head.rotation.y = Math.sin(t * 0.6) * 0.25;
    const wave = Math.max(0, Math.sin(t * 0.7) - 0.75) * 4;
    arms[1].rotation.z = 0.08 + wave * 2.4;
    arms[1].rotation.x = Math.sin(t * 12) * 0.12 * wave;
    arms[0].rotation.z = -0.08 - Math.sin(t * 1.3) * 0.04;
    arms[0].rotation.x = 0;
    legs.forEach((l) => { l.rotation.x = 0; });
  };
  // through a hop (k 0..1): arms fling up, legs tuck, then both come back for the landing
  root.userData.hop = (kk) => {
    air = kk > 0 && kk < 1 ? 1 : 0;
    const up = Math.sin(Math.min(1, Math.max(0, kk)) * Math.PI);
    arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.z = s * (0.08 + up * 2.6); a.rotation.x = 0; });
    legs.forEach((l, i) => { l.rotation.x = up * (i ? 0.6 : -0.4); });
  };
  return root;
}
