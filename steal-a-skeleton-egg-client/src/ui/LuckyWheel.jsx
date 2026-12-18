// The Lucky Wheel's window (walk up to the wheel in the plaza and it opens). The wheel turns onto
// the slice BoxHunt.spinWheel picked and the prize shows as it lands. A free spin every 15 minutes,
// or pay to spin again sooner. Fits every screen: the wheel beside its prizes on wide screens, above
// them on upright phones, and a smaller wheel on short (sideways phone) screens.

import { useEffect, useRef, useState } from 'react';
import { formatMoney } from '../shared/gameData.js';
import { LUCKY_WHEEL } from '../game/systems/shopData.js';
import { Popup } from './Shop.jsx';
import './luckywheel.css';

const SLICES = LUCKY_WHEEL.slices;
const N = SLICES.length, SEG = 360 / N;
const ICON = { cash: '💵', money2: '💰', speed: '⚡', cash2: '💸', egg: '🥚', luck: '🍀', speed2: '🚀', jackpot: '💎' };
const short = (n) => formatMoney(n).slice(1);

// a point on the wheel (200 x 200 drawing, middle at 100,100), deg clockwise from the top
const at = (r, deg) => { const a = ((deg - 90) * Math.PI) / 180; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; };
function slicePath(i) {
  const [x0, y0] = at(90, i * SEG), [x1, y1] = at(90, (i + 1) * SEG);
  return `M100 100 L${x0.toFixed(2)} ${y0.toFixed(2)} A90 90 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
}

function WheelArt({ angle, ms, rolling }) {
  return (
    <div className={`lw-wheel ${rolling ? 'rolling' : ''}`}>
      <i className="lw-pointer" />
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <radialGradient id="lw-shine" cx="50%" cy="40%" r="60%">
            <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="100" cy="100" r="99" fill="#b8860b" />
        <circle cx="100" cy="100" r="96" fill="#ffd23a" />
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: '100px 100px', transition: ms ? `transform ${ms}ms cubic-bezier(0.12, 0.6, 0.12, 1)` : 'none' }}>
          {SLICES.map((s, i) => (
            <g key={s.id}>
              <path d={slicePath(i)} fill={s.color} stroke="#fff" strokeWidth="1.6" />
              <g transform={`rotate(${(i + 0.5) * SEG} 100 100)`}>
                <text x="100" y="30" className="lw-ico" textAnchor="middle">{ICON[s.id]}</text>
                <text x="100" y="52" className="lw-lab" textAnchor="middle" style={{ fontSize: s.label.length > 3 ? 9 : s.label.length > 2 ? 10.5 : 14 }}>{s.label}</text>
              </g>
            </g>
          ))}
          <circle cx="100" cy="100" r="90" fill="url(#lw-shine)" />
        </g>
        {Array.from({ length: 24 }, (_, k) => { const [x, y] = at(93, k * 15); return <circle key={k} cx={x} cy={y} r="2.6" className={`lw-bulb ${k % 2 ? 'b' : 'a'}`} />; })}
        <circle cx="100" cy="100" r="17" fill="#ffe14a" stroke="#b8860b" strokeWidth="4" />
        <text x="100" y="105" className="lw-hub" textAnchor="middle">★</text>
      </svg>
    </div>
  );
}

export function LuckyWheel({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const spin = ui.wheelSpin;
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);

  // turn the wheel onto the picked slice: a few whole turns, landing a little off its middle
  const turned = useRef(0), seen = useRef(0);
  const [view, setView] = useState({ angle: 0, ms: 0 });
  useEffect(() => {
    if (!spin || spin.at === seen.current) return;
    seen.current = spin.at;
    const land = 360 - (spin.i + 0.5) * SEG + (Math.random() - 0.5) * SEG * 0.6;
    const left = spin.at + LUCKY_WHEEL.spinMs - Date.now();
    if (left < 300) { turned.current = land; setView({ angle: land, ms: 0 }); return; } // (opened after it landed)
    const target = Math.ceil(turned.current / 360) * 360 + 360 * 6 + land;
    turned.current = target;
    setView({ angle: target, ms: left });
  }, [spin?.at]); // eslint-disable-line react-hooks/exhaustive-deps

  const rolling = !!spin && !spin.landed && now - spin.at < LUCKY_WHEEL.spinMs + 800;
  const showWin = !!spin?.landed && now - spin.at < LUCKY_WHEEL.spinMs + 7000;
  const wait = Math.max(0, (econ.wheelAt || 0) + LUCKY_WHEEL.every - now);
  const free = wait === 0;
  const price = econ.wheelPrice || LUCKY_WHEEL.price(0);
  const cash = ui.stats?.cash || 0;
  const mm = Math.floor(wait / 60000), ss = Math.floor((wait % 60000) / 1000);
  const won = spin && SLICES[spin.i];

  return (
    <Popup title="Lucky Wheel!" icon={null} theme="rainbow" className="lucky" onClose={onClose}>
      <div className="gp-body lw-body">
        <div className="lw-stage">
          <WheelArt angle={view.angle} ms={view.ms} rolling={rolling} />
          {showWin && won && (
            <div className={`lw-win ${won.id}`} key={spin.at}>
              <span>{ICON[won.id]}</span>
              <b>{won.id === 'jackpot' ? 'JACKPOT!' : 'YOU WON!'}</b>
              <small>{spin.name}{spin.text !== spin.name ? ` ${spin.text}` : ''}</small>
            </div>
          )}
        </div>
        <div className="lw-side">
          <b className="lw-free">{free ? '🎁 FREE SPIN READY!' : `Next free spin in ${mm}:${String(ss).padStart(2, '0')}`}</b>
          <button
            type="button"
            className={`lw-spin ${free ? 'free' : ''} ${!free && cash < price ? 'poor' : ''}`}
            disabled={rolling}
            onClick={() => act('spinWheel')}
          >
            {rolling ? 'Spinning…' : free ? 'SPIN FOR FREE!' : `SPIN $${short(price)}`}
          </button>
          <ul className="lw-prizes">
            {SLICES.map((s, i) => (
              <li key={s.id} className={won && showWin && spin.i === i ? 'hot' : ''} style={{ '--c': s.color }}>
                <i>{ICON[s.id]}</i><span>{s.name}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Popup>
  );
}
