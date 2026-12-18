// The player's hammers, held in the right hand: the Starter Hammer and every hammer the Hammer Shop
// sells. Built in world units with the grip at the origin and the handle along +Z; the head sits
// across the top of the handle (its length along Y), centred at z = HEAD_Z, so the avatar holds them
// all the same way.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';

const HEAD_Z = 6.1;

// a box by its centre (Voxels.box takes the bottom y)
const B = (vox, x, y, z, w, h, d, c, rot) => vox.box(x, y - h / 2, z, w, h, d, c, rot);

// The handle: wood (or a shaft) with bands, a wrapped grip and a pommel.
function handle(vox, { shaft = '#d8823a', band = '#a85a22', grip = '#d8282a', grip2 = null, pommel = '#ffc21a', len = 5.6, w = 0.6 }) {
  B(vox, 0, 0, len / 2 - 0.2, w, w, len, shaft);
  for (const z of [1.8, 3.2, 4.4]) B(vox, 0, 0, z, w + 0.08, w + 0.08, 0.3, band);
  B(vox, 0, 0, 0.1, w + 0.12, w + 0.12, 1.9, grip);
  if (grip2) for (const z of [-0.5, 0.1, 0.7]) B(vox, 0, 0, z, w + 0.16, w + 0.16, 0.18, grip2);
  B(vox, 0, 0, -0.95, w + 0.24, w + 0.24, 0.5, pommel);
}

// Solid pieces (real 3D shapes, not stacked blocks) go into the hammer being built.
let G = null;
const mats = new Map();
const mat = (c, metal = 0.25, rough = 0.5, glow = 0) => {
  const k = c + metal + rough + glow;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, metalness: metal, roughness: rough, flatShading: true, emissive: glow ? c : '#000000', emissiveIntensity: glow }));
  return mats.get(k);
};
const solid = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; G.add(o); return o; };

// An eight-sided barrel along Y (the hammer's head), solid, with bevelled edges.
function barrel(vox, { y = 0, L = 4.4, r = 2.6, c, z = HEAD_Z }) {
  const R = r / 2;
  const geo = new THREE.CylinderGeometry(R, R, L, 8, 1);
  geo.rotateY(Math.PI / 8);
  solid(geo, mat(c, 0.35, 0.4), 0, y, z);
}
// a gold point on the end of a head, or anywhere: a five-pointed star, raised, facing +Y or -Y
function star(y, sd, c = '#ffd23a', size = 0.95, z = HEAD_Z) {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? size * 0.45 : size;
    const px = Math.cos(a) * rr, pz = Math.sin(a) * rr;
    if (i) sh.lineTo(px, pz); else sh.moveTo(px, pz);
  }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 1 });
  geo.rotateX(sd > 0 ? -Math.PI / 2 : Math.PI / 2);
  solid(geo, mat(c, 0.6, 0.3, 0.25), 0, y, z);
}
// a ring round the barrel at y
function ring(vox, y, c, r = 2.95, t = 0.5, z = HEAD_Z) { barrel(vox, { y, L: t, r, c, z }); }

const builders = {
  // the default: a steel barrel ringed in gold-orange with a gold star on each end
  starter(vox) {
    // the handle: round orange wood with darker bands, a wrapped red grip and a gold pommel
    const along = (geo) => { geo.rotateX(Math.PI / 2); return geo; };
    solid(along(new THREE.CylinderGeometry(0.32, 0.36, 5.4, 10)), mat('#d8823a', 0, 0.7), 0, 0, 2.8);
    for (const zz of [2.0, 3.3, 4.5]) solid(along(new THREE.CylinderGeometry(0.4, 0.4, 0.28, 10)), mat('#a85a22', 0, 0.7), 0, 0, zz);
    solid(along(new THREE.CylinderGeometry(0.42, 0.42, 1.9, 10)), mat('#d8282a', 0, 0.8), 0, 0, 0.2);
    for (const zz of [-0.45, 0.2, 0.85]) solid(along(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 10)), mat('#8a1418', 0, 0.8), 0, 0, zz);
    solid(new THREE.SphereGeometry(0.55, 10, 8), mat('#ffc21a', 0.6, 0.3, 0.15), 0, 0, -0.95);
    solid(along(new THREE.CylinderGeometry(0.55, 0.42, 0.5, 10)), mat('#ffc21a', 0.6, 0.3, 0.15), 0, 0, 5.45); // collar under the head
    // the head: a steel barrel, darker inset panel, gold-orange rings with rivets, stars on both ends
    barrel(vox, { L: 4.6, r: 2.8, c: '#a8b6cc' });
    const inset = new THREE.CylinderGeometry(1.46, 1.46, 2.6, 8); inset.rotateY(Math.PI / 8);
    solid(inset, mat('#7a88a4', 0.4, 0.45), 0, 0, HEAD_Z);
    for (const [y, c] of [[-1.95, '#f0a02a'], [1.95, '#f0a02a'], [0, '#c8781a']]) {
      const ringGeo = new THREE.CylinderGeometry(1.6, 1.6, y ? 0.62 : 0.5, 8); ringGeo.rotateY(Math.PI / 8);
      solid(ringGeo, mat(c, 0.55, 0.35), 0, y, HEAD_Z);
      if (y) for (let k = 0; k < 8; k++) {   // rivets round the end rings
        const a = (k / 8) * Math.PI * 2;
        solid(new THREE.SphereGeometry(0.13, 6, 4), mat('#ffe27a', 0.7, 0.3), Math.cos(a) * 1.55, y, HEAD_Z + Math.sin(a) * 1.55);
      }
    }
    for (const sd of [-1, 1]) {
      const cap = new THREE.CylinderGeometry(1.15, 1.35, 0.3, 8); cap.rotateY(Math.PI / 8);
      solid(cap, mat('#8a98b0', 0.45, 0.4), 0, sd * 2.45, HEAD_Z).rotation.x = sd < 0 ? Math.PI : 0;
      star(sd * 2.62, sd);
    }
  },
  // a carved wooden tiki head with a stone face at one end and leaves on top
  tiki(vox) {
    handle(vox, { shaft: '#6aa83a', band: '#3a7a2a', grip: '#4a8a2a', grip2: '#2a5a1a', pommel: '#6a3e1e' });
    B(vox, 0, 0, HEAD_Z, 2.9, 4.6, 2.9, '#8a5226');
    B(vox, 0, 1.9, HEAD_Z, 3.0, 0.9, 3.0, '#a8b0b8');            // stone end
    for (const y of [-1.7, 0.9]) B(vox, 0, y, HEAD_Z, 3.0, 0.3, 3.0, '#3a8a2a');
    for (const sd of [-1, 1]) {                                      // the face, on both sides
      const x = sd * 1.48;
      for (const ez of [-0.6, 0.6]) { B(vox, x, 0.2, HEAD_Z + ez, 0.12, 0.5, 0.5, '#5ae83a'); B(vox, x, 0.55, HEAD_Z + ez, 0.12, 0.2, 0.8, '#3a1a0a'); }
      B(vox, x, -0.65, HEAD_Z, 0.12, 0.6, 1.8, '#2a1208');
      for (let k = 0; k < 5; k++) B(vox, x + sd * 0.02, -0.62, HEAD_Z - 0.72 + k * 0.36, 0.12, 0.42, 0.24, '#fff4e0');
    }
    for (let k = 0; k < 5; k++) B(vox, (k - 2) * 0.45, -0.4, HEAD_Z + 1.9, 0.3, 0.3, 1.3, k % 2 ? '#4ac83a' : '#2f9a2a', { rx: (k - 2) * 0.2 }); // leaves
    B(vox, 0.4, -0.2, HEAD_Z + 1.5, 0.4, 0.4, 0.4, '#ff6a3a');       // a flower
  },
  // a black gorilla fist (knuckles at one end) in gold and green bands, with banana leaves
  gorilla(vox) {
    handle(vox, { shaft: '#7ab83a', band: '#c8a83a', grip: '#3a8a2a', grip2: '#2a6a1a', pommel: '#2a2a30' });
    B(vox, 0, 0, HEAD_Z, 2.8, 4.2, 2.8, '#2a2a30');
    for (let k = 0; k < 4; k++) B(vox, 0, 2.3, HEAD_Z - 1.05 + k * 0.7, 2.4, 0.7, 0.6, '#3a3a42'); // knuckles
    B(vox, 1.4, 1.2, HEAD_Z + 0.4, 0.6, 1.2, 0.9, '#3a3a42');      // thumb
    for (const y of [-1.4, 0.2]) { B(vox, 0, y, HEAD_Z, 3.0, 0.35, 3.0, '#e8c23a'); B(vox, 0, y + 0.4, HEAD_Z, 2.95, 0.2, 2.95, '#3a8a2a'); }
    B(vox, 0, -2.2, HEAD_Z, 2.2, 0.4, 2.2, '#3a3a42');
    for (let k = 0; k < 3; k++) B(vox, (k - 1) * 0.5, -1.0, HEAD_Z + 1.8, 0.35, 0.3, 1.4, '#ffd23a', { rx: (k - 1) * 0.3 });
    for (const sd of [-1, 1]) B(vox, sd * 1.5, -0.6, HEAD_Z, 0.3, 0.3, 0.3, '#c8c8d0');
  },
  // a navy barrel with gold flared ends and curled gold beetle legs
  scarab(vox) {
    handle(vox, { shaft: '#e8d8a8', band: '#c8a83a', grip: '#f4f0e0', grip2: '#c8c0a8', pommel: '#ffd23a' });
    barrel(vox, { c: '#1f2f8a', L: 3.2, r: 2.5 });
    for (const sd of [-1, 1]) { barrel(vox, { y: sd * 1.75, L: 0.5, r: 3.0, c: '#e8b83a' }); barrel(vox, { y: sd * 2.15, L: 0.4, r: 2.4, c: '#ffd23a' }); }
    for (let k = 0; k < 3; k++) for (const sd of [-1, 1]) B(vox, sd * 1.35, -0.8 + k * 0.8, HEAD_Z + 0.9, 0.25, 0.25, 0.9, '#ffd23a', { rx: 0.6 });
  },
  // ice: a pale octagonal head with ice spikes on top and a snowflake on each side
  frost(vox) {
    handle(vox, { shaft: '#4a2a1a', band: '#cfe8ff', grip: '#f4f8ff', grip2: '#9ac8e8', pommel: '#bfe8ff' });
    barrel(vox, { c: '#cfe8ff' });
    for (const y of [-1.9, 1.9]) ring(vox, y, '#9ac8e8', 2.9, 0.45);
    for (let k = 0; k < 5; k++) B(vox, (k - 2) * 0.45, -1 + k * 0.45, HEAD_Z + 1.6 + (k % 2) * 0.4, 0.4, 0.4, 1.2 + (k % 2) * 0.6, '#ffffff');
    for (const sd of [-1, 1]) for (const [a, b] of [[0, 0.8], [0.7, 0.4], [-0.7, 0.4]]) { B(vox, sd * 1.32, a * 0.8, HEAD_Z + b - 0.4, 0.1, 0.2, 0.8, '#6ab0e8'); }
    B(vox, 0, 0, -1.5, 0.5, 0.5, 1.0, '#bfe8ff');
  },
  // ice with a long narwhal horn out of each end, and ice spikes round it
  narwhal(vox) {
    handle(vox, { shaft: '#bfe8ff', band: '#8ac8e8', grip: '#f4f8ff', grip2: '#9ac8e8', pommel: '#e8f4ff' });
    barrel(vox, { c: '#d8eeff', L: 3.6 });
    for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) B(vox, 0, sd * (2.0 + k * 0.45), HEAD_Z, 0.9 - k * 0.16, 0.5, 0.9 - k * 0.16, k % 2 ? '#e8e0c8' : '#f4f0e0');
    for (let k = 0; k < 4; k++) B(vox, 0, -1.2 + k * 0.8, HEAD_Z + 1.6, 0.5, 0.5, 1.1, '#bfe8ff');
    for (const sd of [-1, 1]) B(vox, sd * 1.6, 0.4, HEAD_Z, 1.0, 0.4, 0.4, '#bfe8ff');
  },
  // a pale teal barrel studded round, a seashell at one end, pink coral on top and a starfish
  coral(vox) {
    handle(vox, { shaft: '#c8b89a', band: '#4ab8a8', grip: '#4a9a4a', grip2: '#2a6a2a', pommel: '#f4c8a8' });
    barrel(vox, { c: '#d8f0f0', L: 3.8 });
    for (const y of [-1.5, 1.5]) ring(vox, y, '#3a9aa8', 2.9, 0.4);
    for (let k = 0; k < 7; k++) B(vox, 0, 2.15, HEAD_Z - 1.2 + k * 0.4, 3.2 - Math.abs(k - 3) * 0.5, 0.35, 0.4, k % 2 ? '#f4a88a' : '#ffd0b8'); // shell
    for (const sd of [-1, 1]) { B(vox, sd * 0.5, -0.8, HEAD_Z + 2.0, 0.3, 0.3, 1.6, '#ff6a8a'); B(vox, sd * 0.9, -0.5, HEAD_Z + 2.6, 0.25, 0.25, 0.8, '#ff8aa8'); }
    for (const sd of [-1, 1]) { B(vox, sd * 1.35, 0, HEAD_Z, 0.12, 0.3, 1.2, '#ff8a2a'); B(vox, sd * 1.35, 0, HEAD_Z, 0.12, 1.2, 0.3, '#ff8a2a'); }
  },
  // a shark: grey-blue body along the head with a dorsal fin, tail fin, gills and teeth
  megalodon(vox) {
    handle(vox, { shaft: '#c8a878', band: '#e8c23a', grip: '#d8c098', grip2: '#a88a5a', pommel: '#ffd23a' });
    B(vox, 0, 0, HEAD_Z, 2.6, 4.2, 2.4, '#5a6a88');
    B(vox, 0, 0, HEAD_Z - 0.9, 2.4, 3.6, 0.6, '#e8eef4');            // pale belly
    B(vox, 0, 0.2, HEAD_Z + 1.9, 0.4, 1.4, 1.6, '#4a5a78', { rx: -0.3 }); // dorsal fin
    for (const sd of [-1, 1]) B(vox, 0, -2.6, HEAD_Z + sd * 0.9, 0.4, 1.2, 1.4, '#4a5a78', { rx: sd * 0.5 }); // tail
    B(vox, 0, 2.3, HEAD_Z, 2.2, 0.6, 2.0, '#5a6a88');               // snout
    for (const sd of [-1, 1]) { for (let k = 0; k < 3; k++) B(vox, sd * 1.32, 0.8 - k * 0.3, HEAD_Z + 0.4, 0.1, 0.12, 0.8, '#c8283a'); for (let k = 0; k < 4; k++) B(vox, sd * 0.6 * (k % 2 ? 1 : -1), 2.55, HEAD_Z - 0.4 - k * 0.2, 0.3, 0.3, 0.2, '#ffffff'); }
    ring(vox, -0.9, '#e8c23a', 2.75, 0.35);
  },
  // a stone skull with curved horns and an amber gem, on a bone handle
  fossil(vox) {
    handle(vox, { shaft: '#8a6a4a', band: '#5a4a3a', grip: '#6a4a2a', grip2: '#4a3220', pommel: '#f4ecd8' });
    B(vox, 0, 0, HEAD_Z, 3.0, 4.3, 2.8, '#7a7a72');
    B(vox, 0, 0, HEAD_Z, 3.1, 1.4, 1.4, '#e8e0c8');                 // bone plate
    B(vox, 0, 0, HEAD_Z + 0.1, 3.2, 0.7, 0.7, '#ffb21a');            // amber
    for (const sd of [-1, 1]) { B(vox, 0, sd * 1.2, HEAD_Z + 1.7, 0.4, 0.4, 1.0, '#f4ecd8'); B(vox, 0, sd * 1.6, HEAD_Z + 2.3, 0.35, 0.8, 0.35, '#f4ecd8'); }
    for (const [y, z] of [[1.6, -1.2], [-1.4, -1.3], [0.6, 1.3]]) B(vox, 1.5, y, HEAD_Z + z * 0.8, 0.12, 0.5, 0.12, '#4a4a44');
  },
  // black rock with glowing lava cracks
  magma(vox) {
    handle(vox, { shaft: '#2a1a1a', band: '#ff6a1a', grip: '#3a2222', grip2: '#ff5a1a', pommel: '#ff8a1a' });
    B(vox, 0, 0, HEAD_Z, 3.0, 4.4, 2.8, '#2a2226');
    for (const [y, z, w] of [[-1.2, 0.4, 3.05], [0.3, -0.5, 3.05], [1.4, 0.8, 3.05]]) B(vox, 0, y, HEAD_Z + z, w, 0.25, 1.4, '#ff7a1a');
    for (const sd of [-1, 1]) B(vox, 0, sd * 2.25, HEAD_Z, 2.4, 0.2, 2.2, '#ffb21a');
    for (let k = 0; k < 3; k++) B(vox, (k - 1) * 0.8, 0, HEAD_Z - 1.9 - k * 0.2, 0.3, 0.3, 0.6, '#ff5a1a');
  },
  // dark red and black with spikes, and a white skull on each side
  hellfire(vox) {
    handle(vox, { shaft: '#1a0a10', band: '#c8141e', grip: '#3a0a14', grip2: '#ff1a3a', pommel: '#c8141e' });
    barrel(vox, { c: '#6a0a14' });
    for (const y of [-1.9, 1.9]) ring(vox, y, '#1a0a10', 2.95, 0.5);
    for (let k = 0; k < 4; k++) for (const sd of [-1, 1]) B(vox, sd * 1.7, -1.2 + k * 0.8, HEAD_Z, 0.9, 0.3, 0.3, '#2a2a2a');
    for (let k = 0; k < 4; k++) B(vox, 0, -1.2 + k * 0.8, HEAD_Z + 1.7, 0.3, 0.3, 0.9, '#2a2a2a');
    for (const sd of [-1, 1]) { B(vox, sd * 1.42, 0, HEAD_Z, 0.12, 1.2, 1.1, '#f4f0e6'); for (const ez of [-0.25, 0.25]) B(vox, sd * 1.45, 0.15, HEAD_Z + ez, 0.12, 0.3, 0.3, '#ff1a3a'); }
  },
  // pink lacquered wood covered in cherry blossoms
  blossom(vox) {
    handle(vox, { shaft: '#8a2a2a', band: '#ffb0d8', grip: '#e0141e', grip2: '#ffd23a', pommel: '#ffb0d8' });
    barrel(vox, { c: '#ff9ad0' });
    for (const y of [-1.9, 1.9]) ring(vox, y, '#c8283a', 2.9, 0.4);
    const spots = [[0.8, 1.0, 1], [-0.6, -0.4, 1], [0.2, 0.2, -1], [-1.0, 1.2, -1], [1.2, -1.2, 1], [-0.2, -1.4, -1]];
    for (const [y, z, sd] of spots) { B(vox, sd * 1.35, y, HEAD_Z + z * 0.6, 0.2, 0.5, 0.5, '#ffffff'); B(vox, sd * 1.4, y, HEAD_Z + z * 0.6, 0.2, 0.2, 0.2, '#ffd23a'); }
    for (let k = 0; k < 3; k++) B(vox, (k - 1) * 0.6, -0.6 + k * 0.6, HEAD_Z + 1.7, 0.45, 0.45, 0.45, k % 2 ? '#ffffff' : '#ffc0e0');
  },
  // white and gold with little wings (and a gold halo, added below)
  halo(vox) {
    handle(vox, { shaft: '#fff4d8', band: '#ffd23a', grip: '#ffffff', grip2: '#ffd23a', pommel: '#ffd23a' });
    barrel(vox, { c: '#fffbec' });
    for (const y of [-1.9, 0, 1.9]) ring(vox, y, '#ffd23a', 2.95, 0.4);
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) B(vox, sd * (1.8 + k * 0.5), 0.2 + k * 0.3, HEAD_Z + 0.4, 0.5, 1.6 - k * 0.4, 0.3, k % 2 ? '#fff4c0' : '#ffffff');
  },
  // a candy-cane striped head with lollipop swirls at the ends
  candy(vox) {
    handle(vox, { shaft: '#ffffff', band: '#ff3a5a', grip: '#ff5aa8', grip2: '#ffffff', pommel: '#5ac8ff' });
    for (let k = 0; k < 8; k++) barrel(vox, { y: -1.75 + k * 0.5, L: 0.5, r: 2.6, c: k % 2 ? '#ff3a5a' : '#ffffff' });
    for (const sd of [-1, 1]) { barrel(vox, { y: sd * 2.2, L: 0.4, r: 3.0, c: '#5ac8ff' }); B(vox, 0, sd * 2.45, HEAD_Z, 1.2, 0.2, 1.2, '#ffd23a'); }
  },
  // deep purple flecked with stars (a ringed planet's ring is added below)
  galaxy(vox) {
    handle(vox, { shaft: '#2a1a5a', band: '#5ae0ff', grip: '#3a2a8a', grip2: '#8a5aff', pommel: '#5ae0ff' });
    barrel(vox, { c: '#3a1a8a' });
    for (const y of [-1.9, 1.9]) ring(vox, y, '#8a5aff', 2.9, 0.4);
    const stars = [[1.33, 0.8, 0.5], [-1.33, -0.6, -0.3], [1.33, -1.2, -0.6], [-1.33, 1.1, 0.7], [0.2, 0.3, 1.33], [-0.5, -1.0, 1.33]];
    for (const [x, y, z] of stars) B(vox, x, y, HEAD_Z + z, Math.abs(x) > 1 ? 0.12 : 0.3, 0.3, Math.abs(z) > 1 ? 0.12 : 0.3, '#ffffff');
  },
  // a cluster of crystal prisms
  crystal(vox) {
    handle(vox, { shaft: '#c8b8ff', band: '#5ae8ff', grip: '#8a6ad8', grip2: '#5ae8ff', pommel: '#5ae8ff' });
    B(vox, 0, 0, HEAD_Z, 2.2, 3.4, 2.2, '#b8a8f0');
    const shards = [[0, 2.2, 0, 1.2, '#c8b8ff'], [0, -2.2, 0, 1.2, '#5ae8ff'], [1.2, 0.6, 0.6, 0.8, '#ff8ad8'], [-1.2, -0.4, -0.5, 0.8, '#8ae8ff'], [0.2, 0.2, 1.4, 0.9, '#e8d8ff'], [-0.4, 1.2, -1.3, 0.7, '#5ae8ff']];
    for (const [x, y, z, s, c] of shards) { B(vox, x, y, HEAD_Z + z, s, s * 1.6, s, c, { ry: Math.PI / 4 }); B(vox, x, y + Math.sign(y || 1) * s, HEAD_Z + z, s * 0.5, s * 0.8, s * 0.5, '#ffffff', { ry: Math.PI / 4 }); }
  },
};

// A hammer's model by its id (see HAMMER_SHOP in shopData.js); unknown ids get the Starter Hammer.
export function createHammerMesh(id = 'starter') {
  if (id === 'star') id = 'starter';
  if (!builders[id]) id = 'starter';
  const vox = new Voxels();
  const g = new THREE.Group();
  G = g;
  builders[id](vox);
  G = null;
  if (!vox.isEmpty?.() ) { try { g.add(vox.mesh()); } catch { /* nothing blocky in this one */ } }
  if (id !== 'halo' && id !== 'galaxy') return g;
  // a ring floating round the head: the halo's gold ring, the galaxy's planet ring
  const color = id === 'halo' ? '#ffd23a' : '#5ae0ff';
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(id === 'halo' ? 1.5 : 2.3, 0.14, 8, 32), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6 }));
  ringMesh.position.set(0, 0, HEAD_Z + (id === 'halo' ? 2.2 : 0));
  ringMesh.rotation.x = id === 'halo' ? 0 : Math.PI / 2.6;
  g.add(ringMesh);
  return g;
}
