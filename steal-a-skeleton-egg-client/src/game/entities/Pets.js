// Little block creatures kept as the inner record of what you own (each box's item carries one for its
// rarity and its Index entry). Every one is a small rig (body, head, legs on joints).

import * as THREE from 'three';
import { partMat } from '../util/stageKit.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const box = (parent, w, h, d, color, x, y, z, extra) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), partMat(color, 0.6, extra || {}));
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
};
const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

// ------------------------------------------------------------------ the pets of each stage

// species: how it is built; c: its colours (main, second, extra); w: how often it hatches
export const RARITY_WEIGHT = { Common: 50, Uncommon: 26, Rare: 14, Epic: 7, Legendary: 2.6, Mythic: 0.4 };
export const RARITY_MULT = { Common: 1, Uncommon: 1.6, Rare: 2.6, Epic: 4.5, Legendary: 8, Mythic: 15 };

// Optional extras on a pet:
//   mix: more colours (feathers, spots, stripes) so it is not one flat colour
//   shine: a colour it glows a little in, with sparkles twinkling round it
//   glow: a stronger glow (fire and lava pets)
//   for flyers: beak ('hook' | 'big' | 'short' | 'cone'), tail ('long' | 'short' | 'wide' | 'fan' | 'flame'),
//     headC, cheek, crest, owl, neck, legC, eyeRing
// Birds really fly: they lift off and flap when they move, and land and fold their wings when they stop.
export const ZONE_PETS = {
  1: [
    { name: 'Puppy', species: 'dog', c: ['#f2a23c', '#ffe0b0', '#7a3e1e'], rarity: 'Common', icon: '🐶' },
    { name: 'Bunny', species: 'bunny', c: ['#ffffff', '#ffc4d8', '#ff8aa8'], rarity: 'Common', icon: '🐰' },
    { name: 'Rat', species: 'rat', c: ['#9a9aa6', '#ffc4d0', '#ff8aa0'], rarity: 'Common', icon: '🐀' },
    { name: 'Pigeon', species: 'flyer', c: ['#8a92a8', '#b8c0d0', '#e86a7a'], mix: ['#6a7290', '#9aa2b8', '#2a3048'], collar: ['#3fb88a', '#9a5ad8'], beak: 'short', tail: 'short', rarity: 'Common', icon: '🐦' },
    { name: 'Chicken', species: 'chicken', c: ['#ffffff', '#fff4d8', '#e8282e'], mix: ['#ffffff', '#f4e8c8', '#e8d8a8'], rarity: 'Uncommon', icon: '🐔' },
    { name: 'Ladybug', species: 'bug', c: ['#e8282e', '#6a7ad8', '#1a1a1a'], rarity: 'Uncommon', icon: '🐞' },
    { name: 'Kitty', species: 'cat', c: ['#ff9a3a', '#fff0d8', '#c8641a'], rarity: 'Uncommon', icon: '🐱' },
    { name: 'Hedgehog', species: 'hedgehog', c: ['#c89a6a', '#6a4422', '#ffe0c0'], rarity: 'Rare', icon: '🦔' },
    { name: 'Bee', species: 'bee', c: ['#ffc928', '#2a1a0a', '#e8f4ff'], rarity: 'Rare', icon: '🐝' },
    { name: 'Honey Bear', species: 'bear', c: ['#a8642a', '#f2c88a', '#5a3a1a'], rarity: 'Rare', icon: '🐻' },
    { name: 'Owl', species: 'flyer', owl: true, c: ['#a87a4a', '#f2d8a8', '#ff9a2a'], mix: ['#8a5a2e', '#c89a5a', '#5a3a1a'], beak: 'short', tail: 'short', rarity: 'Epic', icon: '🦉' },
    { name: 'Rainbow Beetle', species: 'bug', c: ['#2fd86a', '#1a3a8a', '#0a1a3a'], mix: ['#ff3a6a', '#ffd23a', '#3ac8ff', '#b06aff'], shine: '#5affc8', rarity: 'Epic', icon: '🪲' },
    { name: 'Gold Puppy', species: 'dog', c: ['#ffd23a', '#fff0a0', '#c88a1a'], shine: '#ffd23a', rarity: 'Legendary', icon: '🐕' },
  ],
  2: [
    { name: 'Meerkat', species: 'dog', c: ['#d8b07a', '#f4e2c0', '#5a3a1e'], rarity: 'Common', icon: '🐿️', ears: 'round' },
    { name: 'Desert Rat', species: 'rat', c: ['#d8b07a', '#ffd0c0', '#ff9aa8'], rarity: 'Common', icon: '🐀' },
    { name: 'Fennec Fox', species: 'fox', c: ['#f2d29a', '#ffffff', '#c8864a'], rarity: 'Uncommon', icon: '🦊' },
    { name: 'Scarab', species: 'bug', c: ['#2fb8a8', '#ffd23a', '#0a3a3a'], mix: ['#ffd23a', '#2fe0c8', '#ff8a1a'], rarity: 'Rare', icon: '🪲' },
    { name: 'Eagle', species: 'flyer', c: ['#6a3e1e', '#8a5a2e', '#ffc21a'], headC: '#ffffff', mix: ['#6a3e1e', '#8a5a2e', '#3a2210'], beak: 'hook', beakC: '#ffc21a', tail: 'wide', tailC: ['#ffffff', '#f4f0e8'], rarity: 'Rare', icon: '🦅' },
    { name: 'Desert Cat', species: 'cat', c: ['#e8b86a', '#fff0d0', '#8a5a2a'], rarity: 'Epic', icon: '🐱' },
    { name: 'Red Bull', species: 'bull', c: ['#d8141e', '#ff6a5a', '#ffd23a'], shine: '#ff3a1a', rarity: 'Epic', icon: '🐂' },
    { name: 'Golden Scarab', species: 'bug', c: ['#ffd23a', '#ff9a1a', '#7a4a0a'], shine: '#ffd23a', rarity: 'Legendary', icon: '✨' },
  ],
  3: [
    { name: 'Penguin', species: 'penguin', c: ['#1e2230', '#ffffff', '#ffa31a'], rarity: 'Common', icon: '🐧' },
    { name: 'Snow Bunny', species: 'bunny', c: ['#ffffff', '#cfe8ff', '#8ac8ff'], rarity: 'Common', icon: '🐰' },
    { name: 'Arctic Fox', species: 'fox', c: ['#ffffff', '#e6f0fa', '#8ab4e0'], rarity: 'Uncommon', icon: '🦊' },
    { name: 'Polar Bear', species: 'bear', c: ['#f4f8ff', '#dfe8f4', '#2a2a3a'], rarity: 'Rare', icon: '🐻‍❄️' },
    { name: 'Emperor Penguin', species: 'penguin', c: ['#1a2030', '#ffffff', '#ff8a1a'], cheek: '#ffc21a', rarity: 'Rare', icon: '🐧' },
    { name: 'Snow Owl', species: 'flyer', owl: true, c: ['#ffffff', '#e0ecf8', '#ffd23a'], mix: ['#ffffff', '#cfe0f4', '#2a3a5a'], beak: 'short', tail: 'short', shine: '#bfe8ff', rarity: 'Epic', icon: '🦉' },
    { name: 'Ice Dragon', species: 'dino', c: ['#8ad8ff', '#e8f8ff', '#3a8ae8'], shine: '#8ae8ff', rarity: 'Legendary', icon: '🐉' },
  ],
  4: [
    { name: 'Crab', species: 'bug', c: ['#ff5a3a', '#ffb08a', '#1a1a1a'], rarity: 'Common', icon: '🦀' },
    { name: 'Otter', species: 'dog', c: ['#8a5a3a', '#d8b08a', '#2a1a0a'], rarity: 'Uncommon', icon: '🦦', ears: 'round' },
    { name: 'Turtle', species: 'bug', c: ['#4ab84a', '#d8c87a', '#2a6a2a'], rarity: 'Rare', icon: '🐢' },
    { name: 'Parrot', species: 'flyer', c: ['#e8141e', '#ff3a2a', '#f4f0e0'], mix: ['#ffd23a', '#2a7ae8', '#1a3aa8'], beak: 'hook', beakC: '#f4f0e0', tail: 'long', tailC: ['#e8141e', '#2a7ae8', '#ffd23a'], rarity: 'Rare', icon: '🦜' },
    { name: 'Seagull', species: 'flyer', c: ['#ffffff', '#f4f6fa', '#ffb21a'], mix: ['#c8d0da', '#9aa4b2', '#1a1a22'], beak: 'short', tail: 'short', rarity: 'Epic', icon: '🕊️' },
    { name: 'Toco Toucan', species: 'flyer', c: ['#141418', '#ffffff', '#ff8a1a'], face: '#ffffff', eyeRing: '#3a8af0', mix: ['#141418', '#24242c', '#0a0a0e'], beak: 'big', tail: 'short', tailC: ['#141418', '#e8141e'], rarity: 'Epic', icon: '🐦' },
    { name: 'Kraken Pup', species: 'dog', c: ['#9a5ad8', '#e85a6a', '#3a1a5a'], shine: '#c88aff', rarity: 'Legendary', icon: '🐙' },
  ],
  5: [
    { name: 'Raptor', species: 'dino', c: ['#5ac84a', '#c8f07a', '#2f8a2a'], rarity: 'Common', icon: '🦖' },
    { name: 'Rhino', species: 'rhino', c: ['#8a8a96', '#a8a8b4', '#e8e0d0'], rarity: 'Uncommon', icon: '🦏' },
    { name: 'Baby Trike', species: 'dino', c: ['#6a9ae8', '#c8dcff', '#e8c87a'], rarity: 'Uncommon', icon: '🦕', frill: true },
    { name: 'Ptero', species: 'flyer', c: ['#c87a4a', '#f2c89a', '#e8e0c8'], mix: ['#c87a4a', '#a85a2a', '#e89a6a'], beak: 'big', beakC: '#e8c89a', tail: 'short', rarity: 'Rare', icon: '🦅' },
    { name: 'Crimson Rosella', species: 'flyer', c: ['#d8141e', '#ff3a4a', '#e8e8f0'], cheek: '#3a8af0', mix: ['#1a1a2a', '#3a6ae8', '#d8141e'], beak: 'hook', beakC: '#f0ece0', tail: 'long', tailC: ['#3a6ae8', '#5ab0ff', '#1a3aa8'], rarity: 'Rare', icon: '🐦' },
    { name: 'Tiger', species: 'tiger', c: ['#ff8a1a', '#ffffff', '#1a1a1a'], rarity: 'Epic', icon: '🐯' },
    { name: 'Stego', species: 'dino', c: ['#e88a3a', '#ffd08a', '#d8402a'], rarity: 'Epic', icon: '🦕' },
    { name: 'Baby T-Rex', species: 'dino', c: ['#3fa83a', '#a8e86a', '#ffffff'], rarity: 'Legendary', icon: '🦖' },
  ],
  6: [
    { name: 'Lava Pup', species: 'dog', c: ['#d8402a', '#ffb21a', '#2a1a1a'], rarity: 'Common', icon: '🐕', glow: '#ff6a10' },
    { name: 'Magma Beetle', species: 'bug', c: ['#3a2a4a', '#ff8a1a', '#ff5a10'], mix: ['#ff8a1a', '#ffd23a', '#ff3a1a'], rarity: 'Uncommon', icon: '🪲', glow: '#ff6a10' },
    { name: 'Fire Lizard', species: 'dino', c: ['#ff7a1a', '#ffd23a', '#c8281a'], rarity: 'Rare', icon: '🦎', glow: '#ff6a10' },
    { name: 'Fire Bull', species: 'bull', c: ['#3a1a1a', '#ff6a1a', '#ff8a1a'], rarity: 'Epic', icon: '🐂', glow: '#ff5a10' },
    { name: 'Phoenix', species: 'flyer', c: ['#ff5a1a', '#ffd23a', '#ff9a1a'], mix: ['#ff3a1a', '#ff8a1a', '#ffd23a'], crest: '#ffd23a', beak: 'hook', beakC: '#ffd23a', tail: 'flame', flame: ['#ffe14a', '#ff8a1a', '#ff2a1a'], glow: '#ff8a10', shine: '#ffb21a', rarity: 'Legendary', icon: '🔥' },
  ],
  7: [
    { name: 'Hellhound', species: 'dog', c: ['#2a1a2a', '#c8141e', '#ff3a1a'], rarity: 'Common', icon: '🐺', glow: '#ff1a1a' },
    { name: 'Shadow Rat', species: 'rat', c: ['#2a2234', '#c8141e', '#ff3a3a'], rarity: 'Common', icon: '🐀', glow: '#ff1a1a' },
    { name: 'Bone Cat', species: 'cat', c: ['#f4f0e6', '#2a2a3a', '#c8141e'], rarity: 'Uncommon', icon: '💀' },
    { name: 'Imp', species: 'dino', c: ['#c8141e', '#ff6a5a', '#2a1a1a'], rarity: 'Rare', icon: '😈' },
    { name: 'Black Tiger', species: 'tiger', c: ['#16141c', '#3a3448', '#b06aff'], stripeGlow: true, shine: '#b06aff', rarity: 'Epic', icon: '🐈‍⬛' },
    { name: 'Shadow Bat', species: 'flyer', c: ['#4a2a6a', '#8a5ad8', '#ff3a3a'], mix: ['#2a1a3a', '#4a2a6a', '#8a5ad8'], beak: 'short', tail: 'short', shine: '#c85aff', rarity: 'Legendary', icon: '🦇' },
  ],
  8: [
    { name: 'Tanuki', species: 'dog', c: ['#8a6a4a', '#e8d8c0', '#2a1a1a'], rarity: 'Common', icon: '🦝', ears: 'round' },
    { name: 'Panda', species: 'panda', c: ['#ffffff', '#f4f4f4', '#141418'], rarity: 'Uncommon', icon: '🐼' },
    { name: 'Koala', species: 'koala', c: ['#9aa0aa', '#ffffff', '#e8e8ee'], rarity: 'Uncommon', icon: '🐨' },
    { name: 'Rainbow Lorikeet', species: 'flyer', c: ['#2fbf3a', '#ff6a1a', '#ff3a1a'], headC: '#2a4ae8', chest: ['#ff3a1a', '#ff8a1a', '#ffd23a'], mix: ['#2fbf3a', '#1f9a2a', '#ffd23a'], beak: 'hook', beakC: '#ff3a1a', tail: 'long', tailC: ['#2fbf3a', '#8ae83a', '#ffd23a'], rarity: 'Rare', icon: '🦜' },
    { name: 'Sakura Cat', species: 'cat', c: ['#ffd0e6', '#ffffff', '#ff7ab8'], rarity: 'Rare', icon: '🐱' },
    { name: 'Peacock', species: 'flyer', neck: true, c: ['#1a5ae8', '#2ab8c8', '#8a8a96'], crest: '#2a6ae8', mix: ['#1f8a5a', '#2a6ae8', '#c8a83a'], beak: 'short', tail: 'fan', fan: ['#1f8a5a', '#2ab84a', '#c8b83a', '#1a7a6a'], eye: ['#2a3ab8', '#2ae8c8', '#ffd23a'], shine: '#5ae8ff', rarity: 'Epic', icon: '🦚' },
    { name: 'Kitsune', species: 'fox', c: ['#ffffff', '#e0141e', '#ff8fcf'], shine: '#ff8fcf', rarity: 'Legendary', icon: '🦊' },
  ],
  9: [
    { name: 'Angel Bunny', species: 'bunny', c: ['#ffffff', '#ffe680', '#ffd23a'], rarity: 'Common', icon: '🐰', halo: true },
    { name: 'Dove', species: 'flyer', c: ['#ffffff', '#f4f8ff', '#ff9aa8'], mix: ['#ffffff', '#eef2fa', '#dfe6f2'], beak: 'short', tail: 'short', halo: true, rarity: 'Common', icon: '🕊️' },
    { name: 'Cloud Owl', species: 'flyer', owl: true, c: ['#f4f8ff', '#ffffff', '#ffd23a'], mix: ['#ffffff', '#e8f0ff', '#ffd23a'], beak: 'short', tail: 'short', halo: true, rarity: 'Uncommon', icon: '🦉' },
    { name: 'Halo Cat', species: 'cat', c: ['#fffbe8', '#ffe680', '#ffd23a'], rarity: 'Rare', icon: '😇', halo: true },
    { name: 'Golden Eagle', species: 'flyer', c: ['#ffd23a', '#fff4c0', '#ffb21a'], headC: '#fff4c0', mix: ['#ffd23a', '#ffb21a', '#fff4c0'], beak: 'hook', beakC: '#ff9a1a', tail: 'wide', shine: '#ffd23a', rarity: 'Epic', icon: '🦅' },
    { name: 'Pegasus', species: 'dog', c: ['#ffffff', '#cfe4ff', '#ffd23a'], rarity: 'Legendary', icon: '🦄', wings: true, shine: '#cfe4ff' },
    { name: 'White Peacock', species: 'flyer', neck: true, c: ['#ffffff', '#f4f8ff', '#d8d8e0'], crest: '#ffd23a', mix: ['#ffffff', '#fff4c0', '#ffd23a'], beak: 'short', tail: 'fan', fan: ['#ffffff', '#f4f0ff', '#fff4d0'], eye: ['#ffd23a', '#ffffff', '#ffe680'], shine: '#ffe680', halo: true, rarity: 'Mythic', icon: '🦚' },
  ],
  10: [
    { name: 'Gummy Bear', species: 'bear', c: ['#5ae83a', '#8af06a', '#2a8a1a'], rarity: 'Common', icon: '🐻', shine: '#8aff5a' },
    { name: 'Gummy Rat', species: 'rat', c: ['#5ac8ff', '#c8f0ff', '#ff5aa8'], rarity: 'Common', icon: '🐀' },
    { name: 'Candy Bunny', species: 'bunny', c: ['#ff9ad2', '#ffffff', '#ff4a8a'], rarity: 'Uncommon', icon: '🐰' },
    { name: 'Cupcake Cat', species: 'cat', c: ['#ffb0dc', '#c8783a', '#ffffff'], rarity: 'Rare', icon: '🧁' },
    { name: 'Candy Parrot', species: 'flyer', c: ['#ff5aa8', '#ffffff', '#5ac8ff'], mix: ['#5ac8ff', '#ffd23a', '#8aff5a'], beak: 'hook', beakC: '#ffffff', tail: 'long', tailC: ['#ff5aa8', '#5ac8ff', '#ffd23a'], shine: '#ff8ad8', rarity: 'Epic', icon: '🦜' },
    { name: 'Lolli Bee', species: 'bee', c: ['#ff5aa8', '#5ac8ff', '#ffffff'], shine: '#ff8ad8', rarity: 'Legendary', icon: '🍭' },
  ],
  11: [
    { name: 'Astro Pup', species: 'dog', c: ['#ffffff', '#ff8a1a', '#2a4ab8'], rarity: 'Common', icon: '🐶' },
    { name: 'Alien Cat', species: 'cat', c: ['#8aff5a', '#c8ff9a', '#1a1a2a'], rarity: 'Uncommon', icon: '👽' },
    { name: 'Star Owl', species: 'flyer', owl: true, c: ['#3a2ab0', '#ffd23a', '#5ae0ff'], mix: ['#3a2ab0', '#5a4ae8', '#ffd23a'], beak: 'short', tail: 'short', shine: '#5ae0ff', rarity: 'Rare', icon: '🦉' },
    { name: 'Nebula Tiger', species: 'tiger', c: ['#3a2ab0', '#c89aff', '#5ae0ff'], stripeGlow: true, shine: '#5ae0ff', rarity: 'Epic', icon: '🐯' },
    { name: 'Solar Lion', species: 'lion', c: ['#ffd23a', '#ff8a1a', '#ffb21a'], shine: '#ffd23a', rarity: 'Legendary', icon: '🦁' },
    { name: 'Cosmic Phoenix', species: 'flyer', c: ['#8a3aff', '#ff5ad8', '#5ae8ff'], mix: ['#5a2ae8', '#ff5ad8', '#5ae8ff'], crest: '#5ae8ff', beak: 'hook', beakC: '#ffd23a', tail: 'flame', flame: ['#5ae8ff', '#c85aff', '#ff5ad8'], glow: '#a85aff', shine: '#5ae8ff', rarity: 'Mythic', icon: '🌌' },
  ],
  12: [
    { name: 'Crystal Fox', species: 'fox', c: ['#c8b8ff', '#5ae8ff', '#ff8ad8'], shine: '#c8b8ff', rarity: 'Common', icon: '🦊' },
    { name: 'Ruby Rhino', species: 'rhino', c: ['#c8c0d8', '#e8284a', '#ff4a6a'], shine: '#ff4a6a', rarity: 'Uncommon', icon: '🦏' },
    { name: 'Prism Stag', species: 'dog', c: ['#e8e0ff', '#5ae8ff', '#b06aff'], rarity: 'Rare', icon: '🦌', antlers: true, shine: '#b06aff' },
    { name: 'Diamond Bull', species: 'bull', c: ['#d8f4ff', '#b06aff', '#5ae8ff'], shine: '#5ae8ff', rarity: 'Epic', icon: '🐂' },
    { name: 'Diamond Dragon', species: 'dino', c: ['#d8f4ff', '#b06aff', '#5ae8ff'], shine: '#b06aff', rarity: 'Legendary', icon: '🐉' },
    { name: 'Crystal Peacock', species: 'flyer', neck: true, c: ['#b06aff', '#5ae8ff', '#e8e0ff'], crest: '#5ae8ff', mix: ['#b06aff', '#5ae8ff', '#ff8ad8'], beak: 'short', tail: 'fan', fan: ['#b06aff', '#5ae8ff', '#ff8ad8', '#c8b8ff'], eye: ['#ffffff', '#5ae8ff', '#ff8ad8'], shine: '#e8c8ff', rarity: 'Mythic', icon: '🦚' },
  ],
};

// Pick one for a box of this zone, weighted by rarity.
export function rollPet(zoneId, rand = Math.random) {
  const pool = ZONE_PETS[zoneId] || ZONE_PETS[1];
  const total = pool.reduce((a, p) => a + RARITY_WEIGHT[p.rarity], 0);
  let r = rand() * total;
  for (const p of pool) { r -= RARITY_WEIGHT[p.rarity]; if (r <= 0) return p; }
  return pool[0];
}

// ------------------------------------------------------------------ building them

// A pet's rig. Returns a Group (feet on y = 0, facing +z) with userData:
//   legs: [{ j, side, front }] to swing, back: how high its back is (where a rider sits)
export function buildPet(pet) {
  const g = new THREE.Group();
  const [A, B, C] = pet.c;
  const mix = pet.mix || [A, B, C];
  const M = (k) => mix[((k % mix.length) + mix.length) % mix.length];
  const legs = [];
  const wings = [];
  // fire pets glow hard; shiny pets glow a little in their own colour
  const glow = pet.glow ? { emissive: pet.glow, emissiveIntensity: 0.35 } : pet.shine ? { emissive: pet.shine, emissiveIntensity: 0.16 } : undefined;
  const lit = (c, k = 0.5) => ({ emissive: c, emissiveIntensity: k });
  const eyes = (head, z, y, sx = 0.55, size = 0.42) => {
    for (const sd of [-1, 1]) {
      box(head, size, size * 1.2, 0.12, '#141418', sd * sx, y, z);
      box(head, size * 0.4, size * 0.4, 0.14, '#ffffff', sd * sx - 0.08, y + 0.12, z + 0.02);
    }
  };
  const leg = (parent, x, z, h, w, color, front) => {
    const j = joint(parent, x, h, z);
    box(j, w, h, w, color, 0, -h / 2, 0);
    legs.push({ j, side: Math.sign(x) || 1, front });
    return j;
  };
  let back = 2.4;

  const quadruped = ({ ears = 'flop', snout = true, tail = 'curl', stripes = false, mane = false }) => {
    box(g, 2.2, 1.8, 3, A, 0, 2.1, 0, glow);                   // body
    box(g, 1.8, 0.4, 2.4, B, 0, 1.25, 0.1);                    // belly
    const head = joint(g, 0, 3.1, 1.5);
    box(head, 2, 1.9, 1.9, A, 0, 0.55, 0.4, glow);
    if (snout) { box(head, 1.1, 0.8, 0.7, B, 0, 0.15, 1.6); box(head, 0.45, 0.35, 0.2, '#2a1a1a', 0, 0.45, 1.98); }
    eyes(head, 1.36, 0.85);
    if (ears === 'flop') for (const sd of [-1, 1]) box(head, 0.5, 1.2, 0.8, C, sd * 1.15, 0.6, 0.2);
    else if (ears === 'point') for (const sd of [-1, 1]) box(head, 0.55, 0.9, 0.45, C, sd * 0.65, 1.85, 0.2);
    else if (ears === 'big') for (const sd of [-1, 1]) box(head, 0.7, 1.5, 0.35, C, sd * 0.7, 2.1, 0.1);
    else if (ears === 'round') for (const sd of [-1, 1]) box(head, 0.6, 0.6, 0.4, C, sd * 0.75, 1.65, 0.2);
    if (mane) for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; box(head, 0.8, 0.8, 0.5, k % 2 ? C : B, Math.cos(a) * 1.3, 0.55 + Math.sin(a) * 1.3, -0.2); }
    if (stripes) for (let k = 0; k < 3; k++) box(g, 2.25, 1.6, 0.3, C, 0, 2.15, -0.9 + k * 0.8);
    if (pet.horn) box(head, 0.5, 1, 0.5, C, 0, 1.0, 2.0);
    if (pet.antlers) for (const sd of [-1, 1]) { box(head, 0.3, 1.4, 0.3, B, sd * 0.6, 2.1, 0); box(head, 0.8, 0.3, 0.3, B, sd * 0.95, 2.5, 0); }
    for (const [x, z, f] of [[-0.7, 0.95, true], [0.7, 0.95, true], [-0.7, -0.95, false], [0.7, -0.95, false]]) leg(g, x, z, 1.25, 0.6, A, f);
    if (tail === 'curl') box(g, 0.4, 0.4, 1.1, A, 0, 3, -1.7);
    else if (tail === 'fluffy') { box(g, 0.9, 0.9, 1.6, A, 0, 2.6, -2.1); box(g, 0.95, 0.9, 0.6, B, 0, 2.7, -2.9); }
    else if (tail === 'long') box(g, 0.35, 0.35, 2, A, 0, 2.6, -2.3);
    g.userData.head = head;
    back = 3.05;
  };

  // A bigger four-legged beast (bears, tigers, bulls, rhinos, rats): a body of w x h x d on legs legH
  // tall, a head of size hs on the front. Returns what the species adds its own parts to.
  const beast = ({ w = 2.2, h = 1.8, d = 3, legH = 1.25, legW = 0.6, hs = 1, bodyC = A, legC = bodyC, headC = A, bellyC = B }) => {
    const by = legH + h / 2 - 0.15;
    box(g, w, h, d, bodyC, 0, by, 0, glow);
    box(g, w - 0.4, 0.35, d - 0.6, bellyC, 0, by - h / 2 + 0.05, 0.1);
    const head = joint(g, 0, by + h * 0.35, d / 2 + 0.1 * hs);
    box(head, 2 * hs, 1.9 * hs, 1.9 * hs, headC, 0, 0.45 * hs, 0.45 * hs, glow);
    const lx = w / 2 - 0.45, lz = d / 2 - 0.6;
    for (const [x, z, f] of [[-lx, lz, true], [lx, lz, true], [-lx, -lz, false], [lx, -lz, false]]) leg(g, x, z, legH, legW, legC, f);
    g.userData.head = head;
    back = by + h / 2;
    return { head, by, w, h, d, hs, face: 0.45 * hs + 0.95 * hs };
  };

  // A bird that flies: everything hangs off a body joint that lifts off the ground when it moves, its
  // wings flap, and when it stops it lands and folds them.
  const flyer = () => {
    const body = joint(g, 0, 0, 0);
    const legC = pet.legC || (pet.beakC && pet.beak !== 'big' ? '#8a8a96' : '#e8a23a');
    for (const sd of [-1, 1]) {
      const j = leg(body, sd * 0.5, 0.2, 1.1, 0.28, legC, sd > 0);
      box(j, 0.7, 0.15, 0.9, legC, 0, -1.05, 0.2);
    }
    box(body, 2.2, 2.2, 2.8, A, 0, 2.2, -0.1, glow);                       // body
    const chest = pet.chest || [B];
    chest.forEach((c, k) => box(body, 1.7 - k * 0.2, 1.8 / chest.length, 0.3, c, 0, 2.9 - (k + 0.5) * (1.8 / chest.length), 1.3));
    // a peacock's long neck lifts its head
    const hy = pet.neck ? 4.7 : 3.6;
    if (pet.neck) box(body, 0.9, 1.6, 0.9, A, 0, 3.7, 0.9, glow);
    const head = joint(body, 0, hy, 0.8);
    box(head, 1.7, 1.6, 1.6, pet.headC || A, 0, 0.5, 0.2, glow);
    if (pet.face) box(head, 1.4, 1.0, 0.12, pet.face, 0, 0.25, 1.02);
    if (pet.cheek) for (const sd of [-1, 1]) box(head, 0.12, 0.8, 0.8, pet.cheek, sd * 0.86, 0.2, 0.45);
    if (pet.collar) pet.collar.forEach((c, k) => box(body, 1.95 - k * 0.1, 0.35, 1.95 - k * 0.1, c, 0, hy - 0.05 - k * 0.32, 0.5));
    if (pet.owl) {
      for (const sd of [-1, 1]) {
        box(head, 0.75, 0.75, 0.1, '#ffffff', sd * 0.45, 0.6, 1.02);
        box(head, 0.45, 0.45, 0.12, C, sd * 0.45, 0.6, 1.05);
        box(head, 0.25, 0.25, 0.14, '#141418', sd * 0.45, 0.6, 1.08);
        box(head, 0.35, 0.75, 0.3, M(2), sd * 0.7, 1.55, 0.1);              // ear tufts
      }
    } else {
      for (const sd of [-1, 1]) {
        if (pet.eyeRing) box(head, 0.6, 0.6, 0.1, pet.eyeRing, sd * 0.86, 0.65, 0.5);
        box(head, 0.12, 0.42, 0.42, '#141418', sd * 0.87, 0.65, 0.5);
        box(head, 0.14, 0.16, 0.16, '#ffffff', sd * 0.88, 0.75, 0.6);
      }
    }
    const bc = pet.beakC || C;
    if (pet.beak === 'hook') {
      box(head, 0.65, 0.55, 0.6, bc, 0, 0.45, 1.25);
      box(head, 0.45, 0.55, 0.3, bc, 0, 0.1, 1.5);
      box(head, 0.5, 0.25, 0.4, '#2a2a30', 0, 0.05, 1.15);
    } else if (pet.beak === 'big') { // a toucan's huge beak: orange with a black tip
      box(head, 0.95, 0.95, 2.1, bc, 0, 0.45, 2.0);
      box(head, 0.97, 0.3, 2.1, '#ffb21a', 0, 0.82, 2.0);
      box(head, 0.97, 0.97, 0.45, '#141418', 0, 0.45, 3.2);
    } else {
      box(head, 0.45, 0.4, 0.65, bc, 0, 0.35, 1.25);
    }
    if (pet.crest) for (let k = -1; k <= 1; k++) {
      box(head, 0.12, 1, 0.12, pet.crest, k * 0.3, 1.75, 0.1 - Math.abs(k) * 0.15, lit(pet.crest, 0.3));
      box(head, 0.3, 0.3, 0.3, pet.crest, k * 0.3, 2.3, 0.1 - Math.abs(k) * 0.15, lit(pet.crest, 0.5));
    }
    // the wings: rows of feathers in mixed colours, hanging folded at the sides
    for (const sd of [-1, 1]) {
      const j = joint(body, sd * 1.1, 3.0, 0.1);
      box(j, 0.25, 1.1, 2.3, M(0), sd * 0.13, -0.5, 0, glow);
      box(j, 0.22, 1.0, 2.5, M(1), sd * 0.13, -1.45, -0.2);
      box(j, 0.2, 0.8, 2.1, M(2), sd * 0.13, -2.3, -0.45);
      wings.push({ j, sd, rest: 0.1 });
    }
    // the tail
    const tail = joint(body, 0, 2.2, -1.5);
    const tc = pet.tailC || mix;
    const T = (k) => tc[k % tc.length];
    switch (pet.tail) {
      case 'long':
        for (let k = 0; k < 3; k++) { const f = box(tail, 0.4, 0.15, 3.2, T(k), (k - 1) * 0.35, -0.4, -1.5); f.rotation.x = 0.35; }
        break;
      case 'wide':
        for (let k = -2; k <= 2; k++) { const f = box(tail, 0.45, 0.2, 1.8, T(k + 2), k * 0.35, -0.1, -0.8); f.rotation.y = k * 0.18; f.rotation.x = 0.15; }
        break;
      case 'fan': { // a peacock's fan: rays of feathers, each with an eye at its tip, standing up behind
        const fan = joint(g, 0, 3.2, -1.7);
        fan.rotation.x = -0.25;
        const F = pet.fan || mix, E = pet.eye || ['#2a3ab8', '#2ae8c8', '#ffd23a'];
        const N = 15;
        for (let k = 0; k < N; k++) {
          const ang = -1.35 + (k / (N - 1)) * 2.7;
          const ray = joint(fan, 0, 0, -(k % 2) * 0.1);
          ray.rotation.z = ang;
          box(ray, 0.3, 4.6, 0.15, F[k % F.length], 0, 2.4, 0);
          box(ray, 1.0, 1.0, 0.2, E[2], 0, 4.7, 0, lit(E[2], 0.3));
          box(ray, 0.7, 0.7, 0.24, E[1], 0, 4.7, 0, lit(E[1], 0.3));
          box(ray, 0.35, 0.35, 0.28, E[0], 0, 4.7, 0);
          if (k % 2) box(ray, 0.8, 0.8, 0.18, F[(k + 1) % F.length], 0, 3.2, -0.05);
        }
        g.userData.fan = fan;
        box(tail, 1, 0.3, 1.4, A, 0, 0, -0.5);
        break;
      }
      case 'flame': { // a phoenix's tail of fire: long feathers burning from gold to red
        const fl = pet.flame || ['#ffe14a', '#ff8a1a', '#ff2a1a'];
        for (let k = -2; k <= 2; k++) {
          const f = joint(tail, k * 0.3, 0, 0);
          f.rotation.set(0.25 + Math.abs(k) * 0.12, k * 0.25, 0);
          fl.forEach((c, i) => box(f, 0.5 - i * 0.1, 0.2, 1.4, c, 0, -i * 0.25, -0.7 - i * 1.3, lit(c, 0.9)));
        }
        break;
      }
      default:
        box(tail, 1.3, 0.3, 1.3, T(1), 0, 0, -0.5).rotation.x = 0.3;
    }
    g.userData.head = head;
    g.userData.fly = body;
    g.userData.flyer = true;
    back = 3.4;
  };

  switch (pet.species) {
    case 'dog': quadruped({ ears: pet.ears || 'flop', tail: 'curl' }); break;
    case 'cat': quadruped({ ears: 'point', snout: false, tail: 'long', stripes: true }); break;
    case 'fox': quadruped({ ears: 'big', tail: 'fluffy' }); break;
    case 'lion': quadruped({ ears: 'round', tail: 'long', mane: true }); break;
    case 'bear': case 'panda': case 'koala': {
      const panda = pet.species === 'panda', koala = pet.species === 'koala';
      const dark = '#141418';
      const { head, by, w, h, d, hs, face } = beast({ w: 2.7, h: 2.3, d: 3.3, legH: 1.15, legW: 0.85, hs: 1.12, legC: panda ? dark : A });
      if (panda) { box(g, w + 0.06, h + 0.06, 1.0, dark, 0, by, d / 2 - 1.0); for (const sd of [-1, 1]) box(head, 0.65, 0.75, 0.12, dark, sd * 0.6, 0.8, face + 0.01); }
      if (koala) { // big fluffy ears and a big black nose
        for (const sd of [-1, 1]) { box(head, 1.3, 1.3, 0.45, A, sd * 1.25, 1.4, 0.3); box(head, 0.8, 0.8, 0.1, B, sd * 1.25, 1.4, 0.56); }
        box(head, 0.7, 1.0, 0.4, dark, 0, 0.4, face + 0.15);
        eyes(head, face + 0.02, 0.9, 0.6, 0.34);
      } else {
        for (const sd of [-1, 1]) box(head, 0.65, 0.65, 0.4, panda ? dark : C, sd * 0.8, 1.6 * hs, 0.3);
        box(head, 1.2, 0.85, 0.7, panda ? '#ffffff' : B, 0, 0.1, face + 0.3);
        box(head, 0.55, 0.38, 0.2, dark, 0, 0.42, face + 0.66);
        eyes(head, face + 0.02, 0.85, 0.6, 0.38);
      }
      box(g, 0.6, 0.6, 0.5, A, 0, by + 0.4, -d / 2 - 0.2);                  // a stubby tail
      break;
    }
    case 'tiger': {
      const { head, by, w, h, d, face } = beast({ w: 2.3, h: 1.9, d: 3.6, legH: 1.35, legW: 0.65 });
      const sg = pet.stripeGlow ? lit(C, 0.9) : undefined;
      for (let k = 0; k < 5; k++) {                                         // stripes over the back and down the sides
        const z = -d / 2 + 0.5 + k * 0.65;
        box(g, w + 0.06, 0.25, 0.28, C, 0, by + h / 2 + 0.01, z, sg);
        for (const sd of [-1, 1]) box(g, 0.08, h * 0.6, 0.28, C, sd * (w / 2 + 0.02), by + h * 0.12, z + (k % 2 ? 0.15 : -0.15), sg);
      }
      for (let k = -1; k <= 1; k++) box(head, 0.22, 0.6, 0.12, C, k * 0.45, 1.0, face + 0.01, sg);
      box(head, 1.3, 0.8, 0.6, B, 0, 0.05, face + 0.25);                   // white muzzle
      box(head, 0.4, 0.3, 0.2, '#ff8aa0', 0, 0.35, face + 0.56);
      for (const sd of [-1, 1]) { box(head, 0.55, 0.6, 0.4, A, sd * 0.7, 1.6, 0.2); box(head, 0.3, 0.35, 0.1, B, sd * 0.7, 1.55, 0.42); }
      eyes(head, face + 0.02, 0.75, 0.55, 0.36);
      const t = joint(g, 0, by + 0.5, -d / 2);
      t.rotation.x = -0.5;
      for (let k = 0; k < 6; k++) box(t, 0.38, 0.38, 0.55, k % 2 ? C : A, 0, 0, -0.28 - k * 0.5, k % 2 ? sg : undefined);
      break;
    }
    case 'bull': {
      const hornC = pet.horns || C;
      const { head, by, w, h, d, face } = beast({ w: 2.7, h: 2.3, d: 3.5, legH: 1.3, legW: 0.75, hs: 1.05 });
      box(g, w - 0.5, 0.9, 1.4, A, 0, by + h / 2 + 0.35, d / 2 - 0.9, glow);  // its hump
      for (const sd of [-1, 1]) {                                           // horns: out to the side, then up
        box(head, 1.1, 0.4, 0.4, '#f4ecd8', sd * 1.4, 1.25, 0.3);
        box(head, 0.4, 1.0, 0.4, hornC, sd * 1.85, 1.75, 0.3, lit(hornC, 0.25));
        box(head, 0.3, 0.4, 0.3, hornC, sd * 1.85, 2.4, 0.3, lit(hornC, 0.4));
        box(head, 0.45, 0.35, 0.3, A, sd * 1.15, 0.9, 0.2);
      }
      box(head, 1.5, 0.9, 0.6, B, 0, 0.0, face + 0.25);                     // broad muzzle
      for (const sd of [-1, 1]) box(head, 0.25, 0.25, 0.1, '#2a1a1a', sd * 0.35, 0.1, face + 0.56);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 6, 14), partMat('#ffd23a', 0.3, lit('#ffd23a', 0.4)));
      ring.position.set(0, -0.3, face + 0.62); head.add(ring);
      eyes(head, face + 0.02, 0.8, 0.6, 0.36);
      box(g, 0.25, 0.25, 1.8, A, 0, by, -d / 2 - 0.8);
      box(g, 0.5, 0.6, 0.5, C, 0, by - 0.2, -d / 2 - 1.75);
      break;
    }
    case 'rhino': {
      const { head, by, w, h, d, face } = beast({ w: 2.8, h: 2.3, d: 3.8, legH: 1.15, legW: 0.9, hs: 1.05 });
      for (const z of [d / 2 - 0.9, -d / 2 + 0.9]) box(g, w + 0.1, h * 0.75, 0.3, B, 0, by + 0.1, z, glow); // armour folds
      box(head, 1.5, 1.2, 1.4, A, 0, 0.1, face + 0.6, glow);                 // long snout
      box(head, 0.65, 1.7, 0.65, C, 0, 1.3, face + 1.0, lit(C, 0.2)).rotation.x = -0.25; // the big horn
      box(head, 0.45, 0.8, 0.45, C, 0, 1.05, face + 0.1);
      for (const sd of [-1, 1]) box(head, 0.35, 0.65, 0.3, A, sd * 0.75, 1.7, 0);
      eyes(head, face + 0.02, 0.85, 0.75, 0.3);
      box(g, 0.2, 0.2, 1, A, 0, by + 0.3, -d / 2 - 0.5);
      break;
    }
    case 'rat': {
      const { head, by, d, face } = beast({ w: 1.7, h: 1.4, d: 2.5, legH: 0.6, legW: 0.4, hs: 0.8 });
      for (const sd of [-1, 1]) { box(head, 0.9, 0.9, 0.2, A, sd * 0.75, 1.5, 0.1); box(head, 0.6, 0.6, 0.1, B, sd * 0.75, 1.5, 0.22); }
      box(head, 0.75, 0.6, 0.9, A, 0, 0.2, face + 0.4);
      box(head, 0.3, 0.25, 0.15, C, 0, 0.3, face + 0.9);
      for (const sd of [-1, 1]) for (const y of [0.15, 0.35]) box(head, 0.9, 0.04, 0.04, '#ffffff', sd * 0.6, y, face + 0.6);
      eyes(head, face + 0.02, 0.65, 0.42, 0.3);
      const t = joint(g, 0, by - 0.2, -d / 2);
      for (let k = 0; k < 6; k++) { const seg = box(t, 0.18, 0.18, 0.6, C, 0, -Math.sin(k * 0.5) * 0.25, -0.3 - k * 0.55); seg.rotation.y = Math.sin(k) * 0.2; }
      break;
    }
    case 'penguin': {
      box(g, 2.2, 3.0, 1.9, A, 0, 2.1, 0, glow);
      box(g, 1.6, 2.4, 0.2, B, 0, 1.9, 0.97);
      const head = joint(g, 0, 3.6, 0.1);
      box(head, 1.9, 1.5, 1.7, A, 0, 0.5, 0);
      box(head, 1.2, 0.7, 0.1, B, 0, 0.35, 0.86);
      if (pet.cheek) for (const sd of [-1, 1]) box(head, 0.12, 0.7, 0.7, pet.cheek, sd * 0.96, 0.3, 0.2, lit(pet.cheek, 0.2));
      eyes(head, 0.88, 0.75, 0.45, 0.32);
      box(head, 0.45, 0.35, 0.8, C, 0, 0.3, 1.15);
      for (const sd of [-1, 1]) {
        const j = joint(g, sd * 1.15, 3.2, 0);
        box(j, 0.25, 1.8, 0.9, A, sd * 0.1, -0.9, 0);
        wings.push({ j, sd, rest: 0.12 });
        const l = leg(g, sd * 0.55, 0.15, 0.6, 0.45, C, sd > 0);
        box(l, 0.8, 0.2, 1.0, C, 0, -0.55, 0.3);
      }
      g.userData.head = head;
      back = 3.6;
      break;
    }
    case 'chicken': {
      box(g, 2.1, 2.0, 2.4, A, 0, 2.1, 0, glow);
      box(g, 1.6, 1.2, 0.3, B, 0, 1.9, 1.2);
      const head = joint(g, 0, 3.2, 1.0);
      box(head, 1.4, 1.5, 1.3, A, 0, 0.6, 0.2);
      for (let k = -1; k <= 1; k++) box(head, 0.3, 0.55 - Math.abs(k) * 0.12, 0.35, C, 0, 1.55 - Math.abs(k) * 0.06, 0.2 + k * 0.35); // red comb
      box(head, 0.35, 0.55, 0.25, C, 0, -0.1, 0.95);                             // wattle
      box(head, 0.45, 0.35, 0.55, '#ffc21a', 0, 0.45, 1.05);
      for (const sd of [-1, 1]) { box(head, 0.12, 0.3, 0.3, '#141418', sd * 0.71, 0.85, 0.5); box(head, 0.14, 0.12, 0.12, '#ffffff', sd * 0.72, 0.92, 0.56); }
      for (let k = 0; k < 4; k++) { const f = box(g, 0.3, 1.8, 0.4, M(k), (k - 1.5) * 0.3, 3.0, -1.3); f.rotation.x = -0.5; }
      for (const sd of [-1, 1]) {
        const j = joint(g, sd * 1.05, 2.8, 0);
        box(j, 0.25, 1.3, 1.8, M(1), sd * 0.1, -0.6, 0);
        wings.push({ j, sd, rest: 0.05 });
        const l = leg(g, sd * 0.5, 0.2, 1.1, 0.25, '#ffc21a', sd > 0);
        box(l, 0.6, 0.12, 0.8, '#ffc21a', 0, -1.05, 0.2);
      }
      g.userData.head = head;
      back = 3.1;
      break;
    }
    case 'bunny': {
      box(g, 2, 1.8, 2.2, A, 0, 1.6, 0, glow);
      const head = joint(g, 0, 2.9, 0.7);
      box(head, 1.8, 1.6, 1.6, A, 0, 0.3, 0.3);
      eyes(head, 1.12, 0.55, 0.5);
      box(head, 0.35, 0.25, 0.15, B, 0, 0.1, 1.16);
      for (const sd of [-1, 1]) { box(head, 0.5, 2, 0.35, A, sd * 0.45, 2.1, 0); box(head, 0.28, 1.5, 0.1, B, sd * 0.45, 2.1, 0.19); }
      box(g, 0.8, 0.8, 0.6, '#ffffff', 0, 1.9, -1.3);
      for (const [x, z, f] of [[-0.6, 0.7, true], [0.6, 0.7, true], [-0.6, -0.6, false], [0.6, -0.6, false]]) leg(g, x, z, 0.75, 0.6, A, f);
      g.userData.head = head;
      back = 2.5;
      break;
    }
    case 'hedgehog': {
      box(g, 2.4, 1.8, 3, A, 0, 1.6, 0);
      for (let k = 0; k < 22; k++) { // its spines
        const a = (k / 22) * Math.PI * 2, r = k % 2 ? 1.1 : 0.6;
        box(g, 0.5, 1.2, 0.5, B, Math.cos(a) * r, 3.1 + (k % 3) * 0.1, Math.sin(a) * 1.3 - 0.3);
      }
      const head = joint(g, 0, 1.8, 1.4);
      box(head, 1.6, 1.4, 1.2, C, 0, 0.3, 0.4);
      box(head, 0.7, 0.6, 0.8, C, 0, 0.05, 1.2); box(head, 0.35, 0.3, 0.2, '#1a1a1a', 0, 0.2, 1.65);
      eyes(head, 1.02, 0.65, 0.45, 0.32);
      for (const [x, z, f] of [[-0.7, 0.9, true], [0.7, 0.9, true], [-0.7, -0.9, false], [0.7, -0.9, false]]) leg(g, x, z, 0.75, 0.55, C, f);
      g.userData.head = head;
      back = 3.4;
      break;
    }
    case 'bug': { // a beetle: a dome shell with spots (in mixed colours when it has them), six legs
      box(g, 3, 1.6, 3.4, A, 0, 1.2, 0, glow);
      box(g, 2.6, 0.6, 3, A, 0, 2.8, 0, glow);
      box(g, 0.2, 2.2, 3.4, C, 0, 1.2, 0);                       // the line down the shell
      [[-0.9, 0.6], [0.9, 0.6], [-0.9, -0.8], [0.9, -0.8], [-1.2, -0.1], [1.2, -0.1]].forEach(([x, z], k) => box(g, 0.7, 0.7, 0.7, pet.mix ? M(k) : C, x, 2.6, z, pet.mix && pet.shine ? lit(M(k), 0.35) : undefined));
      const head = joint(g, 0, 1.2, 1.7);
      box(head, 2.2, 1.6, 1.2, B, 0, 0.6, 0.3);
      eyes(head, 0.95, 0.9, 0.5, 0.4);
      box(head, 0.5, 0.15, 0.1, '#1a1a1a', 0, 0.45, 0.95);
      for (const sd of [-1, 1]) box(head, 0.2, 1, 0.2, C, sd * 0.5, 1.8, 0.2);
      for (const z of [0.9, 0, -0.9]) for (const sd of [-1, 1]) leg(g, sd * 1.55, z, 0.9, 0.35, C, z > 0);
      g.userData.head = head;
      back = 3.3;
      break;
    }
    case 'bee': {
      box(g, 2.2, 2, 2, A, 0, 1.6, 0.4, glow);
      for (let k = 0; k < 3; k++) box(g, 2.3 - k * 0.3, 1.9 - k * 0.3, 0.6, k % 2 ? A : B, 0, 1.7, -0.9 - k * 0.6);
      const head = joint(g, 0, 2.2, 1.6);
      box(head, 1.8, 1.6, 1.2, B, 0, 0.3, 0.3);
      eyes(head, 0.95, 0.5, 0.45);
      for (const sd of [-1, 1]) box(head, 0.2, 1.1, 0.2, B, sd * 0.45, 1.5, 0);
      for (const sd of [-1, 1]) { // see-through wings that buzz
        const j = joint(g, sd * 0.6, 2.7, 0);
        box(j, 0.15, 2.2, 1.4, C, 0, 1.1, 0, { transparent: true, opacity: 0.7 });
        wings.push({ j, sd: -sd, rest: 0.9, buzz: true });
      }
      for (const z of [0.8, 0, -0.6]) for (const sd of [-1, 1]) leg(g, sd * 0.8, z, 0.6, 0.3, B, z > 0);
      g.userData.head = head;
      back = 2.8;
      break;
    }
    case 'flyer': case 'bird': flyer(); break;
    case 'dino': {
      box(g, 2.2, 2, 3.2, A, 0, 2, -0.2, glow);
      box(g, 1.8, 0.4, 2.6, B, 0, 1.6, 0.1);
      const head = joint(g, 0, 3.4, 1.4);
      box(head, 1.8, 1.6, 2.4, A, 0, 0.4, 0.7, glow);
      eyes(head, 1.92, 0.85, 0.55, 0.36);
      for (let t = 0; t < 3; t++) for (const sd of [-1, 1]) box(head, 0.2, 0.3, 0.2, '#ffffff', sd * 0.6, -0.2, 1.2 + t * 0.5);
      if (pet.frill) box(head, 3, 2, 0.3, C, 0, 1, -0.4);
      for (let k = 0; k < 5; k++) box(g, 0.4, 0.8 - Math.abs(k - 2) * 0.1, 0.5, C, 0, 3.3, 1 - k * 0.8, pet.shine ? lit(C, 0.4) : undefined); // back spikes
      box(g, 1, 1, 2.6, A, 0, 2, -2.6);                              // tail
      box(g, 0.6, 0.6, 1.4, A, 0, 2.2, -4.4);
      for (const [x, z, f] of [[-0.7, 0.8, true], [0.7, 0.8, true], [-0.8, -1, false], [0.8, -1, false]]) leg(g, x, z, 1.1, 0.7, A, f);
      g.userData.head = head;
      back = 3.1;
      break;
    }
    default: quadruped({});
  }
  if (pet.halo) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.15, 6, 18), partMat('#ffd23a', 0.3, { emissive: '#ffd23a', emissiveIntensity: 0.8 })); h.rotation.x = Math.PI / 2; h.position.y = 2.4; (g.userData.head || g).add(h); }
  if (pet.wings) for (const sd of [-1, 1]) { // Pegasus: feathered wings that flap
    const j = joint(g, sd * 1.1, 3, -0.2);
    box(j, 0.3, 0.3, 1.8, B, sd * 1.3, 0, 0); box(j, 0.25, 0.25, 1.5, '#ffffff', sd * 2.4, 0.1, -0.2); box(j, 0.2, 0.2, 1.1, C, sd * 3.2, 0.2, -0.4);
    j.userData.side = true;
    wings.push({ j, sd, rest: -0.25, side: true });
  }
  // shiny pets: little stars twinkle round them
  if (pet.shine) {
    const sp = new THREE.Group();
    const cols = [pet.shine, '#ffffff', ...mix.slice(0, 2)];
    for (let k = 0; k < 9; k++) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: cols[k % cols.length], transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
      const a = (k / 9) * Math.PI * 2;
      m.position.set(Math.cos(a) * (1.9 + (k % 3) * 0.35), 1.2 + ((k * 7) % 5) * 0.7, Math.sin(a) * (2.2 + (k % 2) * 0.4));
      sp.add(m);
    }
    g.add(sp);
    g.userData.sparkles = sp;
  }
  g.userData.legs = legs;
  g.userData.wings = wings;
  g.userData.back = back;
  g.userData.walk = 0;
  g.userData.clock = 0;
  g.userData.flyK = 0;
  g.userData.lift = 0;
  g.userData.seed = Math.random() * 6;
  return g;
}

// Step a pet (speed in units per second; 0 stands still): legs walk, wings fold or flap, birds take off
// while they move and land when they stop, and shiny pets twinkle.
export function animatePet(g, dt, speed) {
  const ud = g.userData;
  const k = Math.min(1, speed / 6);
  ud.walk += dt * (2 + speed * 0.5);
  ud.clock = (ud.clock || 0) + dt;
  const t = ud.clock;
  if (ud.flyer) {
    ud.flyK += ((speed > 1 ? 1 : 0) - ud.flyK) * Math.min(1, dt * 3);
    ud.lift = ud.flyK * (2.6 + Math.sin(t * 4 + ud.seed) * 0.35);
    ud.fly.position.y = ud.lift;
    ud.fly.rotation.x = ud.flyK * 0.18;
  }
  const tuck = ud.flyK || 0;
  for (const l of ud.legs) {
    const ph = ud.walk * Math.PI + (l.front ? 0 : Math.PI) + (l.side > 0 ? Math.PI : 0);
    l.j.rotation.x = Math.sin(ph) * 0.6 * k * (1 - tuck) - 0.9 * tuck;
  }
  if (ud.wings?.length) {
    const flutter = Math.max(0, Math.sin(t * 0.8 + ud.seed) - 0.9) * 10; // now and then a little flutter
    for (const w of ud.wings) {
      if (w.buzz) { w.j.rotation.z = w.sd * (w.rest + Math.sin(t * 60) * 0.35); continue; }
      if (w.side) { w.j.rotation.z = w.sd * (w.rest + Math.sin(t * (speed > 1 ? 9 : 2)) * (speed > 1 ? 0.6 : 0.15)); continue; }
      const idle = w.rest + flutter * (0.7 + Math.sin(t * 24) * 0.5);
      const flap = 1.15 + Math.sin(t * 11) * 0.8;
      w.j.rotation.z = w.sd * (idle * (1 - tuck) + flap * tuck);
    }
  }
  if (ud.fan) ud.fan.rotation.y = Math.sin(t * 1.6) * 0.06;
  if (ud.sparkles) {
    ud.sparkles.rotation.y += dt * 0.9;
    ud.sparkles.children.forEach((s, i) => s.scale.setScalar(0.35 + 0.65 * Math.abs(Math.sin(t * 3 + i * 1.7))));
  }
}

// Every pet by name, and which zone it hatches in.
export const PET_BY_NAME = {};
for (const [zone, list] of Object.entries(ZONE_PETS)) for (const p of list) PET_BY_NAME[p.name] = { ...p, zone: Number(zone) };
export const PET_COUNT = Object.keys(PET_BY_NAME).length;
