// The track's stages. In each, on the track's ground against a side wall, the stage's protector
// keeps watch over its eggs. The first three are blocky: a forest (a woman with a hair bun, leaf eggs),
// rocky ground (a yellow character, stone eggs) and sand (a red character, melon eggs), in twig nests, a VIP
// pad and an orange block board. (The older protectors below are kept but no longer used for 1 to 3.)
//
//   Stage 1: a big white chicken, guarding cases strapped shut with belts and buckles.
//   Stage 2: a big touch phone with arms and legs, guarding boxes covered in on / off switches, knobs and buttons.
//
// A wooden board by the protector's patch shows the Speed you should have before you try.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { WORLD, formatMoney } from '../../shared/gameData.js';
import { rng, shade, mix } from '../util/geometry.js';
import { addGrassTuft } from './GardenDecor.js';
import { makeTextPlane, makeBillboard, FONT_UI } from '../util/canvasText.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Guardian, part, partMat, joint, fitHeight, V } from '../util/stageKit.js';
import { makeGlitchFx } from './GlitchFx.js';

// the hacking glow round each stage's protector (its little glitching cubes and its light), by stage
const KEEPER_GLOW = ['#3aff5a', '#3aff5a', '#ffd23a', '#ff5a3a', '#5aff9a', '#5ae8ff', '#ff7a1a', '#ffc85a', '#3ab0ff', '#ff6ad8', '#9aff3a', '#3aff5a', '#b05aff', '#ff3ad8'];
// an egg's glow: its own colour made bright (a dull grey or sandy egg glows hacker green)
export function brightGlow(hex) {
  const c = new THREE.Color(hex || '#3aff5a'), hsl = {};
  c.getHSL(hsl);
  if (hsl.s < 0.25) return '#3aff5a';
  return `#${c.setHSL(hsl.h, Math.max(0.85, hsl.s), 0.55).getHexString()}`;
}

const CELL = 4;          // one soil block, across
const DIRT = ['#8a5a32', '#7e5230', '#93613a', '#86562f'];
const GRASS = ['#5fd23c', '#56c936', '#69da44'];

// one shared unlit material for the glowing bits (lit by their own vertex colours)
let glowMat = null;
const glowMaterial = () => (glowMat ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

// ------------------------------------------------------------------ the boxes

// which kind of box each stage's protector keeps (StartingPlace builds the stages with these)
export const ZONE_BOX_STYLE = { 1: 'bone', 2: 'bone', 3: 'melon', 4: 'lagoon', 5: 'gem', 6: 'magma', 7: 'aqua', 8: 'planet', 9: 'rainbow', 10: 'flame', 11: 'gem', 12: 'rainbow' };
export const BOX_H = 7.5; // how tall an egg (once a box) stands (its label floats over it)

// Each kind's colours: the case's body, its straps or its panels, and the trim.
const LOOKS = {
  meadow: { body: '#c99a5e', band: '#2f6fd8', trim: '#8a6238' },     // cardboard, blue straps
  mushroom: { body: '#d9b884', band: '#e23a3a', trim: '#9a7444' },   // light wood, red straps
  queenbee: { body: '#a87a4c', band: '#ffc928', trim: '#6e4a28' },   // dark wood, gold straps
  sand: { body: '#eef0f4', panel: '#d6dae2', lever: '#e8282e' },     // white, red switch
  prickly: { body: '#dfe8f2', panel: '#c4d2e2', lever: '#2f86e0' },  // blue-grey, blue switch
  scorpion: { body: '#f4ead8', panel: '#e0d2b8', lever: '#39c84a' }, // cream, green switch
  trunk: { body: '#3a8a5a', band: '#f2f2f2', trim: '#24563a' },     // a green trunk, white belts
  beltbag: { body: '#8a4ad8', band: '#ffd23a', trim: '#5a2a9a' },   // purple, gold belts
  lever: { body: '#ffd8ec', panel: '#f2b8d6', lever: '#8a3ae0' },   // pink, purple switch
  dial: { body: '#fff2c0', panel: '#ecdca0', lever: '#ff8a1f' },    // yellow, orange switch
};

// A case strapped shut: a box with a darker lid seam and corner trims, two belts round it with silver
// buckles on the front, and a carrying handle on the top.
function strapCase(vox, look) {
  const W = 5.6, H = BOX_H, D = 4.2;
  vox.box(0, 0, 0, W, H, D, look.body);
  vox.box(0, H - 1.0, 0, W + 0.06, 0.16, D + 0.06, look.trim);                  // the lid's seam
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) vox.box(sx * (W / 2 - 0.2), 0, sz * (D / 2 - 0.2), 0.5, H, 0.5, look.trim);
  for (const sx of [-1.45, 1.45]) {
    vox.box(sx, H, 0, 0.75, 0.12, D + 0.14, look.band);                         // over the top
    for (const sz of [-1, 1]) vox.box(sx, 0.05, sz * (D / 2 + 0.04), 0.75, H - 0.05, 0.12, look.band); // down the front and back
    vox.box(sx, H - 1.6, D / 2 + 0.12, 1.0, 0.85, 0.14, '#d8dde4');              // the buckle
    vox.box(sx, H - 1.45, D / 2 + 0.2, 0.55, 0.5, 0.06, shade(look.band, 0.7));
  }
  for (const sx of [-0.7, 0.7]) vox.box(sx, H, 0, 0.3, 0.6, 0.4, '#3a2a1e');      // the handle
  vox.box(0, H + 0.55, 0, 1.7, 0.3, 0.42, '#3a2a1e');
  vox.box(-1.9, 1.0, D / 2 + 0.05, 0.9, 0.6, 0.06, '#fff4d8');                   // a luggage tag
}

// A box of switches: a pale block box with panel lines, an on / off switch on the front, and on top a
// lever, a round knob and little coloured buttons.
function switchBox(vox, look) {
  const W = 5.2, H = BOX_H, D = 4.6;
  vox.box(0, 0, 0, W, H, D, look.body);
  for (const y of [1.25, 2.5]) vox.box(0, y, 0, W + 0.06, 0.1, D + 0.06, look.panel);   // panel lines
  for (const x of [-1.3, 1.3]) vox.box(x, 0, 0, 0.1, H, D + 0.06, look.panel);
  // the front: an ON / OFF plate with a switch in it, and a green light
  vox.box(-0.9, 1.1, D / 2 + 0.04, 2.2, 1.4, 0.1, '#2a2e38');
  vox.box(-1.4, 1.55, D / 2 + 0.1, 0.7, 0.5, 0.1, '#39d84a');
  vox.box(-0.4, 1.55, D / 2 + 0.1, 0.7, 0.5, 0.1, '#e8282e');
  vox.box(-0.9, 1.3, D / 2 + 0.14, 0.3, 0.9, 0.3, '#f2f2f2', { rx: 0.5 });
  vox.box(1.4, 2.0, D / 2 + 0.06, 0.5, 0.5, 0.1, '#5aff6a');
  // on top: the big lever, a blue knob, pink and yellow buttons, a slider
  vox.box(-1.3, H, -0.2, 1.6, 0.35, 1.0, '#2a2e38');
  vox.box(-1.3, H + 0.2, -0.2, 0.45, 1.3, 0.45, look.lever, { rz: 0.45 });
  vox.box(-1.85, H + 1.1, -0.2, 0.75, 0.5, 0.6, look.lever, { rz: 0.45 });
  vox.box(1.2, H, 1.0, 1.0, 0.5, 1.0, '#2f6fe0');
  vox.box(1.2, H + 0.5, 1.0, 0.7, 0.3, 0.7, '#5a9aff');
  vox.box(0.3, H, -1.3, 0.6, 0.25, 0.6, '#ff7fc8');
  vox.box(1.2, H, -1.0, 0.6, 0.25, 0.6, '#ffd23a');
  vox.box(-0.2, H, 1.3, 1.6, 0.12, 0.35, '#2a2e38');
  vox.box(0.2, H + 0.1, 1.3, 0.35, 0.3, 0.45, '#f2f2f2');
}

function iceChest(kind) {
  const v = new Voxels(), gl = new Voxels();
  const W = 5.6, H = BOX_H, D = 4.4, c = kind.color || '#8fd4ff';
  const PL = ['#8a5a32', '#7a4e2a', '#96643a'];
  for (let k = 0; k < 4; k++) v.box(0, k * (H / 4), 0, W, H / 4 - 0.06, D, PL[k % 3]);         // the planks
  v.box(0, H * 0.62, 0, W + 0.08, 0.1, D + 0.08, '#4a2e18');                                 // the lid's seam
  for (const x of [-W / 2 + 0.5, W / 2 - 0.5]) v.box(x, 0, 0, 0.5, H, D + 0.12, '#3a3a44');    // iron bands
  v.box(0, 0, 0, W + 0.12, 0.35, D + 0.12, '#3a3a44');
  v.box(0, H * 0.4, D / 2 + 0.06, 1.2, 1.3, 0.12, c);                                         // the lock plate
  v.box(0, H * 0.45, D / 2 + 0.14, 0.4, 0.5, 0.06, '#1e2a3a');
  // the snow on top, lumpy, and icicles under its edge
  v.box(0, H, 0, W + 0.5, 0.8, D + 0.5, '#ffffff');
  v.box(0.6, H + 0.8, -0.3, W * 0.6, 0.45, D * 0.6, '#f2f8ff');
  for (let k = 0; k < 6; k++) v.box(-W / 2 + 0.5 + k * (W - 1) / 5, H - 0.6 - (k % 2) * 0.4, D / 2 + 0.2, 0.3, 0.6 + (k % 2) * 0.4, 0.3, '#bfe6ff');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) v.box(sx * (W / 2 - 0.1), 0, sz * (D / 2 - 0.1), 0.4, H * 0.5, 0.4, '#d8f0ff'); // frosted corners
  gl.box(0, H * 0.48, D / 2 + 0.18, 0.18, 0.18, 0.04, c);                                     // the lock's light
  return twoPart(v, gl);
}

// Stage 7: a crate of dark bricks with glowing red-hot mortar between them, a black iron grate on top
// with embers glowing through it.
function lavaCrate(kind) {
  const v = new Voxels(), gl = new Voxels();
  const W = 5.4, H = BOX_H, D = 5.4, c = kind.color || '#ff4a1a';
  gl.box(0, 0.02, 0, W - 0.1, H - 0.1, D - 0.1, c);                                          // the hot core (seen through the joints)
  const BR = ['#5a2a22', '#4a2420', '#62302a', '#3e1e1a'];
  const rows = 4, bh = H / rows - 0.14;
  for (let r = 0; r < rows; r++) {
    const y = r * (H / rows) + 0.07, off = r % 2 ? 0.7 : 0;
    for (const [fx, fz, len, along] of [[0, D / 2, W, true], [0, -D / 2, W, true], [W / 2, 0, D, false], [-W / 2, 0, D, false]]) {
      for (let u = -len / 2 - off; u < len / 2; u += 1.4) {
        const a = Math.max(u + 0.07, -len / 2), b = Math.min(u + 1.33, len / 2);
        if (b - a < 0.2) continue;
        const m = (a + b) / 2;
        if (along) v.box(m, y, fz, b - a, bh, 0.3, BR[(r + Math.floor(u)) & 3]);
        else v.box(fx, y, m, 0.3, bh, b - a, BR[(r + Math.floor(u)) & 3]);
      }
    }
  }
  v.box(0, H, 0, W + 0.3, 0.25, D + 0.3, '#1a1618');                                       // the grate's rim
  for (let k = -2; k <= 2; k++) v.box(k * 1.05, H + 0.25, 0, 0.3, 0.25, D, '#2a2628');        // its bars
  for (let k = 0; k < 7; k++) gl.box((k % 4 - 1.5) * 1.05 + 0.5, H + 0.12, ((k * 37) % 5 - 2) * 0.9, 0.35, 0.18, 0.35, k % 2 ? '#ffd23a' : '#ff8a1a'); // embers
  return twoPart(v, gl);
}

// Stage 8: a heavy steel safe with a big round dial and a spoked handle on its door, hinges, a vent
// grille, rivets, and a stripe and a little lit panel in the kind's colour.
function vaultBox(kind) {
  const v = new Voxels(), gl = new Voxels();
  const W = 5.2, H = BOX_H + 0.4, D = 4.8, c = kind.color || '#9aa3ad';
  v.box(0, 0, 0, W, H, D, '#7e868f');
  v.box(0, H, 0, W - 0.3, 0.2, D - 0.3, '#9aa3ad');
  v.box(0, 0, 0, W + 0.2, 0.35, D + 0.2, '#4a5058');
  const F = D / 2;
  v.box(-0.3, 0.6, F + 0.05, W - 1.2, H - 1.1, 0.15, '#9aa3ad');                              // the door
  for (const y of [1.0, H - 1.2]) v.box(-W / 2 + 0.55, y, F + 0.1, 0.35, 0.6, 0.25, '#3a3e44'); // hinges
  v.box(-0.3, H / 2 - 0.65, F + 0.2, 1.4, 1.4, 0.2, '#2a2e34', { rz: Math.PI / 4 });           // the dial
  v.box(-0.3, H / 2 - 0.5, F + 0.32, 1.0, 1.0, 0.12, '#c8ccd4');
  for (let k = 0; k < 3; k++) v.box(1.3, H / 2 - 0.1, F + 0.3, 1.2, 0.18, 0.18, '#3a3e44', { rz: k * Math.PI / 3 }); // the handle's spokes
  for (let k = 0; k < 4; k++) v.box(W / 2 + 0.05, 1 + k * 0.45, 0, 0.1, 0.18, D - 1.2, '#4a5058'); // the vent on its side
  v.box(0, H - 0.75, F + 0.12, W - 1.4, 0.3, 0.08, c);                                          // the stripe
  for (const sx of [-1, 1]) for (const y of [0.8, H - 0.6]) v.box(sx * (W / 2 - 0.25), y, F + 0.02, 0.2, 0.2, 0.08, '#c8ccd4'); // rivets
  gl.box(1.3, 0.9, F + 0.16, 0.9, 0.5, 0.06, '#39ff6a');                                    // its little lit keypad
  return twoPart(v, gl);
}

// Stage 9: a fishing cage: a grey slatted metal crate with a net of teal mesh stretched over its top,
// orange floats along its sides and a rope.
function netCage(kind) {
  const v = new Voxels(), c = kind.color || '#3ac8b8';
  const W = 5.8, H = BOX_H, D = 4.6;
  v.box(0, 0, 0, W, 0.4, D, '#6a7078');
  for (let k = 0; k < 5; k++) for (const sz of [-1, 1]) v.box(0, 0.5 + k * 0.7, sz * (D / 2), W, 0.35, 0.2, k % 2 ? '#9aa0aa' : '#b8bec8'); // slats
  for (let k = 0; k < 5; k++) for (const sx of [-1, 1]) v.box(sx * (W / 2), 0.5 + k * 0.7, 0, 0.2, 0.35, D, k % 2 ? '#9aa0aa' : '#b8bec8');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) v.box(sx * (W / 2), 0, sz * (D / 2), 0.45, H, 0.45, '#5a6068');
  v.box(0, H, 0, W + 0.3, 0.3, D + 0.3, '#5a6068');
  for (let i = 0; i < 9; i++) v.box(-W / 2 + 0.3 + i * (W - 0.6) / 8, H + 0.3, 0, 0.12, 0.35, D, c);   // the net
  for (let i = 0; i < 7; i++) v.box(0, H + 0.3, -D / 2 + 0.3 + i * (D - 0.6) / 6, W, 0.35, 0.12, c);
  for (let k = 0; k < 6; k++) v.box(-W / 2 + 0.5 + k * (W - 1) / 5, 1.0, D / 2 + 0.3, 0.6, 0.5, 0.5, '#ff7a1a'); // floats
  v.box(0, 1.25, D / 2 + 0.3, W, 0.12, 0.12, '#e8d8a8');
  return twoPart(v, new Voxels());
}

// Stage 10: a mine cart on four wheels, heaped with glowing crystals in the kind's colour.
function mineCart(kind) {
  const v = new Voxels(), gl = new Voxels(), c = kind.color || '#ff4ad8';
  const W = 5.8, D = 4.2;
  for (const sx of [-1.8, 1.8]) for (const sz of [-1, 1]) {
    v.box(sx, 0, sz * (D / 2 + 0.1), 1.6, 1.6, 0.4, '#2a2634');
    v.box(sx, 0.55, sz * (D / 2 + 0.35), 0.5, 0.5, 0.2, '#8a8a9a');
  }
  v.box(0, 0.9, 0, W - 0.6, 0.5, D - 0.6, '#3a3448');
  v.box(0, 1.4, 0, W, 2.2, D, '#4a4060');
  v.box(0, 1.6, 0, W - 0.5, 2.2, D - 0.5, '#2a2438');
  for (const y of [1.6, 3.3]) v.box(0, y, 0, W + 0.12, 0.2, D + 0.12, '#8a8a9a');               // iron bands
  for (let k = 0; k < 7; k++) {                                                                   // crystals
    const x = (k % 4 - 1.5) * 1.2, z = (Math.floor(k / 4) - 0.5) * 1.6, h = 1.6 + ((k * 7) % 5) * 0.4;
    gl.box(x, 3.0, z, 0.8, h, 0.8, k % 3 ? c : '#ffffff', { rx: (k % 2 - 0.5) * 0.5, rz: ((k * 3) % 3 - 1) * 0.3 });
  }
  return twoPart(v, gl);
}

// Stage 11: a crate packed with hay, slatted wood with straw bulging out between the slats and a heap
// of loose straw on top.
function hayCrate(kind) {
  const v = new Voxels(), c = kind.color || '#e8c860';
  const W = 5.6, H = BOX_H, D = 4.6;
  v.box(0, 0.1, 0, W - 0.3, H - 0.2, D - 0.3, c);                                              // the hay inside
  for (let k = 0; k < 4; k++) for (const sz of [-1, 1]) v.box(0, 0.2 + k * 1.0, sz * (D / 2), W, 0.55, 0.25, k % 2 ? '#a8743a' : '#96643a');
  for (let k = 0; k < 4; k++) for (const sx of [-1, 1]) v.box(sx * (W / 2), 0.2 + k * 1.0, 0, 0.25, 0.55, D, k % 2 ? '#a8743a' : '#96643a');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) v.box(sx * (W / 2), 0, sz * (D / 2), 0.5, H, 0.5, '#6e4a28');
  for (let k = 0; k < 8; k++) v.box(((k * 37) % 9 - 4) * 0.55, H - 0.2, ((k * 53) % 7 - 3) * 0.55, 1.6, 0.6, 0.4, k % 2 ? c : '#f2dc8a', { ry: k * 0.8 }); // loose straw
  return twoPart(v, new Voxels());
}

// ------------------------------------------------------------------ the eggs

// What the protectors keep is eggs, not boxes: each egg is built of hundreds of little cubes (only the
// faces you can see are made, so it stays light), painted in the stage's own pattern and the kind's
// colours (kind.color, kind.spots). Stage 1 speckled, 2 zigzag bands, 3 to 5 dark tech eggs with
// glowing circuits, 6 frosty with a snow cap, 7 black rock with glowing lava cracks, 8 steel with a
// riveted band, 9 seaside waves, 10 dark crystal studded with glowing gems, 11 golden in a straw nest.

const EGG_CELL = 0.3;               // one little cube, across
const EGG_R = 2.9;                  // the egg's radius at its widest
const EGG_S = EGG_R / 1.95;         // spots and straw sized to the egg (drawn first at radius 1.95)
const EGG_H = BOX_H;                // and its height

// A seeded random from a string, so each kind's egg always comes out the same.
function eggRand(key) {
  let s = 7;
  for (const ch of String(key)) s = (s * 31 + ch.charCodeAt(0)) % 2147483647;
  s = s || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// The egg's radius at height y: an ellipse, fuller below the middle and narrower towards the top.
function eggRadius(y) {
  const u = (y / EGG_H) * 2 - 1;
  if (u <= -1 || u >= 1) return 0;
  return EGG_R * Math.sqrt(1 - u * u) * (1 - 0.16 * u) / 1.04;
}

// A nest of twigs round the egg's foot: rings of little cubes in browns and orange, wider and lower
// at the bottom, with a few twigs poking out.
function twigNest(add) {
  const TW = ['#b8642a', '#9a4f1e', '#c97a3a', '#7a3e16', '#d08a48'];
  let k = 0;
  for (const [y, dr] of [[0.05, 1.35], [0.3, 1.15], [0.55, 0.9], [0.8, 0.6]].map(([y, dr]) => [y * EGG_S, dr * EGG_S])) {
    for (let a = 0; a < Math.PI * 2; a += 0.085) {
      const r = eggRadius(y + 0.3 * EGG_S) + dr * (0.55 + 0.45 * Math.abs(Math.sin(a * 3.7 + y)));
      add(Math.cos(a) * r, y, Math.sin(a) * r, TW[(k++ * 7 + Math.floor(a * 5)) % TW.length]);
      if (dr > 1.2 * EGG_S * 0.95) add(Math.cos(a) * (r - 0.35), y, Math.sin(a) * (r - 0.35), TW[(k * 3) % TW.length]);
    }
  }
  for (let t = 0; t < 10; t++) {           // twigs sticking out
    const a = t * 0.63 + 0.2;
    for (let s = 0; s < 4; s++) {
      const r = eggRadius(0.4 * EGG_S) + 0.95 * EGG_S + s * 0.26;
      add(Math.cos(a + s * 0.12) * r, 0.25 * EGG_S + (t % 3) * 0.2, Math.sin(a + s * 0.12) * r, TW[(t + s) % TW.length]);
    }
  }
}

// Each stage's pattern: paint(p) -> [colour, glows?] for the cube at p = { u (-1 bottom .. 1 top),
// a (angle round), x, y, z }; plus any extra cubes round it (the nest).
function eggPattern(style, kind) {
  const c = kind.color || '#ffffff', sp = kind.spots || '#5a3a12';
  const rand = eggRand(`${style}:${kind.id}`);
  // a handful of spots scattered over the shell
  const dots = (n, r0, r1) => Array.from({ length: n }, () => {
    const u = rand() * 1.6 - 0.8, a = rand() * Math.PI * 2, y = (u + 1) / 2 * EGG_H, r = eggRadius(y);
    return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, r: (r0 + rand() * (r1 - r0)) * EGG_S };
  });
  const inDot = (p, list) => list.some((d) => (p.x - d.x) ** 2 + (p.y - d.y) ** 2 + (p.z - d.z) ** 2 < d.r * d.r);
  switch (style) {
    case 'bone': {                          // the first stage (the video's bone eggs): spots, a skull face, a red splat
      const blots = dots(9, 0.28, 0.5);
      const ER = 0.62 * EGG_S, EY = 0.6 * EGG_H, ES = 0.62 * EGG_S;            // the eye holes: where, how big
      const face = (p) => {
        if (p.z < 0.2 || Math.abs(Math.atan2(p.z, p.x) - Math.PI / 2) > 1.05) return null;
        for (const s of [-1, 1]) if (Math.abs(p.x - s * ER) < ES / 2 && Math.abs(p.y - EY) < ES * 0.55) return '#16100e';
        if (Math.abs(p.x) < 0.22 * EGG_S && p.y < EY - 0.45 * ES && p.y > EY - 0.45 * ES - 0.5 * EGG_S) return '#3a2420';   // the nose
        if (Math.abs(p.x) < 0.75 * EGG_S && Math.abs(p.y - 0.3 * EGG_H) < 0.09 * EGG_S + 0.15
          && Math.floor((p.x + 4) / (0.3 * EGG_S)) % 2 === 0) return '#3a2420';                                         // the teeth
        return null;
      };
      const BLOOD = ['#a8121a', '#8e0c14', '#c01a22', '#7a0a10'];
      return {
        paint(p) {
          const f = face(p);
          if (f) return [f];
          if (inDot(p, blots)) return [sp];
          return [p.u > 0.65 ? shade(c, 1.08) : p.u < -0.6 ? shade(c, 0.9) : c];
        },
        // a ragged red splat round its foot
        extra(add) {
          const r0 = eggRadius(0.3), rr = eggRand(`splat:${kind.id}`);
          for (let a = 0; a < Math.PI * 2; a += 0.05) {
            const reach = r0 + (0.9 + 0.7 * Math.abs(Math.sin(a * 2.3 + 1)) + 0.5 * Math.abs(Math.sin(a * 5.1))) * EGG_S;
            for (let r = r0 - 0.3; r < reach; r += EGG_CELL * 0.9) add(Math.cos(a) * r, 0, Math.sin(a) * r, BLOOD[Math.floor(rr() * BLOOD.length)]);
          }
        },
      };
    }
    case 'leaf': {                          // the forest: green, marbled with light and dark veins like leaves
      const light = mix(c, '#f4ffe0', 0.35), dark = shade(c, 0.68), vein = sp;
      const ph = rand() * 6;
      return {
        paint(p) {
          const v = Math.sin(p.a * 5 + p.u * 7 + ph) + Math.sin(p.a * 3 - p.u * 11 + ph * 2) * 0.8 + Math.sin(p.a * 9 + p.u * 3) * 0.35;
          if (Math.abs(v) < 0.12) return [vein];
          if (v > 1.15) return [light];
          if (v < -1.1) return [dark];
          return [p.u > 0.7 ? shade(c, 1.08) : c];
        },
        extra: twigNest,
      };
    }
    case 'stone': {                         // the rocky ground: cream with speckles, or carved stone
      const carved = [...String(kind.id)].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 2 === 1;
      if (carved) {
        const chips = dots(10, 0.15, 0.3);
        return {
          paint(p) {
            // grooves cut round it and up it in a blocky pattern, a little darker in them
            const ring = Math.abs(((p.u * 4.5) % 1 + 1) % 1 - 0.5) < 0.07;
            const up = Math.abs(Math.sin(p.a * 4 + Math.floor(p.u * 4.5) * 0.8)) < 0.1;
            if (ring || up) return [shade(c, 0.62)];
            if (inDot(p, chips)) return [shade(c, 1.18)];
            return [(Math.floor(p.y * 2.2) + Math.floor(p.a * 3)) % 2 ? c : shade(c, 0.92)];
          },
          extra: twigNest,
        };
      }
      const big = dots(10, 0.35, 0.6), small = dots(18, 0.12, 0.2);
      return {
        paint(p) {
          if (inDot(p, big)) return [mix(sp, c, 0.35)];
          if (inDot(p, small)) return [sp];
          return [p.u > 0.7 ? shade(c, 1.05) : c];
        },
        extra: twigNest,
      };
    }
    case 'melon': {                         // the sand: green, banded in brown, dark green tiles, leaves
      const dark = shade(c, 0.72);
      return {
        paint(p) {
          for (const b of [-0.45, 0.02, 0.48]) {
            const w = b + Math.sin(p.a * 3 + b * 5) * 0.05;
            if (Math.abs(p.u - w) < 0.055) return [sp];
            if (Math.abs(p.u - w) < 0.085) return [shade(sp, 1.25)];
          }
          return [(Math.floor(p.a * 4) + Math.floor(p.u * 6)) % 2 ? c : dark];
        },
        extra(add) {
          twigNest(add);
          // a few leaves sprouting out from under the bands
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 + 0.4, u = k % 2 ? 0.1 : -0.35, y = (u + 1) / 2 * EGG_H;
            for (let s = 0; s < 4; s++) {
              const r = eggRadius(y) + 0.15 + s * 0.28;
              add(Math.cos(a + s * 0.05) * r, y + s * 0.22, Math.sin(a + s * 0.05) * r, s % 2 ? '#5ad83a' : '#3fb52e');
            }
          }
        },
      };
    }
    case 'switch': {                        // zigzag bands round its middle
      const bandA = sp === '#ffffff' ? '#ffffff' : sp;
      return { paint(p) {
        const zig = Math.abs(((p.a * 8 / Math.PI) % 2 + 2) % 2 - 1) * 0.16;
        if (Math.abs(p.u - (-0.18 + zig)) < 0.085) return [bandA];
        if (Math.abs(p.u - (0.28 + zig)) < 0.06) return ['#ffffff'];
        if (p.u > 0.72) return [shade(c, 1.08)];
        return [c];
      } };
    }
    case 'lagoon':                          // the jungle: sky-blue with a white cap, or (gem kinds) cut like a gem
    case 'gem': {                           // the snow: cut like a gem, facets of deep red
      if (style === 'gem' || kind.gem) {
        const facets = dots(16, 1, 1).map((d, i) => ({ ...d, k: 0.72 + ((i * 37) % 11) / 22 }));
        return {
          paint(p) {
            let a = Infinity, b = Infinity, best = null;
            for (const f of facets) {
              const d = (p.x - f.x) ** 2 + (p.y - f.y) ** 2 + (p.z - f.z) ** 2;
              if (d < a) { b = a; a = d; best = f; } else if (d < b) b = d;
            }
            if (Math.sqrt(b) - Math.sqrt(a) < 0.16) return [sp];          // the edges between facets
            return [shade(c, best.k * (p.u > 0.5 ? 1.12 : 1))];
          },
          extra: twigNest,
        };
      }
      const light = mix(c, '#ffffff', 0.35), ph = rand() * 6;
      return {
        paint(p) {
          if (p.u > 0.5 + Math.sin(p.a * 5) * 0.06 + Math.sin(p.a * 11) * 0.03) return [p.u > 0.75 ? '#ffffff' : '#f0f6fc'];
          const v = Math.sin(p.a * 4 + p.u * 6 + ph) + Math.sin(p.a * 7 - p.u * 9) * 0.6;
          if (v > 1.1) return [light];
          if (v < -1.2) return [shade(c, 0.82)];
          return [c];
        },
        extra: twigNest,
      };
    }
    case 'magma': {                         // the lava: dark rock, veins of glowing lava, embers
      const embers = dots(10, 0.14, 0.24);
      return {
        paint(p) {
          const v = Math.abs(Math.sin(p.a * 3 + p.u * 5 + Math.sin(p.u * 9 + p.a * 2) * 1.2));
          if (v < 0.09) return [v < 0.04 ? '#ffe27a' : c, true];
          if (inDot(p, embers)) return [c, true];
          return [(Math.floor(p.x * 2.5) + Math.floor(p.y * 2.5) + Math.floor(p.z * 2.5)) % 3 ? sp : shade(sp, 1.3)];
        },
        extra: twigNest,
      };
    }
    case 'aqua': {                          // the desert: blue, swirled like water, pale ripples
      const ph = rand() * 6, deep = shade(c, 0.72);
      return {
        paint(p) {
          const v = Math.sin(p.a * 3 + p.u * 8 + ph + Math.sin(p.u * 5 + p.a) * 1.4);
          if (Math.abs(v) < 0.13) return [sp];
          if (v > 0.75) return [mix(c, '#ffffff', 0.3)];
          if (v < -0.8) return [deep];
          return [c];
        },
        extra: twigNest,
      };
    }
    case 'planet': {                        // the ocean: deep purple, a glowing ring round it, sparkles
      const stars = dots(14, 0.08, 0.14), swirl = rand() * 6;
      return {
        paint(p) {
          if (inDot(p, stars)) return ['#ffffff', true];
          const v = Math.sin(p.a * 2 + p.u * 6 + swirl);
          return [v > 0.6 ? mix(c, sp, 0.25) : v < -0.6 ? shade(c, 0.75) : c];
        },
        extra(add) {
          twigNest(add);
          const tilt = 0.35, y0 = EGG_H * 0.48;
          for (let a = 0; a < Math.PI * 2; a += 0.05) for (const r of [3.45, 3.75]) {
            add(Math.cos(a) * r, y0 + Math.sin(a) * r * Math.sin(tilt), Math.sin(a) * r * Math.cos(tilt), sp, true);
          }
        },
      };
    }
    case 'rainbow': {                       // the blossom: stripes of rainbow colours round it
      const BANDS = ['#ff4aa8', '#ff8a3a', '#ffd23a', '#5ae84a', '#3ac8ff', '#8a5aff'], off = Math.floor(rand() * 6);
      return {
        paint(p) {
          const w = p.u + Math.sin(p.a * 3) * 0.05;
          const i = Math.floor((w + 1) * 3.2);
          const col = BANDS[(i + off) % BANDS.length];
          return [p.u > 0.85 ? mix(col, '#ffffff', 0.3) : col];
        },
        extra: twigNest,
      };
    }
    case 'flame': {                         // the swamp: gold, glowing, licked by flames
      const sparks = dots(10, 0.1, 0.18);
      return {
        paint(p) {
          if (inDot(p, sparks)) return ['#ffffff', true];
          const v = Math.sin(p.a * 6 + p.u * 4) + Math.sin(p.a * 3 - p.u * 7) * 0.6;
          if (p.u < -0.2 && v > 0.9 - (p.u + 1) * 0.6) return [sp, true];      // flames rising up its foot
          if (v > 1.2) return [mix(c, '#ffffff', 0.4), true];
          return [p.u > 0.6 ? shade(c, 1.1) : c, p.u > 0.2];
        },
        extra(add) {
          twigNest(add);
          // tongues of flame round it, rising from the nest
          for (let t = 0; t < 14; t++) {
            const a = (t / 14) * Math.PI * 2, h = 4 + (t * 7) % 5;
            for (let k = 0; k < h; k++) {
              const r = eggRadius(0.6 + k * 0.3) + 0.35 - k * 0.04;
              add(Math.cos(a + k * 0.06) * r, 0.6 + k * 0.3, Math.sin(a + k * 0.06) * r, k > h - 2 ? '#fff2a0' : k % 2 ? '#ffb21a' : '#ff7a1a', true);
            }
          }
        },
      };
    }
    case 'glitch': {                        // the glitched dimension: glowing pink, broken into glitches
      const rows = Array.from({ length: 5 }, () => ({ u: rand() * 1.6 - 0.8, w: 0.04 + rand() * 0.05, a0: rand() * 6, len: 1 + rand() * 2 }));
      return {
        paint(p) {
          for (const r of rows) if (Math.abs(p.u - r.u) < r.w && ((p.a - r.a0) % 6.283 + 6.283) % 6.283 < r.len) return [sp, true];
          const px = (Math.floor(p.a * 3) * 7 + Math.floor(p.u * 6) * 13) % 9;
          if (px === 0) return [shade(c, 0.55)];
          if (px === 1) return ['#ffffff', true];
          return [p.u > 0.5 ? mix(c, '#ffffff', 0.25) : c, true];
        },
        extra: twigNest,
      };
    }
    case 'glass': {                         // dark tech egg, glowing circuit traces in the kind's colour
      const nodes = dots(7, 0.2, 0.28);
      return { paint(p) {
        for (const ring of [-0.45, 0.05, 0.5]) if (Math.abs(p.u - ring) < 0.05 && Math.sin(p.a * 3 + ring * 7) > -0.35) return [c, true];
        if (Math.abs(Math.sin(p.a * 3 + 0.6)) < 0.07 && p.u > -0.45 && p.u < 0.5) return [c, true];
        if (inDot(p, nodes)) return ['#ffffff', true];
        return [p.u > 0.78 ? '#252c44' : '#161b2c'];
      } };
    }
    case 'ice': {                           // pale frosty blue, a cap of snow, frost speckles
      const frost = dots(12, 0.18, 0.32);
      return { paint(p) {
        if (p.u > 0.55 + Math.sin(p.a * 5) * 0.07) return [p.u > 0.8 ? '#ffffff' : '#f2f8ff'];
        if (inDot(p, frost)) return ['#ffffff'];
        return [p.u < -0.6 ? shade(c, 0.85) : c];
      } };
    }
    case 'lava': {                          // black rock with glowing cracks
      return { paint(p) {
        const crack = Math.abs(Math.sin(p.a * 4 + p.u * 6 + Math.sin(p.u * 11 + p.a * 2) * 1.1));
        if (crack < 0.13) return [crack < 0.06 ? '#ffd23a' : c, true];
        return [(Math.floor(p.x * 3) + Math.floor(p.y * 3) + Math.floor(p.z * 3)) % 3 ? '#2e2624' : '#3a302c'];
      } };
    }
    case 'vault': {                         // brushed steel with a coloured band and rivets
      return { paint(p) {
        if (Math.abs(p.u + 0.05) < 0.13) {
          if (Math.abs(p.u + 0.05) < 0.05 && Math.abs(Math.sin(p.a * 8)) > 0.92) return ['#f2f4f8'];
          return [c];
        }
        if (Math.abs(p.u - 0.4) < 0.04) return ['#5a6068'];
        return [p.y % 0.6 < 0.3 ? '#a8b0b8' : '#9aa3ad'];
      } };
    }
    case 'cage': {                          // sandy shell with waves in the kind's colour
      return { paint(p) {
        for (const b of [-0.35, 0.1, 0.5]) if (Math.abs(p.u - b - Math.sin(p.a * 4 + b * 3) * 0.08) < 0.06) return [b === 0.1 ? '#ffffff' : c];
        return [p.u < -0.6 ? '#f2e2bc' : '#fff3dc'];
      } };
    }
    case 'cart': {                          // dark crystal studded with glowing gems
      const gems = dots(14, 0.2, 0.36), sparks = dots(8, 0.15, 0.2);
      return { paint(p) {
        if (inDot(p, gems)) return [c, true];
        if (inDot(p, sparks)) return ['#ffffff', true];
        return [Math.abs(Math.sin(p.a * 5 + p.u * 3)) < 0.5 ? '#3a2a5a' : '#2c1f48'];
      } };
    }
    case 'hay': {                           // golden, speckled brown, in a nest of straw
      const specks = dots(16, 0.12, 0.22);
      return {
        paint(p) {
          if (inDot(p, specks)) return ['#8a5a28'];
          return [p.u > 0.6 ? shade(c, 1.12) : c];
        },
        extra(add) {
          for (let a = 0; a < Math.PI * 2; a += 0.11) for (const [y, dr] of [[0.15, 0.55], [0.45, 0.45], [0.75, 0.3]].map(([y, dr]) => [y * EGG_S, dr * EGG_S])) {
            const r = eggRadius(y + 0.15 * EGG_S) + dr + Math.sin(a * 7) * 0.1 * EGG_S;
            add(Math.cos(a) * r, y, Math.sin(a) * r, (Math.floor(a * 9) + y * 10) % 2 ? '#e8c860' : '#c8963a');
          }
        },
      };
    }
    default: {                              // stage 1: a speckled egg
      const big = dots(9, 0.32, 0.55), small = dots(14, 0.14, 0.2);
      return { paint(p) {
        if (inDot(p, big) || inDot(p, small)) return [sp];
        return [p.u > 0.7 ? shade(c, 1.06) : c];
      } };
    }
  }
}

let eggSolidMat = null;
// Build the egg: a grid of little cubes inside its shape, coloured by the pattern; only the faces that
// look out (no cube beside them) are made. Glowing cubes go in a second, unlit mesh.
function buildEgg(style, kind) {
  const pat = eggPattern(style, kind);
  const C = EGG_CELL, half = Math.ceil((EGG_R * 1.12) / C) + 3, ny = Math.ceil(EGG_H / C) + 1;
  const n = half * 2, key = (i, j, k) => (j * n + k) * n + i;
  const cells = new Map(); // key -> { col: THREE.Color, glow }
  const jitter = eggRand(`j:${style}:${kind.id}`);
  const put = (i, j, k, hex, glow = false) => {
    if (i < 0 || k < 0 || i >= n || k >= n || j < 0 || j >= ny) return;
    const col = new THREE.Color(hex);
    if (!glow) col.multiplyScalar(0.93 + jitter() * 0.12);     // each little cube a touch different
    cells.set(key(i, j, k), { i, j, k, col, glow });
  };
  for (let j = 0; j < ny; j++) {
    const y = (j + 0.5) * C, r = eggRadius(y);
    if (r <= 0) continue;
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) {
      const x = (i - half + 0.5) * C, z = (k - half + 0.5) * C;
      if (x * x + z * z > r * r) continue;
      const [hex, glow] = pat.paint({ u: (y / EGG_H) * 2 - 1, a: Math.atan2(z, x), x, y, z });
      put(i, j, k, hex, glow);
    }
  }
  pat.extra?.((x, y, z, hex, glow = false) => put(Math.floor(x / C + half), Math.floor(y / C), Math.floor(z / C + half), hex, glow));

  // the faces that look out
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const out = [{ pos: [], nor: [], col: [], idx: [] }, { pos: [], nor: [], col: [], idx: [] }];
  for (const cell of cells.values()) {
    const { i, j, k, col, glow } = cell;
    const x0 = (i - half) * C, y0 = j * C, z0 = (k - half) * C;
    for (const [dx, dy, dz] of DIRS) {
      if (cells.has(key(i + dx, j + dy, k + dz))) continue;
      if (dy === -1 && j === 0) continue;                    // the underside on the ground
      const o = out[glow ? 1 : 0], base = o.pos.length / 3;
      // the four corners of this face
      const corners = [];
      for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        let cx, cy, cz;
        if (dx) { cx = dx > 0 ? 1 : 0; cy = s; cz = t; }
        else if (dy) { cx = s; cy = dy > 0 ? 1 : 0; cz = t; }
        else { cx = s; cy = t; cz = dz > 0 ? 1 : 0; }
        corners.push([x0 + cx * C, y0 + cy * C, z0 + cz * C]);
      }
      // light the top faces a little more and the undersides less, like the rest of the blocky world
      const lit = glow ? 1 : dy > 0 ? 1.08 : dy < 0 ? 0.8 : 1;
      for (const v of corners) { o.pos.push(...v); o.nor.push(dx, dy, dz); o.col.push(col.r * lit, col.g * lit, col.b * lit); }
      // wind the two triangles to face outwards
      const flip = (dx + dy + dz) > 0 ? (dy ? true : false) : (dy ? false : true);
      if (flip) o.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      else o.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const geo = (o) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3));
    g.setIndex(o.idx);
    g.computeBoundingSphere();
    return g;
  };
  const group = new THREE.Group();
  eggSolidMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.05 });
  const solid = new THREE.Mesh(geo(out[0]), eggSolidMat);
  solid.castShadow = true; solid.receiveShadow = true;
  group.add(solid);
  if (out[1].pos.length) group.add(new THREE.Mesh(geo(out[1]), glowMaterial()));
  group.userData.egg = true; // (no glitching cubes rising round it: the eggs stand clean)
  return group;
}

// The mesh of one egg (what was a box), by the stage's look and the kind.
export function buildLootBox(style, kind) {
  return buildEgg(style, kind);
}

// ------------------------------------------------------------------ stumps and rocks

function addStump(vox, x, z, s, rand) {
  const bark = ['#6b4423', '#5e3b1e', '#74492a'];
  const h = (1.6 + rand() * 1.4) * s;
  // a rough round trunk of a few overlapping boxes, cut flat on top
  for (let k = 0; k < 3; k++) vox.box(x, 0, z, (3.2 - k * 0.3) * s, h, (2.4 + k * 0.4) * s, bark[k], { ry: k * 0.5 });
  vox.box(x, h, z, 2.6 * s, 0.18, 2.6 * s, '#d8a868', { ry: 0.25 });   // the cut face, with its rings
  vox.box(x, h + 0.02, z, 1.7 * s, 0.18, 1.7 * s, '#c08a50', { ry: 0.25 });
  vox.box(x, h + 0.04, z, 0.8 * s, 0.18, 0.8 * s, '#e6bc80', { ry: 0.25 });
  for (let k = 0; k < 4; k++) {                                         // roots
    const a = k * Math.PI / 2 + rand() * 0.6;
    vox.box(x + Math.cos(a) * 1.7 * s, 0, z + Math.sin(a) * 1.7 * s, 1.6 * s, 0.7 * s, 0.8 * s, bark[k % 3], { ry: -a });
  }
  if (rand() < 0.5) vox.box(x + 0.6 * s, h + 0.1, z - 0.4 * s, 0.6 * s, 0.25, 0.4 * s, '#4fd23a'); // a little moss
}

function addBoulder(vox, x, z, s, rand) {
  const greys = ['#9aa3ad', '#8a929c', '#a8b0b8', '#7e868f'];
  vox.box(x, 0, z, 4.2 * s, 2.6 * s, 3.4 * s, greys[0], { ry: rand() });
  vox.box(x + 0.8 * s, 0.6 * s, z - 0.4 * s, 3 * s, 2.8 * s, 2.6 * s, greys[1], { ry: rand() });
  vox.box(x - 1.2 * s, 0, z + 0.8 * s, 2.2 * s, 1.6 * s, 2 * s, greys[2], { ry: rand() });
  vox.box(x + 0.3 * s, 2.6 * s, z, 2 * s, 0.9 * s, 1.8 * s, greys[3], { ry: rand() });
}

// ------------------------------------------------------------------ the stages' own things
// Everything here is drawn big: the trees stand well over half as high as the walls.

// Stage 1: big round oaks, a thick brown trunk under layer on layer of dark and bright leaf blocks
function addOak(vox, x, z, s, rand) {
  const LEAF = ['#2f9e2a', '#3bb52e', '#46c236', '#2a8a26'];
  const th = 20 * s;
  vox.box(x, 0, z, 3.6 * s, th, 3.6 * s, '#6b4423');
  vox.box(x, 0, z, 5.6 * s, 1.6 * s, 5.6 * s, '#5e3b1e');                 // the roots' foot
  for (const [dx, dz, ry] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) vox.box(x + dx * 3 * s, 0, z + dz * 3 * s, (dx ? 3.4 : 1.4) * s, 1.0 * s, (dz ? 3.4 : 1.4) * s, '#5e3b1e', { ry });
  vox.box(x + 2.4 * s, th * 0.6, z, 4.4 * s, 1.2 * s, 1.2 * s, '#6b4423', { rz: 0.5 });   // a branch
  const y = th - 2 * s;
  vox.box(x, y, z, 22 * s, 9 * s, 20 * s, LEAF[0]);
  vox.box(x + 1 * s, y + 9 * s, z - 0.5 * s, 16 * s, 6 * s, 15 * s, LEAF[1]);
  vox.box(x - 0.5 * s, y + 15 * s, z + 0.5 * s, 9 * s, 4 * s, 9 * s, LEAF[2]);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + rand();
    vox.box(x + Math.cos(a) * 10 * s, y + (1 + rand() * 6) * s, z + Math.sin(a) * 10 * s, (6 + rand() * 3) * s, (5 + rand() * 3) * s, (6 + rand() * 3) * s, LEAF[k % LEAF.length]);
  }
}

// Stage 2: tall white birches, a slim white trunk with black marks and a column of lime-green leaves
function addBirch(vox, x, z, s, rand) {
  const LEAF = ['#8ee04a', '#7fd63e', '#a6ec5a', '#6cc834'];
  const th = 30 * s;
  vox.box(x, 0, z, 2.6 * s, th, 2.6 * s, '#f2f2ee');
  for (let k = 0; k < 9; k++) {                                            // the black marks on the bark
    const y = (2 + k * 3.1 + rand() * 1.2) * s, side = k % 4;
    const [dx, dz] = [[1, 0], [-1, 0], [0, 1], [0, -1]][side];
    vox.box(x + dx * 1.32 * s, y, z + dz * 1.32 * s, (dz ? 1.2 : 0.1) * s, 0.5 * s, (dx ? 1.2 : 0.1) * s, '#2a2a2a');
  }
  const y = th * 0.55;
  vox.box(x, y, z, 11 * s, 9 * s, 11 * s, LEAF[0]);
  vox.box(x, y + 9 * s, z, 9 * s, 8 * s, 9 * s, LEAF[1]);
  vox.box(x, y + 17 * s, z, 6 * s, 6 * s, 6 * s, LEAF[2]);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + rand();
    vox.box(x + Math.cos(a) * 5.5 * s, y + (3 + rand() * 8) * s, z + Math.sin(a) * 5.5 * s, 4 * s, (5 + rand() * 3) * s, 4 * s, LEAF[3]);
  }
}

// a birch cut down: a white stump with its pale cut face
function addBirchStump(vox, x, z, s, rand) {
  const h = (2.5 + rand() * 2) * s;
  vox.box(x, 0, z, 3 * s, h, 3 * s, '#f2f2ee');
  vox.box(x + 1.52 * s, h * 0.4, z, 0.1, 0.5 * s, 1.2 * s, '#2a2a2a');
  vox.box(x, h, z, 2.6 * s, 0.25 * s, 2.6 * s, '#f0dcb0');
  vox.box(x, h + 0.05, z, 1.3 * s, 0.25 * s, 1.3 * s, '#d8b880');
}

// Stage 3, the garden: a tomato plant as tall as a tree, hung with big red tomatoes
function addTomatoTree(vox, x, z, s, rand) {
  vox.box(x, 0, z, 1.4 * s, 9 * s, 1.4 * s, '#3f8a2a');
  for (const [dx, dy, dz, w, h] of [[0, 8, 0, 9, 4.5], [2.6, 5.4, 1, 5, 3.4], [-2.8, 6, -0.8, 5, 3.4], [0.6, 11.6, 0.3, 6, 3]]) {
    vox.box(x + dx * s, dy * s, z + dz * s, w * s, h * s, w * 0.9 * s, rand() < 0.5 ? '#3fae36' : '#46bd3a');
  }
  for (let k = 0; k < 10; k++) {
    const a = rand() * Math.PI * 2, r = (3 + rand() * 2) * s, y = (5 + rand() * 6) * s;
    const tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r;
    vox.box(tx, y + 1.6 * s, tz, 0.2 * s, 0.9 * s, 0.2 * s, '#2f7a22');
    vox.box(tx, y, tz, 1.8 * s, 1.6 * s, 1.8 * s, rand() < 0.2 ? '#ff8a1f' : '#e8262a');
    vox.box(tx, y + 1.5 * s, tz, 1.0 * s, 0.2 * s, 1.0 * s, '#3fae36');
  }
}
// vegetables growing in rows: carrots, cabbages and pumpkins; and the stalks of ones already picked
function addVegetable(vox, x, z, s, rand) {
  const k = Math.floor(rand() * 4);
  if (k === 0) { // a carrot, its top out of the ground under a tuft of leaves
    vox.box(x, 0, z, 1.0 * s, 0.9 * s, 1.0 * s, '#ff8a1f');
    for (let i = 0; i < 3; i++) vox.box(x + (i - 1) * 0.3 * s, 0.9 * s, z, 0.22 * s, (1.6 + rand() * 0.6) * s, 0.22 * s, '#3fbf3a', { rz: (i - 1) * 0.35 });
  } else if (k === 1) { // a cabbage
    vox.box(x, 0, z, 2.6 * s, 1.6 * s, 2.6 * s, '#7fd65a');
    vox.box(x, 0.4 * s, z, 3.2 * s, 0.8 * s, 3.2 * s, '#5fbf3a', { ry: 0.6 });
    vox.box(x, 1.5 * s, z, 1.6 * s, 0.6 * s, 1.6 * s, '#a6ec7a');
  } else if (k === 2) { // a pumpkin
    vox.box(x, 0, z, 3 * s, 2.2 * s, 3 * s, '#ff8a1f');
    vox.box(x, 0.2 * s, z, 3.3 * s, 1.8 * s, 2.2 * s, '#ff9a2e');
    vox.box(x, 2.2 * s, z, 0.4 * s, 0.8 * s, 0.4 * s, '#5a8a2a');
  } else { // a picked one: the stalk cut off near the ground, pale where it was cut
    vox.box(x, 0, z, 0.8 * s, 1.0 * s, 0.8 * s, '#4f9a32');
    vox.box(x, 1.0 * s, z, 0.8 * s, 0.12 * s, 0.8 * s, '#d8f0a8');
    vox.box(x + 0.6 * s, 0, z + 0.2 * s, 1.2 * s, 0.2 * s, 0.6 * s, '#5fbf3a', { ry: 0.6 });
  }
}
// Stage 4, the desert: a cactus with arms and a pink flower, and low layered mounds of sand
function addCactus(vox, x, z, s, rand) {
  const G = ['#3fae36', '#37a02f', '#46bd3a'];
  const h = (7 + rand() * 4) * s;
  vox.box(x, 0, z, 1.8 * s, h, 1.8 * s, G[0]);
  for (const side of [-1, 1]) {
    if (rand() < 0.25) continue;
    const y = h * (0.35 + rand() * 0.25), up = (2 + rand() * 2.5) * s;
    vox.box(x + side * 1.5 * s, y, z, 1.4 * s, 1.1 * s, 1.2 * s, G[1]);
    vox.box(x + side * 2.2 * s, y, z, 1.1 * s, up, 1.1 * s, G[2]);
  }
  vox.box(x, h, z, 0.8 * s, 0.6 * s, 0.8 * s, '#ff5aa8');
}
function addSandMound(vox, x, z, s, rand) {
  const C = ['#e2c88e', '#ead6a2', '#f2e2b6'];
  for (let l = 0; l < 3; l++) {
    const w = (12 - l * 3.4) * s, d = (9 - l * 2.6) * s;
    vox.box(x + (rand() - 0.5) * s, l * 1.1 * s, z + (rand() - 0.5) * s, w, 1.1 * s, d, C[l], { ry: rand() * 0.3 });
  }
}
// Stage 5, the swamp: a mangrove standing up on its arching roots, a dead tree, a fallen log, a pool
function addMangrove(vox, x, z, s, rand) {
  const BARK = ['#4a3220', '#3e2a1a', '#55392a'];
  const lift = 4 * s;
  for (let k = 0; k < 6; k++) { // the roots arching down from the trunk to the ground
    const a = (k / 6) * Math.PI * 2 + rand() * 0.4;
    const r = 3 * s;
    vox.box(x + Math.cos(a) * r * 0.55, 0, z + Math.sin(a) * r * 0.55, 0.55 * s, lift + 0.6 * s, 0.55 * s, BARK[k % 3], { rx: Math.sin(a) * 0.55, rz: -Math.cos(a) * 0.55 });
  }
  vox.box(x, lift, z, 1.3 * s, 8 * s, 1.3 * s, BARK[0]);
  vox.box(x, lift + 6 * s, z, 10 * s, 4 * s, 9 * s, '#3f8f32');
  vox.box(x + 1 * s, lift + 9.6 * s, z - 0.5 * s, 6.5 * s, 2.4 * s, 6 * s, '#4aa03a');
  vox.box(x - 4 * s, lift + 6.6 * s, z + 1 * s, 3 * s, 2.6 * s, 4 * s, '#367f2c');
}
function addDeadTree(vox, x, z, s, rand) {
  const B = '#3a2a20';
  vox.box(x, 0, z, 1.1 * s, 9 * s, 1.1 * s, B);
  for (let k = 0; k < 4; k++) {
    const a = rand() * Math.PI * 2, y = (4 + k * 1.4) * s;
    vox.box(x + Math.cos(a) * 1.4 * s, y, z + Math.sin(a) * 1.4 * s, 0.45 * s, 3.6 * s, 0.45 * s, B, { rx: Math.sin(a) * 0.8, rz: -Math.cos(a) * 0.8 });
  }
}
function addLog(vox, x, z, s, rand) {
  const ry = rand() * Math.PI;
  vox.box(x, 0, z, 7 * s, 1.7 * s, 1.7 * s, '#6b4423', { ry });
  vox.box(x, 0.1 * s, z, 7.2 * s, 1.5 * s, 1.5 * s, '#5e3b1e', { ry });
  for (const e of [-1, 1]) vox.box(x + Math.cos(ry) * e * 3.62 * s, 0.25 * s, z - Math.sin(ry) * e * 3.62 * s, 0.1, 1.2 * s, 1.2 * s, '#d8a868', { ry });
}
function addPool(vox, x, z, s, rand) {
  vox.box(x, 0.02, z, 14 * s, 0.1, 10 * s, '#2a4a2a', { ry: rand() });
  vox.box(x, 0.06, z, 11 * s, 0.1, 8 * s, '#335a3a', { ry: rand() });
  for (let k = 0; k < 4; k++) vox.box(x + (rand() - 0.5) * 8 * s, 0.14, z + (rand() - 0.5) * 6 * s, 1.6 * s, 0.08, 1.6 * s, '#5fbf3a', { ry: rand() });
  for (let k = 0; k < 6; k++) vox.box(x + (rand() - 0.5) * 13 * s, 0, z + (rand() - 0.5) * 9 * s, 0.25 * s, (2 + rand() * 2) * s, 0.25 * s, '#6a8a3a'); // reeds
}

// Stage 6, the snowfield: a tall pine in tiers of green, each tier edged with a band of snow
function addSnowPine(vox, x, z, s, rand) {
  vox.box(x, 0, z, 2.2 * s, 5 * s, 2.2 * s, '#6b4423');
  const tiers = 5;
  for (let k = 0; k < tiers; k++) {
    const w = (16 - k * 2.8) * s, y = (3.5 + k * 4.4) * s;
    vox.box(x, y, z, w, 4.6 * s, w, k % 2 ? '#2fa86a' : '#2a9a60', { ry: k * 0.12 });
    vox.box(x, y, z, w + 0.6 * s, 0.9 * s, w + 0.6 * s, '#ffffff', { ry: k * 0.12 });   // the snow band round its foot
  }
  vox.box(x, (3.5 + tiers * 4.4) * s, z, 2.4 * s, 2.4 * s, 2.4 * s, '#ffffff');
}
function addSnowman(vox, x, z, s, rand) {
  vox.box(x, 0, z, 5 * s, 4.4 * s, 5 * s, '#ffffff');
  vox.box(x, 4.2 * s, z, 3.8 * s, 3.4 * s, 3.8 * s, '#f4f8fc');
  vox.box(x, 7.4 * s, z, 2.8 * s, 2.8 * s, 2.8 * s, '#ffffff');
  vox.box(x, 7.2 * s, z, 3.2 * s, 0.6 * s, 3.2 * s, '#e8282e');                       // the scarf
  vox.box(x, 10.1 * s, z, 3 * s, 0.3 * s, 3 * s, '#16131f');                         // the top hat
  vox.box(x, 10.4 * s, z, 2 * s, 2 * s, 2 * s, '#16131f');
  vox.box(x, 8.6 * s, z + 1.5 * s, 0.5 * s, 0.5 * s, 1.2 * s, '#ff8a1f');             // the carrot nose
  for (const e of [-0.6, 0.6]) vox.box(x + e * s, 9.2 * s, z + 1.42 * s, 0.4 * s, 0.4 * s, 0.1, '#16131f');
  for (let k = 0; k < 3; k++) vox.box(x, (4.8 + k * 0.9) * s, z + 1.92 * s, 0.4 * s, 0.4 * s, 0.1, '#16131f');
}
function addIceBlock(vox, x, z, s, rand) {
  const C = ['#a8dcff', '#bfe6ff', '#8fd0ff'];
  vox.box(x, 0, z, 6 * s, 7 * s, 5 * s, C[0], { ry: rand() });
  vox.box(x + 2.5 * s, 0, z + 1.5 * s, 4 * s, 4.5 * s, 4 * s, C[1], { ry: rand() });
  vox.box(x - 2 * s, 0, z - 1 * s, 3 * s, 9 * s, 3 * s, C[2], { ry: rand() });
}
function addSnowMound(vox, x, z, s, rand) {
  vox.box(x, 0, z, 10 * s, 1.4 * s, 7 * s, '#f4f8fc', { ry: rand() });
  vox.box(x + 0.5 * s, 1.2 * s, z, 6 * s, 1.2 * s, 4.4 * s, '#ffffff', { ry: rand() });
}
// Stage 7, the badlands: a tall black spire of rock with a glowing yellow seam up one face
function addSpire(vox, glow, x, z, s, rand) {
  const C = ['#1e1a22', '#26222c', '#2e2a34'];
  for (let k = 0; k < 7; k++) {
    const w = (9 - k * 1.2) * s, h = 5 * s;
    vox.box(x + (rand() - 0.5) * s, k * h, z, w, h + 0.05, w * 0.8, C[k % 3], { ry: 0.3 + k * 0.05 });
  }
  const side = rand() < 0.5 ? 1 : -1;
  glow.box(x + side * 2.5 * s, 6 * s, z + 2.6 * s, 0.7 * s, 16 * s, 0.4, '#ffe14a', { rz: side * 0.15, ry: 0.3 });
}
// a burnt black tree with branches, its bark split by glowing red embers
function addBurntTree(vox, glow, x, z, s, rand) {
  const B = '#16121a';
  vox.box(x, 0, z, 1.8 * s, 20 * s, 1.8 * s, B);
  for (let k = 0; k < 5; k++) {
    const a = rand() * Math.PI * 2, y = (9 + k * 2.2) * s;
    vox.box(x + Math.cos(a) * 2 * s, y, z + Math.sin(a) * 2 * s, 0.7 * s, 6 * s, 0.7 * s, B, { rx: Math.sin(a) * 0.9, rz: -Math.cos(a) * 0.9 });
  }
  for (let k = 0; k < 4; k++) glow.box(x + 0.92 * s, (3 + k * 1.3 + rand()) * s, z + (rand() - 0.5) * s, 0.15, 0.8 * s, 0.8 * s, k % 2 ? '#ff3a1a' : '#ff8a1a');
}
function addDarkRock(vox, x, z, s, rand) {
  const G = ['#3a3538', '#2e2a2c', '#46403f'];
  vox.box(x, 0, z, 7 * s, 3.4 * s, 5 * s, G[0], { ry: rand() });
  vox.box(x + 1.2 * s, 2.6 * s, z, 4 * s, 2.6 * s, 3.6 * s, G[1], { ry: rand(), rz: 0.2 });
  vox.box(x - 2 * s, 0, z + 1 * s, 3 * s, 2 * s, 3 * s, G[2], { ry: rand() });
}
function addLavaCrack(glow, x, z, s, rand) {
  let px = x, pz = z, a = rand() * Math.PI;
  for (let k = 0; k < 5; k++) {
    const len = (3 + rand() * 3) * s;
    glow.box(px, 0.04, pz, len, 0.06, 0.5 * s, k % 2 ? '#ff4a1a' : '#ff8a1a', { ry: a });
    px += Math.cos(a) * len * 0.5; pz -= Math.sin(a) * len * 0.5;
    a += (rand() - 0.5) * 1.4;
  }
}
// Stage 8, the jungle: a palm tree, its trunk leaning in bent segments, a crown of long drooping fronds
function addPalm(vox, x, z, s, rand) {
  const lean = (rand() - 0.5) * 0.5, dir = rand() * Math.PI * 2;
  let px = x, pz = z, y = 0;
  for (let k = 0; k < 8; k++) {
    vox.box(px, y, pz, 1.8 * s, 2.6 * s, 1.8 * s, k % 2 ? '#8a6238' : '#7a5430');
    y += 2.4 * s;
    px += Math.cos(dir) * lean * k * 0.3 * s; pz += Math.sin(dir) * lean * k * 0.3 * s;
  }
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    vox.box(px + Math.cos(a) * 4 * s, y - 0.6 * s, pz + Math.sin(a) * 4 * s, 9 * s, 0.5 * s, 2.2 * s, k % 2 ? '#2fbf3a' : '#3ad044', { ry: -a, rz: -0.35 });
  }
  for (let k = 0; k < 3; k++) vox.box(px + (k - 1) * 0.9 * s, y - 1.6 * s, pz + 0.4 * s, 1 * s, 1 * s, 1 * s, '#6a4a22'); // coconuts
}
function addFern(vox, x, z, s, rand) {
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + rand();
    vox.box(x + Math.cos(a) * 2 * s, 0, z + Math.sin(a) * 2 * s, 4.5 * s, 0.4 * s, 1.2 * s, k % 2 ? '#2fae2a' : '#3ac034', { ry: -a, rz: 0.4 });
  }
}
function addPond(vox, x, z, s, rand) {
  vox.box(x, 0.02, z, 16 * s, 0.1, 11 * s, '#4ad8f8', { ry: rand() });
  vox.box(x, 0.05, z, 12 * s, 0.1, 8 * s, '#2fc0f0', { ry: rand() });
  for (let k = 0; k < 3; k++) vox.box(x + (rand() - 0.5) * 9 * s, 0.1, z + (rand() - 0.5) * 6 * s, 1.8 * s, 0.08, 1.8 * s, '#5fd84a', { ry: rand() });
}

// Stage 9, the beach: a coconut palm leaning out over the sand, a little lagoon, driftwood
function addLagoon(vox, x, z, s, rand) {
  vox.box(x, 0.02, z, 22 * s, 0.1, 14 * s, '#bfeef8', { ry: rand() });
  vox.box(x, 0.05, z, 18 * s, 0.1, 11 * s, '#7ad8f2', { ry: rand() });
}
// Stage 10, the cave: spikes of dark purple rock and glowing pink crystals
function addPurpleSpike(vox, x, z, s, rand) {
  const C = ['#3a2c6a', '#33265e', '#2c2052'];
  for (let k = 0; k < 6; k++) vox.box(x, k * 4 * s, z, (6 - k) * 1.4 * s, 4 * s, (6 - k) * 1.4 * s, C[k % 3], { ry: 0.4 + k * 0.1 });
}
function addCrystal(glow, vox, x, z, s, rand) {
  vox.box(x, 0, z, 4 * s, 1 * s, 4 * s, '#2c2052');
  for (let k = 0; k < 4; k++) {
    const h = (5 + rand() * 7) * s;
    glow.box(x + (rand() - 0.5) * 3 * s, 0.6 * s, z + (rand() - 0.5) * 3 * s, 1.6 * s, h, 1.6 * s, k % 3 ? '#ff5ae8' : '#ffb0f4', { rx: (rand() - 0.5) * 0.6, rz: (rand() - 0.5) * 0.6 });
  }
}
function addCavePool(vox, x, z, s, rand) {
  vox.box(x, 0.02, z, 18 * s, 0.1, 12 * s, '#5a48a8', { ry: rand() });
}
// Stage 11, autumn: a round-topped tree in gold and orange leaves, rust-red patches on the ground
function addAutumnTree(vox, x, z, s, rand) {
  const L = ['#f2b81a', '#ff9a1a', '#e8c82a', '#ff7a2a'];
  vox.box(x, 0, z, 1.8 * s, 12 * s, 1.8 * s, '#5e3b1e');
  vox.box(x + 1.6 * s, 7 * s, z, 3.4 * s, 0.9 * s, 0.9 * s, '#5e3b1e', { rz: 0.5 });
  vox.box(x, 11 * s, z, 14 * s, 6 * s, 13 * s, L[0], { ry: rand() });
  vox.box(x + 1 * s, 16 * s, z, 9 * s, 4 * s, 9 * s, L[1], { ry: rand() });
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + rand();
    vox.box(x + Math.cos(a) * 6 * s, (11 + rand() * 3) * s, z + Math.sin(a) * 6 * s, 5 * s, 4 * s, 5 * s, L[k % 4]);
  }
}
function addRustPatch(vox, x, z, s, rand) {
  vox.box(x, 0.02, z, 16 * s, 0.1, 9 * s, '#d8782a', { ry: rand() });
  vox.box(x + 3 * s, 0.03, z + 1 * s, 9 * s, 0.1, 6 * s, '#c86a24', { ry: rand() });
}
function addHayBale(vox, x, z, s, rand) {
  vox.box(x, 0, z, 5 * s, 3 * s, 3.4 * s, '#e8c860', { ry: rand() });
  vox.box(x, 0, z, 5.1 * s, 3.05 * s, 0.3 * s, '#b8903a', { ry: rand() });
}

// ---- the first three stages (forest, rocky, sandy): everything built of big blocks with studs

// light-grey blocks with a stud grid on top (little square bumps), as building blocks
function studBlock(vox, x, y, z, w, h, d, color, ry = 0) {
  vox.box(x, y, z, w, h, d, color, { ry });
  const nx = Math.max(1, Math.round(w / 2.4)), nz = Math.max(1, Math.round(d / 2.4));
  const c = Math.cos(ry), s = Math.sin(ry), st = shade(color, 1.06);
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const lx = (i + 0.5) * (w / nx) - w / 2, lz = (k + 0.5) * (d / nz) - d / 2;
    vox.box(x + lx * c + lz * s, y + h, z - lx * s + lz * c, 0.9, 0.35, 0.9, st, { ry });
  }
}

// ---- the big blocky trees
//
// A tree's crown is a set of leaf cells on one grid (cell size C), filled from a few round blobs
// (ellipsoids with ragged edges) and drawn as one cube per cell, only the cells on its outside. One
// grid means no two cubes ever overlap, so no faces share a plane and nothing flickers. Each cube is
// shaded by its height in the crown: deep green underneath, bright on top, so the crown reads round.

const lum = (hex) => { _lc.set(hex); return _lc.r * 0.3 + _lc.g * 0.59 + _lc.b * 0.11; };
const _lc = new THREE.Color();
const byLight = (pal) => [...pal].sort((a, b) => lum(a) - lum(b));

function crown() {
  const cells = new Map(), key = (i, j, k) => `${i},${j},${k}`;
  return {
    cells,
    has: (i, j, k) => cells.has(key(i, j, k)),
    // fill an ellipsoid: centre (ci, cj, ck) and radii in cells; rough: how ragged its edge is
    blob(ci, cj, ck, ri, rj, rk, rand, rough = 0.22) {
      for (let i = Math.floor(ci - ri) - 1; i <= Math.ceil(ci + ri) + 1; i++)
        for (let j = Math.floor(cj - rj) - 1; j <= Math.ceil(cj + rj) + 1; j++)
          for (let k = Math.floor(ck - rk) - 1; k <= Math.ceil(ck + rk) + 1; k++) {
            const d = ((i - ci) / ri) ** 2 + ((j - cj) / rj) ** 2 + ((k - ck) / rk) ** 2;
            if (d <= 1 + (rand() - 0.5) * rough * 2) cells.set(key(i, j, k), [i, j, k]);
          }
    },
  };
}
// Draw a crown's outside cells at (x, y0, z) (y0: the bottom of row j = 0). color(i, j, k, t, open)
// gives each cube's colour (t: 0 at the crown's bottom .. 1 at its top; open: nothing on top of it).
// Returns the outside cells, for fruit and flowers.
function drawCrown(vox, cr, x, y0, z, C, color) {
  let jmin = Infinity, jmax = -Infinity;
  for (const [, j] of cr.cells.values()) { jmin = Math.min(jmin, j); jmax = Math.max(jmax, j); }
  const out = [];
  for (const [i, j, k] of cr.cells.values()) {
    const inner = cr.has(i + 1, j, k) && cr.has(i - 1, j, k) && cr.has(i, j + 1, k) && cr.has(i, j - 1, k) && cr.has(i, j, k + 1) && cr.has(i, j, k - 1);
    if (inner) continue;
    const t = jmax > jmin ? (j - jmin) / (jmax - jmin) : 1;
    vox.box(x + i * C, y0 + j * C, z + k * C, C, C, C, color(i, j, k, t, !cr.has(i, j + 1, k)));
    out.push([i, j, k]);
  }
  return out;
}
// a colour from a dark-to-light palette for height t, a little random
const shadeAt = (pal, t, rand) => pal[Math.max(0, Math.min(pal.length - 1, Math.floor(t * pal.length + (rand() - 0.5) * 1.4)))];

// A trunk of stacked bark blocks, a little thinner going up, with roots spreading at its foot.
function blockTrunk(vox, x, z, th, s, rand, BARK = ['#7a4e2a', '#6e4526', '#84552f']) {
  for (let y = 0, k = 0; y < th - 0.01; y += 3 * s, k++) {
    const w = Math.max(2.4, 3.8 - 0.16 * k) * s;
    vox.box(x, y, z, w, Math.min(3 * s, th - y), w, BARK[k % BARK.length]);
  }
  const ry = rand() * Math.PI;
  for (let r = 0; r < 4; r++) {                            // four roots, in a cross, turned a little
    const a = ry + (r * Math.PI) / 2, c = Math.cos(a), sn = Math.sin(a);
    vox.box(x + c * 2.6 * s, 0, z + sn * 2.6 * s, 2.6 * s, 1.5 * s, 1.5 * s, BARK[1], { ry: -a });
    vox.box(x + c * 4 * s, 0, z + sn * 4 * s, 1.6 * s, 0.8 * s, 1.1 * s, BARK[2], { ry: -a });
  }
}
// A branch: a little staircase of bark cubes from the trunk out to (dx, dz) cells, rising dy units.
function blockBranch(vox, x, y, z, ex, ey, ez, s, col = '#7a4e2a') {
  const n = 4;
  for (let t = 1; t <= n; t++) {
    const f = t / n;
    vox.box(x + (ex - x) * f, y + (ey - y) * f, z + (ez - z) * f, 1.7 * s, 1.7 * s, 1.7 * s, col, { ry: f * 0.4 });
  }
}

// A big round blocky tree: a bark trunk with roots, a few branches, and a full crown of leaf cubes
// (a main dome, smaller lobes round it on the branches, a little top), deep green underneath and
// bright on top. fruit: a colour for a few fruits (apples) or flowers on the crown's sides; snowy:
// every leaf cube with open sky above it is snow.
function addBlockTree(vox, x, z, s, rand, LEAF = ['#3fbf2e', '#36ad28', '#4ccf36', '#2f9a24'], { fruit = null, snowy = false } = {}) {
  const pal = byLight(LEAF.length >= 4 ? LEAF : [...LEAF, shade(LEAF[0], 1.18)]);
  const th = (15 + rand() * 6) * s, C = 3 * s;
  blockTrunk(vox, x, z, th, s, rand);
  const cr = crown();
  cr.blob(0, 2, 0, 2.8, 2.1, 2.8, rand);                    // the main dome
  const lobes = 2 + Math.floor(rand() * 2), a0 = rand() * Math.PI * 2;
  for (let n = 0; n < lobes; n++) {                         // lobes out on branches
    const a = a0 + (n / lobes) * Math.PI * 2 + (rand() - 0.5) * 0.6;
    const li = Math.cos(a) * 2.9, lk = Math.sin(a) * 2.9, lj = 0.4 + rand() * 0.8;
    cr.blob(li, lj, lk, 1.7, 1.3, 1.7, rand);
    blockBranch(vox, x, th - 4 * s, z, x + li * C * 0.8, th - C + lj * C, z + lk * C * 0.8, s);
  }
  cr.blob((rand() - 0.5) * 0.8, 3.9, (rand() - 0.5) * 0.8, 1.6, 1.2, 1.6, rand);   // the top
  const out = drawCrown(vox, cr, x, th - C, z, C, (i, j, k, t, open) =>
    (snowy && open ? (rand() < 0.5 ? '#ffffff' : '#eef3f8') : shadeAt(pal, t, rand)));
  if (fruit) {                                              // fruit on the crown's sides, poking out
    let n = 0;
    for (const [i, j, k] of out) {
      if (n >= 7 || rand() > 0.12) continue;
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([di, dk]) => !cr.has(i + di, j, k + dk));
      if (!dirs.length) continue;
      const [di, dk] = dirs[Math.floor(rand() * dirs.length)];
      const fx = x + i * C + di * (C / 2 + 0.25 * s), fz = z + k * C + dk * (C / 2 + 0.25 * s);
      vox.box(fx, th - C + j * C + C * 0.3, fz, 1.3 * s, 1.3 * s, 1.3 * s, fruit);
      vox.box(fx, th - C + j * C + C * 0.3 + 1.3 * s, fz, 0.3 * s, 0.6 * s, 0.3 * s, '#5a3a1e');  // its stalk
      n++;
    }
  }
}

// a heap of grey stud blocks, stepped like a little hill you can climb
function addBlockPile(vox, physics, x, z, s, rand, COL = ['#c4c8cf', '#b8bcc4', '#d0d4da', '#aeb3bb']) {
  const ry = rand() * Math.PI;
  const steps = 2 + Math.floor(rand() * 2);
  for (let k = 0; k < steps; k++) {
    const w = (16 - k * 4.5) * s, d = (12 - k * 3.5) * s, h = 2.4 * s;
    const ox = (rand() - 0.5) * 2 * s, oz = (rand() - 0.5) * 2 * s;
    studBlock(vox, x + ox, k * h, z + oz, w, h, d, COL[k % COL.length], ry);
    physics.addSurface(x + ox - w * 0.4, x + ox + w * 0.4, z + oz - d * 0.4, z + oz + d * 0.4, (k + 1) * h);
  }
  for (let k = 0; k < 3; k++) {                        // loose blocks lying round it
    const a = rand() * Math.PI * 2, r = (9 + rand() * 3) * s;
    studBlock(vox, x + Math.cos(a) * r, 0, z + Math.sin(a) * r, 3.6 * s, 1.8 * s, 2.4 * s, COL[(k + 1) % COL.length], rand() * 3);
  }
}

// a round bush of a few green cubes
function addBlockBush(vox, x, z, s, rand, G = ['#3fbf2e', '#4ccf36', '#2f9a24']) {
  vox.box(x, 0, z, 4.4 * s, 2.6 * s, 4 * s, G[0], { ry: rand() });
  vox.box(x + 1.2 * s, 1.2 * s, z - 0.6 * s, 3 * s, 2.2 * s, 3 * s, G[1], { ry: rand() });
  vox.box(x - 1.2 * s, 0.6 * s, z + 0.8 * s, 2.6 * s, 2 * s, 2.6 * s, G[2], { ry: rand() });
}

// a dry brown bush: sticks and a few faded leaf blocks
function addDryBush(vox, x, z, s, rand) {
  for (let k = 0; k < 5; k++) vox.box(x, 0, z, 0.4 * s, (2.5 + rand() * 1.5) * s, 0.4 * s, '#7a5432', { ry: k, rx: (rand() - 0.5) * 0.9, rz: (rand() - 0.5) * 0.9 });
  vox.box(x, 1.4 * s, z, 3.4 * s, 1.6 * s, 3 * s, '#9aa84a', { ry: rand() });
  vox.box(x + 0.6 * s, 2.4 * s, z, 2 * s, 1.2 * s, 2 * s, '#b0b85a', { ry: rand() });
}

// a stepped outcrop of grey stone: big flat slabs piled up and turned a little each
function addLedge(vox, physics, x, z, s, rand) {
  const G = ['#8e939b', '#9ea3ab', '#82878f', '#aab0b8'];
  const steps = 3 + Math.floor(rand() * 2);
  let ox = 0, oz = 0;
  for (let k = 0; k < steps; k++) {
    const w = (20 - k * 4) * s, d = (14 - k * 2.8) * s, h = (2.6 + rand()) * s;
    vox.box(x + ox, k * 3 * s, z + oz, w, h + 0.4, d, G[k % G.length], { ry: (rand() - 0.5) * 0.5 });
    physics.addSurface(x + ox - w * 0.35, x + ox + w * 0.35, z + oz - d * 0.35, z + oz + d * 0.35, k * 3 * s + h);
    ox += (rand() - 0.5) * 3 * s; oz += (rand() - 0.5) * 3 * s;
  }
  for (let k = 0; k < 4; k++) {                        // rubble round its foot
    const a = rand() * Math.PI * 2, r = (11 + rand() * 3) * s;
    vox.box(x + Math.cos(a) * r, 0, z + Math.sin(a) * r, (1.6 + rand() * 1.6) * s, (1 + rand()) * s, (1.6 + rand() * 1.4) * s, G[(k + 2) % G.length], { ry: rand() * 3 });
  }
}

// ---- stages 4 to 6 (jungle, snow, lava)

// A tall flat-topped tree (an acacia): a bark trunk forking into two or three limbs, each holding up a
// wide flat layer of leaf cubes at its own height, so the crown is layered like an umbrella.
function addFlatTree(vox, x, z, s, rand) {
  const pal = byLight(['#2f9a24', '#36ad28', '#3fbf2e', '#4ccf36', '#5ad83a']);
  const BARK = ['#8a5a32', '#7a4e2a', '#96643a'];
  const th = (17 + rand() * 6) * s, C = 3 * s;
  blockTrunk(vox, x, z, th, s, rand, BARK);
  const cr = crown();
  cr.blob(0, 1, 0, 3.6, 0.9, 3.2, rand, 0.3);               // the wide middle layer, on the trunk
  const limbs = 2 + Math.floor(rand() * 2), a0 = rand() * Math.PI * 2;
  for (let n = 0; n < limbs; n++) {
    const a = a0 + (n / limbs) * Math.PI * 2 + (rand() - 0.5) * 0.5;
    const li = Math.cos(a) * 3.4, lk = Math.sin(a) * 3.4, lj = n % 2 ? 2.4 : -0.6;
    cr.blob(li, lj, lk, 2.5, 0.75, 2.3, rand, 0.3);         // a layer out on the limb, up or down
    blockBranch(vox, x, th - 5 * s, z, x + li * C, th - C + lj * C, z + lk * C, s, BARK[0]);
  }
  cr.blob(0, 3, 0, 2, 0.7, 2, rand, 0.3);                   // a little top layer
  drawCrown(vox, cr, x, th - C, z, C, (i, j, k, t, open) => (open ? shadeAt(pal.slice(2), t, rand) : shadeAt(pal.slice(0, 3), t, rand)));
}

// A pool of blue water, sunk into the ground and rimmed all round with tilted grey stud blocks.
function addStonePool(vox, physics, x, z, s, rand) {
  const W = (40 + rand() * 16) * s, D = (24 + rand() * 10) * s, ry = rand() * 0.6 - 0.3;
  const c = Math.cos(ry), sn = Math.sin(ry);
  const at = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
  vox.box(x, 0.02, z, W, 0.12, D, '#5aa6e6', { ry });                         // the water
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) {                  // lighter squares in it
    if ((i + k) % 2) continue;
    const [px, pz] = at(-W / 2 + (i + 0.5) * W / 6, -D / 2 + (k + 0.5) * D / 4);
    vox.box(px, 0.05, pz, W / 6, 0.12, D / 4, '#74b8ee', { ry });
  }
  const G = ['#b8bcc4', '#a8adb6', '#c4c8cf'], B = 8 * s;
  const rim = (lx, lz, along) => {
    const [px, pz] = at(lx, lz), h = (2.2 + rand() * 1.6) * s;
    studBlock(vox, px, 0, pz, along ? B + 1 : B * 0.9, h, along ? B * 0.9 : B + 1, G[Math.floor(rand() * 3)], ry + (rand() - 0.5) * 0.35);
    physics.addSurface(px - B * 0.4, px + B * 0.4, pz - B * 0.4, pz + B * 0.4, h);
  };
  for (let lx = -W / 2; lx <= W / 2 + 0.1; lx += B) { rim(lx, -D / 2 - B / 2, true); rim(lx, D / 2 + B / 2, true); }
  for (let lz = -D / 2 + B / 2; lz < D / 2; lz += B) { rim(-W / 2 - B / 2, lz, false); rim(W / 2 + B / 2, lz, false); }
}

// A low drift of snow over a bush: a ragged blocky blob, green at its edges, white on top.
function addSnowPatch(vox, physics, x, z, s, rand) {
  const R = (14 + rand() * 6) * s, C = 3;
  const ph = rand() * 6, edge = (a) => R * (0.82 + 0.12 * Math.sin(a * 3 + ph) + 0.06 * Math.sin(a * 7 + ph * 2));
  for (let i = -R; i <= R; i += C) for (let k = -R; k <= R; k += C) {
    const d = Math.hypot(i, k), e = edge(Math.atan2(k, i));
    if (d > e) continue;
    // the snow sits right on top of the green (no overlap: the same-sized sides would flicker)
    vox.box(x + i, 0, z + k, C, 1.3, C, (i / C + k / C) % 2 ? '#3fcf3a' : '#36c032');
    if (d < e - 2.6) vox.box(x + i, 1.3, z + k, C, 1.1 + (d < e * 0.6 ? 0.5 : 0), C, (i / C + k / C) % 2 ? '#ffffff' : '#f2f5fa');
  }
  const h = R * 0.55;
  physics.addSurface(x - h, x + h, z - h, z + h, 2.4);
}

// A tree heavy with snow: the big round blocky tree, every leaf cube open to the sky white with snow,
// deep green underneath, and drifts of snow round its foot.
function addSnowTree(vox, x, z, s, rand) {
  // the big round tree, its crown deep green with snow on every cube open to the sky
  addBlockTree(vox, x, z, s, rand, ['#1f7a2a', '#268a30', '#2f9a36', '#38a83c'], { snowy: true });
  // a ring of snow round its foot
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + rand() * 0.4, r = (5.5 + rand() * 2) * s;
    vox.box(x + Math.cos(a) * r, 0, z + Math.sin(a) * r, (2.4 + rand()) * s, (0.6 + rand() * 0.5) * s, (2 + rand()) * s, k % 2 ? '#ffffff' : '#eef3f8', { ry: a });
  }
}

// A tall spire of ice: clusters of see-through pale blue blocks, stacked into points.
function addIceSpire(ice, x, z, s, rand) {
  const I = ['#a8e4f8', '#8fd8f4', '#c0ecfa', '#98dcf2'];
  const cols = 4 + Math.floor(rand() * 3);
  for (let c = 0; c < cols; c++) {
    const a = rand() * Math.PI * 2, r = c ? (2 + rand() * 4) * s : 0;
    const cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
    const H = (c ? 14 + rand() * 14 : 34 + rand() * 10) * s;
    for (let y = 0, w = (c ? 5 : 8) * s; y < H; y += 3.2 * s, w *= 0.9) {
      ice.box(cx + (rand() - 0.5) * s, y, cz + (rand() - 0.5) * s, w, 3.4 * s, w, I[Math.floor(rand() * 4)], { ry: rand() * 0.3 });
    }
  }
}

// A rounded boulder of studded red-brown rock.
function addLavaRock(vox, physics, x, z, s, rand) {
  const C = ['#6e4a40', '#7a5248', '#62423a', '#86594e'];
  const ry = rand() * Math.PI;
  for (let k = 0; k < 4; k++) {
    const w = (18 - k * 4) * s, d = (14 - k * 3) * s, h = 2.6 * s;
    studBlock(vox, x, k * h, z, w, h, d, C[k % 4], ry + k * 0.15);
  }
  physics.addSurface(x - 7 * s, x + 7 * s, z - 5 * s, z + 5 * s, 6 * s);
}

// A scorched dark patch on the ground: ragged, flat.
function addScorch(vox, x, z, s, rand) {
  for (let k = 0; k < 4; k++) vox.box(x + (rand() - 0.5) * 16 * s, 0.03 + k * 0.01, z + (rand() - 0.5) * 10 * s, (14 + rand() * 10) * s, 0.06, (10 + rand() * 8) * s, k % 2 ? '#5e3e36' : '#583830', { ry: rand() * 3 });
}

// A river of glowing lava across the track from wall to wall, in yellow and orange squares with a
// red-hot rim, and where it meets each wall a fall of lava pours down the wall's face into it.
const LAVA = ['#ffd23a', '#ffc21a'], LAVA_RIM = '#ff6a10';
function addLavaRiver(glow, zc, halfX, wallH, rand, mark) {
  const n = 5, W = 16, pts = [];
  for (let i = 0; i <= n; i++) pts.push([-halfX + (i / n) * halfX * 2, zc + (i === 0 || i === n ? 0 : (rand() - 0.5) * 50)]);
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), steps = Math.ceil(len / 6), L = len / steps;
    const nx = -(z1 - z0) / len, nz = (x1 - x0) / len;     // across the river
    for (let k = 0; k < steps; k++) {
      const t = (k + 0.5) / steps, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      glow.box(x, 0.02, z, L + 2.4, 0.1, W + 3, LAVA_RIM, { ry });            // the red-hot rim
      for (const h of [-1, 1]) glow.box(x + nx * h * W / 4, 0.07, z + nz * h * W / 4, L + 0.3, 0.1, W / 2, LAVA[(k + (h > 0 ? 1 : 0)) % 2], { ry });
      mark(x, z);
    }
  }
  // the falls down both walls where the river starts and ends
  for (const [x, z] of [pts[0], pts[n]]) addLavaFall(glow, Math.sign(x), z, halfX, wallH, W);
}
function addLavaFall(glow, side, z, halfX, wallH, W = 14) {
  const fx = side * (halfX - 2.2);
  glow.box(fx + side * 0.4, 0, z, 2.2, wallH + 0.6, W + 3, LAVA_RIM);                 // its glowing rim
  for (let y = 0, k = 0; y < wallH; y += 6, k++) {
    for (const h of [-1, 1]) glow.box(fx - side * 0.2, y, z + h * W / 4, 1.6, Math.min(6, wallH - y), W / 2, LAVA[(k + (h > 0 ? 1 : 0)) % 2]);
  }
  glow.box(side * (halfX - 7), 0.04, z, 12, 0.12, W + 6, LAVA_RIM);                   // the pool at its foot
  glow.box(side * (halfX - 7), 0.08, z, 10, 0.12, W, LAVA[0]);
}

// ---- stages 7 to 9 (desert, ocean, blossom)

// a flat ragged patch of studded blocks on the ground (grass on the sand, petals on the grass)
function addFlatPatch(vox, x, z, s, rand, COL, h = 0.3) {
  const R = (12 + rand() * 8) * s, C = 3, ph = rand() * 6;
  for (let i = -R; i <= R; i += C) for (let k = -R * 0.7; k <= R * 0.7; k += C) {
    const a = Math.atan2(k, i), e = R * (0.75 + 0.15 * Math.sin(a * 3 + ph) + 0.1 * Math.sin(a * 5 + ph * 2));
    if (Math.hypot(i, k * 1.3) > e) continue;
    vox.box(x + i, 0.02, z + k, C, h, C, COL[(Math.round(i / C) + Math.round(k / C)) & 1]);
  }
}

// Old bleached bones half sunk in the sand: a ribcage of arched ribs along a spine, and a skull.
function addRibcage(vox, physics, x, z, s, rand) {
  const BONE = ['#f4e6cc', '#ecdcc0', '#f8eedc'], ry = rand() * Math.PI;
  const c = Math.cos(ry), sn = Math.sin(ry), at = (l) => [x + l * c, z - l * sn];
  const n = 3 + Math.floor(rand() * 2);
  for (let i = 0; i < n; i++) {
    const [px, pz] = at((i - (n - 1) / 2) * 5 * s), w = (10 - Math.abs(i - (n - 1) / 2) * 1.5) * s;
    // an arch across the spine: two legs leaning in and a slab over them
    for (const side of [-1, 1]) {
      const ox = side * w / 2 * -sn, oz = side * w / 2 * -c;
      vox.box(px + ox, 0, pz + oz, 2.4 * s, 5.5 * s, 2.6 * s, BONE[i % 3], { ry: ry + Math.PI / 2, rz: side * 0.3 });
    }
    vox.box(px, 4.6 * s, pz, 2.4 * s, 1.6 * s, w * 0.9, BONE[(i + 1) % 3], { ry });
    physics.addSurface(px - 2 * s, px + 2 * s, pz - 2 * s, pz + 2 * s, 6.2 * s);
  }
  const [hx, hz] = at(((n + 1) / 2) * 5 * s + 1 * s);
  vox.box(hx, 0, hz, 4.5 * s, 3.2 * s, 4 * s, BONE[0], { ry });              // the skull
  vox.box(hx, 0.8 * s, hz, 4.7 * s, 0.9 * s, 2.6 * s, '#5a4a3a', { ry });     // its dark eyes
}

// A waterfall pouring down a wall's face: glowing cyan water in stripes, a streaming sheen over it,
// and a wide stepped splash pool spreading out at its foot.
let fallTex = null;
function fallTexture() {
  if (fallTex) return fallTex;
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 256;
  const g = cv.getContext('2d');
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.35})`;
    g.fillRect(Math.random() * 64, Math.random() * 256, 2 + Math.random() * 4, 20 + Math.random() * 60);
  }
  fallTex = new THREE.CanvasTexture(cv);
  fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping;
  return fallTex;
}
const WATER = ['#3ae8ff', '#5af2ff'];
function addWaterfall(glow, group, side, z, halfX, wallH, W, onUpdate) {
  const fx = side * (halfX - 2.2);
  glow.box(fx + side * 0.4, 0, z, 2.2, wallH + 0.6, W + 3, '#1ab8e8');
  for (let y = 0, k = 0; y < wallH; y += 6, k++) {
    for (const h of [-1, 1]) glow.box(fx - side * 0.2, y, z + h * W / 4, 1.6, Math.min(6, wallH - y), W / 2, WATER[(k + (h > 0 ? 1 : 0)) % 2]);
  }
  // the splash pool: stepped, ragged, widest at the bottom
  for (let k = 0; k < 4; k++) {
    const out = 18 - k * 4, wd = W + 14 - k * 4;
    glow.box(side * (halfX - out / 2 - 1), 0.03 + k * 0.05, z + (k % 2 ? 2 : -2), out, 0.12, wd, WATER[k % 2]);
  }
  const tex = fallTexture().clone();
  tex.needsUpdate = true;
  tex.repeat.set(W / 12, wallH / 40);
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(W, wallH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  sheen.position.set(side * (halfX - 3.4), wallH / 2, z);
  sheen.rotation.y = -side * Math.PI / 2;
  group.add(sheen);
  onUpdate((t) => { tex.offset.y = t * 0.9; });
}

// A marble column of studded white blocks with gold rings: standing (its top broken off) or fallen
// and leaning at a slant.
function addColumn(vox, physics, x, z, s, rand, lean = 0) {
  const M = ['#f2ece0', '#e8e2d4', '#f8f4ea'], GOLD = '#f2b81a';
  const H = (28 + rand() * 14) * s, R = 3.4 * s, dirY = rand() * Math.PI * 2;
  const dx = Math.sin(lean) * Math.cos(dirY), dz = Math.sin(lean) * Math.sin(dirY), dy = Math.cos(lean);
  vox.box(x, 0, z, R * 2.8, 2 * s, R * 2.8, M[1]);                           // the base
  const seg = 3 * s;
  for (let t = seg / 2; t < H; t += seg) {
    const cx = x + dx * t, cy = 1.6 * s + dy * t, cz = z + dz * t;
    const ring = t < seg * 2 || Math.abs(t - H * 0.8) < seg / 2;
    const w = ring ? R * 2.3 : R * 2;
    const rot = { ry: dirY, rz: -lean };
    for (const turn of [0, Math.PI / 4]) vox.box(cx, cy - seg / 2, cz, w, seg + 0.05, w, ring ? GOLD : M[Math.floor(t / seg) % 3], { ...rot, ry: dirY + turn });
  }
  if (!lean) {                                                                 // a jagged broken top
    for (let k = 0; k < 3; k++) vox.box(x + (k - 1) * R * 0.6, 1.6 * s + H, z + (rand() - 0.5) * R, R * 0.7, (1 + rand() * 2.5) * s, R * 1.2, M[k]);
  }
  physics.addCircle(x, z, R * 1.4);
}

// tall green seaweed: a few blades of stacked blocks, each bending a little
function addSeaweed(vox, x, z, s, rand) {
  for (let b = 0; b < 4; b++) {
    let px = x + (rand() - 0.5) * 3 * s, pz = z + (rand() - 0.5) * 3 * s;
    const H = (8 + rand() * 8) * s, bend = (rand() - 0.5) * 0.4;
    for (let y = 0, k = 0; y < H; y += 2 * s, k++) {
      vox.box(px, y, pz, 1.1 * s, 2.1 * s, 0.6 * s, k % 2 ? '#3ac84a' : '#2fb040', { rz: Math.sin(k * 0.8) * 0.2 });
      px += Math.sin(k * 0.8) * bend * s;
    }
  }
}
// a branching coral in pink or purple
function addCoral(vox, x, z, s, rand) {
  const col = ['#ff5ad0', '#c85aff', '#ff7aa8'][Math.floor(rand() * 3)];
  vox.box(x, 0, z, 1.2 * s, 5 * s, 1.2 * s, col);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + rand(), h = (2 + rand() * 3) * s;
    vox.box(x + Math.cos(a) * 1.4 * s, h, z + Math.sin(a) * 1.4 * s, 0.9 * s, (3 + rand() * 3) * s, 0.9 * s, col, { ry: -a, rz: 0.55 });
  }
}
// a little pink octopus resting on the sea floor
function addOctopus(vox, x, z, s, rand) {
  const P = '#ff7a8a';
  vox.box(x, 1.6 * s, z, 3 * s, 3.2 * s, 3 * s, P);
  for (const sx of [-0.6, 0.6]) vox.box(x + sx * s, 2.8 * s, z + 1.52 * s, 0.6 * s, 0.6 * s, 0.1, '#2a1a2a');
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    vox.box(x + Math.cos(a) * 2 * s, 0, z + Math.sin(a) * 2 * s, 2.6 * s, 0.6 * s, 0.7 * s, P, { ry: -a, rz: 0.4 });
  }
}
// a starfish lying flat
function addStarfish(vox, x, z, s, rand) {
  const col = rand() < 0.5 ? '#ff9a3a' : '#ffd23a';
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + rand();
    vox.box(x + Math.cos(a) * 1.2 * s, 0.02, z + Math.sin(a) * 1.2 * s, 2.6 * s, 0.4 * s, 0.9 * s, col, { ry: -a });
  }
}

// A cherry tree: a dark trunk leaning a little, limbs out to a wide cloud of pink blossom cubes (deep
// pink underneath, pale on top, white flecks of flowers), and fallen petals on the grass round it.
function addCherryTree(vox, x, z, s, rand) {
  const pal = byLight(['#e0609e', '#f07ab8', '#ff9ad8', '#ffb2e2', '#ffc8ec']);
  const BARK = ['#5e3a2e', '#6a4234', '#54342a'];
  const th = (15 + rand() * 5) * s, C = 3 * s;
  blockTrunk(vox, x, z, th, s, rand, BARK);
  const cr = crown();
  cr.blob(0, 1.6, 0, 3.4, 1.7, 3.2, rand, 0.3);             // a wide cloud
  const lobes = 3, a0 = rand() * Math.PI * 2;
  for (let n = 0; n < lobes; n++) {
    const a = a0 + (n / lobes) * Math.PI * 2 + (rand() - 0.5) * 0.5;
    const li = Math.cos(a) * 3.3, lk = Math.sin(a) * 3.3, lj = 0.6 + rand() * 1.2;
    cr.blob(li, lj, lk, 1.9, 1.2, 1.9, rand, 0.3);
    blockBranch(vox, x, th - 4 * s, z, x + li * C * 0.8, th - C + lj * C, z + lk * C * 0.8, s, BARK[0]);
  }
  cr.blob(0, 3.4, 0, 1.8, 1, 1.8, rand, 0.3);
  drawCrown(vox, cr, x, th - C, z, C, (i, j, k, t, open) => (open && rand() < 0.14 ? '#ffffff' : shadeAt(pal, t, rand)));
  for (let k = 0; k < 14; k++) {                            // fallen petals (over the pink patches and flowers, never level with them)
    const a = rand() * Math.PI * 2, r = (3 + rand() * 13) * s;
    vox.box(x + Math.cos(a) * r, 0.36 + k * 0.03, z + Math.sin(a) * r, 1.1 * s, 0.12, 0.8 * s, rand() < 0.6 ? '#ffb2e2' : '#ffffff', { ry: rand() * 3 });
  }
}
// a little five-petalled flower lying on the grass
function addFlower5(vox, x, z, s, rand) {
  const col = rand() < 0.5 ? '#ffb2dc' : '#ffffff', ry = rand() * 3;
  for (let k = 0; k < 5; k++) {
    const a = ry + (k / 5) * Math.PI * 2;
    vox.box(x + Math.cos(a) * 1.1 * s, 0.04, z + Math.sin(a) * 1.1 * s, 1.8 * s, 0.14, 0.9 * s, col, { ry: -a });
  }
  vox.box(x, 0.06, z, 0.7 * s, 0.16, 0.7 * s, '#ff7ac0');
}

// ---- stages 10 and 11 (swamp, glitched dimension)

// A swamp pool: bright water in a ragged blocky shape, lily pads with pink flowers on it, a long grey
// stone block along one side and a wooden jetty on posts reaching out over the water.
function addSwampPool(vox, physics, x, z, s, rand) {
  const R = (20 + rand() * 6) * s, C = 3, ph = rand() * 6;
  const W = ['#3ae8f0', '#46eef4'];
  for (let i = -R; i <= R; i += C) for (let k = -R * 0.6; k <= R * 0.6; k += C) {
    const a = Math.atan2(k, i), e = R * (0.8 + 0.12 * Math.sin(a * 3 + ph) + 0.08 * Math.sin(a * 6 + ph));
    if (Math.hypot(i, k / 0.6) > e) continue;
    vox.box(x + i, 0.02, z + k, C, 0.14, C, W[(Math.round(i / C) + Math.round(k / C)) & 1]);
  }
  for (let k = 0; k < 3; k++) {                                              // lily pads, flowers on two
    const lx = x + (rand() - 0.5) * R, lz = z + (rand() - 0.5) * R * 0.6, ps = (1 + rand() * 0.5) * s;
    vox.box(lx, 0.1, lz, 7 * ps, 0.3, 6 * ps, '#2f8a3a', { ry: rand() * 3 });
    if (k < 2) {
      for (let p = 0; p < 4; p++) vox.box(lx + (p % 2 - 0.5) * 1.6 * ps, 0.4, lz + (Math.floor(p / 2) - 0.5) * 1.6 * ps, 2 * ps, 2 * ps, 2 * ps, p % 2 ? '#f27ad8' : '#e866cc', { ry: p * 0.4 });
      vox.box(lx, 0.6, lz, 1.4 * ps, 2.2 * ps, 1.4 * ps, '#ffd23a');
    }
  }
  // the long grey stone block along the far side and the jetty out from it
  const side = rand() < 0.5 ? -1 : 1;
  const sz = z + side * R * 0.5;
  studBlock(vox, x, 0, sz, R * 1.2, 5 * s, 8 * s, '#9aa0aa');
  physics.addSurface(x - R * 0.6, x + R * 0.6, sz - 4 * s, sz + 4 * s, 5 * s);
  const jx = x + (rand() - 0.5) * R * 0.6, len = R * 0.45;
  for (let p = 0; p < 4; p++) {                                              // posts
    const pz = sz - side * (2 + (p >> 1) * len * 0.8);
    vox.box(jx + (p % 2 ? 4 : -4) * s, 0, pz, 2 * s, 8 * s, 2 * s, '#a8704a');
  }
  for (let k = 0; k < 4; k++) vox.box(jx - 4.5 * s + k * 3 * s, 7 * s, sz - side * len / 2, 2.8 * s, 0.9 * s, len + 4 * s, k % 2 ? '#b07a52' : '#9e6a44'); // planks
  vox.box(jx, 6 * s, sz - side * len / 2, 11 * s, 1 * s, 1.4 * s, '#8a5a38');
  physics.addSurface(jx - 6 * s, jx + 6 * s, Math.min(sz, sz - side * len) - 2 * s, Math.max(sz, sz - side * len) + 2 * s, 7.9 * s);
}

// a long low slab of grey stone lying in the grass
function addStoneSlab(vox, physics, x, z, s, rand) {
  const ry = rand() * Math.PI, w = (14 + rand() * 10) * s, d = (6 + rand() * 3) * s, h = (2 + rand() * 1.5) * s;
  studBlock(vox, x, 0, z, w, h, d, rand() < 0.5 ? '#9aa0aa' : '#8a9099', ry);
  physics.addSurface(x - d / 2, x + d / 2, z - d / 2, z + d / 2, h);
}

// The glitched dimension's things: streaks of neon on the floor, branching neon cracks, glowing
// pink spikes, checks of white and pink, floating glitch cubes and glitching screens on the walls.
const NEON = ['#ff2ad8', '#2af0ff', '#ff4ae8'];
function addNeonStreak(glow, x, z, s, rand) {
  const ry = (rand() - 0.5) * 0.9, len = (10 + rand() * 18) * s;
  glow.box(x, 0.04, z, 1.2 * s, 0.1, len, NEON[rand() < 0.65 ? 0 : 1], { ry });
}
function addNeonCrack(glow, x, z, s, rand) {
  let px = x, pz = z, a = rand() * Math.PI * 2;
  for (let k = 0; k < 7; k++) {
    const len = (4 + rand() * 5) * s;
    const nx = px + Math.cos(a) * len, nz = pz + Math.sin(a) * len;
    glow.box((px + nx) / 2, 0.05, (pz + nz) / 2, len + 0.5, 0.1, 0.6 * s, NEON[0], { ry: -a });
    if (k % 3 === 1) {                                                         // a branch off it
      const b = a + (rand() < 0.5 ? 1 : -1) * 0.9, bl = (3 + rand() * 4) * s;
      glow.box(nx + Math.cos(b) * bl / 2, 0.05, nz + Math.sin(b) * bl / 2, bl, 0.1, 0.5 * s, NEON[0], { ry: -b });
    }
    px = nx; pz = nz; a += (rand() - 0.5) * 1.4;
  }
}
function addGlitchSpikes(vox, glow, x, z, s, rand) {
  const n = 2 + Math.floor(rand() * 3);
  for (let k = 0; k < n; k++) {
    const sx = x + (rand() - 0.5) * 8 * s, sz = z + (rand() - 0.5) * 8 * s, H = (8 + rand() * 12) * s;
    const target = rand() < 0.6 ? glow : vox, col = rand() < 0.6 ? '#ff3ae0' : '#ffb2f2';
    for (let y = 0, w = (3 + rand() * 1.5) * s; y < H; y += 1.6 * s, w *= 0.82) target.box(sx, y, sz, w, 1.7 * s, w, col, { ry: 0.3 });
  }
}
function addGlitchChecks(vox, x, z, s, rand) {
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) {
    if (rand() < 0.35) continue;
    vox.box(x + i * 2.4 * s, 0.03, z + k * 2.4 * s + (i % 2) * 1.2 * s, 2.4 * s, 0.1, 2.4 * s, (i + k) % 2 ? '#ffffff' : '#f2a6e6');
  }
}
// A glitching screen: a black panel with neon rows of text and broken bars, lit from inside.
function screenTexture(lines) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#0a0612'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#ff2ad8'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 246);
  for (let k = 0; k < 9; k++) {                                                 // broken bars
    g.fillStyle = ['#2af0ff', '#ff2ad8', '#ffffff', '#b07aff'][k % 4];
    g.globalAlpha = 0.55;
    g.fillRect(20 + Math.random() * 300, 20 + Math.random() * 216, 40 + Math.random() * 180, 6 + Math.random() * 10);
  }
  g.globalAlpha = 1;
  g.font = 'bold 44px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((t, i) => {
    const y = 128 + (i - (lines.length - 1) / 2) * 56;
    g.fillStyle = '#2af0ff'; g.fillText(t, 259, y + 2);                       // a split, glitched shadow
    g.fillStyle = '#ff4ae8'; g.fillText(t, 256, y);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const SCREEN_TEXT = [['H4CK3R EGG', 'DETECTED'], ['404: DIMENSION', 'NOT FOUND'], ['SYSTEM FAULT'], ['ACCESS DENIED'], ['!! GL1TCH !!']];
function addScreen(group, x, y, z, ry, w, lines, onUpdate) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: screenTexture(lines), toneMapped: false, fog: false, side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  m.rotation.y = ry;
  group.add(m);
  const ph = Math.random() * 10;
  onUpdate((t) => {                                                             // a jolt now and then
    const j = Math.sin(t * 7 + ph) > 0.94;
    m.position.x = x + (j ? (Math.random() - 0.5) * 0.8 : 0);
    m.material.color.setScalar(j ? 0.6 : 1);
  });
}

const rockBox = (physics, x, z, s) => physics.addBox(x - 2.2 * s, x + 2.2 * s, z - 1.9 * s, z + 1.9 * s, 3.4 * s);

// Each stage's ground things and the colours of its platform's blocks.
const THEMES = {
  oak: { // Stage 1
    dirt: DIRT, top: GRASS,
    decor(place, vox, physics, rand) {
      place(5, 26, (x, z) => { const s = 1.4 + rand() * 0.4; addOak(vox, x, z, s, rand); physics.addCircle(x, z, 2.2 * s); });
      place(8, 10, (x, z) => { const s = 2.2 + rand() * 0.8; addStump(vox, x, z, s, rand); physics.addCircle(x, z, 1.7 * s); });
      place(7, 10, (x, z) => { const s = 2 + rand() * 1.2; addBoulder(vox, x, z, s, rand); rockBox(physics, x, z, s); });
      place(26, 3, (x, z) => addGrassTuft(vox, x, z, 2.5 + rand() * 1.5, rand));
    },
  },
  birch: { // Stage 2
    dirt: DIRT, top: GRASS,
    decor(place, vox, physics, rand) {
      place(7, 18, (x, z) => { const s = 1.4 + rand() * 0.4; addBirch(vox, x, z, s, rand); physics.addCircle(x, z, 1.6 * s); });
      place(5, 9, (x, z) => { const s = 2 + rand() * 0.6; addBirchStump(vox, x, z, s, rand); physics.addCircle(x, z, 1.6 * s); });
      place(4, 9, (x, z) => { const s = 2 + rand() * 0.6; addStump(vox, x, z, s, rand); physics.addCircle(x, z, 1.7 * s); });
      place(7, 10, (x, z) => { const s = 2 + rand() * 1.2; addBoulder(vox, x, z, s, rand); rockBox(physics, x, z, s); });
      place(26, 3, (x, z) => addGrassTuft(vox, x, z, 2.5 + rand() * 1.5, rand));
    },
  },
  garden: {
    dirt: DIRT, top: ['#4fc83a', '#48bf34', '#58d040'],
    decor(place, vox, physics, rand) {
      place(4, 26, (x, z) => { const s = 2.6 + rand() * 0.6; addTomatoTree(vox, x, z, s, rand); physics.addCircle(x, z, 1 * s); });
      place(7, 22, (x, z) => { // rows of vegetables in strips of dug soil
        const s = 2.2;
        vox.box(x, 0, z, 16 * s, 0.14, 4.5 * s, '#7a5232');
        for (let i = 0; i < 4; i++) addVegetable(vox, x + (-6 + i * 4) * s, z, s, rand);
      });
      place(6, 10, (x, z) => { const s = 2 + rand() * 0.6; addStump(vox, x, z, s, rand); physics.addCircle(x, z, 1.6 * s); });
      place(4, 10, (x, z) => { const s = 1.8 + rand() * 0.8; addBoulder(vox, x, z, s, rand); rockBox(physics, x, z, s); });
      place(22, 3, (x, z) => addGrassTuft(vox, x, z, 2.5 + rand() * 1.5, rand));
    },
  },
  desert: {
    dirt: ['#c9a46a', '#bf9a60', '#d2ae74'], top: ['#ecd9a4', '#e6d29a', '#f2e0b0'],
    decor(place, vox, physics, rand) {
      place(9, 14, (x, z) => { const s = 2.6 + rand() * 1; addCactus(vox, x, z, s, rand); physics.addCircle(x, z, 1 * s); });
      place(5, 28, (x, z) => { const s = 2 + rand() * 0.8; addSandMound(vox, x, z, s, rand); physics.addSurface(x - 4 * s, x + 4 * s, z - 3 * s, z + 3 * s, 1.1 * s); });
      place(6, 10, (x, z) => { const s = 1.8 + rand() * 0.6; addStump(vox, x, z, s, rand); physics.addCircle(x, z, 1.5 * s); });
      place(6, 10, (x, z) => { const s = 1.8 + rand() * 1; addBoulder(vox, x, z, s, rand); rockBox(physics, x, z, s); });
    },
  },
  swamp: {
    dirt: ['#5a4a32', '#4e402c', '#62523a'], top: ['#2f6a2c', '#2a6028', '#357432'],
    decor(place, vox, physics, rand) {
      place(6, 26, (x, z) => addPool(vox, x, z, 1.8 + rand() * 0.6, rand));
      place(6, 24, (x, z) => { const s = 2.4 + rand() * 0.6; addMangrove(vox, x, z, s, rand); physics.addCircle(x, z, 1.2 * s); });
      place(4, 14, (x, z) => { const s = 2.4 + rand() * 0.6; addDeadTree(vox, x, z, s, rand); physics.addCircle(x, z, 0.8 * s); });
      place(5, 14, (x, z) => { const s = 1.8 + rand() * 0.5; addLog(vox, x, z, s, rand); });
      place(7, 10, (x, z) => { const s = 2 + rand() * 0.6; addStump(vox, x, z, s, rand); physics.addCircle(x, z, 1.6 * s); });
    },
  },
  snow: {
    dirt: ['#cfe0ee', '#c4d8ea', '#d8e8f4'], top: ['#ffffff', '#f4f8fc', '#eef4fa'],
    decor(place, vox, physics, rand) {
      place(7, 22, (x, z) => { const s = 1.4 + rand() * 0.4; addSnowPine(vox, x, z, s, rand); physics.addCircle(x, z, 1.4 * s); });
      place(4, 10, (x, z) => { const s = 1.4 + rand() * 0.4; addSnowman(vox, x, z, s, rand); physics.addCircle(x, z, 2.6 * s); });
      place(7, 12, (x, z) => { const s = 1.3 + rand() * 0.6; addIceBlock(vox, x, z, s, rand); physics.addBox(x - 3 * s, x + 3 * s, z - 2.5 * s, z + 2.5 * s, 9 * s); });
      place(6, 14, (x, z) => addSnowMound(vox, x, z, 1.6 + rand() * 0.6, rand));
      place(5, 9, (x, z) => { const s = 2 + rand() * 0.5; addStump(vox, x, z, s, rand); vox.box(x, 2.6 * s, z, 3 * s, 0.6 * s, 3 * s, '#ffffff'); physics.addCircle(x, z, 1.6 * s); });
    },
  },
  rock: {
    dirt: ['#2e2a2c', '#38333a', '#262224'], top: ['#4a4446', '#423c3e', '#524c4e'],
    decor(place, vox, physics, rand, glow) {
      place(6, 18, (x, z) => { const s = 1.2 + rand() * 0.4; addSpire(vox, glow, x, z, s, rand); physics.addCircle(x, z, 3.6 * s); });
      place(6, 12, (x, z) => { const s = 1.3 + rand() * 0.3; addBurntTree(vox, glow, x, z, s, rand); physics.addCircle(x, z, 1 * s); });
      place(9, 10, (x, z) => { const s = 1.4 + rand() * 0.8; addDarkRock(vox, x, z, s, rand); physics.addBox(x - 3.5 * s, x + 3.5 * s, z - 2.5 * s, z + 2.5 * s, 5 * s); });
      place(10, 8, (x, z) => addLavaCrack(glow, x, z, 1.4 + rand() * 0.6, rand));
    },
  },
  jungle: {
    dirt: ['#7a5232', '#6e4a2c', '#855a38'], top: ['#3fd834', '#46e23a', '#38cc30'],
    decor(place, vox, physics, rand) {
      place(5, 22, (x, z) => addPond(vox, x, z, 1.4 + rand() * 0.5, rand));
      place(10, 14, (x, z) => { const s = 1.6 + rand() * 0.5; addPalm(vox, x, z, s, rand); physics.addCircle(x, z, 1 * s); });
      place(12, 8, (x, z) => addFern(vox, x, z, 1.6 + rand() * 0.6, rand));
      place(5, 9, (x, z) => { const s = 1.8 + rand() * 0.5; addStump(vox, x, z, s, rand); physics.addCircle(x, z, 1.6 * s); });
    },
  },
  beach: {
    dirt: ['#e0cc98', '#d8c48e', '#e8d6a6'], top: ['#f4ead0', '#eee2c4', '#f8f0dc'],
    decor(place, vox, physics, rand) {
      place(6, 26, (x, z) => addLagoon(vox, x, z, 1 + rand() * 0.4, rand));
      place(12, 12, (x, z) => { const s = 1.8 + rand() * 0.5; addPalm(vox, x, z, s, rand); physics.addCircle(x, z, 1 * s); });
      place(6, 9, (x, z) => { const s = 1.6 + rand() * 0.4; addLog(vox, x, z, s, rand); });
      place(5, 10, (x, z) => { const s = 1.6 + rand() * 0.6; addSandMound(vox, x, z, s, rand); });
    },
  },
  crystal: {
    dirt: ['#2c2052', '#33265e', '#261c48'], top: ['#4a3a8a', '#433482', '#52429a'],
    decor(place, vox, physics, rand, glow) {
      place(5, 24, (x, z) => addCavePool(vox, x, z, 1.2 + rand() * 0.4, rand));
      place(9, 14, (x, z) => { const s = 1.4 + rand() * 0.5; addPurpleSpike(vox, x, z, s, rand); physics.addCircle(x, z, 4 * s); });
      place(9, 10, (x, z) => { const s = 1.6 + rand() * 0.6; addCrystal(glow, vox, x, z, s, rand); physics.addCircle(x, z, 2 * s); });
    },
  },
  autumn: {
    dirt: ['#a8743a', '#96643a', '#b8843e'], top: ['#f2b83a', '#eaae30', '#f8c448'],
    decor(place, vox, physics, rand) {
      place(7, 22, (x, z) => addRustPatch(vox, x, z, 1.2 + rand() * 0.4, rand));
      place(9, 16, (x, z) => { const s = 1.6 + rand() * 0.5; addAutumnTree(vox, x, z, s, rand); physics.addCircle(x, z, 1 * s); });
      place(8, 8, (x, z) => { const s = 1.4 + rand() * 0.4; addHayBale(vox, x, z, s, rand); physics.addCircle(x, z, 2.4 * s); });
      place(5, 9, (x, z) => { const s = 1.8 + rand() * 0.5; addStump(vox, x, z, s, rand); physics.addCircle(x, z, 1.6 * s); });
    },
  },
};
// The first three stages: bright green forest, grey rocky ground, yellow sand. Each has a VIP pad
// and an orange block board for the recommended speed.
THEMES.forest = {
  dirt: DIRT, top: GRASS, blocky: true,
  decor(place, vox, physics, rand) {
    place(8, 28, (x, z) => { const s = 1.6 + rand() * 0.45; addBlockTree(vox, x, z, s, rand, undefined, { fruit: rand() < 0.6 ? '#e8342a' : null }); physics.addCircle(x, z, 2 * s); });
    place(5, 16, (x, z) => addBlockPile(vox, physics, x, z, 1 + rand() * 0.3, rand));
    place(10, 7, (x, z) => addBlockBush(vox, x, z, 1.1 + rand() * 0.5, rand));
    place(4, 10, (x, z) => { const s = 1.6 + rand() * 0.8; addBoulder(vox, x, z, s, rand); rockBox(physics, x, z, s); });
    place(22, 3, (x, z) => addGrassTuft(vox, x, z, 2.5 + rand() * 1.5, rand));
  },
};
THEMES.rocky = {
  dirt: ['#7e838b', '#767b83', '#868b93'], top: ['#9da1a8', '#959aa1', '#a6aab0'], blocky: true,
  decor(place, vox, physics, rand) {
    place(5, 20, (x, z) => addLedge(vox, physics, x, z, 1 + rand() * 0.35, rand));
    place(4, 16, (x, z) => addBlockPile(vox, physics, x, z, 0.9 + rand() * 0.3, rand, ['#7e848c', '#8e949c', '#6e747c', '#9aa0a8']));
    place(8, 10, (x, z) => { const s = 1.8 + rand() * 1; addBoulder(vox, x, z, s, rand); rockBox(physics, x, z, s); });
    place(9, 6, (x, z) => addDryBush(vox, x, z, 1.2 + rand() * 0.4, rand));
    place(3, 24, (x, z) => { const s = 1.4 + rand() * 0.35; addBlockTree(vox, x, z, s, rand, ['#5a8a32', '#6a9a3a', '#7aaa44', '#8aba4e']); physics.addCircle(x, z, 2 * s); });
  },
};
THEMES.sandy = { // open sand: no trees or anything else on it
  dirt: ['#d8b05a', '#cfa652', '#e0b862'], top: ['#f2cd68', '#ecc560', '#f6d676'], blocky: true,
  decor() {},
};
THEMES.lagoon = { // stage 4, the jungle
  dirt: DIRT, top: GRASS, blocky: true,
  decor(place, vox, physics, rand) {
    place(4, 38, (x, z) => addStonePool(vox, physics, x, z, 1 + rand() * 0.25, rand));
    place(7, 30, (x, z) => { const s = 1.5 + rand() * 0.35; addFlatTree(vox, x, z, s, rand); physics.addCircle(x, z, 2 * s); });
    place(5, 16, (x, z) => addBlockPile(vox, physics, x, z, 0.9 + rand() * 0.3, rand));
  },
};
let iceMat = null;
THEMES.snowfield = { // stage 5, the snow
  dirt: ['#d8e4ee', '#cfdce8', '#e2ecf4'], top: ['#ffffff', '#f4f8fc', '#eef4fa'], blocky: true,
  decor(place, vox, physics, rand, glow, ctx) {
    const ice = new Voxels();
    place(5, 22, (x, z) => addSnowPatch(vox, physics, x, z, 1 + rand() * 0.3, rand));
    place(6, 28, (x, z) => { const s = 1.5 + rand() * 0.4; addSnowTree(vox, x, z, s, rand); physics.addCircle(x, z, 2 * s); });
    place(6, 14, (x, z) => { const s = 0.9 + rand() * 0.4; addIceSpire(ice, x, z, s, rand); physics.addCircle(x, z, 4.5 * s); });
    if (ice.positions.length) {
      // solid (not see-through) ice with a soft cold glow: one big see-through mesh got sorted against
      // the falling snow and the other see-through things differently as the camera moved, so the
      // spires (and the snow behind them) popped in and out
      iceMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.05, emissive: '#3a7ea8', emissiveIntensity: 0.25 });
      ctx.group.add(ice.mesh({ material: iceMat }));
    }
  },
};
THEMES.lavaflow = { // stage 6, the lava
  dirt: ['#6a463c', '#623f36', '#74503f'], top: ['#7c5348', '#744b40', '#845a4e'], blocky: true,
  decor(place, vox, physics, rand, glow, ctx) {
    const { zone, top, halfX, wallH, mark } = ctx;
    // three rivers of lava across the track (none through the protector's patch or its board), each
    // pouring out of the walls at both ends
    for (const f of [0.1, 0.24, 0.68, 0.86]) {
      const zc = zone.minZ + zone.depth * f;
      if (zc > top.z0 - 40 && zc < top.z1 + 50) continue;
      addLavaRiver(glow, zc, halfX, wallH, rand, (x, z) => mark(x, z, 14));
    }
    // and a few more falls down the walls on their own, with a pool at the foot
    for (let k = 0; k < 4; k++) {
      const side = k % 2 ? 1 : -1, z = zone.minZ + zone.depth * (0.16 + k * 0.2) + (rand() - 0.5) * 30;
      if (z > top.z0 - 20 && z < top.z1 + 30) continue;
      addLavaFall(glow, side, z, halfX, wallH);
      mark(side * (halfX - 7), z, 14);
    }
    place(6, 24, (x, z) => addScorch(vox, x, z, 1 + rand() * 0.4, rand));
    place(5, 18, (x, z) => addLavaRock(vox, physics, x, z, 0.9 + rand() * 0.4, rand));
  },
};
THEMES.dunes = { // stage 7, the desert
  dirt: ['#d8a82a', '#cfa024', '#e0b032'], top: ['#f2c63a', '#eabd32', '#f6ce4a'], blocky: true,
  decor(place, vox, physics, rand) {
    place(6, 22, (x, z) => addFlatPatch(vox, x, z, 1 + rand() * 0.4, rand, ['#8ad83a', '#80cf34']));
    place(6, 30, (x, z) => { const s = 1.4 + rand() * 0.35; addFlatTree(vox, x, z, s, rand); physics.addCircle(x, z, 2 * s); });
    place(5, 18, (x, z) => addRibcage(vox, physics, x, z, 1 + rand() * 0.3, rand));
    place(8, 6, (x, z) => addDryBush(vox, x, z, 1 + rand() * 0.4, rand));
  },
};
THEMES.seabed = { // stage 8, the ocean floor
  dirt: ['#1e2a90', '#1a2484', '#22309c'], top: ['#2c3cc0', '#2735ae', '#3242c8'], blocky: true,
  decor(place, vox, physics, rand, glow, ctx) {
    const { zone, top, halfX, wallH, mark, group, onUpdate } = ctx;
    // waterfalls pouring down both walls, by turns, along the stage (none behind the protector's patch)
    for (let k = 0; k < 7; k++) {
      const side = k % 2 ? 1 : -1, z = zone.minZ + zone.depth * (0.08 + k * 0.135) + (rand() - 0.5) * 20;
      if (z > top.z0 - 24 && z < top.z1 + 30 && side === Math.sign(top.x0 + top.x1)) continue;
      addWaterfall(glow, group, side, z, halfX, wallH, 20 + rand() * 8, onUpdate);
      mark(side * (halfX - 10), z, 18);
    }
    place(3, 16, (x, z) => addColumn(vox, physics, x, z, 1 + rand() * 0.3, rand, 0.45 + rand() * 0.25));
    place(4, 12, (x, z) => addColumn(vox, physics, x, z, 0.8 + rand() * 0.3, rand, 0));
    place(10, 6, (x, z) => addSeaweed(vox, x, z, 1 + rand() * 0.5, rand));
    place(8, 6, (x, z) => addCoral(vox, x, z, 1 + rand() * 0.5, rand));
    place(4, 6, (x, z) => addOctopus(vox, x, z, 0.9 + rand() * 0.4, rand));
    place(8, 4, (x, z) => addStarfish(vox, x, z, 1 + rand() * 0.4, rand));
  },
};
THEMES.blossom = { // stage 9, the cherry blossom
  dirt: DIRT, top: ['#90e83c', '#86dd36', '#9af046'], blocky: true,
  decor(place, vox, physics, rand) {
    place(7, 22, (x, z) => addFlatPatch(vox, x, z, 1 + rand() * 0.5, rand, ['#f8a6dc', '#f29ad4']));
    place(8, 26, (x, z) => { const s = 1.5 + rand() * 0.4; addCherryTree(vox, x, z, s, rand); physics.addCircle(x, z, 2 * s); });
    place(4, 26, (x, z) => { const s = 1.5 + rand() * 0.35; addBlockTree(vox, x, z, s, rand, ['#2a7a32', '#2f8f3a', '#3aa044', '#4cb454'], { fruit: '#ffb2e2' }); physics.addCircle(x, z, 2 * s); });
    place(60, 3, (x, z) => addFlower5(vox, x, z, 1 + rand() * 0.6, rand));
  },
};
THEMES.swampland = { // stage 10, the swamp
  dirt: DIRT, top: ['#8cc43a', '#84ba34', '#94cc42'], blocky: true,
  decor(place, vox, physics, rand) {
    place(6, 26, (x, z) => addFlatPatch(vox, x, z, 1.3 + rand() * 0.5, rand, ['#a8463a', '#9e4034']));
    place(4, 34, (x, z) => addSwampPool(vox, physics, x, z, 1 + rand() * 0.2, rand));
    place(6, 28, (x, z) => { const s = 1.6 + rand() * 0.4; addBlockTree(vox, x, z, s, rand, ['#2f8f3a', '#3aa044', '#2a7a32', '#46b04e']); physics.addCircle(x, z, 2 * s); });
    place(5, 14, (x, z) => addStoneSlab(vox, physics, x, z, 1 + rand() * 0.3, rand));
  },
};
THEMES.glitch = { // stage 11, the glitched dimension, the last: the wall at its far end closes the track
  dirt: ['#2a1a54', '#24164a', '#30205e'], top: ['#3a2470', '#342066', '#40287a'], blocky: true,
  decor(place, vox, physics, rand, glow, ctx) {
    const { zone, top, halfX, wallH, group, onUpdate, mark } = ctx;
    // glitching screens on both walls, by turns along the stage, and glitch cubes floating over them
    for (let k = 0; k < 8; k++) {
      const side = k % 2 ? 1 : -1, z = zone.minZ + zone.depth * (0.07 + k * 0.12);
      if (z > top.z0 - 16 && z < top.z1 + 16 && side === Math.sign(top.x0 + top.x1)) continue;
      addScreen(group, side * (halfX - 3.2), 20 + rand() * 10, z, -side * Math.PI / 2, 26 + rand() * 8, SCREEN_TEXT[k % SCREEN_TEXT.length], onUpdate);
      for (let c = 0; c < 4; c++) glow.box(side * (halfX + 4 + rand() * 14), wallH + 4 + rand() * 14, z + (rand() - 0.5) * 30, 3 + rand() * 3, 3 + rand() * 3, 3 + rand() * 3, rand() < 0.7 ? '#ff2ad8' : '#ffb2f2');
    }
    // at the very end of the track: a neon frame over the closing wall's face and a sign on it
    if (zone.minZ <= WORLD.northZ + 1) {
      const fz = WORLD.northZ + 1.2, X = halfX - 6, H = wallH - 6;
      for (const sx of [-1, 1]) glow.box(sx * X, 0, fz, 2.4, H, 1, '#ff2ad8');
      glow.box(0, H - 2.4, fz, X * 2, 2.4, 1, '#ff2ad8');
      glow.box(0, 0.05, fz + 2, X * 2, 0.15, 3, '#2af0ff');
      for (let i = 0; i < 9; i++) glow.box(-X + 10 + i * (X * 2 - 20) / 8, 6 + (i % 3) * 14, fz + 0.4, 8 + (i % 2) * 10, 1.2, 0.6, NEON[i % 3]);
      addScreen(group, 0, H * 0.55, fz + 0.8, 0, 70, ['END OF THE TRACK', 'NO WAY THROUGH'], onUpdate);
      for (let k = 0; k < 6; k++) addGlitchSpikes(vox, glow, -X + 12 + k * (X * 2 - 24) / 5, fz + 8, 1, rand);
      mark(0, fz + 10, 20);
    }
    place(40, 4, (x, z) => addNeonStreak(glow, x, z, 1 + rand() * 0.4, rand));
    place(6, 12, (x, z) => addNeonCrack(glow, x, z, 1 + rand() * 0.3, rand));
    place(9, 12, (x, z) => { addGlitchSpikes(vox, glow, x, z, 1 + rand() * 0.4, rand); physics.addCircle(x, z, 4); });
    place(5, 8, (x, z) => addGlitchChecks(vox, x, z, 1.2 + rand() * 0.5, rand));
  },
};
THEMES.meadow = THEMES.oak;

// The VIP pad: a round glowing gold pad on the ground with a ring round it and a floating golden egg
// and a "VIP" sign over it, slowly turning.
function buildVipPad(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.4, 0.5, 40), new THREE.MeshStandardMaterial({ color: '#ffcf2a', emissive: '#ffb000', emissiveIntensity: 0.6, roughness: 0.4 }));
  disc.position.y = 0.25;
  disc.receiveShadow = true;
  g.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(7.6, 0.45, 8, 48), new THREE.MeshBasicMaterial({ color: '#fff27a', toneMapped: false }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.55;
  g.add(ring);
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 9, 40, 1, true), new THREE.MeshBasicMaterial({
    color: '#ffd84a', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  glow.position.y = 4.5;
  g.add(glow);
  const egg = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), new THREE.MeshStandardMaterial({ color: '#ffd23a', emissive: '#ff9a00', emissiveIntensity: 0.5, metalness: 0.4, roughness: 0.3 }));
  egg.scale.set(1, 1.3, 1);
  g.add(egg);
  const label = makeBillboard([
    { text: 'VIP', size: 120, fill: '#ffd23a', stroke: '#5a2a00' },
    { text: '3x LUCK', size: 64, fill: '#ffffff', stroke: '#5a2a00' },
  ], 5);
  label.position.y = 13;
  g.add(label);
  g.userData.update = (t) => {
    egg.position.y = 6.5 + Math.sin(t * 2) * 0.6;
    egg.rotation.y = t * 1.2;
    ring.scale.setScalar(1 + Math.sin(t * 3) * 0.04);
    glow.material.opacity = 0.14 + Math.sin(t * 2.5) * 0.06;
  };
  return g;
}

// ------------------------------------------------------------------ the magic circles

// Under every protected egg a glowing magic circle lies on the ground: an outer band of runes between
// two rings, turning one way, and inside it a six-pointed star in a ring, turning the other way, over
// a soft glow. Stage by stage they take turns: red on odd stages, green on even ones. Unlit and
// without fog, so they shine just as bright at night.
const MAGIC = { red: { line: '#ff3a4a', core: '#ffd0d4', glow: '255,40,60' }, green: { line: '#3aff6a', core: '#d4ffdc', glow: '40,255,90' } };
const magicTex = new Map();
function magicTextures(name) {
  if (magicTex.has(name)) return magicTex.get(name);
  const M = MAGIC[name], S = 512, C = S / 2;
  const make = (draw) => {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    g.strokeStyle = M.line; g.fillStyle = M.line; g.lineCap = 'round';
    g.shadowColor = M.line; g.shadowBlur = 14;
    draw(g);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const ring = (g, r, w) => { g.lineWidth = w; g.beginPath(); g.arc(C, C, r, 0, Math.PI * 2); g.stroke(); };
  const outer = make((g) => {
    ring(g, 246, 6); ring(g, 226, 3); ring(g, 186, 5);
    // runes round the band: little made-up glyphs of strokes and dots
    const n = 28;
    g.lineWidth = 3.5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g.save(); g.translate(C + Math.cos(a) * 206, C + Math.sin(a) * 206); g.rotate(a + Math.PI / 2);
      const k = (i * 7) % 5;
      g.beginPath();
      if (k === 0) { g.moveTo(-6, -8); g.lineTo(0, 8); g.lineTo(6, -8); }
      else if (k === 1) { g.moveTo(-7, 0); g.lineTo(7, 0); g.moveTo(0, -8); g.lineTo(0, 8); }
      else if (k === 2) { g.arc(0, 0, 6, 0, Math.PI * 1.5); }
      else if (k === 3) { g.moveTo(-6, -8); g.lineTo(6, -8); g.lineTo(-6, 8); g.lineTo(6, 8); }
      else { g.moveTo(0, -9); g.lineTo(0, 9); g.moveTo(-6, -3); g.lineTo(6, 3); }
      g.stroke();
      g.restore();
    }
    for (let i = 0; i < 8; i++) {                     // ticks on the outermost ring
      const a = (i / 8) * Math.PI * 2;
      g.beginPath(); g.arc(C + Math.cos(a) * 246, C + Math.sin(a) * 246, 9, 0, Math.PI * 2); g.fill();
    }
  });
  const inner = make((g) => {
    ring(g, 160, 4); ring(g, 70, 3);
    g.lineWidth = 4;
    for (const off of [0, Math.PI / 3]) {             // the six-pointed star: two triangles
      g.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = off + (i / 3) * Math.PI * 2 - Math.PI / 2;
        const x = C + Math.cos(a) * 160, y = C + Math.sin(a) * 160;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
    for (let i = 0; i < 6; i++) {                     // little circles at the star's points
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      g.lineWidth = 3; g.beginPath(); g.arc(C + Math.cos(a) * 160, C + Math.sin(a) * 160, 14, 0, Math.PI * 2); g.stroke();
    }
  });
  const glow = make((g) => {
    g.shadowBlur = 0;
    const grd = g.createRadialGradient(C, C, 0, C, C, C);
    grd.addColorStop(0, `rgba(${M.glow},0.55)`); grd.addColorStop(0.6, `rgba(${M.glow},0.25)`); grd.addColorStop(1, `rgba(${M.glow},0)`);
    g.fillStyle = grd; g.fillRect(0, 0, S, S);
  });
  const out = { outer, inner, glow };
  magicTex.set(name, out);
  return out;
}
const magicMats = new Map();
function magicMat(tex) {
  if (!magicMats.has(tex)) magicMats.set(tex, new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  return magicMats.get(tex);
}
function magicCircle(x, y, z, R, name) {
  const T = magicTextures(name), g = new THREE.Group();
  const layer = (tex, r, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), magicMat(tex));
    m.rotation.x = -Math.PI / 2;
    m.position.y = h;
    m.renderOrder = 6;
    g.add(m);
    return m;
  };
  const glow = layer(T.glow, R * 1.15, 0.06);
  const outer = layer(T.outer, R, 0.1);
  const inner = layer(T.inner, R, 0.14);
  g.position.set(x, y, z);
  const ph = Math.random() * 6;
  g.userData.update = (t) => {
    outer.rotation.z = (t + ph) * 0.25;
    inner.rotation.z = -(t + ph) * 0.4;
    const p = 1 + Math.sin((t + ph) * 2.2) * 0.04;
    glow.scale.set(p, p, 1);
  };
  return g;
}

// ------------------------------------------------------------------ the stage

// The protector's patch lies on the track's ground against a side wall (side +1: the right wall, -1:
// the left): a big ragged area, nothing built on it. The protector sleeps in it with its boxes round
// it, everything standing on the ground (y = 0).
const HIGH = 0;            // the patch is the ground itself

export function buildBlockStage(group, physics, zone, { side = 1, seed = 1, theme = 'oak' } = {}) {
  const rand = rng(seed);
  const T = THEMES[theme] || THEMES.oak;
  const vox = new Voxels();
  const wallX = side * WORLD.halfX;
  // the top: a big ragged shape against the wall, not a square. Row by row (along the wall) it reaches
  // its own distance out from the wall, wandering in and out, narrower at both ends
  const PW = 76, PD = 84;                                  // its most across from the wall, and along it
  const cz = zone.minZ + zone.depth * 0.42;
  const top = side > 0
    ? { x0: wallX - PW, x1: wallX, z0: cz - PD / 2, z1: cz + PD / 2 }
    : { x0: wallX, x1: wallX + PW, z0: cz - PD / 2, z1: cz + PD / 2 };
  const rows = Math.round(PD / CELL);
  const reach = [];                                         // how far each row reaches out from the wall
  {
    let w = 54 + rand() * 12;
    for (let j = 0; j < rows; j++) {
      w += (rand() - 0.5) * 14;
      w = Math.max(40, Math.min(PW, w));
      const end = Math.min(j, rows - 1 - j);                // narrower towards both ends
      const taper = end === 0 ? 0.72 : end === 1 ? 0.86 : 1;
      reach.push(Math.max(32, Math.round((w * taper) / CELL) * CELL));
    }
  }
  const rowOf = (z) => Math.floor((z - top.z0) / CELL);
  const onTop = (x, z, pad = 0) => {
    const j = rowOf(z);
    if (j < 0 || j >= rows) return false;
    return Math.abs(x - wallX) < reach[j] - pad && Math.abs(x - wallX) <= WORLD.halfX * 2;
  };
  const cx = wallX - side * 30;
  // no platform and no jump blocks: the patch's near edge (where the board stands by) is all there is
  const pillars = [];
  const stair = { x0: top.x0, x1: top.x1, z0: top.z1, z1: top.z1 };
  const inRect = (r, x, z, pad = 0) => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad;

  // everything stands on the track's ground: no soil blocks, no wires, no surfaces to climb
  const heightAt = () => HIGH;

  // the five boxes on the ground, round the protector's place in the middle
  const spots = [];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.6;
    let r = 26;                                             // well out round the (big) protector
    while (r > 12 && !onTop(cx + Math.cos(a) * r, cz + Math.sin(a) * r, 5)) r -= 2;
    spots.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
  }

  // a magic circle under each egg (the first, the titan egg, has a big one); red and green stage by stage
  const magicColor = zone.id % 2 ? 'red' : 'green';
  const circles = spots.map((sp, i) => magicCircle(sp.x, HIGH, sp.z, i === 0 ? 12 : 6.5, magicColor));
  for (const c of circles) group.add(c);

  // the board by the near end of the patch, facing the way players come from: the Speed to have
  const fx = side > 0 ? stair.x0 - 16 : stair.x1 + 16, fz = stair.z1 + 18; // off to the side of the patch
  if (T.blocky) {
    // an orange board of stud blocks on two stacked block legs
    for (const lx of [-5, 5]) for (let k = 0; k < 2; k++) studBlock(vox, fx + lx, k * 2.7, fz, 2.4, 2.7, 2.4, k % 2 ? '#e8782a' : '#d86a1e');
    studBlock(vox, fx, 5.4, fz - 0.4, 15, 7.4, 1.4, '#ff8a2a');
    vox.box(fx, 5.4, fz + 0.31, 14, 0.6, 0.2, '#c85a14');
    physics.addBox(fx - 7.5, fx + 7.5, fz - 1.2, fz + 1.2, 12.8);
  } else {
    vox.box(fx, 0, fz, 1.2, 9, 1.2, '#6b4423');
    vox.box(fx, 5.4, fz, 14, 6.6, 1, '#c8641e');
    vox.box(fx, 5.4, fz - 0.3, 14.8, 7.4, 0.6, '#8a4214');
    physics.addCircle(fx, fz, 1);
  }
  const need = Math.max(5, zone.strength);
  const sign = makeTextPlane([
    { text: `⚡ ${formatMoney(need).slice(1)}`, size: 84, fill: '#ffffff', stroke: 'rgba(40,16,0,0.9)' },
    { text: 'recommended', size: 52, fill: '#7dff5a', stroke: 'rgba(40,16,0,0.9)' },
  ], 6);
  sign.position.set(fx, 8.7, fz + 0.6);
  group.add(sign);

  // the VIP pad, by the wall at the far end of the patch (first three stages)
  let vip = null;
  if (T.blocky) {
    vip = buildVipPad(wallX - side * 12, top.z0 - 12);
    group.add(vip);
  }

  // the stage's own things, off the middle lane and away from the patch and the board
  const free = (x, z, pad) => Math.abs(x) < WORLD.halfX - 6 - pad && Math.abs(x) > 20 + pad
    && !inRect(top, x, z, pad + 6) && !inRect(stair, x, z, pad + 10)
    && Math.hypot(x - fx, z - fz) > 12 + pad && z < zone.maxZ - 10 && z > zone.minZ + 10
    && (!vip || Math.hypot(x - vip.position.x, z - vip.position.z) > 12 + pad);
  const placed = [];
  const place = (n, pad, fn) => {
    for (let k = 0, tries = 0; k < n && tries < 400; tries++) {
      const x = (rand() * 2 - 1) * (WORLD.halfX - 10), z = zone.minZ + 12 + rand() * (zone.depth - 24);
      if (!free(x, z, pad) || placed.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + pad)) continue;
      placed.push({ x, z, r: pad });
      fn(x, z);
      k++;
    }
  };
  const updaters = [];
  const glow = new Voxels(); // things that glow (seams of light, embers, cracks of lava)
  T.decor(place, vox, physics, rand, glow, {
    zone, group, top, halfX: WORLD.halfX, wallH: WORLD.trackWallHeight || 72,
    mark: (x, z, r) => placed.push({ x, z, r }),
    onUpdate: (fn) => updaters.push(fn),
  });

  const mesh = vox.mesh({ flat: true });
  group.add(mesh);
  if (glow.positions.length) group.add(glow.mesh({ material: glowMaterial(), castShadow: false, receiveShadow: false }));

  return {
    spots, top, pillars, heightAt, home: { x: cx, z: cz }, y: HIGH,
    avoid: (x, z, pad = 0) => inRect(top, x, z, pad) || inRect(stair, x, z, pad),
    inWater: () => false,
    update() {
      const t = performance.now() / 1000;
      for (const c of circles) c.userData.update(t);
      for (const fn of updaters) fn(t);
      vip?.userData.update(t);
    },
  };
}

// ------------------------------------------------------------------ the protectors

// A protector keeps to the top of its platform, wandering between the boxes and stopping now and then.
// When a thief takes from it, BoxHunt drives it after them (down off the platform, standing on
// whatever ground is under it: groundY).
export class PlatformKeeper extends Guardian {
  constructor(scene, zone, stage, height, build) {
    super(scene, zone, { start: stage.home, walk: 5, run: 18 });
    this.height = height;
    // asleep: Z after Z floats up over its head
    this.zs = [0, 1, 2].map(() => {
      const z = makeBillboard([{ text: 'Z', size: 110, fill: '#5ab8ff', stroke: '#0e2a4a' }], 2.6);
      scene.add(z);
      return z;
    });
    this.stage = stage;
    this.target = this.pickTarget();
    build(this);
    // its own copies of its materials, so it alone glows red when it is angry
    this.mats = [];
    // (parts that light themselves, userData.glow, keep their own glow and are left out of this)
    this.body.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); if (!o.userData.glow) this.mats.push(o.material); } });
    fitHeight(this.root, height);
    // the hacking look round it: little cubes glitching about it and its light (red while it chases)
    {
      const s = this.root.scale.y || 1;
      const bb = new THREE.Box3().setFromObject(this.root), w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
      this.glitch = makeGlitchFx({ radius: (w * 0.62) / s, height: (height * 1.05) / s, color: KEEPER_GLOW[zone?.id % KEEPER_GLOW.length] || '#3aff5a', count: 30, size: (height * 0.06) / s });
      this.root.add(this.glitch.root);
    }
    // while it is angry it glows red itself (no ring or haze round it)
    this.angry = 0;
    this.root.position.set(this.pos.x, stage.y, this.pos.z);
  }

  groundY(x, z) { return this.stage.heightAt(x, z); }

  // The Zs over its head while it sleeps (hidden while it is awake).
  sleepZs(time, on) {
    const top = this.root.position.y + this.height + 1;
    this.zs.forEach((z, i) => {
      z.visible = on;
      if (!on) return;
      const k = (time * 0.4 + i / 3) % 1;
      z.position.set(this.pos.x + Math.sin(this.heading) * 2 + Math.sin(k * 6 + i) * 1.2 + k * 2.5, top + k * 6, this.pos.z + Math.cos(this.heading) * 2);
      z.scale.set(2.6 * (0.5 + k * 0.7) * 0.8, 2.6 * (0.5 + k * 0.7), 1);
      z.material.opacity = Math.sin(k * Math.PI);
    });
  }

  // Angry (chasing a thief): it turns red and glows. BoxHunt sets this.hunted; call every frame.
  updateAngry(dt, time) {
    const want = this.hunted ? 1 : 0;
    if (this.hunted) this.sleepZs(time, false);
    this.angry += (want - this.angry) * Math.min(1, dt * 4);
    const k = this.angry * (0.75 + 0.25 * Math.sin(time * 8));
    for (const m of this.mats) { m.emissive.setRGB(k * 0.85, 0, 0); }
    this.glitch?.setHeat(this.angry);
  }

  pickTarget() {
    if (!this.stage) return V(0, 0, 0);
    const t = this.stage.top, m = 7;
    return V(t.x0 + m + Math.random() * (t.x1 - t.x0 - 2 * m), 0, t.z0 + m + Math.random() * (t.z1 - t.z0 - 2 * m));
  }

  // Asleep on its platform among its boxes, facing the way thieves come, Zs floating up. (When it has
  // chased someone, BoxHunt walks it back home first.)
  update(dt, time) {
    const p = this.pos;
    this.heading += Math.atan2(Math.sin(-this.heading), Math.cos(-this.heading)) * Math.min(1, dt * 2);
    this.speed = 0;
    this.root.position.set(p.x, this.groundY(p.x, p.z), p.z);
    this.sleepZs(time, true);
    this.root.rotation.y = this.heading;
    this.phase += dt * (this.speed * 0.22 + (this.speed > 0.3 ? 0.4 : 0));
    this.strike = 0;
    this.animate(dt, time, null);
    this.updateAngry(dt, time);
  }
}

// Stage 1's protector: a big blocky white chicken with its eyes shut, an orange beak, a red wattle and
// comb, wings that flap and legs that strut. It pecks when it strikes.
export class Chicken extends PlatformKeeper {
  constructor(scene, zone, stage) {
    super(scene, zone, stage, 24, buildChicken);
  }
}

function buildChicken(k) {
  const W = '#f6f6f2', W2 = '#e2e4e6', ORANGE = '#ff9a1a', RED = '#e0282e', DARK = '#1e1a1a';
  const b = k.body;
  k.legs = [-1, 1].map((s) => {
    const j = joint(b, V(s * 1.4, 3.4, 0));
    part(j, 0.7, 3.2, 0.7, ORANGE, V(0, -1.6, 0));
    part(j, 1.8, 0.4, 2.2, ORANGE, V(0, -3.2, 0.5));
    return j;
  });
  part(b, 6, 5, 7, W, V(0, 5.8, 0));                   // the body
  part(b, 5.4, 1.2, 6, W2, V(0, 3.6, -0.2));            // its underside
  part(b, 4, 3.4, 2.2, W, V(0, 7.6, -4.2), V(-0.5, 0, 0)); // the tail feathers, up behind
  part(b, 3, 2.4, 1.6, W2, V(0, 9.2, -4.8), V(-0.7, 0, 0));
  k.wings = [-1, 1].map((s) => {
    const j = joint(b, V(s * 3.1, 7.4, 0.4));
    part(j, 0.9, 3.8, 5.4, W2, V(s * 0.3, -1.6, -0.4));
    part(j, 0.7, 2, 3.2, W, V(s * 0.6, -2.4, -1.8));
    return j;
  });
  k.head = joint(b, V(0, 8.2, 2.8));
  const h = k.head;
  part(h, 4.2, 4.6, 4.2, W, V(0, 2.3, 0.4));
  part(h, 2.8, 1.2, 2.2, ORANGE, V(0, 2.2, 3.4));        // the beak
  part(h, 2.4, 0.4, 1.8, '#e07a10', V(0, 1.6, 3.2));
  part(h, 1.3, 1.8, 0.7, RED, V(0, 0.9, 3.2));          // the wattle
  part(h, 0.9, 1.4, 2.8, RED, V(0, 5.1, 0.3));          // the comb
  part(h, 0.9, 0.9, 1.0, RED, V(0, 5.6, -0.8));
  for (const s of [-1, 1]) part(h, 1.2, 0.25, 0.2, DARK, V(s * 1.05, 3.3, 2.55), V(0, 0, s * 0.25)); // shut eyes
}

Chicken.prototype.animate = function animate(dt, time) {
  const walk = Math.min(1, this.speed / 6);
  const sw = Math.sin(this.phase * 6) * 0.7 * walk;
  this.legs[0].rotation.x = sw;
  this.legs[1].rotation.x = -sw;
  const flap = this.strike > 0 ? Math.sin(time * 30) * 0.9 * this.strike : Math.sin(time * 2) * 0.05;
  this.wings[0].rotation.z = -flap - 0.05;
  this.wings[1].rotation.z = flap + 0.05;
  this.head.rotation.x = this.strike * 0.9 + Math.sin(this.phase * 6) * 0.12 * walk + Math.max(0, Math.sin(time * 0.7) - 0.92) * 4;
  this.body.position.y = Math.abs(Math.sin(this.phase * 6)) * 0.3 * walk;
};

// Stage 2's protector: a big lavender touch phone come to life. Its face fills its glowing screen: a
// dim lock screen with a clock and a sleepy face while it sleeps, then a red THIEF ALERT and a furious
// face when someone takes a box. Smooth white robot limbs with lavender joints, cartoon glove hands,
// and high-top sneakers. It swipes at a thief when it strikes.
export class TouchPhone extends PlatformKeeper {
  constructor(scene, zone, stage) {
    super(scene, zone, stage, 24, buildTouchPhone);
    // the screen lights itself, so it keeps out of the red angry glow (its alert face is red already)
    const sm = this.screen.material;
    this.mats = this.mats.filter((m) => m !== sm);
  }
}

// A rounded rectangle path (canvas).
function rrPath(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// The touch screen's face, drawn smooth and bright (one texture per mood, shared by all).
const touchFaces = {};
function touchFace(mood) {
  if (touchFaces[mood]) return touchFaces[mood];
  const W = 384, H = 803, angry = mood === 'angry';
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  // the wallpaper, with two soft glows
  const bg = g.createLinearGradient(0, 0, 0, H);
  (angry ? ['#ff5a40', '#c8141e', '#4a0410'] : ['#1c2a5e', '#3e2278', '#140f3a']).forEach((c, i) => bg.addColorStop(i / 2, c));
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of angry ? [[60, 260, 260, 'rgba(255,200,60,0.35)'], [340, 700, 300, 'rgba(255,40,80,0.35)']]
    : [[70, 220, 260, 'rgba(90,180,255,0.30)'], [330, 690, 300, 'rgba(255,110,220,0.28)']]) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
  }
  // the status bar: the time, the camera pill, wifi and the battery
  g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = `700 28px ${FONT_UI}`; g.fillText('12:00', 34, 40);
  g.fillStyle = '#05060a'; rrPath(g, W / 2 - 62, 20, 124, 38, 19); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(282, 52, 8 + i * 8, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke(); }
  g.lineWidth = 3; rrPath(g, 304, 30, 46, 22, 6); g.stroke();
  g.fillStyle = angry ? '#ffd23a' : '#7dff5a'; rrPath(g, 308, 34, angry ? 12 : 34, 14, 3); g.fill();
  g.fillStyle = '#ffffff'; g.fillRect(352, 37, 4, 8);

  const eye = (x, y) => {
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, 54, 60, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#14081a'; g.beginPath(); g.arc(x + (x < W / 2 ? 12 : -12), y + 12, 26, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + (x < W / 2 ? 4 : -20), y + 2, 8, 0, Math.PI * 2); g.fill();
  };
  if (angry) {
    // a notification banner, then the furious face
    g.fillStyle = 'rgba(255,255,255,0.94)'; rrPath(g, 22, 100, W - 44, 112, 28); g.fill();
    g.fillStyle = '#e0141e'; g.beginPath(); g.arc(76, 156, 30, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `900 40px ${FONT_UI}`; g.fillText('!', 76, 158);
    g.textAlign = 'left'; g.fillStyle = '#c8141e'; g.font = `900 34px ${FONT_UI}`; g.fillText('THIEF ALERT', 120, 140);
    g.fillStyle = '#3a2a30'; g.font = `600 24px ${FONT_UI}`; g.fillText('Put that box back!', 120, 178);
    eye(122, 440); eye(262, 440);
    g.strokeStyle = '#1a0408'; g.lineWidth = 26; g.lineCap = 'round';
    g.beginPath(); g.moveTo(56, 350); g.lineTo(170, 398); g.stroke();
    g.beginPath(); g.moveTo(328, 350); g.lineTo(214, 398); g.stroke();
    // gritted teeth
    g.fillStyle = '#ffffff'; rrPath(g, 104, 566, 176, 64, 24); g.fill();
    g.strokeStyle = '#3a0610'; g.lineWidth = 7; rrPath(g, 104, 566, 176, 64, 24); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(108, 598); g.lineTo(276, 598);
    for (const x of [148, 192, 236]) { g.moveTo(x, 568); g.lineTo(x, 628); }
    g.stroke();
  } else {
    // a lock screen: a big clock, then a sleepy face with rosy cheeks, snoring
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.textAlign = 'center';
    g.font = `300 112px ${FONT_UI}`; g.fillText('12:00', W / 2, 180);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = `600 26px ${FONT_UI}`; g.fillText('Do Not Disturb', W / 2, 248);
    g.strokeStyle = '#ffffff'; g.lineWidth = 16; g.lineCap = 'round';
    for (const x of [122, 262]) { g.beginPath(); g.arc(x, 425, 40, 0.15, Math.PI - 0.15); g.stroke(); }
    g.fillStyle = 'rgba(255,120,190,0.45)';
    for (const x of [96, 288]) { g.beginPath(); g.ellipse(x, 505, 34, 20, 0, 0, Math.PI * 2); g.fill(); }
    g.lineWidth = 9; g.beginPath(); g.ellipse(W / 2, 560, 16, 20, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = `800 44px ${FONT_UI}`; g.fillText('z', 300, 340);
    g.font = `800 62px ${FONT_UI}`; g.fillText('Z', 336, 290);
  }
  // the home bar
  g.fillStyle = 'rgba(255,255,255,0.85)'; rrPath(g, W / 2 - 66, H - 34, 132, 10, 5); g.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return (touchFaces[mood] = tex);
}

// A flat rounded rectangle facing +z, w x h, with its picture stretched over it (0..1 uvs).
function roundRectGeo(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ShapeGeometry(s, 8);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return geo;
}

// One smooth piece (any geometry) in a shared material.
function piece(parent, geo, color, pos, rot = null, rough = 0.5, extra = {}) {
  const m = new THREE.Mesh(geo, partMat(color, rough, extra));
  m.position.copy(pos);
  if (rot) m.rotation.set(rot.x, rot.y, rot.z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function buildTouchPhone(k) {
  const LAV = '#9a7ae8', LAV2 = '#7a58d0', LAV3 = '#c4b0f8', GLASS = '#07080e', WHITE = '#f6f4fc', WHITE2 = '#e2def0';
  const DEEP = '#3a2290', SOLE = '#ffffff';
  const rbox = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r);
  const ball = (r) => new THREE.SphereGeometry(r, 18, 14);
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
  const cyl = (r, h) => new THREE.CylinderGeometry(r, r, h, 24);
  const FRONT = V(Math.PI / 2, 0, 0); // a cylinder turned to face forwards
  const b = k.body;

  // ---- the legs: hip, thigh, knee (it bends), shin and a high-top sneaker
  k.legs = []; k.knees = [];
  for (const s of [-1, 1]) {
    const j = joint(b, V(s * 1.7, 8, 0));
    piece(j, ball(0.95), LAV2, V(0, 0, 0));
    piece(j, cap(0.75, 2.2), WHITE, V(0, -1.75, 0));
    const kn = joint(j, V(0, -3.4, 0));
    piece(kn, ball(0.88), LAV, V(0, 0, 0));
    piece(kn, cap(0.7, 1.8), WHITE, V(0, -1.4, 0));
    // the sneaker (its sole flat on the ground at the knee's -4.6)
    piece(kn, rbox(2.5, 0.75, 4.3, 0.3), SOLE, V(0, -4.22, 0.5));
    piece(kn, rbox(2.55, 0.28, 4.35, 0.12), LAV, V(0, -3.9, 0.5));
    piece(kn, rbox(2.25, 1.7, 3.7, 0.55), DEEP, V(0, -3.0, 0.3));
    piece(kn, rbox(2.05, 1.0, 1.5, 0.45), WHITE, V(0, -3.35, 1.55));
    piece(kn, rbox(2.35, 1.3, 2.5, 0.5), WHITE, V(0, -2.0, -0.25));    // the high-top collar
    for (let i = 0; i < 3; i++) part(kn, 1.4, 0.16, 0.3, SOLE, V(0, -2.15 - i * 0.22, 0.75 + i * 0.42), V(0.35, 0, 0)); // laces
    for (const sx of [-1, 1]) piece(kn, rbox(0.14, 0.45, 2.6, 0.06), LAV3, V(sx * 1.13, -3.0, 0.2), V(0, 0, 0)); // side stripes
    piece(kn, rbox(0.9, 1.2, 0.35, 0.15), '#ff4a8a', V(0, -2.2, -1.5)); // the pull tab
    k.legs.push(j); k.knees.push(kn);
  }

  // ---- the phone (the torso), hung from the hips so it can sway
  const t = k.torso = joint(b, V(0, 8, 0));
  piece(t, rbox(3.8, 1.4, 1.3, 0.45), LAV2, V(0, 0.5, 0));                    // the hip joint
  piece(t, rbox(7.2, 14.4, 1.4, 0.68), LAV, V(0, 8.6, 0), null, 0.3, { metalness: 0.3 }); // the body
  piece(t, roundRectGeo(6.95, 14.15, 0.62), GLASS, V(0, 8.6, 0.705), null, 0.1); // the black glass
  const screen = new THREE.Mesh(roundRectGeo(6.5, 13.6, 0.45), new THREE.MeshStandardMaterial({
    color: '#3a3a3a', map: touchFace('sleep'), emissive: '#ffffff', emissiveMap: touchFace('sleep'), emissiveIntensity: 0.6, roughness: 0.12,
  }));
  screen.position.set(0, 8.6, 0.712);
  t.add(screen);
  k.screen = screen;
  // the side buttons: power on the right, volume up and down on the left
  piece(t, rbox(0.32, 2.0, 0.5, 0.14), LAV2, V(3.64, 11.4, 0));
  for (const y of [12.4, 10.6]) piece(t, rbox(0.32, 1.4, 0.5, 0.14), LAV2, V(-3.64, y, 0));
  piece(t, rbox(1.3, 0.2, 0.36, 0.09), GLASS, V(0, 1.39, 0));               // the charging port
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) piece(t, cyl(0.08, 0.2), GLASS, V(s * (1.2 + i * 0.3), 1.4, 0)); // speaker holes
  // the back: a raised camera block with three lenses and a flash
  piece(t, rbox(3.3, 3.3, 0.5, 0.62), LAV2, V(1.6, 13.6, -0.82));
  for (const [x, y] of [[0.95, 14.25], [0.95, 12.95], [2.25, 13.6]]) {
    piece(t, cyl(0.62, 0.3), LAV3, V(x, y, -1.15), FRONT, 0.3, { metalness: 0.4 });
    piece(t, cyl(0.46, 0.34), GLASS, V(x, y, -1.17), FRONT, 0.05);
    piece(t, cyl(0.18, 0.36), '#2a3a8a', V(x, y, -1.18), FRONT, 0.05);
  }
  piece(t, cyl(0.2, 0.3), '#fff4d0', V(2.3, 14.6, -1.12), FRONT, 0.2);
  piece(t, rbox(1.6, 1.6, 0.06, 0.03), LAV3, V(-1.0, 7.4, -0.72));         // a little logo-less badge

  // ---- the arms: shoulder, upper arm, elbow, forearm and a puffy cartoon glove
  k.arms = [-1, 1].map((s) => {
    const sh = joint(t, V(s * 3.95, 12.4, 0));
    piece(sh, ball(0.9), LAV2, V(s * 0.35, 0, 0));
    piece(sh, cap(0.6, 2.0), WHITE, V(s * 0.35, -1.65, 0));
    const el = joint(sh, V(s * 0.35, -3.2, 0));
    piece(el, ball(0.72), LAV, V(0, 0, 0));
    piece(el, cap(0.6, 1.7), WHITE, V(0, -1.4, 0));
    const hand = joint(el, V(0, -2.9, 0));
    piece(hand, new THREE.TorusGeometry(0.75, 0.32, 10, 20), WHITE2, V(0, -0.1, 0), V(Math.PI / 2, 0, 0)); // the glove's cuff
    const palm = piece(hand, ball(1.05), WHITE, V(0, -1.15, 0.05));
    palm.scale.set(1, 1.05, 0.78);
    for (const x of [-0.55, 0, 0.55]) piece(hand, cap(0.3, 0.75), WHITE, V(x, -2.25, 0.3), V(0.35, 0, 0)); // three fingers
    piece(hand, cap(0.3, 0.7), WHITE, V(-s * 0.95, -1.0, 0.35), V(0, 0, s * 0.9));                         // and a thumb
    for (const x of [-0.4, 0, 0.4]) part(hand, 0.08, 0.7, 0.06, WHITE2, V(x, -0.95, -0.8));              // stitching on the back
    return { sh, el, hand, s };
  });
}

TouchPhone.prototype.animate = function animate(dt, time) {
  const walk = Math.min(1, this.speed / 6);
  const ph = this.phase * 5;
  const sw = Math.sin(ph) * 0.6 * walk;
  const awake = Math.min(1, this.angry ?? 0);
  this.legs[0].rotation.x = sw;
  this.legs[1].rotation.x = -sw;
  this.knees[0].rotation.x = Math.max(0, -Math.sin(ph)) * 0.9 * walk;   // the back leg's knee bends
  this.knees[1].rotation.x = Math.max(0, Math.sin(ph)) * 0.9 * walk;
  // the screen: a dim lock screen asleep, the bright alert when it hunts a thief
  const sm = this.screen.material, face = touchFace(this.hunted ? 'angry' : 'sleep');
  if (sm.map !== face) { sm.map = face; sm.emissiveMap = face; }
  sm.emissiveIntensity = 0.55 + awake * (0.45 + Math.sin(time * 10) * 0.08);
  // asleep its arms hang; awake it holds its gloves up; striking, the right one swipes across
  this.arms.forEach(({ sh, el, hand, s }, i) => {
    const swipe = s > 0 ? this.strike : this.strike * 0.25;
    sh.rotation.x = -(0.08 + awake * 0.55) + (i ? sw : -sw) * 0.75 - swipe * 1.2;
    sh.rotation.z = s * (0.2 + awake * 0.3) - s * swipe * 0.9;
    el.rotation.x = -(0.3 + awake * 0.75) + swipe * 0.5 + Math.sin(time * 1.2 + i) * 0.03;
    hand.rotation.z = s * (Math.sin(time * 0.9 + i) * 0.05 * (1 - awake) + swipe * 0.4);
  });
  // it breathes and sways in its sleep, leans in as it runs, and bobs with each step
  this.torso.rotation.z = Math.sin(time * 0.75) * 0.04 * (1 - awake) + Math.sin(ph) * 0.05 * walk;
  this.torso.rotation.x = awake * 0.1 * walk + this.strike * 0.15 + (1 - awake) * 0.06;
  this.torso.scale.y = 1 + Math.sin(time * 1.5) * 0.012 * (1 - awake);
  this.body.position.y = Math.abs(Math.sin(ph)) * 0.4 * walk;
};

// Stage 3's protector: a big snail with a soft pink body, eye stalks and a heavy dark shell with a
// square spiral on each side. It rears its head when it strikes.
export class Snail extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 18, buildSnail); }
}

function buildSnail(k) {
  const SKIN = '#f2b8ae', SKIN2 = '#e09a90', SHELL = ['#34343e', '#4a4a56', '#22222a', '#5a5a68'];
  const b = k.body;
  part(b, 5, 2.2, 13, SKIN, V(0, 1.1, 0.5));                       // the foot it slides on
  part(b, 5.4, 0.6, 13.4, SKIN2, V(0, 0.3, 0.5));
  k.head = joint(b, V(0, 2.2, 6));
  part(k.head, 4.2, 5, 3.4, SKIN, V(0, 2.4, 0.6));                 // the neck and head, raised
  part(k.head, 3.6, 0.3, 0.2, '#2a1a1a', V(0, 3.2, 2.35));          // a sleepy mouth line
  k.stalks = [-1, 1].map((s) => {
    const j = joint(k.head, V(s * 1.2, 4.9, 0.6));
    part(j, 0.6, 2.6, 0.6, SKIN2, V(0, 1.3, 0));
    part(j, 1.1, 1.1, 1.1, '#1e1a1a', V(0, 2.8, 0));               // shut eye bulbs
    return j;
  });
  // the shell: stacked rings, each a shade different, making a square spiral on both sides
  const sh = joint(b, V(0, 2.2, -1.8));
  k.shell = sh;
  for (let r = 0; r < 5; r++) {
    const w = 10 - r * 1.9;
    part(sh, 6.2 - r * 0.12, w, w, SHELL[r % SHELL.length], V(0, 4.6 - r * 0.15 + r * 0.9, -r * 0.35));
  }
  part(sh, 6.4, 1.4, 1.4, '#f2b8ae', V(0, 9.2, -1.6));
}

Snail.prototype.animate = function animate(dt, time) {
  const breathe = Math.sin(time * 1.6) * 0.04;
  this.body.scale.set(1, 1 + breathe, 1 - breathe * 0.5);
  this.head.rotation.x = -this.strike * 0.7 + Math.sin(time * 0.9) * 0.05;
  this.stalks.forEach((s, i) => { s.rotation.z = Math.sin(time * 2 + i * 2) * 0.15 * (this.hunted ? 2 : 1); });
  this.shell.rotation.z = Math.sin(this.phase * 3) * 0.04;
};

// ---- the first three stages' protectors: big blocky Bloxity-style characters (a square head, a
// box torso, two arms and two legs that swing from the shoulders and hips), each in its own colours.
// They sleep standing, head bowed, eyes shut; when a thief takes an egg they wake and punch.

// look: { skin, shirt, pants, shoes, face, hair?, bun?, belt?, extra?(k, head, torso) }
function buildBlockyAvatar(k, look) {
  const b = k.body;
  // proportions in avatar units: legs 2 tall, torso 2 x 2 x 1, arms 1 x 2 x 1, head 1.25 cube
  const U = 2;
  const legY = 2 * U, torsoY = legY + 2 * U;
  k.legs = [-1, 1].map((s) => {
    const j = joint(b, V(s * 0.5 * U, legY, 0));
    part(j, 0.98 * U, 1.6 * U, 0.98 * U, look.pants, V(0, -0.8 * U, 0));
    part(j, 1.0 * U, 0.4 * U, 1.08 * U, look.shoes, V(0, -1.8 * U, 0.04 * U));
    return j;
  });
  const torso = joint(b, V(0, legY, 0));
  part(torso, 2 * U, 2 * U, 1 * U, look.shirt, V(0, U, 0));
  if (look.belt) part(torso, 2.04 * U, 0.22 * U, 1.04 * U, look.belt, V(0, 0.15 * U, 0));
  k.arms = [-1, 1].map((s) => {
    const j = joint(b, V(s * 1.5 * U, torsoY - 0.25 * U, 0));
    part(j, 0.98 * U, 1.2 * U, 0.98 * U, look.sleeve || look.shirt, V(0, -0.45 * U, 0));
    part(j, 0.96 * U, 0.8 * U, 0.96 * U, look.skin, V(0, -1.45 * U, 0));
    return j;
  });
  k.head = joint(b, V(0, torsoY, 0));
  const h = k.head;
  part(h, 0.6 * U, 0.2 * U, 0.6 * U, look.skin, V(0, 0.1 * U, 0));         // the neck
  part(h, 1.25 * U, 1.25 * U, 1.25 * U, look.skin, V(0, 0.82 * U, 0));       // the head
  const F = 0.63 * U + 0.01;                                                  // the face's front
  // shut eyes (little dark lines) and a small mouth
  k.eyes = [-1, 1].map((s) => part(h, 0.26 * U, 0.06 * U, 0.04, look.face, V(s * 0.26 * U, 0.92 * U, F)));
  k.mouth = part(h, 0.3 * U, 0.06 * U, 0.04, look.face, V(0, 0.55 * U, F));
  look.extra?.(k, h, torso, U);
}

// Stage 1 (forest): a woman with her hair tied up in a round bun on top of her head, a fringe over her
// brow and a lock down each side; a green jacket, brown trousers and boots.
export class ForestKeeper extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 34, buildForestKeeper); }
}
function buildForestKeeper(k) {
  const HAIR = '#6a3a1e', HAIR2 = '#7e4826';
  buildBlockyAvatar(k, {
    skin: '#f2c9a0', shirt: '#3aa64a', sleeve: '#2f8f3e', pants: '#6e4a2c', shoes: '#3a2616', belt: '#c8963a', face: '#3a1e14',
    extra(k, h, torso, U) {
      part(h, 1.35 * U, 0.3 * U, 1.35 * U, HAIR, V(0, 1.5 * U, -0.02 * U));   // hair over the top
      part(h, 1.35 * U, 0.3 * U, 0.3 * U, HAIR2, V(0, 1.3 * U, 0.55 * U));    // the fringe
      part(h, 1.35 * U, 1.1 * U, 0.3 * U, HAIR, V(0, 0.95 * U, -0.62 * U));   // the back
      for (const s of [-1, 1]) part(h, 0.22 * U, 0.9 * U, 0.6 * U, HAIR2, V(s * 0.68 * U, 1.0 * U, 0.1 * U)); // side locks
      part(h, 0.55 * U, 0.18 * U, 0.55 * U, '#ff6a8a', V(0, 1.72 * U, -0.1 * U)); // a pink hair tie
      k.bun = joint(h, V(0, 1.8 * U, -0.1 * U));                                // the bun
      part(k.bun, 0.8 * U, 0.7 * U, 0.8 * U, HAIR, V(0, 0.35 * U, 0));
      part(k.bun, 0.55 * U, 0.2 * U, 0.55 * U, HAIR2, V(0, 0.78 * U, 0));
      for (const s of [-1, 1]) part(h, 0.16 * U, 0.08 * U, 0.04, '#ff9a9a', V(s * 0.42 * U, 0.7 * U, 0.63 * U + 0.01)); // rosy cheeks
      part(torso, 0.25 * U, 1.9 * U, 0.04, '#e8d8a8', V(0, U, 0.5 * U + 0.01)); // the jacket's zip
    },
  });
}

// Stage 2 (rocky): a yellow character, yellow all over, in a grey miner's waistcoat with a stone-grey
// hard hat and dark grey trousers.
export class YellowKeeper extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 36, buildYellowKeeper); }
}
function buildYellowKeeper(k) {
  buildBlockyAvatar(k, {
    skin: '#ffd23a', shirt: '#ffd23a', sleeve: '#ffd23a', pants: '#5a5e66', shoes: '#2e3036', belt: '#3a3e44', face: '#2a1e0a',
    extra(k, h, torso, U) {
      for (const s of [-1, 1]) part(torso, 0.7 * U, 1.9 * U, 1.06 * U, '#8a9098', V(s * 0.66 * U, 1.02 * U, 0)); // the waistcoat
      part(torso, 0.3 * U, 0.3 * U, 0.04, '#ff8a1a', V(-0.66 * U, 1.5 * U, 0.53 * U + 0.01)); // a badge
      part(h, 1.45 * U, 0.2 * U, 1.6 * U, '#9aa0a8', V(0, 1.47 * U, 0.08 * U)); // the hard hat's brim
      part(h, 1.3 * U, 0.45 * U, 1.3 * U, '#b0b6be', V(0, 1.75 * U, 0));
      glowPart(h, 0.3 * U, 0.25 * U, 0.1 * U, '#ffe066', V(0, 1.75 * U, 0.66 * U), 0.6); // its lamp
    },
  });
}

// Stage 3 (sandy): a red character, red all over, with a sand-coloured scarf round its neck and a
// darker red stripe down its trousers.
export class RedKeeper extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 38, buildRedKeeper); }
}
function buildRedKeeper(k) {
  buildBlockyAvatar(k, {
    skin: '#e8282e', shirt: '#d81e26', sleeve: '#e8282e', pants: '#b8161e', shoes: '#5a0a0e', belt: '#7a0c12', face: '#2a0608',
    extra(k, h, torso, U) {
      part(torso, 1.6 * U, 0.3 * U, 1.1 * U, '#f2cd68', V(0, 1.9 * U, 0));     // the scarf
      part(torso, 0.4 * U, 0.8 * U, 0.1 * U, '#e6bc58', V(0.5 * U, 1.4 * U, 0.55 * U));
      for (const l of k.legs) part(l, 0.12 * U, 1.6 * U, 0.04, '#7a0c12', V(0, -0.8 * U, 0.49 * U + 0.01)); // stripes
    },
  });
}

// One way to move for all three: legs and arms swing as it walks, head bowed asleep, a punch to strike.
function blockyAnimate(dt, time) {
  const walk = Math.min(1, this.speed / 6);
  const sw = Math.sin(this.phase * 5) * 0.8 * walk;
  this.legs[0].rotation.x = sw;
  this.legs[1].rotation.x = -sw;
  const idle = Math.sin(time * 1.2) * 0.04;
  this.arms[0].rotation.x = -sw * 0.9 + idle;
  this.arms[1].rotation.x = sw * 0.9 - idle - this.strike * 1.9;           // the right arm punches out
  this.arms[0].rotation.z = -0.06; this.arms[1].rotation.z = 0.06;
  const awake = this.hunted || walk > 0.1;
  this.head.rotation.x = awake ? 0 : 0.28 + Math.sin(time * 0.8) * 0.05;     // head bowed while it sleeps
  this.head.rotation.y = this.hunted ? Math.sin(time * 2.5) * 0.3 : 0;
  // eyes open (tall) when it is awake, shut lines asleep
  for (const e of this.eyes) e.scale.y = awake ? 3.2 : 1;
  this.body.position.y = Math.abs(Math.sin(this.phase * 5)) * 0.35 * walk;
  if (this.bun) this.bun.rotation.z = Math.sin(time * 1.5) * 0.05 + sw * 0.08;
}
ForestKeeper.prototype.animate = blockyAnimate;
YellowKeeper.prototype.animate = blockyAnimate;
RedKeeper.prototype.animate = blockyAnimate;

// ---- The two bonus stages' protectors (Jungle Bonus, Swamp Bonus): skeleton zombies, no clothes,
// each in its own hat. A human skull for a head (deep black eye sockets with glowing pupils, a nose
// hole, a grin of teeth, a hanging jaw, cracks), a bare rib cage round the spine with the dark insides
// showing between the ribs, a pelvis, and bony arms and legs. Lumps of rotten flesh still cling here
// and there, and the bones stick out of them: a broken bone pokes out of one arm, the knees and
// elbows are bare knobs, the hands and feet are bony fingers and toes. Asleep, they slump with their
// arms hanging forward; awake, they stagger after the thief with both arms stretched out in front.

// look: { bone, bone2 (the joints, a shade darker), flesh, flesh2, eye }
function skeletonZombie(k, look, hat) {
  const b = k.body, U = 2;
  const B = look.bone, B2 = look.bone2, FL = look.flesh, FL2 = look.flesh2, HOLE = '#140c0c', GUTS = '#4a1616';
  const legY = 2 * U, torsoY = legY + 2 * U;

  // the legs: a hip ball, the bare thigh bone, a knee knob, two shin bones, a foot of bones and toes.
  // Rotten flesh still hangs on the left shin and the right thigh.
  k.legs = [-1, 1].map((s) => {
    const j = joint(b, V(s * 0.48 * U, legY, 0));
    part(j, 0.56 * U, 0.3 * U, 0.56 * U, B2, V(0, -0.12 * U, 0));
    part(j, 0.32 * U, 0.75 * U, 0.32 * U, B, V(0, -0.6 * U, 0));
    part(j, 0.48 * U, 0.3 * U, 0.5 * U, B2, V(0, -1.02 * U, 0.03 * U));
    for (const t of [-1, 1]) part(j, 0.17 * U, 0.66 * U, 0.2 * U, B, V(t * 0.12 * U, -1.47 * U, 0));
    if (s < 0) {
      part(j, 0.58 * U, 0.42 * U, 0.56 * U, FL, V(0.02 * U, -1.36 * U, 0));
      part(j, 0.3 * U, 0.16 * U, 0.4 * U, FL2, V(-0.1 * U, -1.62 * U, 0.06 * U));    // a ragged strip below
    } else {
      part(j, 0.56 * U, 0.4 * U, 0.56 * U, FL, V(0, -0.5 * U, 0));
      part(j, 0.2 * U, 0.2 * U, 0.58 * U, FL2, V(0.2 * U, -0.75 * U, 0));
    }
    part(j, 0.56 * U, 0.2 * U, 0.8 * U, B2, V(0, -1.9 * U, 0.12 * U));               // the foot
    for (const t of [-1, 0, 1]) part(j, 0.13 * U, 0.14 * U, 0.26 * U, B, V(t * 0.19 * U, -1.93 * U, 0.62 * U));
    return j;
  });

  // the body: the pelvis, the spine, the dark insides, the ribs round them, the breast bone, the
  // collar bones and shoulder blades, and a lump of rotten flesh over one side of the chest
  const torso = joint(b, V(0, legY, 0));
  part(torso, 1.55 * U, 0.42 * U, 0.78 * U, B2, V(0, 0.12 * U, 0));
  for (const s of [-1, 1]) part(torso, 0.34 * U, 0.26 * U, 0.04, HOLE, V(s * 0.42 * U, 0.14 * U, 0.4 * U));
  for (let i = 0; i < 8; i++) part(torso, (i % 2 ? 0.28 : 0.34) * U, 0.2 * U, 0.34 * U, i % 2 ? B2 : B, V(0, (0.42 + i * 0.22) * U, -0.22 * U));
  part(torso, 1.3 * U, 1.0 * U, 0.5 * U, GUTS, V(0, 1.42 * U, -0.02 * U));
  for (let i = 0; i < 5; i++) {
    const y = (0.98 + i * 0.22) * U, w = (1.45 + i * 0.09) * U;               // the ribs widen upwards
    for (const s of [-1, 1]) {
      part(torso, w / 2 - 0.08 * U, 0.12 * U, 0.12 * U, B, V(s * (w / 4 + 0.04 * U), y, 0.4 * U));
      part(torso, 0.12 * U, 0.12 * U, 0.82 * U, B, V(s * w / 2, y, 0));
    }
    part(torso, w, 0.12 * U, 0.12 * U, B2, V(0, y, -0.4 * U));
  }
  part(torso, 0.2 * U, 0.95 * U, 0.14 * U, B2, V(0, 1.42 * U, 0.42 * U));
  for (const s of [-1, 1]) {
    part(torso, 0.95 * U, 0.14 * U, 0.16 * U, B, V(s * 0.5 * U, 2.0 * U, 0.3 * U), V(0, 0, s * 0.12));
    part(torso, 0.6 * U, 0.6 * U, 0.1 * U, B2, V(s * 0.5 * U, 1.7 * U, -0.45 * U));
  }
  part(torso, 0.62 * U, 0.75 * U, 0.86 * U, FL, V(-0.66 * U, 1.62 * U, 0.02 * U));
  part(torso, 0.3 * U, 0.3 * U, 0.4 * U, FL2, V(-0.5 * U, 1.18 * U, 0.26 * U));
  part(torso, 0.5 * U, 0.28 * U, 0.3 * U, FL2, V(0.32 * U, 0.6 * U, 0.2 * U));   // a strip over the belly

  // the arms: a shoulder ball, rotten flesh round the upper arm with the bone coming out of it,
  // an elbow knob, two forearm bones and a bony hand. A broken bone sticks out of the right arm.
  k.arms = [-1, 1].map((s) => {
    const j = joint(b, V(s * 1.12 * U, torsoY - 0.22 * U, 0));
    part(j, 0.46 * U, 0.42 * U, 0.46 * U, B2, V(0, -0.05 * U, 0));
    part(j, 0.58 * U, 0.6 * U, 0.58 * U, FL, V(0, -0.4 * U, 0));
    part(j, 0.4 * U, 0.2 * U, 0.4 * U, FL2, V(s * 0.08 * U, -0.74 * U, 0.06 * U));
    part(j, 0.24 * U, 1.0 * U, 0.24 * U, B, V(0, -0.6 * U, 0));
    part(j, 0.36 * U, 0.26 * U, 0.36 * U, B2, V(0, -1.12 * U, 0));
    for (const t of [-1, 1]) part(j, 0.13 * U, 0.75 * U, 0.15 * U, B, V(t * 0.09 * U, -1.6 * U, 0));
    if (s > 0) {
      part(j, 0.15 * U, 0.6 * U, 0.15 * U, B, V(0.36 * U, -0.36 * U, 0.12 * U), V(0, 0, 0.95));
      part(j, 0.1 * U, 0.2 * U, 0.1 * U, B2, V(0.6 * U, -0.16 * U, 0.12 * U), V(0, 0, 0.6));  // its jagged end
    } else {
      part(j, 0.38 * U, 0.3 * U, 0.38 * U, FL, V(0, -1.52 * U, 0));         // a scrap left on the forearm
    }
    part(j, 0.4 * U, 0.24 * U, 0.3 * U, B2, V(0, -2.07 * U, 0));
    for (const t of [-1, 0, 1]) part(j, 0.08 * U, 0.36 * U, 0.08 * U, B, V(t * 0.13 * U, -2.36 * U, 0.05 * U));
    part(j, 0.08 * U, 0.26 * U, 0.08 * U, B, V(-s * 0.24 * U, -2.2 * U, 0.12 * U), V(0, 0, -s * 0.5));
    return j;
  });

  // the head: a human skull on a neck of bone
  k.head = joint(b, V(0, torsoY, 0));
  const h = k.head;
  part(h, 0.3 * U, 0.3 * U, 0.3 * U, B2, V(0, 0.12 * U, -0.06 * U));
  part(h, 1.28 * U, 0.96 * U, 1.28 * U, B, V(0, 0.95 * U, -0.02 * U));      // the cranium
  part(h, 1.0 * U, 0.34 * U, 1.08 * U, B, V(0, 0.32 * U, 0.06 * U));        // the face below the eyes
  for (const s of [-1, 1]) part(h, 0.24 * U, 0.2 * U, 0.3 * U, B2, V(s * 0.5 * U, 0.5 * U, 0.42 * U));   // cheek bones
  const F = 0.62 * U + 0.012;                                                // the front of the skull
  for (const s of [-1, 1]) part(h, 0.42 * U, 0.4 * U, 0.05, HOLE, V(s * 0.27 * U, 0.86 * U, F));
  k.eyes = [-1, 1].map((s) => glowPart(h, 0.14 * U, 0.07 * U, 0.05, look.eye, V(s * 0.27 * U, 0.84 * U, F + 0.03), 1.6));
  part(h, 0.16 * U, 0.2 * U, 0.05, HOLE, V(0, 0.58 * U, F));                // the nose hole
  for (let i = 0; i < 6; i++) part(h, 0.11 * U, 0.14 * U, 0.06, '#fffaf0', V((-0.3 + i * 0.12) * U, 0.22 * U, 0.6 * U + 0.03));
  // the jaw hangs from the back of the skull, its own row of teeth
  k.jaw = joint(h, V(0, 0.2 * U, -0.3 * U));
  part(k.jaw, 0.92 * U, 0.2 * U, 0.98 * U, B2, V(0, -0.12 * U, 0.36 * U));
  for (let i = 0; i < 5; i++) part(k.jaw, 0.11 * U, 0.12 * U, 0.06, '#fffaf0', V((-0.24 + i * 0.12) * U, 0.02 * U, 0.86 * U));
  k.mouth = k.jaw;
  // cracks, and a scrap of rotten flesh still stuck to one side of the head
  part(h, 0.05 * U, 0.4 * U, 0.04, '#6a5a48', V(0.36 * U, 1.22 * U, F), V(0, 0, 0.45));
  part(h, 0.05 * U, 0.22 * U, 0.04, '#6a5a48', V(0.27 * U, 1.08 * U, F), V(0, 0, -0.3));
  part(h, 0.04, 0.6 * U, 0.75 * U, FL, V(-0.64 * U - 0.012, 0.88 * U, -0.12 * U));
  part(h, 0.04, 0.22 * U, 0.3 * U, FL2, V(-0.64 * U - 0.02, 0.6 * U, 0.1 * U));
  hat(k, h, U, torso);
}

// The Jungle Bonus zombie: a skeleton in a wide orange straw hat with a red band, green rotten flesh
// clinging to it, red glowing eyes.
export class FarmerZombie extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 30, buildFarmerZombie); }
}
function buildFarmerZombie(k) {
  skeletonZombie(k, { bone: '#efe6cc', bone2: '#d6caa8', flesh: '#6e9a3a', flesh2: '#4e7428', eye: '#ff3a2a' }, (k, h, U) => {
    // the hat: a wide flat brim turned up at the sides, a crown with a dent, a red band
    const STRAW = '#f09a32', STRAW2 = '#d8822a', BAND = '#c8262a';
    const hat = joint(h, V(0, 1.42 * U, 0));
    hat.rotation.z = -0.12;
    part(hat, 2.3 * U, 0.14 * U, 2.0 * U, STRAW, V(0, 0, 0.05 * U));
    for (const s of [-1, 1]) part(hat, 0.3 * U, 0.34 * U, 2.0 * U, STRAW2, V(s * 1.15 * U, 0.12 * U, 0.05 * U), V(0, 0, s * 0.5));
    part(hat, 1.35 * U, 0.62 * U, 1.3 * U, STRAW, V(0, 0.38 * U, 0));
    part(hat, 1.38 * U, 0.2 * U, 1.33 * U, BAND, V(0, 0.18 * U, 0));
    part(hat, 0.5 * U, 0.1 * U, 1.0 * U, STRAW2, V(0, 0.7 * U, 0));          // the dent in the crown
    part(hat, 0.5 * U, 0.4 * U, 0.06, STRAW2, V(-0.6 * U, 0.02 * U, 1.05 * U)); // a hole torn in the brim
    for (let i = 0; i < 3; i++) part(hat, 0.08 * U, 0.3 * U, 0.08 * U, '#f6c05a', V((0.75 + i * 0.12) * U, -0.1 * U, (0.9 - i * 0.3) * U)); // straws sticking out
    k.hat = hat;
  });
}

// The Swamp Bonus zombie: a skeleton in a green hat with a pink flower in its band and moss hanging
// from the brim, grey-olive rotten flesh with moss on it, green glowing eyes.
export class SwampZombie extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 30, buildSwampZombie); }
}
function buildSwampZombie(k) {
  skeletonZombie(k, { bone: '#ece6d0', bone2: '#cfc6a6', flesh: '#8a9a5a', flesh2: '#5f8a2e', eye: '#9aff3a' }, (k, h, U, torso) => {
    const HAT = '#3f8a2e', HAT2 = '#2f6e22';
    const hat = joint(h, V(0, 1.42 * U, 0));
    hat.rotation.z = 0.1;
    part(hat, 1.9 * U, 0.14 * U, 1.9 * U, HAT2, V(0, 0, 0));
    part(hat, 1.3 * U, 0.75 * U, 1.3 * U, HAT, V(0, 0.42 * U, 0));
    part(hat, 1.33 * U, 0.16 * U, 1.33 * U, '#24521a', V(0, 0.16 * U, 0));
    // the flower: pink petals round a yellow middle, on the band
    const fl = V(0.5 * U, 0.3 * U, 0.68 * U);
    part(hat, 0.2 * U, 0.2 * U, 0.08, '#ffe04a', fl);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) part(hat, 0.2 * U, 0.2 * U, 0.07, '#ff6ab0', V(fl.x + dx * 0.2 * U, fl.y + dy * 0.2 * U, fl.z - 0.005));
    // moss hanging from the brim, and moss on the shoulders
    for (const x of [-0.7, 0.2, 0.75]) part(hat, 0.16 * U, 0.3 * U, 0.16 * U, '#5a9a2e', V(x * U, -0.2 * U, 0.85 * U));
    for (const s of [-1, 1]) part(torso, 0.4 * U, 0.12 * U, 0.5 * U, '#5a9a2e', V(s * 0.72 * U, 2.08 * U, 0.05 * U));
    k.hat = hat;
  });
}

// The Desert Tomb zombie, like the video's: a mummy skeleton in a pharaoh's headdress, yellow with
// blue stripes, its flaps hanging down past the skull onto the shoulders, a gold band across the
// brow; strips of old bandage wound round its bones; blue glowing eyes.
export class MummyZombie extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 32, buildMummyZombie); }
}
function buildMummyZombie(k) {
  const WRAP = '#e8dcbc', WRAP2 = '#d4c6a0';
  skeletonZombie(k, { bone: '#f2ead2', bone2: '#d8ccaa', flesh: WRAP, flesh2: WRAP2, eye: '#3ac8ff' }, (k, h, U, torso) => {
    const GOLD = '#f2c81e', BLUE = '#2a4ad8';
    const hat = joint(h, V(0, 1.42 * U, 0));
    // the crown of the headdress: yellow with blue stripes over the top
    part(hat, 1.42 * U, 0.3 * U, 1.42 * U, GOLD, V(0, 0.05 * U, -0.02 * U));
    for (let i = 0; i < 4; i++) part(hat, 1.44 * U, 0.08 * U, 0.14 * U, BLUE, V(0, 0.21 * U, (-0.5 + i * 0.33) * U));
    // the band across the brow, and the cobra on it
    part(hat, 1.46 * U, 0.18 * U, 1.46 * U, BLUE, V(0, -0.14 * U, -0.02 * U));
    part(hat, 0.2 * U, 0.34 * U, 0.12 * U, GOLD, V(0, 0.04 * U, 0.74 * U));
    // the flaps either side of the skull, striped, hanging down onto the shoulders
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) part(hat, 0.3 * U, 0.2 * U, 0.66 * U, i % 2 ? BLUE : GOLD, V(s * 0.8 * U, (-0.35 - i * 0.2) * U, 0.18 * U));
      part(hat, 0.3 * U, 1.1 * U, 0.5 * U, GOLD, V(s * 0.8 * U, -0.75 * U, -0.38 * U));
    }
    part(hat, 1.4 * U, 0.9 * U, 0.2 * U, GOLD, V(0, -0.6 * U, -0.72 * U));   // the back
    for (let i = 0; i < 3; i++) part(hat, 1.42 * U, 0.08 * U, 0.22 * U, BLUE, V(0, (-0.3 - i * 0.28) * U, -0.72 * U));
    // a gold collar on the shoulders
    part(torso, 1.9 * U, 0.2 * U, 0.95 * U, GOLD, V(0, 2.02 * U, 0));
    part(torso, 1.4 * U, 0.14 * U, 0.1 * U, BLUE, V(0, 1.92 * U, 0.46 * U));
    // bandage strips wound round the bones
    for (const l of k.legs) for (const y of [-0.45, -0.75, -1.35, -1.6]) part(l, 0.44 * U, 0.1 * U, 0.44 * U, y < -1 ? WRAP2 : WRAP, V(0, y * U, 0), V(0, 0, (y % 0.5) * 0.4));
    for (const a of k.arms) for (const y of [-1.45, -1.72]) part(a, 0.4 * U, 0.1 * U, 0.4 * U, WRAP, V(0, y * U, 0), V(0, 0, 0.2));
    for (let i = 0; i < 3; i++) part(torso, 1.6 * U, 0.12 * U, 0.86 * U, i % 2 ? WRAP2 : WRAP, V(0, (0.5 + i * 0.16) * U, 0), V(0, 0, (i - 1) * 0.08));
    part(torso, 0.2 * U, 0.6 * U, 0.06, WRAP, V(0.5 * U, 0.2 * U, 0.42 * U), V(0, 0, 0.2));   // a loose end hanging down
    k.hat = hat;
  });
}

// The Jungle Bones zombie: a skeleton in an old explorer's sun helmet with a torn band and a pink
// lotus stuck in it, green moss and rotten flesh on it, a vine wound round one arm, yellow eyes.
export class BonesZombie extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 32, buildBonesZombie); }
}
function buildBonesZombie(k) {
  skeletonZombie(k, { bone: '#eee6cc', bone2: '#d2c6a2', flesh: '#5a8a32', flesh2: '#3f6e24', eye: '#ffd21a' }, (k, h, U) => {
    const HAT = '#d8c08a', HAT2 = '#bca46c';
    const hat = joint(h, V(0, 1.42 * U, 0));
    hat.rotation.z = 0.12;
    part(hat, 2.0 * U, 0.12 * U, 2.1 * U, HAT2, V(0, 0, 0.04 * U));
    part(hat, 1.4 * U, 0.5 * U, 1.4 * U, HAT, V(0, 0.3 * U, 0));
    part(hat, 1.0 * U, 0.2 * U, 1.0 * U, HAT, V(0, 0.64 * U, 0));
    part(hat, 1.43 * U, 0.16 * U, 1.43 * U, '#5a3a1e', V(0, 0.12 * U, 0));
    part(hat, 0.5 * U, 0.4 * U, 0.06, HAT2, V(0.6 * U, -0.05 * U, 1.08 * U));   // a tear in the brim
    // the lotus in the band
    const fl = V(-0.5 * U, 0.2 * U, 0.73 * U);
    part(hat, 0.18 * U, 0.18 * U, 0.08, '#ffe04a', fl);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) part(hat, 0.2 * U, 0.2 * U, 0.07, '#ff6ab8', V(fl.x + dx * 0.19 * U, fl.y + dy * 0.19 * U, fl.z - 0.005));
    // a vine wound round the left arm, leaves on it
    const arm = k.arms[0];
    for (let i = 0; i < 5; i++) part(arm, 0.3 * U, 0.08 * U, 0.3 * U, '#2f7a24', V(0, (-0.9 - i * 0.24) * U, 0), V(0, i * 0.6, 0.35));
    for (const y of [-1.0, -1.6]) part(arm, 0.24 * U, 0.06 * U, 0.14 * U, '#46a838', V(0.2 * U, y * U, 0.16 * U), V(0, 0.4, 0.3));
    k.hat = hat;
  });
}

// The Frost Crypt zombie, like the video's: a skeleton of pale blue ice, frost crusted on it in
// lumps, icicles hanging from its arms, and a tall crown of ice spikes; glowing blue eyes.
export class IceZombie extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 34, buildIceZombie); }
}
function buildIceZombie(k) {
  skeletonZombie(k, { bone: '#cfeefc', bone2: '#a8daf4', flesh: '#f4faff', flesh2: '#dceefa', eye: '#3ab4ff' }, (k, h, U, torso) => {
    const hat = joint(h, V(0, 1.42 * U, 0));
    part(hat, 1.36 * U, 0.22 * U, 1.36 * U, '#8acdf2', V(0, 0.05 * U, 0));          // the crown's band
    // its spikes: tall in the middle, shorter to the sides, all round
    for (let i = 0; i < 5; i++) {
      const x = (-0.52 + i * 0.26) * U, tall = (0.5 + (2 - Math.abs(i - 2)) * 0.28) * U;
      part(hat, 0.2 * U, tall, 0.2 * U, i % 2 ? '#b8e6fc' : '#d6f4ff', V(x, 0.16 * U + tall / 2, 0.55 * U));
      part(hat, 0.18 * U, tall * 0.7, 0.18 * U, '#a4dcf8', V(x, 0.16 * U + tall * 0.35, -0.55 * U));
    }
    for (const s of [-1, 1]) part(hat, 0.18 * U, 0.6 * U, 0.18 * U, '#c4ecfc', V(s * 0.6 * U, 0.46 * U, 0));
    // icicles hanging from the forearms, frost on the shoulders
    for (const a of k.arms) for (const [x, l] of [[-0.12, 0.3], [0.1, 0.45]]) part(a, 0.08 * U, l * U, 0.08 * U, '#dcf4ff', V(x * U, (-1.55 - l / 2) * U, -0.12 * U));
    for (const s of [-1, 1]) part(torso, 0.5 * U, 0.16 * U, 0.6 * U, '#ffffff', V(s * 0.68 * U, 2.1 * U, 0));
    k.hat = hat;
  });
}

// The Lava Bones zombie, like the video's: a skeleton of red-hot rock, a dark crust of cooled lava
// on it in places, glowing lava between its ribs, two black horns curving up from its skull and
// burning orange eyes.
export class LavaZombie extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 36, buildLavaZombie); }
}
function buildLavaZombie(k) {
  skeletonZombie(k, { bone: '#d0603e', bone2: '#a84430', flesh: '#3a2826', flesh2: '#2a1c1a', eye: '#ffb21a' }, (k, h, U, torso) => {
    const hat = joint(h, V(0, 1.2 * U, 0));
    // the horns: out sideways, then up, then a little in, black at the tips
    for (const s of [-1, 1]) {
      part(hat, 0.36 * U, 0.3 * U, 0.36 * U, '#3a2420', V(s * 0.74 * U, 0, 0));
      part(hat, 0.3 * U, 0.5 * U, 0.3 * U, '#2a1a18', V(s * 0.92 * U, 0.3 * U, 0), V(0, 0, -s * 0.25));
      part(hat, 0.22 * U, 0.45 * U, 0.22 * U, '#1a1010', V(s * 0.98 * U, 0.72 * U, 0), V(0, 0, s * 0.2));
    }
    // lava glowing between the ribs, and in cracks on the skull and arms
    glowPart(torso, 1.2 * U, 0.9 * U, 0.06, '#ff7a14', V(0, 1.4 * U, 0.3 * U), 1.4);
    glowPart(h, 0.05 * U, 0.4 * U, 0.04, '#ff9a1a', V(0.3 * U, 1.2 * U, 0.63 * U + 0.02), 1.4);
    for (const a of k.arms) glowPart(a, 0.05 * U, 0.4 * U, 0.3 * U, '#ff8a14', V(0.13 * U, -0.6 * U, 0), 1.2);
    k.hat = hat;
  });
}

// The Sunken Bones protector, like the video's: a drowned pirate's skeleton, its bones bleached pale
// blue-white by the sea, seaweed still caught on it, a black patch over one eye, and a black
// three-cornered pirate hat with a gold trim and a white skull and crossbones on the front.
export class PirateSkeleton extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 34, buildPirateSkeleton); }
}
function buildPirateSkeleton(k) {
  skeletonZombie(k, { bone: '#e4eef8', bone2: '#c4d4e6', flesh: '#2f8a3e', flesh2: '#24702f', eye: '#3af0ff' }, (k, h, U) => {
    const HAT = '#1a1a1e', GOLD = '#f2c81e';
    const hat = joint(h, V(0, 1.42 * U, 0));
    hat.rotation.z = -0.08;
    // the tricorn: a wide brim turned up into three walls, a low crown, gold along the tops
    part(hat, 2.0 * U, 0.14 * U, 1.9 * U, HAT, V(0, 0, 0));
    part(hat, 1.3 * U, 0.55 * U, 1.3 * U, HAT, V(0, 0.32 * U, -0.05 * U));
    part(hat, 2.1 * U, 0.62 * U, 0.16 * U, HAT, V(0, 0.32 * U, 0.88 * U));                  // the front
    part(hat, 2.12 * U, 0.1 * U, 0.2 * U, GOLD, V(0, 0.64 * U, 0.88 * U));
    for (const s of [-1, 1]) {
      part(hat, 0.16 * U, 0.55 * U, 1.7 * U, HAT, V(s * 0.98 * U, 0.3 * U, -0.05 * U), V(0, s * 0.35, 0));
      part(hat, 0.2 * U, 0.1 * U, 1.72 * U, GOLD, V(s * 0.98 * U, 0.58 * U, -0.05 * U), V(0, s * 0.35, 0));
    }
    // the skull and crossbones on the front
    part(hat, 0.34 * U, 0.3 * U, 0.06, '#ffffff', V(0, 0.38 * U, 0.97 * U));
    for (const s of [-1, 1]) part(hat, 0.62 * U, 0.08 * U, 0.05, '#ffffff', V(0, 0.2 * U, 0.97 * U), V(0, 0, s * 0.5));
    for (const s of [-1, 1]) part(hat, 0.08 * U, 0.08 * U, 0.07, HAT, V(s * 0.08 * U, 0.4 * U, 0.98 * U));
    // the eye patch over the right eye, its strap round the skull
    part(h, 0.5 * U, 0.46 * U, 0.07, '#0e0e10', V(0.27 * U, 0.86 * U, 0.62 * U + 0.05));
    part(h, 1.3 * U, 0.08 * U, 1.3 * U, '#0e0e10', V(0, 1.08 * U, -0.02 * U), V(0, 0, -0.35));
    k.hat = hat;
  });
}

// The Fossil Pit protector, like the video's: the skeleton of a T-rex, sandy white. Two big legs of
// bone, a spine running forward from the hips to a huge blocky skull with a row of teeth and a jaw
// that hangs open, ribs hanging under the spine, two tiny arms, and a long tail of bone going back.
// It sleeps standing, head low and the tail resting; awake, it stomps after the thief, jaws snapping.
export class TRexSkeleton extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 40, buildTRexSkeleton); }
}
function buildTRexSkeleton(k) {
  const b = k.body, B = '#ecdfc2', B2 = '#cdbd98', HOLE = '#1a1410';
  const hipY = 9;
  // the legs: a big thigh, a knee, a long shin, and a foot of three long toes with claws
  k.legs = [-1, 1].map((s) => {
    const j = joint(b, V(s * 1.9, hipY, 0));
    part(j, 1.6, 1.4, 1.8, B2, V(0, 0, 0));
    part(j, 1.2, 4.2, 1.4, B, V(0, -2.4, 0.5), V(-0.25, 0, 0));
    part(j, 1.3, 1.0, 1.3, B2, V(0, -4.6, 1.1));
    part(j, 0.8, 3.6, 0.9, B, V(0, -6.4, 0.3), V(0.35, 0, 0));
    for (const t of [-1, 0, 1]) {
      part(j, 0.45, 0.45, 2.4, B, V(t * 0.6, -8.7, 1.0), V(0, t * 0.3, 0));
      part(j, 0.35, 0.35, 0.6, '#8a7a5a', V(t * 0.95, -8.7, 2.3));
    }
    return j;
  });
  // the pelvis and the spine, rising forward from the hips to the neck, with ribs hanging under it
  part(b, 3.6, 1.6, 2.4, B2, V(0, hipY + 0.6, 0));
  const spine = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, z = -1 + t * 8, y = hipY + 1.5 + t * 3.2;
    spine.push({ z, y });
    part(b, 0.9, 0.9, 0.9, i % 2 ? B : B2, V(0, y, z));
    part(b, 0.3, 0.9 + Math.sin(t * Math.PI) * 0.7, 0.4, B, V(0, y + 0.9, z));    // the spikes along the top
    if (t > 0.15 && t < 0.85) for (const s of [-1, 1]) {
      const deep = 1.8 + Math.sin(t * Math.PI) * 1.8, wide = 1.3 + Math.sin(t * Math.PI) * 0.6;
      part(b, 0.3, 0.3, 0.3, B, V(s * wide * 0.6, y - 0.4, z));
      part(b, 0.3, deep, 0.35, B, V(s * wide, y - deep / 2 - 0.3, z), V(0, 0, s * 0.12));
    }
  }
  // two tiny arms, each two bones and claws
  k.arms = [-1, 1].map((s) => {
    const j = joint(b, V(s * 1.5, hipY + 3.4, 5.2));
    part(j, 0.4, 1.4, 0.4, B, V(0, -0.6, 0.2), V(0.5, 0, 0));
    part(j, 0.35, 1.0, 0.35, B, V(0, -1.3, 0.9), V(-0.6, 0, 0));
    for (const t of [-1, 1]) part(j, 0.15, 0.15, 0.6, '#8a7a5a', V(t * 0.12, -1.6, 1.5));
    return j;
  });
  // the tail: a long row of vertebrae getting smaller, going back and a little down
  k.tail = joint(b, V(0, hipY + 1.2, -1.6));
  for (let i = 0; i < 12; i++) {
    const w = 1.0 - i * 0.065;
    part(k.tail, w, w, 1.1, i % 2 ? B : B2, V(0, -i * 0.28, -i * 1.15));
    part(k.tail, 0.22, w * 0.8, 0.3, B, V(0, -i * 0.28 + w * 0.8, -i * 1.15));
  }
  // the head: the skull, the snout, eye holes with glowing eyes, nostrils, the upper teeth; the jaw
  // hangs from the back of the skull with its own teeth
  const neck = spine[spine.length - 1];
  k.head = joint(b, V(0, neck.y + 0.6, neck.z + 0.6));
  const h = k.head;
  part(h, 2.8, 2.6, 3.0, B, V(0, 0.6, 1.2));
  part(h, 2.2, 1.8, 3.4, B, V(0, 0.3, 4.2));
  part(h, 2.3, 0.5, 3.0, B2, V(0, 1.4, 4.0));
  for (const s of [-1, 1]) {
    part(h, 0.1, 1.0, 1.1, HOLE, V(s * 1.41, 1.1, 1.6));
    part(h, 0.1, 0.6, 0.9, HOLE, V(s * 1.11, 0.4, 3.0));                            // the hole behind the snout
    part(h, 0.4, 0.3, 0.1, HOLE, V(s * 0.5, 0.9, 5.91));                            // the nostrils
  }
  k.eyes = [-1, 1].map((s) => glowPart(h, 0.12, 0.3, 0.5, '#ff4a1a', V(s * 1.47, 1.1, 1.6), 1.6));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) part(h, 0.12, 0.5, 0.3, '#fffaf0', V(s * 1.02, -0.75, 2.2 + i * 0.6));
  k.jaw = joint(h, V(0, -0.5, 0.2));
  part(k.jaw, 2.0, 0.6, 5.2, B2, V(0, -0.4, 3.0));
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) part(k.jaw, 0.12, 0.45, 0.3, '#fffaf0', V(s * 0.9, 0.05, 1.8 + i * 0.7));
  k.mouth = k.jaw;
}

// The T-rex moves like a T-rex: big stomping steps, the body pitching with them, the tail swinging
// to balance, the head bobbing and the jaws snapping while it hunts; asleep, head low, jaw shut.
TRexSkeleton.prototype.animate = function animate(dt, time) {
  const walk = Math.min(1, this.speed / 6);
  const sw = Math.sin(this.phase * 4) * 0.6 * walk;
  this.legs[0].rotation.x = sw;
  this.legs[1].rotation.x = -sw;
  const awake = this.hunted || walk > 0.1;
  this.tail.rotation.y = Math.sin(time * (awake ? 3 : 0.8)) * (awake ? 0.25 : 0.06);
  this.tail.rotation.x = awake ? 0.02 : 0.12;
  this.head.rotation.x = awake ? Math.sin(time * 3) * 0.08 - this.strike * 0.4 : 0.35 + Math.sin(time * 0.8) * 0.04;
  this.jaw.rotation.x = awake ? 0.35 + Math.abs(Math.sin(time * 5)) * 0.25 + this.strike * 0.4 : 0.04;
  for (const a of this.arms) a.rotation.x = awake ? Math.sin(time * 6) * 0.3 : 0.1;
  for (const e of this.eyes) e.scale.y = awake ? 1.6 : 0.3;
  this.body.rotation.x = Math.sin(this.phase * 8) * 0.03 * walk;
  this.body.position.y = Math.abs(Math.sin(this.phase * 4)) * 0.4 * walk;
};

// Zombies move like zombies: asleep, slumped with the arms hanging forward and the head bowed;
// awake, arms stretched straight out in front, swaying, and a stiff staggering walk.
function zombieAnimate(dt, time) {
  const walk = Math.min(1, this.speed / 6);
  const sw = Math.sin(this.phase * 5) * 0.55 * walk;
  this.legs[0].rotation.x = sw;
  this.legs[1].rotation.x = -sw;
  const awake = this.hunted || walk > 0.1;
  const reach = awake ? -1.5 : -0.55;                                          // arms out in front
  const sway = Math.sin(time * (awake ? 4 : 1.1)) * (awake ? 0.12 : 0.05);
  this.arms[0].rotation.x = reach + sway;
  this.arms[1].rotation.x = reach - sway - this.strike * 1.2;                  // a swipe to strike
  this.arms[0].rotation.z = -0.08; this.arms[1].rotation.z = 0.08;
  this.head.rotation.x = awake ? 0.1 : 0.35 + Math.sin(time * 0.8) * 0.05;
  this.head.rotation.z = awake ? Math.sin(time * 3) * 0.15 : 0.18;           // the head lolls to one side
  this.head.rotation.y = this.hunted ? Math.sin(time * 2.5) * 0.25 : 0;
  for (const e of this.eyes) e.scale.y = awake ? 3 : 1;
  if (this.jaw) this.jaw.rotation.x = awake ? 0.3 + Math.sin(time * 6) * 0.12 : 0.06;   // the jaw chatters
  this.body.rotation.z = Math.sin(this.phase * 2.5) * 0.06 * walk;            // the stagger
  this.body.position.y = Math.abs(Math.sin(this.phase * 5)) * 0.3 * walk;
}
FarmerZombie.prototype.animate = zombieAnimate;

// The skeleton that hatches out of a stage's human egg: built like that stage's protector (its bones,
// flesh, eyes and hat), as a rig { body, legs, arms, head, jaw, eyes } standing on y = 0 at its own
// size (Skeletons.js scales it and moves it). The Fossil Pit's protector is a T-rex, so its human
// egg gives a plain sandy skeleton, bare-headed.
const ZONE_SKELETON = {
  1: buildFarmerZombie, 2: buildSwampZombie, 3: buildMummyZombie, 4: buildBonesZombie, 5: buildIceZombie, 6: buildLavaZombie,
  7: buildPirateSkeleton, 9: buildVoidGuardian, 10: buildHellGuardian, 11: buildAngelGuardian, 12: buildCandyGuardian,
};
export function buildZoneSkeleton(zoneId) {
  const k = { body: new THREE.Group() };
  const build = ZONE_SKELETON[zoneId];
  if (build) build(k);
  else skeletonZombie(k, { bone: '#ecdfc2', bone2: '#cdbd98', flesh: '#d8c8a2', flesh2: '#bfae88', eye: '#ff4a1a' }, () => {});
  return k;
}
SwampZombie.prototype.animate = zombieAnimate;
MummyZombie.prototype.animate = zombieAnimate;
BonesZombie.prototype.animate = zombieAnimate;
IceZombie.prototype.animate = zombieAnimate;
LavaZombie.prototype.animate = zombieAnimate;
PirateSkeleton.prototype.animate = zombieAnimate;
// The Void Bones guardian, like the video's: a skeleton of purple bone, magenta light glowing at its
// joints and between its ribs, magenta eyes, and a tall black witch's hat with a bent tip, a purple
// band and a glowing yellow buckle on the front.
export class VoidGuardian extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 36, buildVoidGuardian); }
}
function buildVoidGuardian(k) {
  skeletonZombie(k, { bone: '#9a7ae6', bone2: '#7a58cc', flesh: '#4a2e96', flesh2: '#36207a', eye: '#ff3af0' }, (k, h, U, torso) => {
    const HAT = '#16121e', HAT2 = '#0c0a12';
    const hat = joint(h, V(0, 1.42 * U, 0));
    hat.rotation.z = -0.1;
    part(hat, 2.3 * U, 0.14 * U, 2.3 * U, HAT2, V(0, 0, 0));                      // the wide brim
    part(hat, 1.4 * U, 0.6 * U, 1.4 * U, HAT, V(0, 0.36 * U, 0));
    part(hat, 1.43 * U, 0.2 * U, 1.43 * U, '#6a2ad8', V(0, 0.16 * U, 0));          // the purple band
    glowPart(hat, 0.34 * U, 0.3 * U, 0.06, '#ffe04a', V(0, 0.18 * U, 0.73 * U), 1.4);   // its buckle
    // the cone, narrowing upwards, and its tip bent over to one side
    part(hat, 1.05 * U, 0.6 * U, 1.05 * U, HAT, V(0, 0.95 * U, -0.05 * U));
    part(hat, 0.75 * U, 0.6 * U, 0.75 * U, HAT, V(0.05 * U, 1.5 * U, -0.1 * U), V(0, 0, -0.12));
    part(hat, 0.5 * U, 0.55 * U, 0.5 * U, HAT, V(0.2 * U, 2.0 * U, -0.14 * U), V(0, 0, -0.4));
    part(hat, 0.3 * U, 0.5 * U, 0.3 * U, HAT2, V(0.5 * U, 2.35 * U, -0.16 * U), V(0, 0, -1.0));
    // magenta light at the joints and in the chest
    glowPart(torso, 1.0 * U, 0.7 * U, 0.06, '#c83aff', V(0, 1.42 * U, 0.26 * U), 1.2);
    for (const s of [-1, 1]) glowPart(torso, 0.3 * U, 0.3 * U, 0.3 * U, '#ff3af0', V(s * 1.12 * U, 1.78 * U, 0.1 * U), 1);
    for (const l of k.legs) glowPart(l, 0.26 * U, 0.26 * U, 0.52 * U, '#ff3af0', V(0, -1.02 * U, 0.04 * U), 0.9);
    k.hat = hat;
  });
}

// The Grave Bones guardian: a HEADLESS skeleton of black bone with cracks of glowing lava all over
// it and a red band across its chest. Where its head should be there is only a broken, charred neck
// bone, and a big fire roars up out of it in its place, sparks rising from it.
export class HellGuardian extends PlatformKeeper {
  constructor(scene, zone, stage) {
    super(scene, zone, stage, 38, buildHellGuardian);
    // sparks: little glowing embers that rise out of the fire, drift and fade (animate)
    const U = 2;
    this.embers = Array.from({ length: 9 }, (_, i) => {
      const m = glowPart(this.hat, 0.16 * U, 0.16 * U, 0.16 * U, i % 3 ? '#ffb21a' : '#ff5a14', V(0, 0, 0), 2);
      m.castShadow = false;
      m.userData.e = { t: Math.random(), sp: 0.5 + Math.random() * 0.5, a: Math.random() * Math.PI * 2, r: 0.3 + Math.random() * 0.6 };
      return m;
    });
  }
}
function buildHellGuardian(k) {
  skeletonZombie(k, { bone: '#2a2228', bone2: '#1a1418', flesh: '#3a1a1c', flesh2: '#2a1214', eye: '#ffb21a' }, (k, h, U, torso) => {
    // headless: take the whole skull away (cranium, face, eyes, jaw, teeth); no eyes, no jaw
    for (const c of [...h.children]) { h.remove(c); c.traverse((o) => o.geometry?.dispose()); }
    k.eyes = []; k.jaw = null; k.mouth = null;
    // the stump: the broken neck bone, its jagged charred top glowing with embers
    const B = '#2a2228', B2 = '#1a1418';
    part(h, 0.42 * U, 0.34 * U, 0.42 * U, B2, V(0, 0.1 * U, -0.04 * U));
    part(h, 0.3 * U, 0.2 * U, 0.3 * U, B, V(0.04 * U, 0.33 * U, -0.04 * U), V(0, 0, 0.2));
    for (const [x, z, y] of [[-0.14, 0.1, 0.46], [0.16, -0.12, 0.42], [0.02, -0.16, 0.5]]) part(h, 0.1 * U, 0.16 * U, 0.1 * U, B2, V(x * U, y * U, z * U));
    glowPart(h, 0.5 * U, 0.08 * U, 0.5 * U, '#ff5a14', V(0, 0.28 * U, -0.04 * U), 1.8);   // the burning ring round the break
    // the fire in place of the head, roaring up out of the neck: a bed of embers, then tongues of
    // flame of different heights round a tall white-hot middle one, each red at its root, orange,
    // then yellow, narrowing to a flickering tip. Every tongue flickers and sways on its own
    // (HellGuardian.animate), so it never looks like a stack of blocks.
    const hat = joint(h, V(0, 0.36 * U, 0));
    glowPart(hat, 1.25 * U, 0.3 * U, 1.25 * U, '#ff3a14', V(0, 0.12 * U, 0), 1.9);
    const TONGUES = [
      // [x, z, height, width] in U (the middle one first)
      [0, 0, 3.6, 0.62], [0.42, 0.2, 2.5, 0.46], [-0.4, 0.26, 2.2, 0.44], [0.3, -0.38, 2.7, 0.44], [-0.34, -0.3, 2.4, 0.46],
      [0.58, -0.08, 1.7, 0.36], [-0.6, -0.02, 1.9, 0.36], [0.08, 0.55, 1.6, 0.36], [-0.1, -0.58, 1.8, 0.36],
    ];
    k.flames = TONGUES.map(([x, z, H, w], i) => {
      const f = joint(hat, V(x * U, 0.15 * U, z * U));
      const hot = i === 0;
      // root, middle, tip: each narrower than the last, hotter in colour, the tip leaning a little
      glowPart(f, w * U, H * 0.42 * U, w * U, hot ? '#ff7a14' : '#ff3a14', V(0, H * 0.21 * U, 0), 1.9);
      glowPart(f, w * 0.7 * U, H * 0.34 * U, w * 0.7 * U, hot ? '#ffd23a' : '#ff8a1a', V(0, H * 0.58 * U, 0), 2);
      glowPart(f, w * 0.38 * U, H * 0.26 * U, w * 0.38 * U, hot ? '#fff6c8' : '#ffd23a', V(w * 0.08 * U, H * 0.86 * U, 0), 2.1);
      if (hot) glowPart(f, w * 0.5 * U, H * 0.5 * U, w * 0.5 * U, '#fff6c8', V(0, H * 0.4 * U, w * 0.28 * U), 2.2);  // the white-hot heart
      f.rotation.y = i * 1.3;
      f.userData.k = i;
      return f;
    });
    // glowing cracks of lava over the bones
    const LAVA = '#ff6a14';
    glowPart(torso, 1.3 * U, 0.16 * U, 0.06, '#ff2a14', V(0, 1.9 * U, 0.46 * U), 1.6);      // the band across the chest
    for (const [x, y, r] of [[-0.5, 1.2, 0.5], [0.45, 1.5, -0.4], [0.1, 0.7, 0.2]]) glowPart(torso, 0.08 * U, 0.6 * U, 0.06, LAVA, V(x * U, y * U, 0.46 * U), 1.4).rotation.z = r;
    for (const a of k.arms) { glowPart(a, 0.05 * U, 0.5 * U, 0.3 * U, LAVA, V(0.13 * U, -0.6 * U, 0), 1.4); glowPart(a, 0.05 * U, 0.4 * U, 0.2 * U, LAVA, V(0.1 * U, -1.6 * U, 0), 1.4); }
    for (const l of k.legs) glowPart(l, 0.05 * U, 0.5 * U, 0.2 * U, LAVA, V(0.17 * U, -0.6 * U, 0), 1.4);
    k.hat = hat;
  });
}

// The Heaven Bones guardian, like the video's: an angel's skeleton of white bone, gold armour over
// its chest and shoulders, two big white wings edged in gold spread behind it, a golden halo floating
// over its skull, angry black brows and sky-blue eyes.
export class AngelGuardian extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 38, buildAngelGuardian); }
}
function buildAngelGuardian(k) {
  const GOLD = '#f2c81e', GOLD2 = '#d8a812', WHITE = '#fbfaf6', WHITE2 = '#ecebe6';
  skeletonZombie(k, { bone: '#fbfaf4', bone2: '#e6e2d6', flesh: GOLD, flesh2: GOLD2, eye: '#5ad8ff' }, (k, h, U, torso) => {
    const hat = joint(h, V(0, 1.42 * U, 0));
    // the halo
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      glowPart(hat, 0.36 * U, 0.12 * U, 0.36 * U, '#ffe04a', V(Math.cos(a) * 0.8 * U, 0.75 * U, Math.sin(a) * 0.8 * U), 1.6).rotation.y = -a;
    }
    // angry brows
    for (const s of [-1, 1]) part(h, 0.5 * U, 0.12 * U, 0.06, '#141010', V(s * 0.27 * U, 1.12 * U, 0.66 * U), V(0, 0, s * 0.35));
    // the gold breastplate and shoulder guards
    part(torso, 1.7 * U, 0.9 * U, 0.2 * U, GOLD, V(0, 1.45 * U, 0.48 * U));
    part(torso, 1.2 * U, 0.2 * U, 0.22 * U, GOLD2, V(0, 1.0 * U, 0.49 * U));
    for (const s of [-1, 1]) part(torso, 0.8 * U, 0.4 * U, 1.0 * U, GOLD, V(s * 1.05 * U, 2.1 * U, 0));
    // the wings: each a fan of white feathers, longest at the top, gold along the top edge
    k.wings = [-1, 1].map((s) => {
      const w = joint(torso, V(s * 0.5 * U, 1.8 * U, -0.5 * U));
      for (let i = 0; i < 4; i++) {
        const len = (2.6 - i * 0.45) * U;
        part(w, len, 0.5 * U, 0.22 * U, i % 2 ? WHITE2 : WHITE, V(s * len / 2, -i * 0.45 * U, -0.05 * i * U));
      }
      part(w, 2.7 * U, 0.16 * U, 0.26 * U, GOLD, V(s * 1.35 * U, 0.3 * U, 0));
      w.rotation.y = s * 0.5;
      return w;
    });
    k.hat = hat;
  });
}

// The Candy Bones guardian, like the video's: a skeleton of pink and white candy, red and white
// stripes wound round its arms and legs like candy canes, a tall pink top hat with a striped band
// and a peppermint on it, angry brows and pink eyes.
export class CandyGuardian extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 40, buildCandyGuardian); }
}
function buildCandyGuardian(k) {
  const PINK = '#ff6ab4', PINK2 = '#ff4a9a', RED = '#ff2a3a';
  skeletonZombie(k, { bone: '#fff2f8', bone2: '#ffd0e6', flesh: PINK, flesh2: PINK2, eye: '#ff3a8a' }, (k, h, U, torso) => {
    const hat = joint(h, V(0, 1.42 * U, 0));
    hat.rotation.z = 0.08;
    part(hat, 1.9 * U, 0.16 * U, 1.9 * U, PINK2, V(0, 0, 0));                     // the brim
    part(hat, 1.25 * U, 1.3 * U, 1.25 * U, PINK, V(0, 0.73 * U, 0));             // the crown
    for (let i = 0; i < 6; i++) part(hat, 1.28 * U, 0.1 * U, 1.28 * U, i % 2 ? '#ffffff' : RED, V(0, (0.15 + i * 0.1) * U, 0));
    // a peppermint on the front
    part(hat, 0.5 * U, 0.5 * U, 0.06, '#ffffff', V(0.3 * U, 0.85 * U, 0.64 * U));
    for (const r of [0, Math.PI / 2]) part(hat, 0.5 * U, 0.12 * U, 0.07, RED, V(0.3 * U, 0.85 * U, 0.645 * U), V(0, 0, r + 0.4));
    // angry brows
    for (const s of [-1, 1]) part(h, 0.5 * U, 0.12 * U, 0.06, '#2a0a14', V(s * 0.27 * U, 1.12 * U, 0.66 * U), V(0, 0, s * 0.35));
    // candy-cane stripes round the arms and legs, and a pink sash over the chest
    for (const a of k.arms) for (let i = 0; i < 4; i++) part(a, 0.34 * U, 0.1 * U, 0.34 * U, i % 2 ? '#ffffff' : RED, V(0, (-1.25 - i * 0.18) * U, 0), V(0, 0, 0.3));
    for (const l of k.legs) for (let i = 0; i < 4; i++) part(l, 0.4 * U, 0.1 * U, 0.4 * U, i % 2 ? '#ffffff' : RED, V(0, (-1.25 - i * 0.16) * U, 0), V(0, 0, 0.3));
    part(torso, 1.8 * U, 0.26 * U, 0.95 * U, PINK, V(0, 1.4 * U, 0), V(0, 0, 0.5));
    k.hat = hat;
  });
}

VoidGuardian.prototype.animate = zombieAnimate;
CandyGuardian.prototype.animate = zombieAnimate;
// the angel's wings beat slowly as it sleeps, fast when it chases
AngelGuardian.prototype.animate = function (dt, time) {
  zombieAnimate.call(this, dt, time);
  const beat = Math.sin(time * (this.hunted ? 9 : 1.6)) * (this.hunted ? 0.45 : 0.15);
  this.wings?.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (0.5 + beat); });
};
// the Grave Bones guardian's fire flickers, every layer at its own beat, roaring higher when awake
HellGuardian.prototype.animate = function (dt, time) {
  zombieAnimate.call(this, dt, time);
  const roar = this.hunted ? 1.35 : 1;
  for (const f of this.flames || []) {
    const i = f.userData.k;
    const s = 1 + Math.sin(time * (9 + i * 2.3) + i * 1.7) * 0.12;
    f.scale.set(s, roar * (1 + Math.sin(time * (11 + i * 1.9) + i) * 0.22 + Math.sin(time * (23 + i * 3.1)) * 0.07), s);
    f.rotation.y = i * 1.3 + Math.sin(time * (2 + i * 0.4)) * 0.4;
    f.rotation.z = Math.sin(time * (5 + i * 0.9) + i * 2.1) * 0.14;            // each tongue sways on its own
    f.rotation.x = Math.sin(time * (4.3 + i * 0.7) + i) * 0.12;
  }
  // the sparks rise out of the fire, spiralling a little, shrinking away, then start again
  const U = 2, up = this.hunted ? 1.6 : 1;
  for (const m of this.embers || []) {
    const e = m.userData.e;
    e.t += dt * e.sp * 0.55 * up;
    if (e.t >= 1) { e.t -= 1; e.a = Math.random() * Math.PI * 2; e.r = 0.3 + Math.random() * 0.6; }
    const a = e.a + e.t * 3;
    m.position.set(Math.cos(a) * e.r * U * (0.6 + e.t), (1.2 + e.t * 5.5) * U, Math.sin(a) * e.r * U * (0.6 + e.t));
    m.scale.setScalar(Math.max(0.01, 1 - e.t));
  }
};

// a part that lights itself (kept out of the protector's red angry glow)
function glowPart(parent, w, h, d, color, pos, intensity = 0.9) {
  const m = part(parent, w, h, d, color, pos, null, 0.4, { emissive: color, emissiveIntensity: intensity });
  m.userData.glow = true;
  return m;
}

// Stage 4 (jungle): a yellow character on holiday, auburn hair under a white sun hat with a black
// band, a blue shirt with a garland of flowers round the neck, pale lime trousers.
export class JungleKeeper extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 36, buildJungleKeeper); }
}
function buildJungleKeeper(k) {
  buildBlockyAvatar(k, {
    skin: '#ffd23a', shirt: '#2f7ae0', sleeve: '#ffd23a', pants: '#e2ec8a', shoes: '#c4cc66', face: '#2a1a0a',
    extra(k, h, torso, U) {
      part(h, 1.35 * U, 0.9 * U, 0.35 * U, '#b8542a', V(0, 0.95 * U, -0.62 * U));             // hair at the back
      for (const s of [-1, 1]) part(h, 0.25 * U, 0.7 * U, 0.9 * U, '#c4602e', V(s * 0.66 * U, 1.0 * U, -0.1 * U));
      part(h, 2.0 * U, 0.12 * U, 2.0 * U, '#f6f6f2', V(0, 1.47 * U, 0));                      // the hat's brim
      part(h, 1.3 * U, 0.55 * U, 1.3 * U, '#ffffff', V(0, 1.78 * U, 0));                      // its crown
      part(h, 1.34 * U, 0.14 * U, 1.34 * U, '#1e1e22', V(0, 1.6 * U, 0));                     // its band
      k.mouth.scale.x = 1.6;                                                                   // a wide smile
      const F = ['#ff5aa8', '#ffd23a', '#5aff6a', '#a85aff', '#ff8a2a', '#3ad8ff'];
      for (let i = 0; i < 11; i++) {                                                           // the garland
        const t = i / 10, x = (t - 0.5) * 1.4 * U, y = 1.85 * U - Math.sin(t * Math.PI) * 0.55 * U;
        part(torso, 0.2 * U, 0.2 * U, 0.12 * U, F[i % F.length], V(x, y, 0.53 * U));
      }
    },
  });
}

// Stage 5 (snow): a black character in a costume with a glowing green chest and ribs drawn on it,
// red glowing eyes and a tall green hat dotted white.
export class SnowKeeper extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 38, buildSnowKeeper); }
}
function buildSnowKeeper(k) {
  buildBlockyAvatar(k, {
    skin: '#1e1e24', shirt: '#1e1e24', sleeve: '#1e1e24', pants: '#18181c', shoes: '#0e0e10', face: '#ff2a2a',
    extra(k, h, torso, U) {
      glowPart(torso, 1.6 * U, 1.8 * U, 0.06 * U, '#3aff5a', V(0, 1.02 * U, 0.52 * U), 0.7);  // the green chest
      part(torso, 0.18 * U, 1.6 * U, 0.04 * U, '#1a8a2a', V(0, 1.05 * U, 0.56 * U));         // the spine
      for (let r = 0; r < 5; r++) for (const s of [-1, 1]) part(torso, 0.6 * U, 0.08 * U, 0.04 * U, '#1a8a2a', V(s * 0.38 * U, 1.65 * U - r * 0.3 * U, 0.56 * U), V(0, 0, s * -0.25)); // ribs
      for (const e of k.eyes) e.userData.glow = true;                                           // red eyes
      for (const e of k.eyes) { e.material = e.material.clone(); e.material.emissive.set('#ff2a2a'); e.material.emissiveIntensity = 1; }
      part(h, 1.6 * U, 0.12 * U, 1.6 * U, '#2fd84a', V(0, 1.47 * U, 0));                     // the hat's brim
      part(h, 1.1 * U, 1.0 * U, 1.1 * U, '#3ae85a', V(0, 2.0 * U, 0), V(0, 0, 0.12));        // its tall crown
      for (const [x, y] of [[-0.25, 1.75], [0.2, 2.0], [-0.1, 2.25], [0.28, 2.3]]) part(h, 0.16 * U, 0.16 * U, 0.04 * U, '#ffffff', V(x * U, y * U, 0.56 * U));
    },
  });
}

// Stage 6 (lava): a character with messy brown hair and dark glasses, a black jacket over a yellow
// shirt and a blue tie, white sleeves, camouflage trousers and white trainers.
export class LavaKeeper extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 40, buildLavaKeeper); }
}
function buildLavaKeeper(k) {
  buildBlockyAvatar(k, {
    skin: '#f4dcc4', shirt: '#1e1e22', sleeve: '#f2f2f2', pants: '#2e3a2a', shoes: '#f4f4f4', face: '#2a1a12',
    extra(k, h, torso, U) {
      part(torso, 0.8 * U, 1.9 * U, 0.04 * U, '#ffd23a', V(0, 1.02 * U, 0.52 * U));          // the yellow shirt
      part(torso, 0.22 * U, 1.3 * U, 0.04 * U, '#2f6ae0', V(0, 1.2 * U, 0.55 * U));          // the tie
      for (const l of k.legs) for (let i = 0; i < 4; i++) part(l, 0.35 * U, 0.3 * U, 1.0 * U, i % 2 ? '#4a5a3a' : '#1e2a1a', V(((i * 37) % 5 - 2) * 0.12 * U, -0.3 * U - i * 0.35 * U, 0.01)); // camouflage
      const HAIR = ['#a8642a', '#8a4e1e', '#b8743a'];
      part(h, 1.4 * U, 0.4 * U, 1.4 * U, HAIR[0], V(0, 1.55 * U, 0));                        // messy hair: a mop on top
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        part(h, 0.5 * U, 0.45 * U, 0.5 * U, HAIR[i % 3], V(Math.cos(a) * 0.55 * U, 1.5 * U + (i % 2) * 0.2 * U, Math.sin(a) * 0.55 * U - 0.05 * U), V(0, a, (i % 3 - 1) * 0.3));
      }
      part(h, 1.35 * U, 0.7 * U, 0.3 * U, HAIR[1], V(0, 1.0 * U, -0.6 * U));
      part(h, 1.0 * U, 0.26 * U, 0.06 * U, '#0e0e12', V(0, 0.95 * U, 0.65 * U));             // dark glasses
      k.mouth.scale.x = 1.3;
    },
  });
}

// Stage 7 (desert): a black character with a red head and hands, little red horns, a red cap, a
// zigzag bolt across its shirt, and big red bat wings that beat when it strikes.
export class DesertKeeper extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 40, buildDesertKeeper); }
}
function buildDesertKeeper(k) {
  const RED = '#e8222e', DRED = '#9a0e18';
  buildBlockyAvatar(k, {
    skin: RED, shirt: '#16161a', sleeve: '#16161a', pants: '#16161a', shoes: '#0a0a0c', face: '#2a0608',
    extra(k, h, torso, U) {
      part(h, 1.3 * U, 0.3 * U, 1.3 * U, RED, V(0, 1.55 * U, 0));                              // the cap
      part(h, 1.0 * U, 0.1 * U, 0.6 * U, DRED, V(0, 1.45 * U, 0.85 * U));                     // its peak
      for (const s of [-1, 1]) {                                                               // curling horns
        part(h, 0.28 * U, 0.6 * U, 0.28 * U, RED, V(s * 0.5 * U, 1.9 * U, 0), V(0, 0, -s * 0.3));
        part(h, 0.22 * U, 0.5 * U, 0.22 * U, RED, V(s * 0.72 * U, 2.35 * U, 0), V(0, 0, -s * 0.8));
        part(h, 0.16 * U, 0.35 * U, 0.16 * U, DRED, V(s * 0.98 * U, 2.6 * U, 0), V(0, 0, -s * 1.3));
      }
      // a zigzag bolt across the chest, white edged in red
      for (const [x, y, r] of [[-0.55, 1.4, -0.5], [-0.1, 1.15, 0.55], [0.3, 0.95, -0.5], [0.65, 0.75, 0.5]]) {
        part(torso, 0.6 * U, 0.22 * U, 0.04 * U, '#ffffff', V(x * U, y * U, 0.53 * U), V(0, 0, r));
        part(torso, 0.66 * U, 0.3 * U, 0.03 * U, RED, V(x * U, y * U, 0.515 * U), V(0, 0, r));
      }
      // the bat wings: a bone along the top and webbed slabs hanging under it
      k.wings = [-1, 1].map((s) => {
        const j = joint(torso, V(s * 0.6 * U, 1.7 * U, -0.55 * U));
        part(j, 3.2 * U, 0.2 * U, 0.2 * U, DRED, V(s * 1.6 * U, 0.4 * U, 0), V(0, 0, s * 0.25));
        for (let i = 0; i < 3; i++) part(j, 1.0 * U, (1.6 - i * 0.3) * U, 0.1 * U, i % 2 ? RED : '#c8121e', V(s * (0.7 + i * 0.95) * U, -0.35 * U + i * 0.25 * U, 0), V(0, 0, s * (0.15 + i * 0.12)));
        return j;
      });
    },
  });
}

// Stage 8 (ocean): a pale character with a burger for a hat (bun, lettuce, cheese and patty), pink
// glasses, a blue shirt with a yellow star on it and black trousers.
export class OceanKeeper extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 38, buildOceanKeeper); }
}
function buildOceanKeeper(k) {
  buildBlockyAvatar(k, {
    skin: '#f6ece0', shirt: '#2f9ae8', sleeve: '#f6ece0', pants: '#18181c', shoes: '#0e0e10', face: '#2a1a12',
    extra(k, h, torso, U) {
      // the burger hat
      part(h, 1.4 * U, 0.25 * U, 1.4 * U, '#d89a4a', V(0, 1.55 * U, 0));                      // the bottom bun
      part(h, 1.5 * U, 0.12 * U, 1.5 * U, '#5ad83a', V(0, 1.72 * U, 0));                      // lettuce
      part(h, 1.45 * U, 0.1 * U, 1.45 * U, '#ffd23a', V(0, 1.82 * U, 0), V(0, 0.4, 0));       // cheese
      part(h, 1.4 * U, 0.25 * U, 1.4 * U, '#6a3a1e', V(0, 1.98 * U, 0));                      // the patty
      part(h, 1.4 * U, 0.4 * U, 1.4 * U, '#e8a85a', V(0, 2.3 * U, 0));                        // the top bun
      for (const [x, z] of [[-0.3, 0.2], [0.25, -0.15], [0.05, 0.35], [0.35, 0.3]]) part(h, 0.12 * U, 0.06 * U, 0.08 * U, '#fff4d8', V(x * U, 2.52 * U, z * U)); // seeds
      // pink glasses
      for (const s of [-1, 1]) part(h, 0.42 * U, 0.3 * U, 0.04 * U, '#ff8ad8', V(s * 0.28 * U, 0.93 * U, 0.65 * U));
      part(h, 0.2 * U, 0.06 * U, 0.04 * U, '#ff8ad8', V(0, 0.98 * U, 0.65 * U));
      k.mouth.scale.x = 1.4;
      // a yellow star on the shirt
      for (let i = 0; i < 5; i++) part(torso, 0.22 * U, 0.6 * U, 0.04 * U, '#ffd23a', V(0, 1.0 * U, 0.53 * U), V(0, 0, (i / 5) * Math.PI));
    },
  });
}

// Stage 9 (blossom): a character split down the middle, its left side white and its right side
// black, from its head to its feet, with a spiky white crown.
export class BlossomKeeper extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 40, buildBlossomKeeper); }
}
function buildBlossomKeeper(k) {
  const W = '#f8f8f6', B = '#18181c';
  buildBlockyAvatar(k, {
    skin: W, shirt: W, sleeve: W, pants: W, shoes: W, face: '#18181c',
    extra(k, h, torso, U) {
      // the right side in black: its arm and leg, half its body and half its head
      for (const limb of [k.arms[1], k.legs[1]]) limb.traverse((o) => { if (o.isMesh) o.material = partMat(B); });
      part(torso, 1.02 * U, 2.02 * U, 1.04 * U, B, V(0.5 * U, U, 0));
      part(h, 0.64 * U, 1.27 * U, 1.27 * U, B, V(0.31 * U, 0.82 * U, 0));
      k.eyes[1].material = partMat('#f8f8f6');                                                   // its eye on the black side is white
      part(h, 0.62 * U, 0.07 * U, 0.04, '#f8f8f6', V(0.3 * U, 0.55 * U, 0.65 * U));            // and so is its mouth there
      // the spiky crown
      part(h, 1.32 * U, 0.2 * U, 1.32 * U, W, V(0, 1.55 * U, 0));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        part(h, 0.16 * U, (0.5 + (i % 2) * 0.25) * U, 0.16 * U, '#ffffff', V(Math.cos(a) * 0.6 * U, 1.85 * U + (i % 2) * 0.12 * U, Math.sin(a) * 0.6 * U), V(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2));
      }
    },
  });
}

DesertKeeper.prototype.animate = function animate(dt, time) {
  blockyAnimate.call(this, dt, time);
  const beat = this.strike > 0 ? Math.sin(time * 20) * 0.8 * this.strike : Math.sin(time * 1.4) * 0.08;
  this.wings[0].rotation.y = 0.35 + beat;
  this.wings[1].rotation.y = -0.35 - beat;
};
// Stage 10 (swamp): an orange character in a grey top hat sprouting a crown of icy blue spikes, a
// black shirt with green striped sleeves, a sash across it and a big chocolate-bar print.
export class SwampKeeper extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 42, buildSwampKeeper); }
}
function buildSwampKeeper(k) {
  buildBlockyAvatar(k, {
    skin: '#f2a05a', shirt: '#1a1a1e', sleeve: '#1a1a1e', pants: '#1a1a1e', shoes: '#0e0e10', face: '#2a1408',
    extra(k, h, torso, U) {
      part(h, 1.7 * U, 0.12 * U, 1.7 * U, '#5a5e66', V(0, 1.47 * U, 0));                       // the hat's brim
      part(h, 1.2 * U, 0.75 * U, 1.2 * U, '#6a6e78', V(0, 1.88 * U, 0));                       // its crown
      part(h, 1.24 * U, 0.16 * U, 1.24 * U, '#8a7aff', V(0, 1.62 * U, 0));                     // a purple band
      for (let i = 0; i < 9; i++) {                                                             // icy blue spikes out of it
        const a = (i / 9) * Math.PI * 2, r = i ? 0.35 * U : 0, tall = (0.9 + (i % 3) * 0.3) * U;
        part(h, 0.18 * U, tall, 0.18 * U, i % 2 ? '#8ad8ff' : '#5ab0f0', V(Math.cos(a) * r, 2.25 * U + tall / 2, Math.sin(a) * r), V(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3));
      }
      for (const arm of k.arms) for (let i = 0; i < 3; i++) part(arm, 1.0 * U, 0.14 * U, 1.0 * U, '#3ad84a', V(0, -0.1 * U - i * 0.3 * U, 0)); // green stripes
      // the chocolate-bar print: a brown wrapper and squares of chocolate
      part(torso, 1.1 * U, 1.7 * U, 0.04 * U, '#5a2e18', V(0.3 * U, 1.0 * U, 0.52 * U));
      for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) part(torso, 0.42 * U, 0.42 * U, 0.04 * U, '#7a4226', V((0.08 + i * 0.46) * U, (0.45 + j * 0.5) * U, 0.55 * U));
      part(torso, 0.3 * U, 2.4 * U, 0.06 * U, '#c8963a', V(0, 1.0 * U, 0.56 * U), V(0, 0, 0.75)); // the sash
    },
  });
}

// Stage 11 (glitched dimension): a huge hooded figure in green and black camouflage, its face dark
// inside the hood with two round glowing green lenses, more lenses on its chest, a pink tie, and
// pieces of it glitching out in pink.
export class GlitchKeeper extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 46, buildGlitchKeeper); }
}
function buildGlitchKeeper(k) {
  const G = '#2fd84a', BK = '#121216';
  buildBlockyAvatar(k, {
    skin: BK, shirt: BK, sleeve: BK, pants: BK, shoes: '#0a0a0c', face: G,
    extra(k, h, torso, U) {
      // the camouflage: patches of green over the body, arms and legs
      const camo = (parent, w, hh, d, n, cx, cy) => {
        for (let i = 0; i < n; i++) {
          const px = ((i * 37) % 7 - 3) / 7 * w, py = ((i * 53) % 9 - 4) / 9 * hh;
          part(parent, (0.3 + (i % 3) * 0.15) * U, (0.25 + (i % 2) * 0.2) * U, d, i % 3 ? G : '#1a8a2a', V(cx + px, cy + py, 0));
        }
      };
      camo(torso, 1.8 * U, 1.8 * U, 1.06 * U, 9, 0, U);
      for (const arm of k.arms) camo(arm, 0.8 * U, 1.6 * U, 1.02 * U, 4, 0, -1.0 * U);
      for (const leg of k.legs) camo(leg, 0.8 * U, 1.4 * U, 1.02 * U, 4, 0, -1.0 * U);
      // the hood round the head, open at the front
      part(h, 1.5 * U, 1.55 * U, 0.3 * U, BK, V(0, 0.9 * U, -0.62 * U));
      for (const s of [-1, 1]) part(h, 0.2 * U, 1.55 * U, 1.4 * U, BK, V(s * 0.72 * U, 0.9 * U, 0.05 * U));
      part(h, 1.5 * U, 0.25 * U, 1.45 * U, BK, V(0, 1.6 * U, 0.02 * U));
      part(h, 0.5 * U, 0.4 * U, 0.4 * U, G, V(0.4 * U, 1.75 * U, -0.2 * U));                    // camo on the hood
      // round glowing lenses: the eyes, and two on the chest
      for (const s of [-1, 1]) {
        glowPart(h, 0.42 * U, 0.42 * U, 0.06 * U, '#5aff6a', V(s * 0.3 * U, 0.95 * U, 0.64 * U), 1);
        glowPart(torso, 0.45 * U, 0.45 * U, 0.06 * U, '#5aff6a', V(s * 0.55 * U, 1.35 * U, 0.55 * U), 0.8);
      }
      for (const e of k.eyes) e.visible = false;                                               // the lenses are its eyes
      k.mouth.visible = false;
      part(torso, 0.25 * U, 1.3 * U, 0.04 * U, '#ffb2e2', V(0, 1.2 * U, 0.56 * U));            // the pink tie
      part(torso, 0.4 * U, 0.2 * U, 0.05 * U, '#ff8ad0', V(0, 1.85 * U, 0.56 * U));
      // bits glitching off it in pink
      k.glitches = [[0.9, 1.4, 0.3], [-1.1, 0.6, -0.2], [0.6, 0.2, 0.55], [-0.4, 1.9, -0.5]].map(([x, y, z], i) => glowPart(torso, (0.4 + (i % 2) * 0.3) * U, 0.35 * U, 0.3 * U, i % 2 ? '#ff2ad8' : '#ff8ae8', V(x * U, y * U, z * U), 0.9));
      for (const g of k.glitches) g.userData.x0 = g.position.x;
    },
  });
}

SwampKeeper.prototype.animate = blockyAnimate;
GlitchKeeper.prototype.animate = function animate(dt, time) {
  blockyAnimate.call(this, dt, time);
  // its glitching bits jump about now and then
  this.glitches.forEach((g, i) => {
    const on = Math.sin(time * (3 + i) + i * 2) > 0.3;
    g.visible = on;
    g.position.x += (Math.sin(time * 37 + i * 5) > 0.95 ? 0.4 : 0) - (g.position.x - g.userData.x0) * 0.2;
  });
};
OceanKeeper.prototype.animate = blockyAnimate;
BlossomKeeper.prototype.animate = blockyAnimate;

JungleKeeper.prototype.animate = blockyAnimate;
SnowKeeper.prototype.animate = blockyAnimate;
LavaKeeper.prototype.animate = blockyAnimate;

// Stage 4's protector: a big navy button phone come to life. Its face is on the green LCD screen
// (asleep, then scowling when a thief takes from it), a nav key and a 4 x 3 keypad of oval keys below,
// chunky robot arms with knuckled fists, and blocky armoured legs in big sneakers. It throws a punch
// when it strikes.
export class ButtonPhone extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 22, buildButtonPhone); }
}

// The LCD face, drawn as chunky dark pixels on lime green (one texture per mood, shared by all).
const phoneFaces = {};
function phoneFace(mood) {
  if (phoneFaces[mood]) return phoneFaces[mood];
  const P = 8, GW = 32, GH = 26;
  const cv = document.createElement('canvas'); cv.width = GW * P; cv.height = GH * P;
  const g = cv.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, cv.height);
  bg.addColorStop(0, '#d2ec6a'); bg.addColorStop(1, '#a9cc3c');
  g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
  const INK = '#1f2a14';
  const px = (x, y, w = 1, h = 1, c = INK) => { g.fillStyle = c; g.fillRect(x * P, y * P, w * P, h * P); };
  // the status bar: signal bars on the left, the battery on the right
  px(1, 3, 1, 1); px(2, 2, 1, 2); px(3, 1, 1, 3);
  px(25, 1, 5, 1); px(25, 3, 5, 1); px(25, 1, 1, 3); px(29, 1, 1, 3); px(30, 2, 1, 1);
  px(26, 2, mood === 'angry' ? 1 : 3, 1);
  if (mood === 'angry') {
    // brows slanting down to the middle, eyes wide, a frown
    for (let i = 0; i < 7; i++) { px(6 + i, 6 + Math.round(i * 0.6), 1, 2); px(25 - i, 6 + Math.round(i * 0.6), 1, 2); }
    px(8, 11, 4, 4); px(20, 11, 4, 4);
    px(9, 11, 1, 1, '#e8f8a0'); px(21, 11, 1, 1, '#e8f8a0');           // a glint in each eye
    px(12, 18, 8, 1); px(11, 19, 1, 1); px(20, 19, 1, 1); px(10, 20, 1, 1); px(21, 20, 1, 1);
  } else {
    // asleep: eyes shut in curves, a small calm mouth
    px(7, 13, 6, 1); px(6, 12, 1, 1); px(13, 12, 1, 1);
    px(19, 13, 6, 1); px(18, 12, 1, 1); px(25, 12, 1, 1);
    px(14, 19, 4, 1);
  }
  // the LCD's faint pixel grid
  g.fillStyle = 'rgba(30,50,10,0.08)';
  for (let x = 0; x <= GW; x++) g.fillRect(x * P, 0, 1, cv.height);
  for (let y = 0; y <= GH; y++) g.fillRect(0, y * P, cv.width, 1);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.anisotropy = 4;
  return (phoneFaces[mood] = tex);
}

// An oval key facing forwards (+z), w wide and h tall, standing d proud of the phone.
function phoneKey(parent, w, h, d, color, pos, tilt = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(h / 2, h / 2, d, 20), partMat(color, 0.35));
  m.scale.x = w / h;
  m.rotation.set(Math.PI / 2, 0, tilt);
  m.position.copy(pos);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function buildButtonPhone(k) {
  const NAVY = '#1e3486', NAVY2 = '#16276a', NAVY3 = '#2a46a8', KEY = '#c8d2ee', KEY2 = '#a9b6dc';
  const PANEL = '#8ea6e6', PANEL2 = '#b4c6f2', DARK = '#0e1530', SOLE = '#f4f6fa';
  const b = k.body;

  // ---- the legs, from the hips down, each in a big sneaker
  k.legs = [-1, 1].map((s) => {
    const j = joint(b, V(s * 1.9, 7.4, 0));
    part(j, 2.0, 1.2, 2.0, DARK, V(0, -0.3, 0));                    // hip socket
    part(j, 2.3, 2.6, 2.3, NAVY, V(0, -1.9, 0));                     // thigh
    part(j, 2.4, 1.6, 0.5, PANEL, V(0, -1.9, 1.2));                  // thigh plate
    part(j, 2.6, 1.1, 2.6, PANEL2, V(0, -3.6, 0.1));                 // knee pad
    part(j, 2.1, 2.4, 2.1, NAVY, V(0, -5.0, 0));                     // shin
    part(j, 2.2, 1.8, 0.5, PANEL, V(0, -4.9, 1.1));                  // shin guard
    // the sneaker: a white sole, a navy upper, a pale toe cap, laces and a collar round the ankle
    part(j, 2.8, 0.7, 4.4, SOLE, V(0, -7.05, 0.5));
    part(j, 2.9, 0.25, 4.5, '#d6dbe6', V(0, -7.3, 0.5));
    part(j, 2.6, 1.5, 3.8, NAVY2, V(0, -6.0, 0.3));
    part(j, 2.5, 1.1, 1.2, PANEL2, V(0, -6.2, 2.05));
    for (let i = 0; i < 3; i++) part(j, 1.6, 0.18, 0.32, SOLE, V(0, -5.2 + i * 0.05, 0.4 + i * 0.5), V(0.25, 0, 0));
    part(j, 2.7, 0.6, 2.7, PANEL, V(0, -5.25, -0.4));
    part(j, 0.8, 1.0, 0.4, '#e0303a', V(0, -5.6, -1.6));            // the heel tab
    for (const sx of [-1, 1]) part(j, 0.12, 0.5, 2.0, SOLE, V(sx * 1.32, -6.1, 0.4)); // side stripes
    return j;
  });

  // ---- the phone itself (the torso), hung from the hips so it can sway
  const t = k.torso = joint(b, V(0, 8, 0));
  part(t, 4.4, 1.0, 2.2, DARK, V(0, 0, 0));                         // the pelvis joint
  part(t, 7.6, 12.2, 2.8, NAVY, V(0, 7.3, 0));                       // the body (y 1.2 .. 13.4)
  part(t, 6.6, 0.6, 2.7, NAVY, V(0, 13.7, 0));                       // rounded off at the top...
  part(t, 5.0, 0.35, 2.6, NAVY, V(0, 14.15, 0));
  part(t, 6.6, 0.6, 2.7, NAVY, V(0, 0.9, 0));                        // ...and at the bottom
  for (const s of [-1, 1]) part(t, 0.3, 11.4, 2.4, NAVY3, V(s * 3.85, 7.3, 0)); // a shine down each side
  part(t, 6.6, 10.4, 0.3, NAVY2, V(0, 7.6, -1.5));                   // the battery cover behind
  part(t, 2.8, 1.6, 0.2, NAVY3, V(0, 3.6, -1.7));                    // its grip
  part(t, 0.9, 1.6, 0.9, NAVY2, V(2.3, 15.0, -0.3));                 // a stubby antenna
  part(t, 2.4, 0.28, 0.12, DARK, V(0, 13.0, 1.43));                   // the earpiece
  part(t, 0.5, 0.25, 0.12, DARK, V(0, 1.6, 1.43));                    // the mic
  // the screen: a pale bezel, a dark frame, then the LCD with the face
  part(t, 5.6, 4.8, 0.3, KEY, V(0, 10.2, 1.5));
  part(t, 4.9, 4.0, 0.12, DARK, V(0, 10.2, 1.68));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.7), new THREE.MeshStandardMaterial({ map: phoneFace('sleep'), roughness: 0.25 }));
  screen.position.set(0, 10.2, 1.75);
  t.add(screen);
  k.screen = screen;
  // the keys: a wide nav key with a soft key either side, then the 4 x 3 keypad
  phoneKey(t, 2.8, 1.1, 0.4, KEY, V(0, 7.15, 1.45));
  phoneKey(t, 0.7, 0.35, 0.3, KEY2, V(0, 7.15, 1.68));
  for (const s of [-1, 1]) phoneKey(t, 1.5, 0.7, 0.35, KEY, V(s * 2.5, 7.4, 1.45), s * 0.25);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    phoneKey(t, 1.5, 0.95, 0.4, KEY, V((c - 1) * 2.15, 5.65 - r * 1.2, 1.45), (c - 1) * -0.08);
  }

  // ---- the arms: shoulder, upper arm, elbow, forearm with a gauntlet, and a big robot fist
  k.arms = [-1, 1].map((s) => {
    const sh = joint(t, V(s * 4.3, 11.2, 0));
    part(sh, 2.0, 2.0, 2.0, DARK, V(s * 0.3, 0, 0));                  // shoulder socket
    part(sh, 2.2, 1.0, 2.4, PANEL, V(s * 0.4, 0.8, 0));               // shoulder plate
    part(sh, 1.5, 3.0, 1.5, NAVY, V(s * 0.5, -1.9, 0));               // upper arm
    const el = joint(sh, V(s * 0.5, -3.6, 0));
    part(el, 1.7, 1.0, 1.7, DARK, V(0, 0, 0));                        // elbow
    part(el, 1.9, 2.8, 1.9, NAVY, V(0, -1.6, 0));                     // forearm
    part(el, 2.1, 1.2, 2.1, PANEL, V(0, -2.6, 0));                    // the gauntlet's cuff
    const hand = joint(el, V(0, -3.3, 0));
    part(hand, 2.6, 2.0, 2.2, NAVY2, V(0, -1.0, 0));                  // the palm
    part(hand, 2.7, 0.5, 2.3, PANEL, V(0, -0.15, 0));                 // the wrist band
    for (let i = 0; i < 4; i++) {                                     // four knuckled fingers
      const x = -0.93 + i * 0.62;
      part(hand, 0.55, 1.5, 1.0, NAVY3, V(x, -2.5, 0.55), V(0.35, 0, 0));
      part(hand, 0.58, 0.4, 1.1, PANEL2, V(x, -1.95, 0.6));           // knuckle ridges
      part(hand, 0.5, 0.25, 0.5, PANEL, V(x, -3.15, 0.9));
    }
    part(hand, 0.7, 1.3, 0.8, NAVY3, V(-s * 1.45, -1.3, 0.5), V(0, 0, s * 0.3)); // the thumb, on the inside
    return { sh, el, hand, s };
  });
}

ButtonPhone.prototype.animate = function animate(dt, time) {
  const walk = Math.min(1, this.speed / 6);
  const sw = Math.sin(this.phase * 5) * 0.55 * walk;
  const awake = Math.min(1, this.angry ?? 0);
  this.legs[0].rotation.x = sw;
  this.legs[1].rotation.x = -sw;
  // the face on its screen: asleep, or scowling while it hunts a thief
  const face = phoneFace(this.hunted ? 'angry' : 'sleep');
  if (this.screen.material.map !== face) this.screen.material.map = face;
  // asleep its arms hang loose; awake it raises its fists like a boxer; striking, the right one punches
  this.arms.forEach(({ sh, el, hand, s }, i) => {
    const punch = s > 0 ? this.strike : this.strike * 0.3;
    sh.rotation.z = s * (0.22 + awake * 0.28);
    sh.rotation.x = -(0.1 + awake * 0.35) + (i ? sw : -sw) * 0.7 - punch * 1.3;
    el.rotation.x = -(0.35 + awake * 0.9) + punch * 0.85 + Math.sin(time * 1.3 + i) * 0.03;
    hand.rotation.x = -awake * 0.2;
  });
  // it breathes and sways a little in its sleep, leans in when it runs, and bobs with each step
  this.torso.rotation.z = Math.sin(time * 0.8) * 0.035 * (1 - awake) + Math.sin(this.phase * 5) * 0.05 * walk;
  this.torso.rotation.x = awake * 0.1 * walk + this.strike * 0.12 + (1 - awake) * 0.05;
  this.torso.scale.y = 1 + Math.sin(time * 1.6) * 0.012 * (1 - awake);
  this.body.position.y = Math.abs(Math.sin(this.phase * 5)) * 0.35 * walk;
};

// Stage 5's protector: a big boxy bright-green frog. A blocky body with darker spots and a pale yellow
// belly, a wide smiling mouth with rosy cheeks, two big cube eyes on top whose lids open when it wakes
// (and close into a glare as it hunts), a throat bubble that swells as it snores, folded back legs on
// webbed feet, and a long pink tongue that shoots out when it strikes.
export class GreenFrog extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 16, buildGreenFrog); }
}

function buildGreenFrog(k) {
  const G = '#3ccf3a', G2 = '#2aa82c', G3 = '#72e84e', SPOT = '#1f8a24', BELLY = '#dcf27a', SAC = '#f0faa8';
  const PINK = '#ff86a8', MOUTH = '#7a1428', TONGUE = '#ee4a72', WHITE = '#ffffff', PUPIL = '#141414';
  const b = k.body;

  // ---- the body, its spots and its belly
  part(b, 9.6, 5.6, 9, G, V(0, 4.2, 0));
  part(b, 8.4, 1.0, 7.6, G2, V(0, 7.3, -0.6));                            // its back
  for (const [x, y, z, w, d] of [[-2.4, 7.85, -2.2, 1.6, 1.6], [1.8, 7.85, -0.4, 2.0, 1.4], [-0.6, 7.85, 1.6, 1.2, 1.2],
    [2.6, 7.85, -3.0, 1.2, 1.2], [-1.0, 7.85, -3.6, 1.0, 1.0]]) part(b, w, 0.2, d, SPOT, V(x, y, z));
  for (const s of [-1, 1]) for (const [y, z, w] of [[5.6, -1.6, 1.4], [4.0, 1.0, 1.0], [3.4, -3.0, 1.2]]) part(b, 0.2, w, w, SPOT, V(s * 4.85, y, z));
  part(b, 7.2, 3.6, 0.6, BELLY, V(0, 3.6, 4.6));                           // the pale belly
  part(b, 8.4, 0.8, 8.2, BELLY, V(0, 1.6, 0.2));                           // and its underside
  k.sac = joint(b, V(0, 3.8, 4.9));                                        // the throat bubble
  part(k.sac, 4.4, 2.4, 1.2, SAC, V(0, 0, 0.5));
  part(k.sac, 3.6, 1.8, 0.4, '#fbffd0', V(0, 0.1, 1.15));

  // ---- the head: a wide box with the mouth across its front, the jaw and tongue below
  k.head = joint(b, V(0, 6.6, 2.2));
  const h = k.head;
  part(h, 9.2, 3.0, 6, G, V(0, 1.2, 1.6));
  part(h, 8.6, 0.35, 0.2, MOUTH, V(0, 0.15, 4.62));                        // the wide mouth line...
  for (const s of [-1, 1]) {
    part(h, 0.9, 0.35, 0.2, MOUTH, V(s * 4.5, 0.4, 4.6), V(0, 0, s * 0.5));  // ...turned up in a smile
    part(h, 1.4, 0.8, 0.2, PINK, V(s * 3.3, 1.1, 4.62));                   // rosy cheeks
    part(h, 0.5, 0.4, 0.2, SPOT, V(s * 0.9, 2.2, 4.62));                   // nostrils
  }
  k.jaw = joint(h, V(0, -0.2, -1.0));
  part(k.jaw, 8.8, 1.2, 5.6, G2, V(0, -0.6, 2.6));
  part(k.jaw, 8.0, 0.2, 4.8, MOUTH, V(0, 0.05, 2.6));                     // inside the mouth
  k.tongue = joint(k.jaw, V(0, 0.3, 0.8));
  part(k.tongue, 1.6, 0.5, 3.2, TONGUE, V(0, 0, 1.6));
  part(k.tongue, 2.0, 0.8, 1.0, TONGUE, V(0, 0.1, 3.3));                   // the sticky tip

  // ---- the eyes: big cubes on top of its head, each with a lid
  k.lids = [];
  for (const s of [-1, 1]) {
    const e = joint(h, V(s * 2.9, 2.6, 1.0));
    part(e, 3.0, 2.8, 3.0, G, V(0, 1.2, 0));                               // the socket
    part(e, 2.4, 2.2, 0.3, WHITE, V(0, 1.3, 1.52));                        // the eyeball
    part(e, 1.1, 1.3, 0.2, PUPIL, V(-s * 0.3, 1.15, 1.7));
    part(e, 0.4, 0.4, 0.1, WHITE, V(-s * 0.3 + 0.25, 1.5, 1.82));          // a glint
    const lid = joint(e, V(0, 2.6, 1.55));
    part(lid, 2.8, 2.4, 0.4, G3, V(0, -1.2, 0.1));
    part(lid, 2.0, 0.25, 0.15, SPOT, V(0, -1.5, 0.36));                    // the shut-eye line
    lid.userData.s = s;
    k.lids.push(lid);
  }

  // ---- the front legs, on webbed hands
  k.arms = [-1, 1].map((s) => {
    const j = joint(b, V(s * 3.6, 3.0, 3.8));
    part(j, 1.6, 3.2, 1.6, G2, V(0, -1.2, 0));
    part(j, 2.8, 0.5, 2.2, G3, V(s * 0.3, -2.75, 0.6));
    for (let i = 0; i < 3; i++) {
      part(j, 0.6, 0.5, 1.1, G3, V(s * 0.3 + (i - 1) * 0.95, -2.75, 2.1));
      part(j, 0.75, 0.55, 0.5, BELLY, V(s * 0.3 + (i - 1) * 0.95, -2.75, 2.75)); // toe pads
    }
    return j;
  });

  // ---- the big folded back legs, on long webbed feet
  k.legs = [-1, 1].map((s) => {
    const j = joint(b, V(s * 5.0, 2.4, -1.6));
    part(j, 3.0, 3.6, 6.0, G, V(0, 0.4, 0));                               // the thigh, folded
    part(j, 0.2, 1.2, 1.2, SPOT, V(s * 1.55, 1.0, -1.2));
    part(j, 0.2, 0.9, 0.9, SPOT, V(s * 1.55, -0.2, 1.4));
    part(j, 2.6, 1.4, 3.4, G2, V(s * 0.3, -1.2, 1.4));                     // the shin, tucked under
    part(j, 3.4, 0.6, 3.6, G3, V(s * 0.5, -2.1, 2.6));                     // the foot
    for (let i = 0; i < 3; i++) {
      part(j, 0.7, 0.5, 1.8, G3, V(s * 0.5 + (i - 1) * 1.15, -2.15, 5.0));
      part(j, 0.85, 0.55, 0.5, BELLY, V(s * 0.5 + (i - 1) * 1.15, -2.15, 5.85));
    }
    part(j, 3.0, 0.2, 1.4, G2, V(s * 0.5, -2.2, 4.6));                      // the webbing between its toes
    return j;
  });
}

GreenFrog.prototype.animate = function animate(dt, time) {
  const hop = Math.min(1, this.speed / 6);
  const k = Math.max(0, Math.sin(this.phase * 3)) * hop;
  const awake = Math.min(1, this.angry ?? 0);
  // it hops: body up, back legs kicking out, front legs reaching
  this.body.position.y = k * 2.6;
  this.legs.forEach((l) => { l.rotation.x = -k * 0.9; });
  this.arms.forEach((a) => { a.rotation.x = k * 0.6 - this.strike * 0.3; });
  // asleep its throat bubble swells and shrinks as it snores; hunting, it croaks fast
  const puff = this.hunted ? Math.abs(Math.sin(time * 7)) * 0.35 : Math.max(0, Math.sin(time * 1.6)) * 0.7;
  this.sac.scale.set(1 + puff * 0.5, 1 + puff * 0.6, 1 + puff * 1.4);
  // the lids: shut asleep, lifted when it wakes, tilted into a glare as it hunts, with a blink now and then
  const blink = awake > 0.5 && (time % 3.1) < 0.12 ? 1 : 0;
  for (const lid of this.lids) {
    lid.rotation.x = awake * 1.35 * (1 - blink);
    lid.rotation.z = lid.userData.s * awake * 0.32;
  }
  // striking: its mouth gapes and its tongue shoots out
  this.jaw.rotation.x = this.strike * 0.75;
  this.tongue.rotation.x = -this.strike * 0.65;
  this.tongue.scale.z = 1 + this.strike * 3;
  this.head.rotation.x = -this.strike * 0.25 + (this.hunted ? 0 : Math.sin(time * 0.8) * 0.02);
  this.body.rotation.z = this.hunted ? 0 : Math.sin(time * 0.6) * 0.015;
};

// Stage 6's protector: a huge "Pro Max" style flagship phone in cosmic orange, the biggest phone of
// all. A full-width camera bar across the top of its back with three big lenses in a triangle, a flash
// and a sensor; a pill-shaped cutout on its glowing screen; an action button, volume keys, a power key
// and a camera key on its sides. Its face is on the screen: an always-on lock screen (clock, a snowy
// weather widget, a sleeping face) while it sleeps, then INTRUDER DETECTED and a furious face when a
// thief takes an egg. Silver robot arms with five-fingered hands, silver legs with orange knees, and
// chunky black-and-orange sneakers. When it strikes it raises both fists and slams them down.
export class ProMaxPhone extends PlatformKeeper {
  constructor(scene, zone, stage) {
    super(scene, zone, stage, 28, buildProMaxPhone);
    const sm = this.screen.material;              // the screen lights itself: no red glow on it
    this.mats = this.mats.filter((m) => m !== sm);
  }
}

const proFaces = {};
function proFace(mood) {
  if (proFaces[mood]) return proFaces[mood];
  const W = 384, H = 823, angry = mood === 'angry';
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  // the wallpaper
  const bg = g.createLinearGradient(0, 0, 0, H);
  (angry ? ['#ff8a1a', '#d01a1e', '#3a0408'] : ['#0c0b14', '#120e1c', '#07070c']).forEach((c, i) => bg.addColorStop(i / 2, c));
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of angry ? [[70, 240, 260, 'rgba(255,220,80,0.35)'], [330, 720, 300, 'rgba(255,30,60,0.35)']]
    : [[60, 260, 260, 'rgba(255,120,40,0.22)'], [340, 700, 280, 'rgba(40,200,220,0.16)']]) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
  }
  // the pill cutout, signal and battery
  g.fillStyle = '#000000'; rrPath(g, W / 2 - 66, 18, 132, 40, 20); g.fill();
  g.fillStyle = '#1a1a26'; g.beginPath(); g.arc(W / 2 + 40, 38, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i++) g.fillRect(270 + i * 8, 46 - (i + 1) * 5, 5, (i + 1) * 5);
  g.strokeStyle = '#ffffff'; g.lineWidth = 3; rrPath(g, 308, 28, 44, 22, 6); g.stroke();
  g.fillRect(354, 35, 4, 8);
  g.fillStyle = angry ? '#ffd23a' : '#ffffff'; rrPath(g, 312, 32, angry ? 10 : 36, 14, 3); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle';

  const eye = (x, y) => {
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, 52, 58, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff6a1a'; g.beginPath(); g.arc(x + (x < W / 2 ? 12 : -12), y + 12, 28, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#100608'; g.beginPath(); g.arc(x + (x < W / 2 ? 12 : -12), y + 12, 16, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + (x < W / 2 ? 4 : -20), y + 2, 7, 0, Math.PI * 2); g.fill();
  };
  if (angry) {
    // a security alert card with a padlock
    g.fillStyle = 'rgba(255,255,255,0.95)'; rrPath(g, 22, 92, W - 44, 116, 30); g.fill();
    g.fillStyle = '#e0141e'; rrPath(g, 50, 140, 50, 40, 8); g.fill();
    g.strokeStyle = '#e0141e'; g.lineWidth = 8; g.beginPath(); g.arc(75, 140, 15, Math.PI, 0); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(72, 152, 6, 14);
    g.textAlign = 'left'; g.fillStyle = '#c8141e'; g.font = `900 30px ${FONT_UI}`; g.fillText('INTRUDER', 118, 132);
    g.fillText('DETECTED', 118, 164);
    g.fillStyle = '#4a3a3e'; g.font = `600 21px ${FONT_UI}`; g.fillText('Face not recognised', 118, 193);
    g.textAlign = 'center';
    eye(122, 450); eye(262, 450);
    g.strokeStyle = '#1a0306'; g.lineWidth = 28; g.lineCap = 'round';
    g.beginPath(); g.moveTo(54, 356); g.lineTo(172, 408); g.stroke();
    g.beginPath(); g.moveTo(330, 356); g.lineTo(212, 408); g.stroke();
    // a wide snarl of teeth, turned down at the ends
    g.fillStyle = '#ffffff'; rrPath(g, 92, 580, 200, 70, 26); g.fill();
    g.strokeStyle = '#3a0408'; g.lineWidth = 8; rrPath(g, 92, 580, 200, 70, 26); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(96, 615); g.lineTo(288, 615);
    for (const x of [136, 172, 212, 248]) { g.moveTo(x, 582); g.lineTo(x, 648); }
    g.stroke();
    g.lineWidth = 10; g.beginPath(); g.moveTo(92, 610); g.lineTo(70, 640); g.moveTo(292, 610); g.lineTo(314, 640); g.stroke();
  } else {
    // the always-on lock screen: a big clock, the date, two widgets
    const clock = g.createLinearGradient(0, 110, 0, 230);
    clock.addColorStop(0, '#ffffff'); clock.addColorStop(1, '#ffb27a');
    g.fillStyle = clock; g.font = `800 128px ${FONT_UI}`; g.fillText('12:00', W / 2, 172);
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = `600 25px ${FONT_UI}`; g.fillText('Monday 15  ·  Sleep Mode', W / 2, 92);
    for (const [x, kind] of [[40, 'battery'], [214, 'weather']]) {
      g.fillStyle = 'rgba(255,255,255,0.12)'; rrPath(g, x, 250, 130, 64, 22); g.fill();
      if (kind === 'battery') {
        g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 7; g.beginPath(); g.arc(x + 32, 282, 18, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = '#5aff7a'; g.beginPath(); g.arc(x + 32, 282, 18, -Math.PI / 2, Math.PI * 1.4); g.stroke();
        g.fillStyle = '#ffffff'; g.font = `700 24px ${FONT_UI}`; g.fillText('100%', x + 90, 283);
      } else {
        g.strokeStyle = '#bfe6ff'; g.lineWidth = 4; g.lineCap = 'round';           // a snowflake
        for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(x + 32 - Math.cos(a) * 17, 282 - Math.sin(a) * 17); g.lineTo(x + 32 + Math.cos(a) * 17, 282 + Math.sin(a) * 17); g.stroke(); }
        g.fillStyle = '#ffffff'; g.font = `700 26px ${FONT_UI}`; g.fillText('-4°', x + 88, 283);
      }
    }
    // a sleeping face: shut eyes with lashes, rosy cheeks, a snore bubble
    g.strokeStyle = '#ffffff'; g.lineWidth = 15; g.lineCap = 'round';
    for (const x of [122, 262]) {
      g.beginPath(); g.arc(x, 440, 42, 0.15, Math.PI - 0.15); g.stroke();
      g.lineWidth = 6;
      for (const a of [0.55, 1.57, 2.6]) { g.beginPath(); g.moveTo(x + Math.cos(a) * 46, 440 + Math.sin(a) * 46); g.lineTo(x + Math.cos(a) * 64, 440 + Math.sin(a) * 64); g.stroke(); }
      g.lineWidth = 15;
    }
    g.fillStyle = 'rgba(255,110,90,0.45)';
    for (const x of [92, 292]) { g.beginPath(); g.ellipse(x, 536, 34, 20, 0, 0, Math.PI * 2); g.fill(); }
    g.lineWidth = 9; g.beginPath(); g.arc(W / 2, 590, 22, 0.2, Math.PI - 0.2); g.stroke();
    g.strokeStyle = 'rgba(190,230,255,0.85)'; g.lineWidth = 5; g.beginPath(); g.arc(W / 2 + 62, 600, 26, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = `800 44px ${FONT_UI}`; g.fillText('z', 300, 370);
    g.font = `800 64px ${FONT_UI}`; g.fillText('Z', 338, 318);
  }
  g.fillStyle = 'rgba(255,255,255,0.85)'; rrPath(g, W / 2 - 66, H - 32, 132, 10, 5); g.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return (proFaces[mood] = tex);
}

function buildProMaxPhone(k) {
  const OR = '#e8742a', OR2 = '#c85a18', OR3 = '#ff9a52', BACK = '#d9692a', GLASS = '#06070b';
  const SIL = '#d6dae2', SIL2 = '#a8aebb', SAPPHIRE = '#34343c', BLACK = '#1c1c22', SOLE = '#ffffff';
  const rbox = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r);
  const ball = (r) => new THREE.SphereGeometry(r, 18, 14);
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
  const cyl = (r, h) => new THREE.CylinderGeometry(r, r, h, 28);
  const FRONT = V(Math.PI / 2, 0, 0);
  const METAL = { metalness: 0.45 };
  const b = k.body;

  // ---- the legs: hip, thigh, a bending knee, shin, and a chunky sneaker
  k.legs = []; k.knees = [];
  for (const s of [-1, 1]) {
    const j = joint(b, V(s * 1.9, 8, 0));
    piece(j, ball(1.0), OR2, V(0, 0, 0), null, 0.35, METAL);
    piece(j, cap(0.78, 2.1), SIL, V(0, -1.75, 0), null, 0.3, METAL);
    const kn = joint(j, V(0, -3.4, 0));
    piece(kn, ball(0.9), OR, V(0, 0, 0), null, 0.35, METAL);
    piece(kn, cap(0.72, 1.6), SIL, V(0, -1.35, 0), null, 0.3, METAL);
    // the sneaker: a thick white platform sole with an orange stripe, a black upper, white toe, laces
    piece(kn, rbox(2.7, 0.85, 4.5, 0.32), SOLE, V(0, -4.18, 0.5));
    piece(kn, rbox(2.75, 0.26, 4.55, 0.12), OR, V(0, -3.88, 0.5));
    piece(kn, rbox(2.4, 1.7, 3.9, 0.55), BLACK, V(0, -3.0, 0.3));
    piece(kn, rbox(2.2, 0.95, 1.5, 0.42), SOLE, V(0, -3.3, 1.65));
    piece(kn, rbox(2.5, 1.2, 2.5, 0.5), OR, V(0, -2.05, -0.3));              // the ankle collar
    for (let i = 0; i < 3; i++) part(kn, 1.5, 0.16, 0.3, SOLE, V(0, -2.2 - i * 0.22, 0.75 + i * 0.42), V(0.35, 0, 0));
    for (const sx of [-1, 1]) piece(kn, rbox(0.14, 0.5, 2.8, 0.06), SIL, V(sx * 1.21, -3.0, 0.2), null, 0.3, METAL);
    piece(kn, rbox(0.9, 1.2, 0.35, 0.15), OR3, V(0, -2.3, -1.6));            // the heel tab
    k.legs.push(j); k.knees.push(kn);
  }

  // ---- the phone: a tall rounded slab in orange aluminium
  const t = k.torso = joint(b, V(0, 8, 0));
  piece(t, rbox(4.2, 1.4, 1.3, 0.45), SIL2, V(0, 0.5, 0), null, 0.3, METAL);       // the hip joint
  piece(t, rbox(7.6, 15.6, 1.3, 0.63), OR, V(0, 8.6, 0), null, 0.28, METAL);
  piece(t, roundRectGeo(7.35, 15.35, 0.6), GLASS, V(0, 8.6, 0.655), null, 0.08);
  const sleep = proFace('sleep');
  const screen = new THREE.Mesh(roundRectGeo(7.0, 15.0, 0.5), new THREE.MeshStandardMaterial({
    color: '#333333', map: sleep, emissive: '#ffffff', emissiveMap: sleep, emissiveIntensity: 0.6, roughness: 0.1,
  }));
  screen.position.set(0, 8.6, 0.662);
  t.add(screen);
  k.screen = screen;
  // the sides: action button, volume up and down on the left; power and the camera key on the right
  piece(t, rbox(0.3, 0.9, 0.48, 0.13), OR2, V(-3.82, 13.7, 0), null, 0.3, METAL);
  for (const y of [12.3, 10.8]) piece(t, rbox(0.3, 1.3, 0.48, 0.13), OR2, V(-3.82, y, 0), null, 0.3, METAL);
  piece(t, rbox(0.3, 2.1, 0.48, 0.13), OR2, V(3.82, 11.8, 0), null, 0.3, METAL);
  piece(t, rbox(0.24, 1.3, 0.44, 0.1), SAPPHIRE, V(3.8, 7.0, 0), null, 0.1);
  // the bottom: a charging port between speaker grilles
  piece(t, rbox(1.3, 0.2, 0.4, 0.09), GLASS, V(0, 0.79, 0));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) piece(t, cyl(0.08, 0.2), GLASS, V(s * (1.2 + i * 0.28), 0.8, 0));
  // the back: matte glass below, and the camera bar right across the top
  const backGlass = piece(t, roundRectGeo(7.0, 11.0, 0.5), BACK, V(0, 6.3, -0.656), V(0, Math.PI, 0), 0.6);
  backGlass.castShadow = false;
  piece(t, rbox(7.4, 3.9, 0.42, 0.2), OR, V(0, 14.3, -0.82), null, 0.28, METAL);
  for (const [x, y] of [[2.35, 15.15], [2.35, 13.45], [0.85, 14.3]]) {          // three lenses in a triangle
    piece(t, cyl(0.82, 0.32), OR3, V(x, y, -1.12), FRONT, 0.25, { metalness: 0.6 });
    piece(t, cyl(0.64, 0.38), GLASS, V(x, y, -1.15), FRONT, 0.05);
    piece(t, cyl(0.34, 0.4), '#1c2c66', V(x, y, -1.16), FRONT, 0.05);
    piece(t, cyl(0.1, 0.42), '#8ab0ff', V(x + 0.15, y + 0.15, -1.17), FRONT, 0.05);
  }
  piece(t, cyl(0.32, 0.3), '#fff2c8', V(-2.4, 15.15, -1.08), FRONT, 0.2);      // the flash
  piece(t, cyl(0.3, 0.3), GLASS, V(-2.4, 13.45, -1.08), FRONT, 0.1);          // a depth sensor
  piece(t, cyl(0.08, 0.3), GLASS, V(-1.3, 15.4, -1.08), FRONT, 0.1);          // a mic

  // ---- the arms: silver, orange joints, and robot hands with five fingers
  k.arms = [-1, 1].map((s) => {
    const sh = joint(t, V(s * 4.15, 13.0, 0));
    piece(sh, ball(1.0), OR2, V(s * 0.35, 0, 0), null, 0.35, METAL);
    piece(sh, cap(0.62, 2.2), SIL, V(s * 0.35, -1.75, 0), null, 0.3, METAL);
    const el = joint(sh, V(s * 0.35, -3.4, 0));
    piece(el, ball(0.75), OR, V(0, 0, 0), null, 0.35, METAL);
    piece(el, cap(0.6, 1.9), SIL, V(0, -1.5, 0), null, 0.3, METAL);
    piece(el, rbox(1.45, 0.5, 1.45, 0.2), OR, V(0, -2.55, 0), null, 0.35, METAL);   // the wrist cuff
    const hand = joint(el, V(0, -2.9, 0));
    piece(hand, rbox(1.9, 1.7, 1.0, 0.35), SIL2, V(0, -0.9, 0), null, 0.3, METAL);  // the palm
    for (const [i, x] of [-0.62, -0.21, 0.21, 0.62].entries()) {
      const f = joint(hand, V(x, -1.7, 0.1));
      piece(f, cap(0.2, 0.45 + (i === 1 || i === 2 ? 0.15 : 0)), SIL, V(0, -0.35, 0), null, 0.3, METAL);
      piece(f, ball(0.22), OR, V(0, -0.02, 0), null, 0.35, METAL);                 // a knuckle
      f.rotation.x = 0.5;                                                         // curled in a little
    }
    piece(hand, cap(0.22, 0.6), SIL, V(-s * 1.05, -0.9, 0.25), V(0, 0, s * 0.9), 0.3, METAL); // the thumb
    return { sh, el, hand, s };
  });
}

ProMaxPhone.prototype.animate = function animate(dt, time) {
  const walk = Math.min(1, this.speed / 6);
  const ph = this.phase * 4.5;
  const sw = Math.sin(ph) * 0.6 * walk;
  const awake = Math.min(1, this.angry ?? 0);
  this.legs[0].rotation.x = sw;
  this.legs[1].rotation.x = -sw;
  this.knees[0].rotation.x = Math.max(0, -Math.sin(ph)) * 0.9 * walk;
  this.knees[1].rotation.x = Math.max(0, Math.sin(ph)) * 0.9 * walk;
  // the screen: always-on asleep, the alert while it hunts
  const sm = this.screen.material, face = proFace(this.hunted ? 'angry' : 'sleep');
  if (sm.map !== face) { sm.map = face; sm.emissiveMap = face; }
  sm.emissiveIntensity = 0.5 + awake * (0.5 + Math.sin(time * 9) * 0.08);
  // asleep its arms hang; awake its fists come up; striking, both go up over its head and slam down
  const up = this.strike;
  this.arms.forEach(({ sh, el, hand, s }, i) => {
    sh.rotation.x = -(0.08 + awake * 0.5) + (i ? sw : -sw) * 0.7 - up * 2.5;
    sh.rotation.z = s * (0.18 + awake * 0.25 - up * 0.1);
    el.rotation.x = -(0.25 + awake * 0.8) + up * 0.7 + Math.sin(time * 1.1 + i) * 0.03;
    hand.rotation.x = -awake * 0.25;
  });
  // it breathes and sways asleep, leans into its run, and rocks forward on the slam
  this.torso.rotation.z = Math.sin(time * 0.7) * 0.035 * (1 - awake) + Math.sin(ph) * 0.04 * walk;
  this.torso.rotation.x = awake * 0.1 * walk + up * 0.25 + (1 - awake) * 0.05;
  this.torso.scale.y = 1 + Math.sin(time * 1.4) * 0.01 * (1 - awake);
  this.body.position.y = Math.abs(Math.sin(ph)) * 0.45 * walk;
};

// Stage 7's protector: a huge rock dino, an armoured beast of brown stone: a wide low body covered in
// rows of knobbly plates and spikes, four stout legs, a short head and a heavy tail ending in a club.
export class RockDino extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 16, buildRockDino); }
}

function buildRockDino(k) {
  const R = '#7a5232', R2 = '#5e3e24', R3 = '#946a44', DARK = '#2a1a10';
  const b = k.body;
  k.legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const j = joint(b, V(sx * 3.4, 3.6, sz * 4.2));
    part(j, 2.6, 3.8, 2.6, R2, V(0, -1.9, 0));
    part(j, 3, 0.7, 3.2, DARK, V(0, -3.6, 0.3));
    return j;
  });
  part(b, 9, 4.4, 14, R, V(0, 5.4, 0));                      // the body, wide and low
  part(b, 8, 1.4, 12.5, R2, V(0, 8.2, 0));                    // the armour over its back
  for (let i = 0; i < 6; i++) for (const s of [-1, 0, 1]) {    // rows of knobbly plates
    part(b, 1.6, 1.0 + (s === 0 ? 0.5 : 0), 1.6, (i + s) % 2 ? R3 : R2, V(s * 2.6, 9.2, -5.5 + i * 2.2));
  }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) part(b, 1.4, 1.2, 1.2, R3, V(s * 4.9, 5.8, -4.4 + i * 2.2)); // side spikes
  k.tail = joint(b, V(0, 5.6, -7));
  for (let i = 0; i < 4; i++) part(k.tail, 3 - i * 0.5, 2.2 - i * 0.3, 2.6, i % 2 ? R2 : R, V(0, -i * 0.3, -1.3 - i * 2.4));
  part(k.tail, 4, 2.4, 2.8, R3, V(0, -1.2, -11.2));            // the club
  for (const s of [-1, 1]) part(k.tail, 1.2, 1.2, 1.4, DARK, V(s * 2.3, -1.2, -11.2));
  k.head = joint(b, V(0, 5.6, 7.2));
  const h = k.head;
  part(h, 5, 3.4, 4, R, V(0, 0.4, 1.6));
  part(h, 4.2, 1, 3.6, R2, V(0, 2.4, 1.4));
  part(h, 3.6, 2, 2, R3, V(0, -0.2, 3.8));                    // the beak
  k.jaw = joint(h, V(0, -1.2, 1.6));
  part(k.jaw, 3.6, 0.8, 3.4, R2, V(0, -0.2, 1.4));
  for (const s of [-1, 1]) {
    part(h, 1.3, 0.28, 0.2, DARK, V(s * 1.6, 1.4, 3.62), V(0, 0, -s * 0.2)); // shut eyes
    part(h, 1, 1, 1.2, R3, V(s * 2.7, 2.3, 0));               // horns at the back of its head
  }
}

RockDino.prototype.animate = function animate(dt, time) {
  const walk = Math.min(1, this.speed / 6);
  const sw = Math.sin(this.phase * 4) * 0.45 * walk;
  this.legs[0].rotation.x = sw; this.legs[3].rotation.x = sw;
  this.legs[1].rotation.x = -sw; this.legs[2].rotation.x = -sw;
  this.tail.rotation.y = Math.sin(time * (this.hunted ? 5 : 0.6)) * 0.3;
  this.jaw.rotation.x = this.strike * 0.7;
  this.head.rotation.x = -this.strike * 0.3 + (this.hunted ? 0 : 0.15);
  this.body.position.y = Math.sin(time * 1.2) * 0.08;
};

// Stage 8's protector: a big sky-blue tablet standing sideways (landscape) on two legs. Its face fills
// the wide screen: a cosy night screen (clock, moon, a sleeping face with long lashes) while it sleeps,
// then a red ACCESS DENIED and a shouting face when a thief takes an egg. White arms with blue joints and
// round mitt hands; the right one grips its stylus pen like a sword and stabs with it when it strikes.
// White legs with blue knees in chunky blue-and-yellow sneakers.
export class TabletBot extends PlatformKeeper {
  constructor(scene, zone, stage) {
    super(scene, zone, stage, 22, buildTabletBot);
    const sm = this.screen.material;              // the screen lights itself: no red glow on it
    this.mats = this.mats.filter((m) => m !== sm);
  }
}

const tabFaces = {};
function tabFace(mood) {
  if (tabFaces[mood]) return tabFaces[mood];
  const W = 800, H = 553, angry = mood === 'angry';
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W, H);
  (angry ? ['#ff6a2a', '#e0141e', '#5a0414'] : ['#123a6a', '#2a2a7a', '#4a1e6a']).forEach((c, i) => bg.addColorStop(i / 2, c));
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of angry ? [[120, 120, 300, 'rgba(255,220,80,0.30)'], [700, 480, 340, 'rgba(255,30,90,0.35)']]
    : [[140, 110, 300, 'rgba(90,220,255,0.25)'], [690, 470, 340, 'rgba(255,120,220,0.22)']]) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
  }
  // the status bar: the time on the left, wifi and the battery on the right
  g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.font = `700 24px ${FONT_UI}`; g.fillText('12:00', 26, 26);
  g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(700, 36, 6 + i * 7, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke(); }
  g.lineWidth = 3; rrPath(g, 722, 16, 42, 20, 6); g.stroke();
  g.fillStyle = '#ffffff'; g.fillRect(766, 22, 4, 8);
  g.fillStyle = angry ? '#ffd23a' : '#7dff5a'; rrPath(g, 726, 20, angry ? 10 : 32, 12, 3); g.fill();
  g.textAlign = 'center';

  const eye = (x, y) => {
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, 74, 80, 0, 0, Math.PI * 2); g.fill();
    const px = x + (x < W / 2 ? 16 : -16);
    g.fillStyle = '#2a8af0'; g.beginPath(); g.arc(px, y + 14, 40, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0a0a18'; g.beginPath(); g.arc(px, y + 14, 23, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px - 12, y, 10, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(px + 12, y + 26, 5, 0, Math.PI * 2); g.fill();
  };
  if (angry) {
    // an alert across the top, then a shouting face
    g.fillStyle = 'rgba(255,255,255,0.95)'; rrPath(g, 210, 52, 380, 70, 35); g.fill();
    g.fillStyle = '#e0141e'; g.beginPath(); g.arc(252, 87, 22, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.moveTo(240, 75); g.lineTo(264, 99); g.moveTo(264, 75); g.lineTo(240, 99); g.stroke();
    g.fillStyle = '#c8141e'; g.font = `900 36px ${FONT_UI}`; g.fillText('ACCESS DENIED', 420, 89);
    eye(250, 270); eye(550, 270);
    g.strokeStyle = '#1a0306'; g.lineWidth = 30; g.lineCap = 'round';
    g.beginPath(); g.moveTo(150, 168); g.lineTo(312, 212); g.stroke();
    g.beginPath(); g.moveTo(650, 168); g.lineTo(488, 212); g.stroke();
    // a wide-open shouting mouth with teeth and a tongue
    g.fillStyle = '#3a0410'; g.beginPath(); g.ellipse(400, 430, 92, 60, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff6a8a'; g.beginPath(); g.ellipse(400, 462, 56, 26, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) { rrPath(g, 336 + i * 26, 374, 22, 22, 5); g.fill(); }
    // shaking lines at the sides
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 7;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(400 + s * (170 + i * 18), 400 + i * 22); g.lineTo(400 + s * (200 + i * 18), 392 + i * 22); g.stroke(); }
  } else {
    // a cosy night screen: a moon with stars, the clock, a sleeping face
    g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(110, 120, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#183a6a'; g.beginPath(); g.arc(132, 104, 42, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    for (const [x, y, r] of [[190, 90, 4], [230, 150, 3], [600, 80, 4], [660, 140, 3], [520, 120, 2.5], [300, 70, 2.5]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.font = `800 84px ${FONT_UI}`; g.fillText('12:00', 400, 110);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = `600 24px ${FONT_UI}`; g.fillText('Sleeping  ·  Do Not Disturb', 400, 168);
    g.strokeStyle = '#ffffff'; g.lineWidth = 18; g.lineCap = 'round';
    for (const x of [250, 550]) {
      g.beginPath(); g.arc(x, 280, 58, 0.15, Math.PI - 0.15); g.stroke();
      g.lineWidth = 7;
      for (const a of [0.5, 1.1, 1.57, 2.05, 2.65]) { g.beginPath(); g.moveTo(x + Math.cos(a) * 63, 280 + Math.sin(a) * 63); g.lineTo(x + Math.cos(a) * 84, 280 + Math.sin(a) * 84); g.stroke(); }
      g.lineWidth = 18;
    }
    g.fillStyle = 'rgba(255,120,190,0.45)';
    for (const x of [190, 610]) { g.beginPath(); g.ellipse(x, 390, 50, 28, 0, 0, Math.PI * 2); g.fill(); }
    g.lineWidth = 10; g.beginPath(); g.arc(400, 410, 34, 0.25, Math.PI - 0.25); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = `800 52px ${FONT_UI}`; g.fillText('z', 640, 230);
    g.font = `800 72px ${FONT_UI}`; g.fillText('Z', 690, 170);
  }
  // a dock of four little app icons along the bottom
  const APPS = ['#3ad86a', '#2a8af0', '#ffb21a', '#ff4a8a'];
  g.fillStyle = 'rgba(255,255,255,0.16)'; rrPath(g, 290, H - 70, 220, 56, 20); g.fill();
  APPS.forEach((c, i) => { g.fillStyle = c; rrPath(g, 302 + i * 52, H - 62, 40, 40, 11); g.fill(); });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return (tabFaces[mood] = tex);
}

function buildTabletBot(k) {
  const BLUE = '#5ab4f0', BLUE2 = '#3a8ad8', BLUE3 = '#9ad4ff', DEEP = '#2f6fd0', GLASS = '#06070b';
  const WHITE = '#f6f8fc', WHITE2 = '#dfe4ee', YEL = '#ffd23a', SOLE = '#ffffff';
  const rbox = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r);
  const ball = (r) => new THREE.SphereGeometry(r, 18, 14);
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
  const cyl = (r, h) => new THREE.CylinderGeometry(r, r, h, 24);
  const FRONT = V(Math.PI / 2, 0, 0);
  const METAL = { metalness: 0.35 };
  const b = k.body;

  // ---- the legs: hip, thigh, a bending knee, shin, and a chunky sneaker
  k.legs = []; k.knees = [];
  for (const s of [-1, 1]) {
    const j = joint(b, V(s * 2.6, 8, 0));
    piece(j, ball(1.0), BLUE2, V(0, 0, 0), null, 0.35, METAL);
    piece(j, cap(0.78, 2.1), WHITE, V(0, -1.75, 0));
    const kn = joint(j, V(0, -3.4, 0));
    piece(kn, ball(0.9), BLUE, V(0, 0, 0), null, 0.35, METAL);
    piece(kn, cap(0.72, 1.6), WHITE, V(0, -1.35, 0));
    piece(kn, rbox(2.7, 0.8, 4.5, 0.32), SOLE, V(0, -4.2, 0.5));
    piece(kn, rbox(2.75, 0.25, 4.55, 0.12), YEL, V(0, -3.9, 0.5));
    piece(kn, rbox(2.4, 1.7, 3.9, 0.55), DEEP, V(0, -3.0, 0.3));
    piece(kn, rbox(2.2, 0.95, 1.5, 0.42), SOLE, V(0, -3.3, 1.65));
    piece(kn, rbox(2.5, 1.2, 2.5, 0.5), YEL, V(0, -2.05, -0.3));            // the ankle collar
    for (let i = 0; i < 3; i++) part(kn, 1.5, 0.16, 0.3, SOLE, V(0, -2.2 - i * 0.22, 0.75 + i * 0.42), V(0.35, 0, 0));
    for (const sx of [-1, 1]) piece(kn, rbox(0.14, 0.5, 2.8, 0.06), BLUE3, V(sx * 1.21, -3.0, 0.2));
    piece(kn, rbox(0.9, 1.2, 0.35, 0.15), YEL, V(0, -2.3, -1.6));           // the heel tab
    k.legs.push(j); k.knees.push(kn);
  }

  // ---- the tablet, sideways, hung from the hips so it can sway
  const t = k.torso = joint(b, V(0, 8, 0));
  piece(t, rbox(6.4, 1.4, 1.2, 0.45), BLUE2, V(0, 0.5, 0), null, 0.35, METAL);   // the hip joint
  piece(t, rbox(16, 11.5, 1.0, 0.48), BLUE, V(0, 7.0, 0), null, 0.3, METAL);     // the body (y 1.25 .. 12.75)
  piece(t, roundRectGeo(15.5, 11.0, 0.9), GLASS, V(0, 7.0, 0.505), null, 0.08);   // the black glass
  const sleep = tabFace('sleep');
  const screen = new THREE.Mesh(roundRectGeo(14.6, 10.1, 0.6), new THREE.MeshStandardMaterial({
    color: '#333333', map: sleep, emissive: '#ffffff', emissiveMap: sleep, emissiveIntensity: 0.6, roughness: 0.1,
  }));
  screen.position.set(0, 7.0, 0.512);
  t.add(screen);
  k.screen = screen;
  piece(t, cyl(0.14, 0.1), '#2a2e3a', V(0, 12.28, 0.52), FRONT, 0.1);          // the front camera
  // buttons: power on the top edge, volume on the right edge
  piece(t, rbox(1.8, 0.3, 0.45, 0.13), BLUE2, V(-5.8, 12.82, 0), null, 0.3, METAL);
  for (const y of [10.6, 9.2]) piece(t, rbox(0.3, 1.1, 0.45, 0.13), BLUE2, V(8.04, y, 0), null, 0.3, METAL);
  // speaker holes on both short sides
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (const y of [3.2, 10.8]) piece(t, cyl(0.08, 0.2), GLASS, V(s * 8.0, y + (i - 2) * 0.28, 0), V(0, 0, Math.PI / 2));
  // the back: a camera block in the corner and three connector dots along the bottom
  piece(t, rbox(2.4, 2.4, 0.34, 0.16), BLUE2, V(6.3, 11.0, -0.62), null, 0.3, METAL);
  for (const [x, y] of [[5.75, 11.5], [5.75, 10.45]]) {
    piece(t, cyl(0.46, 0.22), BLUE3, V(x, y, -0.84), FRONT, 0.25, { metalness: 0.5 });
    piece(t, cyl(0.34, 0.26), GLASS, V(x, y, -0.86), FRONT, 0.05);
    piece(t, cyl(0.15, 0.28), '#1c2c66', V(x, y, -0.87), FRONT, 0.05);
  }
  piece(t, cyl(0.2, 0.24), '#fff2c8', V(6.85, 11.5, -0.84), FRONT, 0.2);        // the flash
  for (const x of [-0.5, 0, 0.5]) piece(t, cyl(0.12, 0.12), WHITE2, V(x, 1.7, -0.52), FRONT, 0.2);

  // ---- the arms: white, blue joints, round mitt hands; the right one grips the stylus
  k.arms = [-1, 1].map((s) => {
    const sh = joint(t, V(s * 8.3, 8.2, 0));
    piece(sh, ball(1.0), BLUE2, V(s * 0.3, 0, 0), null, 0.35, METAL);
    piece(sh, cap(0.62, 2.1), WHITE, V(s * 0.3, -1.7, 0));
    const el = joint(sh, V(s * 0.3, -3.3, 0));
    piece(el, ball(0.75), BLUE, V(0, 0, 0), null, 0.35, METAL);
    piece(el, cap(0.6, 1.8), WHITE, V(0, -1.45, 0));
    piece(el, new THREE.TorusGeometry(0.7, 0.24, 10, 20), YEL, V(0, -2.5, 0), V(Math.PI / 2, 0, 0)); // a wristband
    const hand = joint(el, V(0, -2.8, 0));
    piece(hand, rbox(1.9, 1.7, 1.5, 0.6), WHITE, V(0, -0.9, 0));                // the mitt
    for (const x of [-0.55, 0, 0.55]) piece(hand, cap(0.28, 0.6), WHITE2, V(x, -1.65, 0.45), V(1.1, 0, 0)); // fingers curled round
    piece(hand, cap(0.27, 0.6), WHITE2, V(-s * 0.95, -0.8, 0.45), V(0, 0, s * 0.8)); // the thumb
    if (s > 0) {
      // the stylus: a long white pen with a grey tip and a flat side, held pointing forwards
      const pen = joint(hand, V(0, -1.2, 0.2));
      piece(pen, cyl(0.26, 6.4), WHITE, V(0, 0, 1.2), FRONT, 0.3);
      piece(pen, new THREE.ConeGeometry(0.26, 0.9, 24), '#9aa3b4', V(0, 0, 4.85), FRONT, 0.3);
      piece(pen, cyl(0.27, 0.5), BLUE2, V(0, 0, -1.6), FRONT, 0.3, METAL);
      piece(pen, rbox(0.2, 0.1, 3.0, 0.04), WHITE2, V(0, 0.25, 1.2));         // its flat side
      k.pen = pen;
    }
    return { sh, el, hand, s };
  });
}

TabletBot.prototype.animate = function animate(dt, time) {
  const walk = Math.min(1, this.speed / 6);
  const ph = this.phase * 4.5;
  const sw = Math.sin(ph) * 0.6 * walk;
  const awake = Math.min(1, this.angry ?? 0);
  this.legs[0].rotation.x = sw;
  this.legs[1].rotation.x = -sw;
  this.knees[0].rotation.x = Math.max(0, -Math.sin(ph)) * 0.9 * walk;
  this.knees[1].rotation.x = Math.max(0, Math.sin(ph)) * 0.9 * walk;
  // the screen: the night screen asleep, the alert while it hunts
  const sm = this.screen.material, face = tabFace(this.hunted ? 'angry' : 'sleep');
  if (sm.map !== face) { sm.map = face; sm.emissiveMap = face; }
  sm.emissiveIntensity = 0.5 + awake * (0.5 + Math.sin(time * 9) * 0.08);
  // asleep its arms hang; awake it raises the pen like a sword; striking, it stabs forwards
  this.arms.forEach(({ sh, el, hand, s }, i) => {
    const stab = s > 0 ? this.strike : this.strike * 0.3;
    sh.rotation.x = -(0.1 + awake * (s > 0 ? 0.9 : 0.45)) + (i ? sw : -sw) * 0.7 - stab * 0.8;
    sh.rotation.z = s * (0.15 + awake * 0.2);
    el.rotation.x = -(0.3 + awake * (s > 0 ? 0.5 : 0.8)) + stab * 0.75 + Math.sin(time * 1.1 + i) * 0.03;
    hand.rotation.x = s > 0 ? awake * 0.5 - stab * 0.3 : -awake * 0.2;
  });
  // it sways and nods asleep, leans into its run, and lunges as it stabs
  this.torso.rotation.z = Math.sin(time * 0.7) * 0.04 * (1 - awake) + Math.sin(ph) * 0.04 * walk;
  this.torso.rotation.x = awake * 0.1 * walk + this.strike * 0.18 + (1 - awake) * (0.06 + Math.sin(time * 0.5) * 0.02);
  this.torso.scale.y = 1 + Math.sin(time * 1.4) * 0.01 * (1 - awake);
  this.body.position.y = Math.abs(Math.sin(ph)) * 0.45 * walk;
};

// Stage 9's protector: a giant red crab asleep on the sand: a wide flat shell, eyes on stalks, two huge
// claws, and four legs a side.
export class Crab extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 18, buildCrab); }
}

function buildCrab(k) {
  const R = '#e0282e', R2 = '#b81e24', R3 = '#ff4a4a', W = '#ffffff', DARK = '#1a1010';
  const b = k.body;
  part(b, 14, 4, 10, R, V(0, 6, 0));                          // the shell
  part(b, 12, 1.6, 8.6, R3, V(0, 8.6, -0.4));
  part(b, 12.4, 1.4, 9.4, R2, V(0, 3.6, 0));                   // its underside
  k.legs = [];
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
    const j = joint(b, V(sd * 6.6, 5, -3 + i * 2));
    part(j, 5, 1.1, 1.1, R2, V(sd * 2.4, 0.4, 0), V(0, 0, sd * 0.5));
    part(j, 1.1, 4.6, 1.1, R, V(sd * 4.6, -2, 0));
    k.legs.push(j);
  }
  k.claws = [-1, 1].map((sd) => {
    const j = joint(b, V(sd * 5, 6.4, 5));
    part(j, 2, 2, 5, R2, V(sd * 1.2, 0, 2.6));
    part(j, 5, 4.4, 5, R, V(sd * 2, 0.6, 6.6));                // the big pincer
    k[sd < 0 ? 'fingerL' : 'fingerR'] = joint(j, V(sd * 2, 2.4, 6.6));
    part(k[sd < 0 ? 'fingerL' : 'fingerR'], 4.4, 1.6, 4.4, R3, V(0, 0.8, 0.6));
    return j;
  });
  k.head = joint(b, V(0, 8, 4.4));
  for (const sd of [-1, 1]) {
    part(k.head, 0.9, 3, 0.9, R2, V(sd * 2, 1.5, 0));          // eye stalks
    part(k.head, 2.2, 2, 2, W, V(sd * 2, 3.6, 0));
    part(k.head, 1.8, 0.3, 0.2, DARK, V(sd * 2, 3.6, 1.02));   // shut
  }
}

Crab.prototype.animate = function animate(dt, time) {
  const walk = Math.min(1, this.speed / 6);
  this.legs.forEach((l, i) => { l.rotation.y = Math.sin(this.phase * 6 + i) * 0.35 * walk; });
  this.claws.forEach((c, i) => { c.rotation.x = -this.strike * 0.6 + Math.sin(time * 0.8 + i) * 0.05; });
  const snap = this.strike > 0 ? Math.abs(Math.sin(time * 14)) * 0.6 : Math.max(0, Math.sin(time * 0.9)) * 0.15;
  this.fingerL.rotation.x = snap; this.fingerR.rotation.x = snap;
  this.body.position.y = Math.sin(time * 1.3) * 0.08;
};

// Stage 10's protector: a big "Ultra" style flagship phone in titanium violet, squared off with flat
// silver titanium sides. On its back a column of floating camera rings (three big, two small) and a
// flash; on its front a flat screen with a punch-hole camera; volume and power keys both on the right;
// a stylus tucked into its bottom edge. Its face is on the screen: a dark always-on display (a tall
// stacked clock, crystals glinting) while it sleeps, then a THEFT PROTECTION alert and a furious face
// when a thief takes an egg. Graphite robot arms with violet joints and four-fingered hands, legs that
// bend, and white-and-violet sneakers. It strikes with a flying kick.
export class UltraPhone extends PlatformKeeper {
  constructor(scene, zone, stage) {
    super(scene, zone, stage, 26, buildUltraPhone);
    const sm = this.screen.material;              // the screen lights itself: no red glow on it
    this.mats = this.mats.filter((m) => m !== sm);
  }
}

const ultraFaces = {};
function ultraFace(mood) {
  if (ultraFaces[mood]) return ultraFaces[mood];
  const W = 384, H = 820, angry = mood === 'angry';
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, H);
  (angry ? ['#ff3a6a', '#c0102e', '#2a0414'] : ['#06050c', '#0c0818', '#05040a']).forEach((c, i) => bg.addColorStop(i / 2, c));
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // crystals glinting in the corners of the wallpaper
  const crystal = (x, y, s, c) => {
    g.fillStyle = c; g.beginPath(); g.moveTo(x, y - s * 1.6); g.lineTo(x + s * 0.6, y); g.lineTo(x, y + s * 0.5); g.lineTo(x - s * 0.6, y); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(x, y - s * 1.6); g.lineTo(x + s * 0.6, y); g.lineTo(x, y); g.closePath(); g.fill();
  };
  if (!angry) {
    for (const [x, y, s, c] of [[40, 790, 34, 'rgba(160,110,255,0.55)'], [78, 800, 22, 'rgba(90,220,255,0.5)'], [346, 796, 30, 'rgba(255,110,220,0.5)'], [312, 806, 18, 'rgba(160,110,255,0.5)']]) crystal(x, y, s, c);
    const rg = g.createRadialGradient(W / 2, 760, 0, W / 2, 760, 300);
    rg.addColorStop(0, 'rgba(140,90,255,0.25)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
  } else {
    const rg = g.createRadialGradient(W / 2, 420, 0, W / 2, 420, 420);
    rg.addColorStop(0, 'rgba(255,200,90,0.3)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
  }
  // the punch-hole camera, signal and battery
  g.fillStyle = '#000000'; g.beginPath(); g.arc(W / 2, 30, 13, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#26262e'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i++) g.fillRect(272 + i * 8, 40 - (i + 1) * 5, 5, (i + 1) * 5);
  g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = `700 22px ${FONT_UI}`; g.fillText(angry ? '7%' : '100%', 360, 30);
  g.textAlign = 'center';

  const eye = (x, y) => {
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, 52, 56, 0, 0, Math.PI * 2); g.fill();
    const px = x + (x < W / 2 ? 12 : -12);
    g.fillStyle = '#8a4aff'; g.beginPath(); g.arc(px, y + 12, 28, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0a0418'; g.beginPath(); g.arc(px, y + 12, 15, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px - 8, y + 2, 7, 0, Math.PI * 2); g.fill();
  };
  if (angry) {
    // a theft-protection card with a shield
    g.fillStyle = 'rgba(255,255,255,0.95)'; rrPath(g, 22, 76, W - 44, 118, 26); g.fill();
    g.fillStyle = '#d0102e'; g.beginPath();
    g.moveTo(74, 104); g.lineTo(100, 114); g.lineTo(98, 146); g.quadraticCurveTo(90, 166, 74, 174); g.quadraticCurveTo(58, 166, 50, 146); g.lineTo(48, 114); g.closePath(); g.fill();
    g.fillStyle = '#ffffff'; g.font = `900 34px ${FONT_UI}`; g.fillText('!', 74, 140);
    g.textAlign = 'left'; g.fillStyle = '#c0102e'; g.font = `900 27px ${FONT_UI}`; g.fillText('THEFT', 118, 120); g.fillText('PROTECTION ON', 118, 150);
    g.fillStyle = '#4a3a44'; g.font = `600 20px ${FONT_UI}`; g.fillText('Device locked', 118, 178);
    g.textAlign = 'center';
    eye(122, 430); eye(262, 430);
    g.strokeStyle = '#14020a'; g.lineWidth = 26; g.lineCap = 'round';
    g.beginPath(); g.moveTo(56, 336); g.lineTo(172, 388); g.stroke();
    g.beginPath(); g.moveTo(328, 336); g.lineTo(212, 388); g.stroke();
    // a jagged mouth of sharp teeth
    g.fillStyle = '#2a0410'; rrPath(g, 92, 560, 200, 74, 24); g.fill();
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      const x = 98 + i * 31.5;
      g.beginPath(); g.moveTo(x, 562); g.lineTo(x + 31, 562); g.lineTo(x + 15.5, 592); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(x, 632); g.lineTo(x + 31, 632); g.lineTo(x + 15.5, 604); g.closePath(); g.fill();
    }
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; rrPath(g, 92, 560, 200, 74, 24); g.stroke();
  } else {
    // a tall stacked clock, the date, then a sleeping face
    const clock = g.createLinearGradient(0, 80, 0, 300);
    clock.addColorStop(0, '#ffffff'); clock.addColorStop(1, '#b89aff');
    g.fillStyle = clock; g.font = `800 120px ${FONT_UI}`;
    g.fillText('12', W / 2, 140); g.fillText('00', W / 2, 250);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = `600 24px ${FONT_UI}`; g.fillText('Mon, 15 Dec  ·  Sleeping', W / 2, 322);
    g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.lineCap = 'round';
    for (const x of [122, 262]) {
      g.beginPath(); g.arc(x, 440, 38, 0.2, Math.PI - 0.2); g.stroke();
    }
    g.fillStyle = 'rgba(190,140,255,0.45)';
    for (const x of [96, 288]) { g.beginPath(); g.ellipse(x, 510, 30, 17, 0, 0, Math.PI * 2); g.fill(); }
    g.lineWidth = 8; g.beginPath(); g.moveTo(W / 2 - 22, 560); g.quadraticCurveTo(W / 2, 572, W / 2 + 22, 560); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = `800 42px ${FONT_UI}`; g.fillText('z', 298, 390);
    g.font = `800 60px ${FONT_UI}`; g.fillText('Z', 336, 340);
  }
  g.fillStyle = 'rgba(255,255,255,0.8)'; rrPath(g, W / 2 - 60, H - 30, 120, 9, 4.5); g.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return (ultraFaces[mood] = tex);
}

function buildUltraPhone(k) {
  const VIO = '#7a68b8', VIO2 = '#5a4a98', VIO3 = '#b4a4ee', TI = '#c4c6d0', TI2 = '#8e92a0', GRAPH = '#3a3c46';
  const GLASS = '#05060a', SOLE = '#ffffff', CYAN = '#5ae8ff';
  const rbox = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r);
  const ball = (r) => new THREE.SphereGeometry(r, 18, 14);
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
  const cyl = (r, h) => new THREE.CylinderGeometry(r, r, h, 28);
  const FRONT = V(Math.PI / 2, 0, 0);
  const METAL = { metalness: 0.5 };
  const b = k.body;

  // ---- the legs: hip, thigh, a bending knee, shin, and a sneaker
  k.legs = []; k.knees = [];
  for (const s of [-1, 1]) {
    const j = joint(b, V(s * 1.9, 8, 0));
    piece(j, ball(1.0), VIO2, V(0, 0, 0), null, 0.3, METAL);
    piece(j, cap(0.78, 2.1), GRAPH, V(0, -1.75, 0), null, 0.35, METAL);
    const kn = joint(j, V(0, -3.4, 0));
    piece(kn, ball(0.9), VIO, V(0, 0, 0), null, 0.3, METAL);
    piece(kn, cap(0.72, 1.6), GRAPH, V(0, -1.35, 0), null, 0.35, METAL);
    piece(kn, rbox(2.7, 0.8, 4.5, 0.32), SOLE, V(0, -4.2, 0.5));
    piece(kn, rbox(2.75, 0.25, 4.55, 0.12), CYAN, V(0, -3.9, 0.5));
    piece(kn, rbox(2.4, 1.7, 3.9, 0.55), VIO2, V(0, -3.0, 0.3));
    piece(kn, rbox(2.2, 0.95, 1.5, 0.42), VIO3, V(0, -3.3, 1.65));
    piece(kn, rbox(2.5, 1.2, 2.5, 0.5), TI, V(0, -2.05, -0.3), null, 0.3, METAL); // the ankle collar
    for (let i = 0; i < 3; i++) part(kn, 1.5, 0.16, 0.3, SOLE, V(0, -2.2 - i * 0.22, 0.75 + i * 0.42), V(0.35, 0, 0));
    for (const sx of [-1, 1]) piece(kn, rbox(0.14, 0.5, 2.8, 0.06), SOLE, V(sx * 1.21, -3.0, 0.2));
    piece(kn, rbox(0.9, 1.2, 0.35, 0.15), CYAN, V(0, -2.3, -1.6));             // the heel tab
    k.legs.push(j); k.knees.push(kn);
  }

  // ---- the phone: squared off, flat titanium sides, a violet back
  const t = k.torso = joint(b, V(0, 8, 0));
  piece(t, rbox(4.2, 1.4, 1.3, 0.45), GRAPH, V(0, 0.5, 0), null, 0.35, METAL);   // the hip joint
  piece(t, rbox(7.8, 16.4, 1.2, 0.3), TI, V(0, 9.0, 0), null, 0.25, METAL);      // the frame (y 0.8 .. 17.2)
  piece(t, roundRectGeo(7.55, 16.15, 0.35), GLASS, V(0, 9.0, 0.605), null, 0.08);
  const sleep = ultraFace('sleep');
  const screen = new THREE.Mesh(roundRectGeo(7.3, 15.6, 0.25), new THREE.MeshStandardMaterial({
    color: '#333333', map: sleep, emissive: '#ffffff', emissiveMap: sleep, emissiveIntensity: 0.6, roughness: 0.1,
  }));
  screen.position.set(0, 9.0, 0.612);
  t.add(screen);
  k.screen = screen;
  piece(t, roundRectGeo(7.55, 16.15, 0.35), VIO, V(0, 9.0, -0.605), V(0, Math.PI, 0), 0.35, { metalness: 0.2 }); // the back
  // the keys, both on the right: volume, then power
  piece(t, rbox(0.3, 2.2, 0.46, 0.13), TI2, V(3.95, 13.4, 0), null, 0.25, METAL);
  piece(t, rbox(0.3, 1.2, 0.46, 0.13), TI2, V(3.95, 11.2, 0), null, 0.25, METAL);
  // the bottom: the stylus tucked in its slot, a port, speaker holes
  piece(t, cyl(0.26, 0.5), VIO2, V(-2.6, 0.65, 0), null, 0.3, METAL);
  piece(t, cyl(0.18, 0.12), TI, V(-2.6, 0.38, 0), null, 0.3, METAL);
  piece(t, rbox(1.3, 0.2, 0.4, 0.09), GLASS, V(0, 0.79, 0));
  for (let i = 0; i < 5; i++) piece(t, cyl(0.08, 0.2), GLASS, V(1.3 + i * 0.28, 0.8, 0));
  // the back's cameras: a column of floating rings, three big, then two small beside them and a flash
  const ring = (x, y, r) => {
    piece(t, cyl(r + 0.14, 0.3), TI, V(x, y, -0.76), FRONT, 0.2, { metalness: 0.7 });
    piece(t, cyl(r, 0.34), GLASS, V(x, y, -0.79), FRONT, 0.05);
    piece(t, cyl(r * 0.5, 0.36), '#22184a', V(x, y, -0.8), FRONT, 0.05);
    piece(t, cyl(r * 0.14, 0.38), '#b8a8ff', V(x + r * 0.25, y + r * 0.25, -0.81), FRONT, 0.05);
  };
  for (const y of [15.6, 13.9, 12.2]) ring(2.5, y, 0.68);
  ring(1.0, 15.6, 0.42); ring(1.0, 14.4, 0.42);
  piece(t, cyl(0.22, 0.3), '#fff2c8', V(1.0, 13.3, -0.76), FRONT, 0.2);

  // ---- the arms: graphite, violet joints, robot hands with four fingers and a thumb
  k.arms = [-1, 1].map((s) => {
    const sh = joint(t, V(s * 4.3, 13.6, 0));
    piece(sh, ball(1.0), VIO2, V(s * 0.35, 0, 0), null, 0.3, METAL);
    piece(sh, cap(0.62, 2.2), GRAPH, V(s * 0.35, -1.75, 0), null, 0.35, METAL);
    const el = joint(sh, V(s * 0.35, -3.4, 0));
    piece(el, ball(0.75), VIO, V(0, 0, 0), null, 0.3, METAL);
    piece(el, cap(0.6, 1.9), GRAPH, V(0, -1.5, 0), null, 0.35, METAL);
    piece(el, rbox(1.45, 0.5, 1.45, 0.2), TI, V(0, -2.55, 0), null, 0.25, METAL);  // the wrist cuff
    const hand = joint(el, V(0, -2.9, 0));
    piece(hand, rbox(1.9, 1.6, 1.0, 0.35), TI2, V(0, -0.85, 0), null, 0.3, METAL);
    for (const x of [-0.6, -0.2, 0.2, 0.6]) {
      const f = joint(hand, V(x, -1.6, 0.1));
      piece(f, cap(0.2, 0.55), GRAPH, V(0, -0.38, 0), null, 0.35, METAL);
      piece(f, ball(0.22), VIO3, V(0, -0.02, 0), null, 0.3, METAL);
      f.rotation.x = 0.55;
    }
    piece(hand, cap(0.22, 0.6), GRAPH, V(-s * 1.05, -0.85, 0.25), V(0, 0, s * 0.9), 0.35, METAL);
    return { sh, el, hand, s };
  });
}

UltraPhone.prototype.animate = function animate(dt, time) {
  const walk = Math.min(1, this.speed / 6);
  const ph = this.phase * 4.5;
  const sw = Math.sin(ph) * 0.6 * walk;
  const awake = Math.min(1, this.angry ?? 0);
  const kick = this.strike;
  // its legs walk; striking, the right one flies up in a kick while the left one plants
  this.legs[0].rotation.x = sw * (1 - kick);
  this.legs[1].rotation.x = -sw * (1 - kick) - kick * 1.5;
  this.knees[0].rotation.x = Math.max(0, -Math.sin(ph)) * 0.9 * walk * (1 - kick) + kick * 0.3;
  this.knees[1].rotation.x = Math.max(0, Math.sin(ph)) * 0.9 * walk * (1 - kick);
  // the screen: always-on asleep, the alert while it hunts
  const sm = this.screen.material, face = ultraFace(this.hunted ? 'angry' : 'sleep');
  if (sm.map !== face) { sm.map = face; sm.emissiveMap = face; }
  sm.emissiveIntensity = 0.5 + awake * (0.5 + Math.sin(time * 9) * 0.08);
  // asleep its arms hang; awake they come up ready; kicking, they fling out for balance
  this.arms.forEach(({ sh, el, hand, s }, i) => {
    sh.rotation.x = -(0.08 + awake * 0.5) + (i ? sw : -sw) * 0.7 * (1 - kick) + kick * 0.3;
    sh.rotation.z = s * (0.18 + awake * 0.25 + kick * 0.9);
    el.rotation.x = -(0.25 + awake * 0.8) * (1 - kick * 0.6) + Math.sin(time * 1.1 + i) * 0.03;
    hand.rotation.x = -awake * 0.25;
  });
  // it sways asleep, leans into its run, and leans back as it kicks
  this.torso.rotation.z = Math.sin(time * 0.7) * 0.035 * (1 - awake) + Math.sin(ph) * 0.04 * walk;
  this.torso.rotation.x = awake * 0.1 * walk - kick * 0.3 + (1 - awake) * 0.05;
  this.torso.scale.y = 1 + Math.sin(time * 1.4) * 0.01 * (1 - awake);
  this.body.position.y = Math.abs(Math.sin(ph)) * 0.45 * walk + kick * 0.6;
};

// Stage 11's protector: a giant dark brown bull asleep on its feet: a heavy square body, a big head with
// curved pale horns, a ring in its nose, a tufted tail.
export class Cow extends PlatformKeeper {
  constructor(scene, zone, stage) { super(scene, zone, stage, 24, buildCow); }
}

function buildCow(k) {
  const B = '#4a2a1e', B2 = '#3a2016', B3 = '#5e3826', HORN = '#f2e8d0', DARK = '#140a08';
  const b = k.body;
  k.legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const j = joint(b, V(sx * 3, 6, sz * 5));
    part(j, 2.6, 6, 2.6, B2, V(0, -3, 0));
    part(j, 2.8, 1, 2.8, DARK, V(0, -6.2, 0));
    return j;
  });
  part(b, 8, 7, 14, B, V(0, 9.4, 0));                          // the body
  part(b, 7.6, 2, 6, B3, V(0, 13.2, 3));                        // the hump over its shoulders
  k.tail = joint(b, V(0, 11.6, -7));
  part(k.tail, 0.8, 6, 0.8, B2, V(0, -3, -0.4));
  part(k.tail, 1.6, 1.8, 1.6, DARK, V(0, -6.4, -0.4));
  k.head = joint(b, V(0, 11, 7.4));
  const h = k.head;
  part(h, 6.4, 6, 5, B, V(0, 0.6, 2));
  part(h, 5.4, 3, 2, B3, V(0, -1.4, 4.8));                     // the muzzle
  for (const s of [-1, 1]) {
    part(h, 0.9, 0.9, 0.3, DARK, V(s * 1.2, -1, 5.82));        // nostrils
    part(h, 3.6, 1.2, 1.2, HORN, V(s * 4.6, 3.2, 1.6));        // the horns, out and up
    part(h, 1.2, 2.6, 1.2, HORN, V(s * 6, 4.8, 1.6));
    part(h, 1.8, 1.2, 1, B2, V(s * 3.8, 1.6, 0.6));            // the ears
    part(h, 1.7, 0.3, 0.2, DARK, V(s * 1.6, 1.6, 4.55), V(0, 0, s * 0.2)); // shut eyes
  }
  part(h, 1.8, 1.8, 0.3, '#ffd23a', V(0, -2.6, 5.9));          // the nose ring
}

Cow.prototype.animate = function animate(dt, time) {
  const walk = Math.min(1, this.speed / 6);
  const sw = Math.sin(this.phase * 4) * 0.5 * walk;
  this.legs[0].rotation.x = sw; this.legs[3].rotation.x = sw;
  this.legs[1].rotation.x = -sw; this.legs[2].rotation.x = -sw;
  this.tail.rotation.z = Math.sin(time * 1.6) * 0.3;
  this.head.rotation.x = -this.strike * 0.6 + (this.hunted ? 0.25 : 0.2 + Math.sin(time * 0.6) * 0.04); // head down to charge
  this.body.position.y = Math.abs(Math.sin(this.phase * 4)) * 0.3 * walk;
};

// ------------------------------------------------------------------ the hackers that hatch
// What comes out of an egg looks like the protectors (one of their eleven blocky characters), but in
// colours of its own: the egg's roll gives every hacker a new colourway (r.color, r.body), and its
// clothes, hats and details are recoloured to it, so no two eggs give the same look. Round it, the
// same hacking look as the eggs and protectors: little glitching cubes and a light in its colour.
// Same shape as Hackers.js buildHacker: a group r.height tall on y = 0 with userData.height / back /
// phone, update(dt) (idle) and hop(k) (k 0..1 through a jump).

const HATCH_STYLES = [
  buildForestKeeper, buildYellowKeeper, buildRedKeeper, buildJungleKeeper, buildSnowKeeper, buildLavaKeeper,
  buildDesertKeeper, buildOceanKeeper, buildBlossomKeeper, buildSwampKeeper, buildGlitchKeeper,
];
const RARITIES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Secret', 'Eternal', 'Divine'];

function hatchRand(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
// human skin stays as it is; every other coloured part takes the hacker's own colours
const isSkin = (hsl) => hsl.h > 0.02 && hsl.h < 0.12 && hsl.s > 0.25 && hsl.s < 0.9 && hsl.l > 0.5 && hsl.l < 0.85;

export function buildHatchedKeeper(r) {
  const rand = hatchRand(`${r.key || r.variant}|${r.color}|${r.body}|${r.rarity}`); // (the same on every screen)
  // half of them are women, half men: a woman is the forest keeper, or any other style with long hair
  // (and a ponytail) added; a man is any style but the forest keeper's
  const woman = rand() < 0.5;
  const men = HATCH_STYLES.filter((s) => s !== buildForestKeeper);
  const style = woman && rand() < 0.3 ? buildForestKeeper : men[Math.floor(rand() * men.length)];
  const k = { body: new THREE.Group() };
  style(k);

  // its colours: the biggest coloured part (its clothes) turns the colour of r.color, and every other
  // coloured part is turned round the colour wheel by the same amount (accents that stood out still
  // stand out); some parts take the accent colour r.body instead
  const main = new THREE.Color(r.color || '#3a8aff'), acc = new THREE.Color(r.body || '#ffd23a');
  const mainHsl = {}, accHsl = {};
  main.getHSL(mainHsl); acc.getHSL(accHsl);
  const area = new Map();
  k.body.traverse((o) => {
    if (!o.isMesh || !o.material?.color) return;
    const hsl = {}; o.material.color.getHSL(hsl);
    if (hsl.s < 0.2 || isSkin(hsl)) return;
    const p = o.geometry.parameters || {}, a = (p.width || 1) * (p.height || 1) + (p.height || 1) * (p.depth || 1);
    const key = o.material.color.getHex();
    area.set(key, (area.get(key) || 0) + a);
  });
  let biggest = null, best = -1;
  for (const [hex, a] of area) if (a > best) { best = a; biggest = hex; }
  const bigHsl = {};
  new THREE.Color(biggest ?? 0x3a8aff).getHSL(bigHsl);
  const turn = mainHsl.h - bigHsl.h;
  const accentEvery = 2 + Math.floor(rand() * 3);
  const mats = new Map();
  let n = 0;
  k.body.traverse((o) => {
    if (!o.isMesh || !o.material?.color) return;
    const src = o.material, hex = src.color.getHex();
    if (!mats.has(hex)) {
      const hsl = {}; src.color.getHSL(hsl);
      const m = src.clone();
      if (hex === biggest) m.color.copy(main);
      else if (hsl.s >= 0.2 && !isSkin(hsl)) {
        n++;
        if (n % accentEvery === 0) m.color.setHSL(accHsl.h, Math.max(0.6, accHsl.s), Math.min(0.7, Math.max(0.35, hsl.l)));
        else m.color.setHSL((hsl.h + turn + 1) % 1, Math.max(hsl.s, mainHsl.s * 0.8), hsl.l);
      }
      if (o.userData.glow && m.emissive) m.emissive.copy(m.color);
      mats.set(hex, m);
    }
    o.material = mats.get(hex);
  });

  const rareIdx = Math.max(0, RARITIES.indexOf(r.rarity || 'Common'));
  const U = 2, headTop = 2.0 * U;
  if (woman && style !== buildForestKeeper && k.head) {
    const HAIRS = [['#2a1a12', '#3a2418'], ['#6a3a1e', '#7e4826'], ['#e8c25a', '#f2d27a'], ['#b8542a', '#c8643a'], ['#1a1a22', '#2a2a36'], ['#ff7ab8', '#ff9ac8']];
    const [h1, h2] = HAIRS[Math.floor(rand() * HAIRS.length)];
    const h = k.head;
    part(h, 1.4 * U, 1.5 * U, 0.3 * U, h1, V(0, 0.75 * U, -0.66 * U));                       // long hair down the back
    for (const s of [-1, 1]) part(h, 0.24 * U, 1.3 * U, 0.7 * U, h2, V(s * 0.7 * U, 0.75 * U, 0)); // locks down each side
    part(h, 0.5 * U, 1.1 * U, 0.4 * U, h1, V(0, 0.1 * U, -0.95 * U));                        // a ponytail
    part(h, 0.4 * U, 0.16 * U, 0.42 * U, brightGlow(r.body || '#ff6a8a'), V(0, 0.72 * U, -0.95 * U)); // its hair tie
    for (const s of [-1, 1]) part(h, 0.16 * U, 0.08 * U, 0.04, '#ff9a9a', V(s * 0.42 * U, 0.7 * U, 0.63 * U + 0.01)); // rosy cheeks
  }
  // eyes open (it is awake and happy to be out) and, from Secret up, glowing
  for (const e of k.eyes || []) {
    e.scale.y = 3.2;
    if (rareIdx >= 6) e.material = new THREE.MeshBasicMaterial({ color: brightGlow(r.body || '#5affc8'), toneMapped: false });
  }
  // Mythic and up: a gold crown on top
  if (rareIdx >= 5 && k.head) {
    const crown = joint(k.head, V(0, headTop + (style === buildSwampKeeper ? 1.6 * U : style === buildYellowKeeper ? 0.3 * U : 0.15 * U), 0));
    part(crown, 1.3 * U, 0.35 * U, 1.3 * U, '#ffd23a', V(0, 0.17 * U, 0), null, 0.3, { metalness: 0.6 });
    for (const [x, z] of [[-0.5, 0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5], [0, 0.5], [0, -0.5]]) part(crown, 0.22 * U, 0.35 * U, 0.22 * U, '#ffd23a', V(x * U, 0.5 * U, z * U), null, 0.3, { metalness: 0.6 });
    glowPart(crown, 0.22 * U, 0.22 * U, 0.06 * U, '#ff3a5a', V(0, 0.2 * U, 0.66 * U), 1);
  }

  const root = new THREE.Group();
  const inner = new THREE.Group();
  inner.add(k.body);
  root.add(inner);
  fitHeight(inner, r.height);
  // the hacking look round it, in its colour; more cubes the rarer it is
  const glow = brightGlow(r.color);
  const fx = makeGlitchFx({ radius: r.height * 0.42, height: r.height * 1.05, color: glow, count: 14 + rareIdx * 3, size: r.height * 0.06 });
  root.add(fx.root);

  let t = rand() * 10, air = 0, hue = rand();
  root.userData.height = r.height;
  root.userData.back = r.height;
  root.userData.phone = true;   // (the game's other code treats every hatched hacker alike through this flag)
  root.userData.glitch = fx;
  root.userData.update = (dt) => {
    t += dt;
    if (rareIdx >= 8) { hue = (hue + dt * 0.1) % 1; fx.setColor(`#${new THREE.Color().setHSL(hue, 0.9, 0.55).getHexString()}`); } // Divine: its light goes round the rainbow
    k.glitches?.forEach((g, i) => { g.visible = Math.sin(t * (3 + i) + i * 2) > 0.3; });
    if (k.bun) k.bun.rotation.z = Math.sin(t * 1.5) * 0.05;
    if (air > 0 || !k.arms) return;
    k.body.position.y = Math.sin(t * 2.2) * 0.06;
    if (k.head) { k.head.rotation.y = Math.sin(t * 0.6) * 0.3; k.head.rotation.x = 0; }
    const wave = Math.max(0, Math.sin(t * 0.7) - 0.75) * 4;              // now and then it waves
    k.arms[1].rotation.z = 0.06 + wave * 2.4;
    k.arms[1].rotation.x = Math.sin(t * 12) * 0.12 * wave;
    k.arms[0].rotation.z = -0.06 - Math.sin(t * 1.3) * 0.04;
    k.arms[0].rotation.x = Math.sin(t * 1.2) * 0.04;
    for (const l of k.legs) l.rotation.x = 0;
  };
  // through a hop (k 0..1): arms fling up, legs tuck, then both come back for the landing
  root.userData.hop = (kk) => {
    air = kk > 0 && kk < 1 ? 1 : 0;
    if (!k.arms) return;
    const up = Math.sin(Math.min(1, Math.max(0, kk)) * Math.PI);
    k.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.z = s * (0.06 + up * 2.6); a.rotation.x = 0; });
    k.legs.forEach((l, i) => { l.rotation.x = up * (i ? 0.6 : -0.4); });
  };
  return root;
}
