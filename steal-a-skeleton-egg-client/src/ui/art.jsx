// The cartoon artwork of the Shop, the Pet Index and the side panels, drawn as SVG like the reference
// game's icons: chunky shapes with thick dark outlines, bright fills and a white highlight.

const O = '#16131f'; // the outline
const sw = 4;

// ------------------------------------------------------------------ small pieces

function Bill({ x, y, r = 0, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <rect x="-26" y="-14" width="52" height="28" rx="4" fill="#5fd06a" stroke={O} strokeWidth={sw} />
      <rect x="-20" y="-9" width="40" height="18" rx="3" fill="#8ff09a" />
      <circle cx="0" cy="0" r="7" fill="#5fd06a" stroke="#2f8a3a" strokeWidth="2.5" />
      <rect x="-5" y="-14" width="10" height="28" fill="#ffc21a" stroke={O} strokeWidth="2.5" />
    </g>
  );
}
function Coin({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="3" rx="13" ry="12" fill="#c88a10" stroke={O} strokeWidth={sw} />
      <ellipse cx="0" cy="0" rx="13" ry="12" fill="#ffd23a" stroke={O} strokeWidth={sw} />
      <path d="M-3 -6 L3 -6 L1 6 L-1 6 Z" fill="#fff4b0" />
    </g>
  );
}
function Dumbbell({ x, y, r = 0, s = 1, plate = '#e8282e', bar = '#3a3a44', cap = '#d8d8e0' }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <rect x="-22" y="-5" width="44" height="10" rx="3" fill={bar} stroke={O} strokeWidth={sw} />
      {[-1, 1].map((d) => (
        <g key={d}>
          <rect x={d * 22 - 7} y="-22" width="14" height="44" rx="6" fill={plate} stroke={O} strokeWidth={sw} />
          <rect x={d * 22 - 3} y="-18" width="4" height="22" rx="2" fill="#ffffff" opacity="0.5" />
          <rect x={d * 33 - 4} y="-13" width="8" height="26" rx="4" fill={plate} stroke={O} strokeWidth={sw} />
          <rect x={d * 40 - 3} y="-6" width="6" height="12" rx="2" fill={cap} stroke={O} strokeWidth="3" />
        </g>
      ))}
    </g>
  );
}
function Sparkles({ n = 3, w = 120, h = 90 }) {
  const pts = [[0.15, 0.2], [0.85, 0.15], [0.9, 0.8], [0.1, 0.85], [0.5, 0.08]].slice(0, n);
  return pts.map(([a, b], i) => (
    <path key={i} transform={`translate(${a * w} ${b * h}) scale(${0.6 + (i % 2) * 0.3})`} d="M0 -9 L2 -2 L9 0 L2 2 L0 9 L-2 2 L-9 0 L-2 -2 Z" fill="#ffffff" />
  ));
}

// ------------------------------------------------------------------ the side tabs

export function TabIcon({ kind }) {
  if (kind === 'passes') return (
    <svg viewBox="0 0 100 80"><g transform="rotate(-18 50 40)">
      <path d="M10 18 H90 V32 a8 8 0 0 0 0 16 V62 H10 V48 a8 8 0 0 0 0 -16 Z" fill="#8a4ae8" stroke={O} strokeWidth={sw} />
      <rect x="18" y="24" width="64" height="32" rx="3" fill="#a86af8" />
      <path d="M50 26 L55 37 L67 38 L58 46 L61 57 L50 51 L39 57 L42 46 L33 38 L45 37 Z" fill="#ffd23a" stroke={O} strokeWidth="3" />
      <path d="M74 28 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" fill="#ffffff" />
    </g></svg>
  );
  if (kind === 'strength') return (
    <svg viewBox="0 0 110 80">
      {[0, 1, 2].map((i) => <rect key={i} x={4} y={30 + i * 8} width={16 - i * 4} height="4" rx="2" fill="#ffffff" stroke={O} strokeWidth="2" />)}
      <Dumbbell x={62} y={42} r={-15} s={0.85} />
    </svg>
  );
  if (kind === 'money') return (
    <svg viewBox="0 0 100 80"><Bill x={44} y={52} s={1.1} /><Bill x={54} y={38} r={-8} s={1.1} /><Bill x={50} y={24} r={6} s={1} /></svg>
  );
  return (
    <svg viewBox="0 0 80 90">
      <rect x="31" y="6" width="18" height="12" rx="3" fill="#c8864a" stroke={O} strokeWidth={sw} />
      <rect x="28" y="16" width="24" height="10" rx="2" fill="#e8e8f0" stroke={O} strokeWidth={sw} />
      <path d="M28 26 Q8 40 10 60 Q14 84 40 84 Q66 84 70 60 Q72 40 52 26 Z" fill="#e8282e" stroke={O} strokeWidth={sw} />
      <path d="M18 54 Q24 44 34 42" stroke="#ffffff" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.6" />
      <Dumbbell x={40} y={62} s={0.4} plate="#ffffff" bar="#3a3a44" />
    </svg>
  );
}

// ------------------------------------------------------------------ card art

export function PassArt({ kind }) {
  if (kind === 'hammer') return (
    <svg viewBox="0 0 150 110">
      <path d="M18 40 Q60 0 120 20" stroke="#ffffff" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M22 54 Q60 18 116 34" stroke="#bfe8ff" strokeWidth="6" fill="none" strokeLinecap="round" />
      <g transform="rotate(-40 70 60)">
        <rect x="64" y="36" width="12" height="70" rx="4" fill="#d8823a" stroke={O} strokeWidth={sw} />
        <rect x="64" y="88" width="12" height="16" rx="3" fill="#e8282e" stroke={O} strokeWidth={sw} />
        <rect x="42" y="14" width="56" height="30" rx="10" fill="#9aa8c0" stroke={O} strokeWidth={sw} />
        <rect x="46" y="14" width="8" height="30" fill="#f0a02a" stroke={O} strokeWidth="3" />
        <rect x="86" y="14" width="8" height="30" fill="#f0a02a" stroke={O} strokeWidth="3" />
        <circle cx="70" cy="29" r="8" fill="#ff5a8a" stroke={O} strokeWidth="3" />
      </g>
      <text x="92" y="98" className="art-x2">x2</text>
    </svg>
  );
  return (
    <svg viewBox="0 0 150 110">
      <Bill x={56} y={60} r={-10} s={1.3} /><Bill x={80} y={44} r={12} s={1.2} /><Bill x={66} y={32} r={-4} s={1.1} />
      <Coin x={30} y={72} s={1.1} /><Coin x={44} y={84} />
      <text x="88" y="98" className="art-x2">x2</text>
    </svg>
  );
}

// A treadmill seen from the side: the deck in its level's colour with a lit strip, the belt, and the
// console up at the front with a glowing screen.
function Treadmill({ x, y, s = 1, body = '#3a3f4c', light = '#19e6ff' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-56 22 L-48 6 H40 L48 22 Z" fill={body} stroke={O} strokeWidth={sw} strokeLinejoin="round" />
      <rect x={-46} y={0} width={86} height={7} rx={3} fill="#1b1e26" stroke={O} strokeWidth={sw} />
      <rect x={-40} y={14} width={76} height={3} rx={1.5} fill={light} />
      <path d="M36 4 L46 -40" stroke={O} strokeWidth={9} strokeLinecap="round" />
      <path d="M36 4 L46 -40" stroke="#2a2e38" strokeWidth={5} strokeLinecap="round" />
      <path d="M44 -26 H8" stroke={O} strokeWidth={8} strokeLinecap="round" />
      <path d="M44 -26 H8" stroke={light} strokeWidth={4} strokeLinecap="round" />
      <rect x={34} y={-52} width={26} height={16} rx={4} fill="#1b1e26" stroke={O} strokeWidth={sw} transform="rotate(-18 47 -44)" />
      <rect x={38} y={-49} width={18} height={9} rx={2} fill={light} transform="rotate(-18 47 -44)" />
    </g>
  );
}

export function DumbbellUpgradeArt({ from, to }) {
  return (
    <svg viewBox="0 0 420 120">
      <Treadmill x={86} y={70} s={1.05} body={from.plates} light={from.bar} />
      <path d="M170 50 H220 V36 L250 60 L220 84 V70 H170 Z" fill="#e8282e" stroke={O} strokeWidth={sw} />
      <Treadmill x={330} y={68} s={1.2} body={to.plates} light={to.bar} />
      <Sparkles n={4} w={420} h={120} />
    </svg>
  );
}

export function StrengthArt({ kind }) {
  const red = '#e8282e', blue = '#2f6ae8', yellow = '#ffd23a';
  return (
    <svg viewBox="0 0 150 100">
      {kind === 'one' && <Dumbbell x={75} y={54} r={-20} s={1.25} />}
      {kind === 'two' && <><Dumbbell x={56} y={56} r={-10} s={0.9} /><Dumbbell x={100} y={50} r={80} s={0.9} /></>}
      {kind === 'three' && <><Dumbbell x={70} y={70} s={1} /><Dumbbell x={80} y={44} r={-8} s={0.95} plate={blue} /><Dumbbell x={60} y={30} r={10} s={0.75} /></>}
      {kind === 'pile' && <><Dumbbell x={50} y={74} s={0.85} /><Dumbbell x={100} y={72} r={8} s={0.85} plate={blue} /><Dumbbell x={74} y={50} r={-12} s={0.85} plate={yellow} /><Dumbbell x={76} y={28} r={6} s={0.7} /></>}
      {kind === 'rack' && <>
        <path d="M18 92 L40 30 M132 92 L110 30 M30 62 H120 M36 44 H114" stroke="#2a2a34" strokeWidth="7" strokeLinecap="round" />
        {[0, 1, 2, 3].map((i) => <circle key={`b${i}`} cx={48 + i * 18} cy={38} r="8" fill={blue} stroke={O} strokeWidth="3" />)}
        {[0, 1, 2, 3, 4].map((i) => <circle key={`r${i}`} cx={40 + i * 17} cy={56} r="8" fill={red} stroke={O} strokeWidth="3" />)}
      </>}
      {kind === 'chest' && <>
        <rect x="30" y="48" width="90" height="44" rx="5" fill="#8a4ae8" stroke={O} strokeWidth={sw} />
        <path d="M30 48 Q75 10 120 48 Z" fill="#a86af8" stroke={O} strokeWidth={sw} />
        <rect x="70" y="40" width="10" height="52" fill="#ffd23a" stroke={O} strokeWidth="3" />
        <Coin x={52} y={46} s={0.7} /><Coin x={96} y={44} s={0.7} />
        <Dumbbell x={116} y={80} r={-30} s={0.55} plate={yellow} />
      </>}
      <Sparkles n={2} w={150} h={100} />
    </svg>
  );
}

export function MoneyArt({ kind }) {
  return (
    <svg viewBox="0 0 160 100">
      {kind === 'stack' && <><Bill x={80} y={56} s={1.6} /><Bill x={80} y={40} s={1.6} /><Coin x={40} y={74} s={1.1} /><Coin x={122} y={70} /></>}
      {kind === 'stacks' && <><Bill x={60} y={60} r={-8} s={1.3} /><Bill x={100} y={58} r={8} s={1.3} /><Bill x={80} y={38} s={1.3} /><Coin x={42} y={80} /><Coin x={118} y={80} /></>}
      {kind === 'heap' && <>{[[50, 68, -12], [80, 72, 6], [110, 66, 14], [64, 48, 8], [96, 46, -10], [80, 28, 0]].map(([x, y, r], i) => <Bill key={i} x={x} y={y} r={r} s={1.05} />)}<Coin x={30} y={80} /><Coin x={132} y={78} /></>}
      {kind === 'bag' && <>
        <path d="M58 30 Q80 18 102 30 L96 40 H64 Z" fill="#ffffff" stroke={O} strokeWidth={sw} />
        <path d="M62 40 Q28 60 40 86 Q52 98 80 98 Q108 98 120 86 Q132 60 98 40 Z" fill="#f4f4f8" stroke={O} strokeWidth={sw} />
        <text x="80" y="82" textAnchor="middle" fontSize="34" fontWeight="900" fill="#3fbf3a" stroke={O} strokeWidth="2.5">$</text>
        <Bill x={80} y={24} r={-8} s={0.8} />
        <rect x="114" y="74" width="30" height="16" rx="3" fill="#ffc21a" stroke={O} strokeWidth="3" />
        <Bill x={30} y={86} r={-10} s={0.8} />
      </>}
      {kind === 'treasure' && <>
        <rect x="34" y="50" width="92" height="44" rx="5" fill="#b8742a" stroke={O} strokeWidth={sw} />
        <path d="M34 50 Q80 6 126 50 Z" fill="#c8864a" stroke={O} strokeWidth={sw} transform="rotate(-14 34 50)" />
        <rect x="74" y="50" width="12" height="44" fill="#ffd23a" stroke={O} strokeWidth="3" />
        <Coin x={56} y={50} s={0.8} /><Coin x={74} y={44} s={0.8} /><Coin x={100} y={48} s={0.8} />
        <circle cx="66" cy="42" r="6" fill="#5ae0ff" stroke={O} strokeWidth="2.5" /><circle cx="92" cy="40" r="6" fill="#ff5a8a" stroke={O} strokeWidth="2.5" />
        <Bill x={136} y={84} r={-12} s={0.7} />
      </>}
      <Sparkles n={2} w={160} h={100} />
    </svg>
  );
}

export function PotionArt({ kind }) {
  const liquid = { speed: '#2f86e0', cash: '#3fbf3a', strength: '#e8282e' }[kind];
  return (
    <svg viewBox="0 0 120 120">
      <rect x="46" y="6" width="28" height="16" rx="4" fill="#c8864a" stroke={O} strokeWidth={sw} />
      <rect x="42" y="20" width="36" height="14" rx="3" fill="#e8eef8" stroke={O} strokeWidth={sw} />
      <path d="M44 34 Q12 52 14 80 Q18 114 60 114 Q102 114 106 80 Q108 52 76 34 Z" fill="#d8ecff" stroke={O} strokeWidth={sw} opacity="0.95" />
      <path d="M18 74 Q60 64 102 74 Q100 110 60 110 Q20 110 18 74 Z" fill={liquid} />
      <path d="M26 60 Q32 48 44 44" stroke="#ffffff" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.8" />
      {kind === 'speed' && <g transform="translate(36 56)"><path d="M0 26 Q4 4 22 6 L36 10 Q50 14 50 26 Z" fill="#ffffff" stroke={O} strokeWidth="3" /><path d="M24 2 L30 -12 L28 2 L36 -2 Z" fill="#ffd23a" stroke={O} strokeWidth="2" /></g>}
      {kind === 'cash' && <Bill x={60} y={78} s={1} />}
      {kind === 'strength' && <Dumbbell x={60} y={78} s={0.75} plate="#ffffff" bar="#3a3a44" />}
    </svg>
  );
}

// ------------------------------------------------------------------ buttons and badges

export function GiftIcon() {
  return (
    <svg viewBox="0 0 40 40">
      <rect x="6" y="16" width="28" height="20" rx="2" fill="#ff8ad8" stroke={O} strokeWidth="3" />
      <rect x="4" y="11" width="32" height="8" rx="2" fill="#ffb0e8" stroke={O} strokeWidth="3" />
      <rect x="17" y="11" width="6" height="25" fill="#ffffff" stroke={O} strokeWidth="2" />
      <path d="M20 11 Q10 0 9 8 Q10 12 20 11 Q30 0 31 8 Q30 12 20 11" fill="#ffffff" stroke={O} strokeWidth="2.5" />
    </svg>
  );
}

export function CashIcon() {
  return <svg viewBox="0 0 60 40"><Bill x={30} y={20} s={0.9} /></svg>;
}

export function FlexIcon() {
  return (
    <svg viewBox="0 0 40 40">
      <path d="M8 30 Q4 18 14 10 Q20 4 24 10 Q22 14 17 14 Q18 20 26 18 Q36 18 34 28 Q30 36 18 35 Q10 34 8 30 Z" fill="#ffa31a" stroke={O} strokeWidth="3" />
      <path d="M14 14 Q16 10 20 10" stroke="#ffd87a" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function IndexBookIcon() {
  return (
    <svg viewBox="0 0 40 44">
      <rect x="5" y="4" width="30" height="36" rx="4" fill="#e8642a" stroke={O} strokeWidth="3" />
      <rect x="9" y="8" width="22" height="28" rx="2" fill="#ff8a4a" />
      <circle cx="20" cy="24" r="5" fill="#ffffff" />
      {[[13, 16], [18, 13], [23, 13], [27, 17]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" fill="#ffffff" />)}
      <rect x="2" y="8" width="6" height="28" rx="2" fill="#2f86e0" stroke={O} strokeWidth="2.5" />
    </svg>
  );
}


export function PawIcon() {
  return (
    <svg viewBox="0 0 50 50">
      <path d="M25 26 Q12 26 12 38 Q12 46 25 44 Q38 46 38 38 Q38 26 25 26 Z" fill="#ffffff" stroke={O} strokeWidth="3.5" />
      {[[10, 22], [18, 12], [32, 12], [40, 22]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="5.5" ry="6.5" fill="#ffffff" stroke={O} strokeWidth="3.5" />)}
      <ellipse cx="25" cy="36" rx="6" ry="5" fill="#ff9ab8" />
    </svg>
  );
}

export function CartIcon() {
  return (
    <svg viewBox="0 0 44 36">
      <path d="M2 4 H10 L14 24 H36 L40 10 H12" stroke={O} strokeWidth="4" fill="#ffffff" strokeLinejoin="round" />
      <circle cx="16" cy="31" r="3.5" fill={O} /><circle cx="33" cy="31" r="3.5" fill={O} />
    </svg>
  );
}

// ------------------------------------------------------------------ the HUD's icons

// Shop: a red box of goodies with its lid popping open
export function ShopBoxIcon() {
  return (
    <svg viewBox="0 0 48 44">
      <path d="M6 18 L24 24 L42 18 L42 36 L24 42 L6 36 Z" fill="#e8203a" stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 24 L24 42" stroke={O} strokeWidth="3" />
      <path d="M24 24 L42 18 L42 36 L24 42 Z" fill="#b8142c" />
      <path d="M6 18 L24 24 L42 18" fill="none" stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M4 12 L22 4 L30 9 L12 17 Z" fill="#ff4a64" stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M26 9 L44 6 L44 13 L28 16 Z" fill="#ff4a64" stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M10 22 L16 24" stroke="#ff8a9a" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

// Index: a blue book with a white page edge
export function BlueBookIcon() {
  return (
    <svg viewBox="0 0 48 40">
      <path d="M4 10 L30 4 L44 10 L18 17 Z" fill="#7ac8ff" stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M4 10 L18 17 L18 36 L4 29 Z" fill="#1f6fd0" stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M18 17 L44 10 L44 29 L18 36 Z" fill="#ffffff" stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M22 22 L40 17 M22 27 L40 22" stroke="#b8c4d4" strokeWidth="2" />
      <path d="M8 15 L14 18" stroke="#8ad0ff" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

// Speed: a blue running shoe with a yellow plus badge
export function SpeedShoeIcon() {
  return (
    <svg viewBox="0 0 52 46">
      <path d="M6 26 Q8 12 18 10 L24 18 Q34 18 42 24 Q48 28 46 34 L8 34 Q4 32 6 26 Z" fill="#3aa0ff" stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M6 32 L46 32 L46 38 Q44 40 40 40 L10 40 Q6 40 6 36 Z" fill="#ffffff" stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M18 18 L22 16 M20 22 L25 20 M23 26 L28 24" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M10 22 Q12 16 16 14" stroke="#9ad8ff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <rect x="32" y="2" width="16" height="16" rx="4" fill="#ffd23a" stroke={O} strokeWidth="2.5" />
      <path d="M40 6 V14 M36 10 H44" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// Cash: a stack of green bills
export function CashStackIcon() {
  return (
    <svg viewBox="0 0 56 44">
      {[[30, 0], [24, -6], [18, -12]].map(([y, r], i) => (
        <g key={i} transform={`translate(28 ${y}) rotate(${r})`}>
          <rect x="-22" y="-9" width="44" height="18" rx="3" fill={i === 2 ? '#7ae86a' : '#4fc85a'} stroke={O} strokeWidth="3" />
          <circle cx="0" cy="0" r="5" fill="#2f9a3a" stroke={O} strokeWidth="2" />
          <path d="M-16 -4 V4 M16 -4 V4" stroke="#2f9a3a" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}
