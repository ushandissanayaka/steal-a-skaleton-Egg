// The Shop's and the Index's pictures. The PCs and boxes are the game's own 3D models, rendered into
// pictures (icon3d.js); the rest is chunky cartoon SVG (thick dark outlines, bright fills, a white
// shine) lit by the HUD's #fx3d filter so it stands out like a 3D icon.

import * as THREE from 'three';
import { useIcon } from './icon3d.js';
import { buildReward, crateReward, limitedReward } from '../game/entities/Rewards.js';
import { buildLootBox } from '../game/entities/BlockStage.js';
import { CRATE_PC } from '../game/systems/shopData.js';
import { buildGear } from '../game/entities/GearModels.js';
import { buildTreadmill } from '../game/entities/Treadmill.js';
import { ALL_SHOP_PHONES, ZONE_PHONE_BY_KEY, makePhone } from '../game/entities/PhoneCatalog.js';
import { buildPhone } from '../game/entities/Phones.js';

const O = '#16131f';

// ------------------------------------------------------------------ 3D pictures of the game's models

// look: { pc: crate PC id } | { limited: item } | { reward } | { style, id, color } (a box)
//     | { gear: id } (Shop gear) | { phone: catalogue key } (an Index or Shop phone)
function lookKey(look) {
  if (look.gear) return `gear:${look.gear}`;
  if (look.tread != null) return `tread:${look.tread}`;
  if (look.phone) return `phone:${look.phone}`;
  if (look.pc) return `crate:${look.pc}`;
  if (look.limited) return `limited:${look.limited.id}`;
  if (look.reward) { const r = look.reward; return `reward:${r.kind}:${r.variant || ''}:${r.color}:${r.body || ''}:${r.rgb ? 1 : 0}`; }
  return `box:${look.style}:${look.id}`;
}
function lookMake(look) {
  if (look.gear) return () => buildGear(look.gear);
  if (look.tread != null) return () => buildTreadmill(look.tread);
  if (look.phone) return () => buildPhone({ ...makePhone(ZONE_PHONE_BY_KEY[look.phone] || ALL_SHOP_PHONES[look.phone], { rand: () => 0.5 }), height: 10 });
  if (look.pc) return () => buildReward(crateReward(CRATE_PC[look.pc]));
  if (look.limited) return () => buildReward(limitedReward(look.limited));
  if (look.reward) return () => buildReward({ ...look.reward, height: 10 });
  return () => buildLootBox(look.style, { id: look.id, color: look.color });
}

export function Look3D({ look, className = '' }) {
  const url = useIcon(lookKey(look), lookMake(look), look.reward?.kind === 'titan' ? { yaw: -0.4, pitch: 0.1 } : undefined);
  return url ? <img className={`look3d ${className}`} src={url} alt="" draggable="false" /> : <span className={`look3d loading ${className}`} />;
}

// ------------------------------------------------------------------ cartoon pieces

function Shoe({ x = 0, y = 0, s = 1, r = 0, c = '#2f86ff' }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M-30 6 Q-30 -14 -16 -18 L-8 -8 Q8 -10 22 -2 Q32 4 30 12 L-28 12 Q-32 10 -30 6 Z" fill={c} stroke={O} strokeWidth="4" strokeLinejoin="round" />
      <path d="M-30 10 L30 10 L30 18 Q28 21 22 21 L-24 21 Q-30 21 -30 16 Z" fill="#ffffff" stroke={O} strokeWidth="4" strokeLinejoin="round" />
      <path d="M-10 -10 L-4 -13 M-6 -4 L1 -7 M-1 1 L6 -2" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M-24 -2 Q-22 -10 -16 -12" stroke="#9ad8ff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Bill({ x, y, r = 0, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M-30 -10 L26 -18 L30 8 L-26 16 Z" fill="#3fb83a" stroke={O} strokeWidth="4" strokeLinejoin="round" />
      <path d="M-30 -10 L26 -18 L26 -12 L-29 -4 Z" fill="#8cf06a" />
      <ellipse cx="0" cy="-1" rx="8" ry="7" fill="#2a8a2a" stroke={O} strokeWidth="2.5" />
      <path d="M-20 -4 l2 6 M18 -10 l2 6" stroke="#2a8a2a" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function Stack({ x, y, n = 3, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {Array.from({ length: n }, (_, i) => <Bill key={i} x={0} y={-i * 9} r={-4 + (i % 2) * 3} />)}
      <rect x="-6" y={-n * 9 - 14} width="10" height="34" fill="#ffd23a" stroke={O} strokeWidth="3" transform="rotate(-8)" opacity={n > 2 ? 1 : 0} />
    </g>
  );
}

function Chest({ x, y, s = 1, gold = '#ffb21a', inside }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-44 -34 Q-44 -64 0 -66 Q44 -64 44 -34 Z" fill="#c8641a" stroke={O} strokeWidth="5" />
      <path d="M-44 -34 Q-44 -64 0 -66 Q44 -64 44 -34" fill="none" stroke={gold} strokeWidth="8" />
      {inside}
      <rect x="-48" y="-30" width="96" height="58" rx="6" fill="#d8741e" stroke={O} strokeWidth="5" />
      <rect x="-48" y="-30" width="96" height="12" fill={gold} stroke={O} strokeWidth="4" />
      <rect x="-48" y="18" width="96" height="10" fill={gold} stroke={O} strokeWidth="4" />
      <rect x="-10" y="-26" width="20" height="26" rx="4" fill={gold} stroke={O} strokeWidth="4" />
      <circle cx="0" cy="-14" r="4" fill={O} />
    </g>
  );
}

// ------------------------------------------------------------------ the Shop's pictures

export function CrownArt() {
  return (
    <svg viewBox="0 0 160 130" className="fx3d">
      <path d="M20 96 L12 34 L48 64 L80 18 L112 64 L148 34 L140 96 Z" fill="#ffc21a" stroke={O} strokeWidth="6" strokeLinejoin="round" />
      <path d="M22 92 L18 50 L48 74 L80 34 L112 74 L142 50 L138 92 Z" fill="#ffe14a" />
      <rect x="18" y="90" width="124" height="24" rx="6" fill="#e8a010" stroke={O} strokeWidth="6" />
      {[40, 80, 120].map((x) => <path key={x} d={`M${x} 92 l10 12 -10 12 -10 -12 Z`} fill="#e8282e" stroke={O} strokeWidth="3" />)}
      {[12, 80, 148].map((x, i) => <circle key={x} cx={x} cy={[34, 18, 34][i]} r="9" fill="#ffd23a" stroke={O} strokeWidth="4" />)}
      <path d="M80 60 l7 14 15 2 -11 10 3 15 -14 -7 -14 7 3 -15 -11 -10 15 -2 Z" fill="#ffd23a" stroke={O} strokeWidth="4" strokeLinejoin="round" />
      <path d="M30 40 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z M130 14 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z" fill="#ffffff" />
    </svg>
  );
}

export function HourglassArt() {
  return (
    <svg viewBox="0 0 150 130" className="fx3d">
      <path d="M14 70 L75 52 L136 70 L136 118 L75 128 L14 118 Z" fill="#d8924a" stroke={O} strokeWidth="5" strokeLinejoin="round" />
      <path d="M75 72 L136 70 L136 118 L75 128 Z" fill="#b8742a" stroke={O} strokeWidth="5" strokeLinejoin="round" />
      <path d="M14 70 L4 50 L64 40 L75 52 Z M136 70 L146 50 L88 40 L75 52 Z" fill="#e8a65a" stroke={O} strokeWidth="5" strokeLinejoin="round" />
      <rect x="44" y="6" width="62" height="12" rx="5" fill="#c8641a" stroke={O} strokeWidth="5" />
      <rect x="44" y="76" width="62" height="12" rx="5" fill="#c8641a" stroke={O} strokeWidth="5" />
      <path d="M52 18 Q52 40 72 47 Q52 54 52 76 L98 76 Q98 54 78 47 Q98 40 98 18 Z" fill="#c8f0ff" stroke={O} strokeWidth="5" />
      <path d="M58 28 Q75 40 92 28 Z M56 74 Q75 54 94 74 Z" fill="#ffc21a" />
      {[[22, 30], [128, 30], [16, 52]].map(([x, y], i) => <path key={i} d={`M${x} ${y} l6 -10`} stroke="#ffd23a" strokeWidth="6" strokeLinecap="round" />)}
    </svg>
  );
}

export function BoltArt() {
  return (
    <svg viewBox="0 0 110 140" className="fx3d">
      <path d="M62 4 L14 78 L48 78 L36 136 L96 50 L60 50 L80 4 Z" fill="#ffb21a" stroke={O} strokeWidth="6" strokeLinejoin="round" />
      <path d="M62 12 L24 72 L54 72 L46 116 L86 56 L52 56 L70 12 Z" fill="#ffe14a" />
    </svg>
  );
}

// Speed packs: one shoe, two, a heap, a box of them, a chest, a glowing magic chest
export function ShoeArt({ kind }) {
  const pile = { one: [[80, 70, 1.3, -10]], two: [[60, 78, 1.1, -6], [100, 64, 1.1, 8]], three: [[50, 84, 1, -8], [110, 82, 1, 10], [80, 60, 1.05, 0], [70, 40, 0.9, -12]] }[kind];
  return (
    <svg viewBox="0 0 160 120" className="fx3d">
      {pile && pile.map(([x, y, s, r], i) => <Shoe key={i} x={x} y={y} s={s} r={r} c={i % 2 ? '#3a9aff' : '#2f86ff'} />)}
      {kind === 'box' && <>
        <path d="M24 64 L80 52 L136 64 L136 112 L80 120 L24 112 Z" fill="#d8924a" stroke={O} strokeWidth="5" strokeLinejoin="round" />
        {[[50, 56], [80, 48], [110, 56], [64, 40], [96, 40]].map(([x, y], i) => <Shoe key={i} x={x} y={y} s={0.8} r={(i % 2 ? 1 : -1) * 10} />)}
        <path d="M80 72 L136 64 L136 112 L80 120 Z" fill="#b8742a" stroke={O} strokeWidth="5" strokeLinejoin="round" />
        <path d="M24 64 L8 44 L64 36 L80 52 Z" fill="#e8a65a" stroke={O} strokeWidth="5" strokeLinejoin="round" />
      </>}
      {(kind === 'chest' || kind === 'magic') && <>
        {kind === 'magic' && <ellipse cx="80" cy="70" rx="74" ry="46" fill="none" stroke="#5ae8ff" strokeWidth="7" strokeDasharray="40 18" opacity="0.9" />}
        <Chest x={80} y={88} s={0.95} gold={kind === 'magic' ? '#5ae8ff' : '#ffb21a'}
          inside={<>{[[-28, -40], [0, -48], [28, -40]].map(([x, y], i) => <Shoe key={i} x={x} y={y} s={0.75} r={(i - 1) * 12} />)}</>} />
      </>}
    </svg>
  );
}

// Money packs: a stack of bills, two stacks, three, a chest of them
export function CashArt({ kind }) {
  return (
    <svg viewBox="0 0 160 120" className="fx3d">
      {kind === 'stack' && <Stack x={80} y={84} n={3} s={1.25} />}
      {kind === 'stacks' && <><Stack x={56} y={92} n={3} s={1.05} /><Stack x={102} y={78} n={4} s={1.05} /></>}
      {kind === 'heap' && <><Stack x={44} y={96} n={3} s={0.95} /><Stack x={116} y={94} n={3} s={0.95} /><Stack x={80} y={72} n={4} s={1} /></>}
      {kind === 'chest' && <Chest x={80} y={90} s={0.95} inside={<>{[[-24, -46, -10], [10, -52, 6], [30, -42, 12]].map(([x, y, r], i) => <Bill key={i} x={x} y={y} r={r} s={0.8} />)}</>} />}
    </svg>
  );
}

// ------------------------------------------------------------------ the tabs down the Shop's side

export function TabArt({ kind }) {
  if (kind === 'exclusive') return (
    <svg viewBox="0 0 80 70" className="fx3d">
      <rect x="10" y="30" width="60" height="36" rx="4" fill="#8a4aff" stroke={O} strokeWidth="4" />
      <rect x="6" y="22" width="68" height="14" rx="4" fill="#b07aff" stroke={O} strokeWidth="4" />
      <rect x="34" y="22" width="12" height="44" fill="#3ac8ff" stroke={O} strokeWidth="3" />
      <path d="M40 22 Q20 2 16 14 Q16 22 40 22 Q60 2 64 14 Q64 22 40 22" fill="#5ae0ff" stroke={O} strokeWidth="3.5" />
    </svg>
  );
  if (kind === 'passes') return (
    <svg viewBox="0 0 80 70" className="fx3d">
      <path d="M40 4 L50 26 L74 28 L56 44 L62 68 L40 56 L18 68 L24 44 L6 28 L30 26 Z" fill="#ffb21a" stroke={O} strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M40 16 L46 30 L60 31 L49 41 L52 56 L40 48 L28 56 L31 41 L20 31 L34 30 Z" fill="#ff8a1a" />
    </svg>
  );
  if (kind === 'speed') return <svg viewBox="-36 -26 72 52" className="fx3d"><Shoe /></svg>;
  if (kind === 'potions') return (
    <svg viewBox="0 0 80 80" className="fx3d">
      <rect x="30" y="4" width="20" height="12" rx="4" fill="#a8642a" stroke={O} strokeWidth="4" />
      <path d="M32 16 L32 26 Q8 36 8 56 Q8 76 40 76 Q72 76 72 56 Q72 36 48 26 L48 16 Z" fill="#ffd8f0" stroke={O} strokeWidth="4" />
      <path d="M11 54 Q40 46 69 54 Q68 73 40 73 Q12 73 11 54 Z" fill="#ff2a6a" />
      <path d="M18 44 Q22 36 30 34" stroke="#ffffff" strokeWidth="5" fill="none" strokeLinecap="round" />
    </svg>
  );
  return <svg viewBox="0 0 160 120" className="fx3d"><Stack x={80} y={86} n={3} s={1.5} /></svg>;
}

// ------------------------------------------------------------------ the Trails stall's runners

// A blocky grey runner mid-stride, wrapped in ribbons and sparks of the trail's colour.
function buildRunner(color) {
  const g = new THREE.Group();
  const grey = new THREE.MeshLambertMaterial({ color: '#d8dce4' });
  const glow = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const soft = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const part = (w, h, d, x, y, z, rx = 0, rz = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), grey);
    m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); return m;
  };
  part(2, 2.2, 1.1, 0, 3.4, 0, 0.25);            // torso, leaning into the run
  part(1.5, 1.5, 1.5, 0, 5.3, 0.4, 0.2);          // head
  part(0.9, 2.2, 0.9, -1.45, 3.6, -0.5, 0.9);     // arms swinging
  part(0.9, 2.2, 0.9, 1.45, 3.4, 0.6, -0.8);
  part(0.95, 2.4, 0.95, -0.55, 1.2, 0.7, -0.7);   // legs striding
  part(0.95, 2.4, 0.95, 0.55, 1.3, -0.6, 0.8);
  for (let k = 0; k < 4; k++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2 + k * 0.35, 0.09, 6, 40, Math.PI * 1.3), glow);
    ring.position.set(0, 1.4 + k * 1.2, -0.2);
    ring.rotation.set(Math.PI / 2 + 0.3, 0.2 * k, k * 1.7);
    g.add(ring);
    const wide = new THREE.Mesh(new THREE.TorusGeometry(2 + k * 0.35, 0.35, 6, 40, Math.PI * 1.1), soft);
    wide.position.copy(ring.position); wide.rotation.copy(ring.rotation);
    g.add(wide);
  }
  for (let k = 0; k < 14; k++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 + (k % 3) * 0.08), glow);
    s.position.set(-1.5 - Math.random() * 2.5, 0.5 + Math.random() * 5.5, -1 - Math.random() * 1.5);
    g.add(s);
  }
  return g;
}

export function TrailLook({ trail }) {
  const url = useIcon(`trail:${trail.id}`, () => buildRunner(trail.color), { yaw: 0.9, pitch: 0.12, fill: 0.85 });
  return url ? <img className="look3d" src={url} alt="" draggable="false" /> : <span className="look3d loading" />;
}
