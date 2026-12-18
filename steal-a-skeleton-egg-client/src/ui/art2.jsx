// Chunky cartoon icons for the new HUD buttons, the Shop, the Phone Index and the Christmas Event:
// thick dark outlines, bright fills and a white shine, lit by the HUD's #fx3d filter so each reads as
// a 3D piece.

const O = '#16131f';
const S = { stroke: O, strokeWidth: 4, strokeLinejoin: 'round', strokeLinecap: 'round' };

export function CloverCoin({ stars = true }) {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      {stars && [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2, x = 50 + Math.cos(a) * 45, y = 50 + Math.sin(a) * 45;
        return <path key={i} d={`M${x} ${y - 6} L${x + 2} ${y - 2} L${x + 6} ${y} L${x + 2} ${y + 2} L${x} ${y + 6} L${x - 2} ${y + 2} L${x - 6} ${y} L${x - 2} ${y - 2} Z`} fill="#ffd23a" stroke={O} strokeWidth="2" />;
      })}
      <circle cx="50" cy="50" r="33" fill="#ffb21a" {...S} />
      <circle cx="50" cy="50" r="26" fill="#ffd84a" stroke="#e8901a" strokeWidth="3" />
      {[[50, 37], [63, 50], [50, 63], [37, 50]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="10" fill="#4ad83a" {...S} strokeWidth="3" />)}
      <circle cx="50" cy="50" r="5" fill="#2a9a2a" />
      <path d="M50 55 Q52 66 58 70" fill="none" stroke="#2a8a2a" strokeWidth="4" strokeLinecap="round" />
      <path d="M30 34 Q36 26 46 24" fill="none" stroke="#fff8c8" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function TreeIcon() {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      <rect x="44" y="76" width="12" height="14" fill="#8a4a1a" {...S} />
      <path d="M50 10 L78 46 L64 46 L84 76 L16 76 L36 46 L22 46 Z" fill="#2ab84a" {...S} />
      <path d="M50 16 L36 36" stroke="#8af08a" strokeWidth="4" strokeLinecap="round" />
      {[[42, 40, '#ff3a3a'], [58, 52, '#3ab0ff'], [36, 64, '#ffd23a'], [62, 68, '#ff5ad8'], [50, 30, '#ffd23a']].map(([x, y, c], i) => <circle key={i} cx={x} cy={y} r="5" fill={c} stroke={O} strokeWidth="2.5" />)}
      <path d="M50 2 L53 9 L60 9 L54 13 L57 20 L50 15 L43 20 L46 13 L40 9 L47 9 Z" fill="#ffd23a" stroke={O} strokeWidth="2.5" />
      <rect x="66" y="72" width="18" height="16" fill="#ff3a5a" {...S} strokeWidth="3" /><path d="M75 72 V88 M66 80 H84" stroke="#ffd23a" strokeWidth="3" />
      <rect x="14" y="76" width="16" height="13" fill="#3a8aff" {...S} strokeWidth="3" /><path d="M22 76 V89" stroke="#ffd23a" strokeWidth="3" />
    </svg>
  );
}

export function EggIcon({ color = '#fbf4e6', spots = '#d8c8a8' }) {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      <path d="M50 8 C72 8 84 42 84 60 C84 80 68 92 50 92 C32 92 16 80 16 60 C16 42 28 8 50 8 Z" fill={color} {...S} />
      <circle cx="40" cy="58" r="6" fill={spots} /><circle cx="62" cy="44" r="5" fill={spots} /><circle cx="58" cy="72" r="7" fill={spots} />
      <path d="M32 30 Q38 18 48 16" fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function PhoneIcon({ body = '#1c2a6a', screen = ['#4ae8ff', '#5a6aff'] }) {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      <defs><linearGradient id="ph-scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={screen[0]} /><stop offset="1" stopColor={screen[1]} /></linearGradient></defs>
      <rect x="24" y="6" width="52" height="88" rx="10" fill={body} {...S} />
      <rect x="29" y="14" width="42" height="72" rx="5" fill="url(#ph-scr)" stroke={O} strokeWidth="2" />
      <rect x="42" y="9" width="16" height="3" rx="1.5" fill="#0a0c14" />
      {[[33, 22, '#ff5a5a'], [45, 22, '#ffd23a'], [57, 22, '#5ff04a'], [33, 36, '#ff8ad8'], [45, 36, '#3ab0ff'], [57, 36, '#ffffff'], [33, 50, '#c45cff'], [45, 50, '#ff9a2a']].map(([x, y, c], i) =>
        <rect key={i} x={x} y={y} width="9" height="9" rx="2.5" fill={c} stroke={O} strokeWidth="1.5" />)}
      <path d="M31 66 Q44 74 69 64" stroke="rgba(255,255,255,0.5)" strokeWidth="3" fill="none" />
    </svg>
  );
}

export function CookieIcon() {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      <circle cx="50" cy="50" r="42" fill="#ffd23a" {...S} />
      <circle cx="50" cy="50" r="35" fill="#f0a830" stroke="#c87818" strokeWidth="3" />
      {/* a gingerbread man */}
      <circle cx="50" cy="32" r="9" fill="#b0642a" stroke={O} strokeWidth="3" />
      <path d="M38 44 H62 L68 52 L62 54 L58 50 L60 72 L54 72 L50 62 L46 72 L40 72 L42 50 L38 54 L32 52 Z" fill="#b0642a" stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="47" cy="31" r="1.6" fill="#fff" /><circle cx="53" cy="31" r="1.6" fill="#fff" />
      <path d="M46 36 Q50 39 54 36" stroke="#fff" strokeWidth="1.6" fill="none" />
      <circle cx="50" cy="50" r="2" fill="#ff3a3a" /><circle cx="50" cy="57" r="2" fill="#3ad8ff" />
    </svg>
  );
}

export function SantaIcon() {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      <path d="M22 42 Q30 8 64 12 Q84 16 88 40 L78 40 Q74 26 62 26 Z" fill="#e8283a" {...S} />
      <circle cx="86" cy="44" r="7" fill="#ffffff" {...S} strokeWidth="3" />
      <rect x="18" y="38" width="62" height="12" rx="6" fill="#ffffff" {...S} strokeWidth="3" />
      <circle cx="49" cy="62" r="18" fill="#ffd2b0" {...S} strokeWidth="3" />
      <path d="M26 62 Q30 92 49 94 Q68 92 72 62 Q62 74 49 70 Q36 74 26 62 Z" fill="#ffffff" {...S} strokeWidth="3" />
      <circle cx="42" cy="58" r="2.6" fill={O} /><circle cx="56" cy="58" r="2.6" fill={O} />
      <circle cx="49" cy="66" r="4" fill="#ff7a8a" stroke={O} strokeWidth="2" />
    </svg>
  );
}

export function ClockIcon() {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      <circle cx="26" cy="16" r="9" fill="#ffd23a" {...S} /><circle cx="74" cy="16" r="9" fill="#ffd23a" {...S} />
      <circle cx="50" cy="50" r="36" fill="#ff5ad8" {...S} />
      <circle cx="50" cy="50" r="28" fill="#ffffff" stroke={O} strokeWidth="3" />
      <path d="M50 30 V50 L64 58" stroke={O} strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M40 84 L58 70 L58 98 Z M58 84 L76 70 L76 98 Z" fill="#3ad8ff" {...S} strokeWidth="3" />
    </svg>
  );
}

export function X2Coin() {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      <rect x="36" y="38" width="58" height="34" rx="4" fill="#3fb83a" {...S} transform="rotate(-12 64 55)" />
      <rect x="40" y="48" width="58" height="34" rx="4" fill="#5ad84a" {...S} transform="rotate(-6 68 65)" />
      <circle cx="36" cy="54" r="28" fill="#ffb21a" {...S} />
      <circle cx="36" cy="54" r="21" fill="#ffd84a" stroke="#e8901a" strokeWidth="3" />
      <text x="36" y="63" textAnchor="middle" fontSize="24" fontFamily="'Fredoka One', sans-serif" fill="#ffffff" stroke={O} strokeWidth="3" paintOrder="stroke">x2</text>
    </svg>
  );
}

export function EggCrate() {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      <path d="M30 18 C44 18 48 40 48 48 C48 58 40 64 32 64 C24 64 16 58 16 48 C16 40 20 18 30 18 Z" fill="#fbf4e6" {...S} />
      <path d="M64 12 C78 12 84 36 84 44 C84 56 76 62 66 62 C56 62 48 56 48 44 C48 36 52 12 64 12 Z" fill="#fbf4e6" {...S} />
      <circle cx="28" cy="40" r="3" fill="#a87a4a" /><circle cx="36" cy="52" r="3" fill="#a87a4a" /><circle cx="66" cy="30" r="3" fill="#a87a4a" /><circle cx="60" cy="46" r="3" fill="#a87a4a" />
      <path d="M8 52 L92 52 L84 90 L16 90 Z" fill="#ffb21a" {...S} />
      <path d="M12 62 H88 M14 76 H86" stroke="#c87818" strokeWidth="3" />
      {[24, 40, 56, 72].map((x) => <circle key={x} cx={x} cy="83" r="2.5" fill="#fff0a8" />)}
    </svg>
  );
}

export function AutoHand() {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      <ellipse cx="44" cy="80" rx="38" ry="14" fill="#3a6aff" {...S} />
      <ellipse cx="44" cy="76" rx="26" ry="8" fill="#5a8aff" stroke={O} strokeWidth="3" />
      <path d="M46 72 L60 34 L72 18 Q80 12 86 18 Q90 24 84 30 L74 44 L70 52 Z" fill="#ffd23a" {...S} />
      <path d="M58 40 L52 30 Q48 24 54 22 Q60 20 62 28" fill="#ffd23a" {...S} />
      <circle cx="80" cy="22" r="3" fill="#e8901a" />
      <path d="M66 30 Q72 22 78 20" stroke="#fff4b0" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function MoneyBag() {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      {[[34, 14, -18], [50, 10, 0], [66, 14, 18]].map(([x, y, r], i) => <rect key={i} x={x - 8} y={y} width="16" height="26" rx="2" fill="#5ad84a" {...S} strokeWidth="3" transform={`rotate(${r} ${x} ${y + 13})`} />)}
      <path d="M36 34 Q50 42 64 34 L60 44 Q86 56 84 76 Q82 94 50 94 Q18 94 16 76 Q14 56 40 44 Z" fill="#ffc23a" {...S} />
      <path d="M36 40 H64" stroke={O} strokeWidth="4" />
      <text x="50" y="82" textAnchor="middle" fontSize="30" fontFamily="'Fredoka One', sans-serif" fill="#e8901a" stroke={O} strokeWidth="2">$</text>
    </svg>
  );
}

export function SafeIcon() {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      <rect x="10" y="14" width="80" height="76" rx="6" fill="#7a9ab8" {...S} />
      <rect x="18" y="22" width="58" height="60" rx="3" fill="#2a3a4a" stroke={O} strokeWidth="3" />
      {[[28, 70], [40, 64], [52, 70], [64, 66], [34, 56], [48, 52], [60, 56], [42, 40], [56, 42]].map(([x, y], i) => <rect key={i} x={x - 7} y={y - 5} width="14" height="10" rx="2" fill={i % 3 ? '#5ad84a' : '#ffd23a'} stroke={O} strokeWidth="2" />)}
      <circle cx="82" cy="50" r="7" fill="#c8d8e8" {...S} strokeWidth="3" />
    </svg>
  );
}

export function BigGift({ box = '#a83ae8', ribbon = '#ffd23a' }) {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      <rect x="14" y="44" width="72" height="48" rx="4" fill={box} {...S} />
      <rect x="10" y="32" width="80" height="16" rx="4" fill={box} {...S} />
      <rect x="44" y="32" width="12" height="60" fill={ribbon} stroke={O} strokeWidth="3" />
      <path d="M50 32 Q30 6 22 18 Q16 30 50 32 Q84 30 78 18 Q70 6 50 32 Z" fill={ribbon} {...S} />
      <path d="M20 52 V84" stroke="rgba(255,255,255,0.4)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export function QMark({ color = '#ffffff' }) {
  return (
    <svg viewBox="0 0 60 80" className="fx3d">
      <path d="M12 26 Q12 6 30 6 Q50 6 50 24 Q50 36 38 42 Q32 46 32 54 L22 54 Q22 40 32 34 Q40 30 40 24 Q40 16 30 16 Q22 16 22 26 Z" fill={color} stroke={O} strokeWidth="4" strokeLinejoin="round" />
      <circle cx="27" cy="68" r="7" fill={color} stroke={O} strokeWidth="4" />
    </svg>
  );
}

export function BoltTread() {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      <path d="M8 70 L70 70 L92 52 L30 52 Z" fill="#3a8aff" {...S} />
      <path d="M8 70 L8 80 L70 80 L70 70 Z M70 80 L92 62 L92 52" fill="#1a4ab8" {...S} />
      <path d="M60 6 L36 46 L52 46 L42 80 L74 34 L56 34 L68 6 Z" fill="#ffd23a" {...S} />
    </svg>
  );
}

export function SnowFlake() {
  return (
    <svg viewBox="0 0 40 40"><g stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.9">
      <path d="M20 4 V36 M6 12 L34 28 M6 28 L34 12" /><path d="M16 8 L20 12 L24 8 M16 32 L20 28 L24 32" fill="none" />
    </g></svg>
  );
}

export function LockIcon() {
  return (
    <svg viewBox="0 0 100 100" className="fx3d">
      <path d="M30 46 V32 Q30 12 50 12 Q70 12 70 32 V46" fill="none" stroke={O} strokeWidth="14" />
      <path d="M30 46 V32 Q30 12 50 12 Q70 12 70 32 V46" fill="none" stroke="#c8ccd8" strokeWidth="7" />
      <rect x="20" y="44" width="60" height="46" rx="8" fill="#ffd23a" {...S} />
      <circle cx="50" cy="64" r="6" fill={O} /><rect x="47" y="64" width="6" height="14" rx="2" fill={O} />
    </svg>
  );
}

// the arrow between x1 and x2
export function YellowArrow() {
  return (
    <svg viewBox="0 0 60 40" className="fx3d"><path d="M4 14 H32 V4 L56 20 L32 36 V26 H4 Z" fill="#ffd23a" {...S} /></svg>
  );
}
