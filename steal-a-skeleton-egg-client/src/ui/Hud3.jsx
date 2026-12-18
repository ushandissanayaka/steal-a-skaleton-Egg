// The screen's buttons and their windows, built new in a chunky 3D style: every button is a bevelled
// block with a dark extruded edge under it, every icon an SVG lit by the #fx3d filter (or a real 3D
// render through Look3D), every window a dark navy panel with a thick outline that swings in.
//
//   left:          Slow Mode switch, Shop, Index, Trade
//   bottom left:   cookies (opens the Event), Speed, cash
//   right:         Eggs (growing eggs), Phones (what is in your base), Troll (the Troll Shop) and the
//                  EXCLUSIVE free Glitch Egg (30 minutes of play)
//   bottom right:  the moon (or sun) and how long until night (or day)
//
// Everything is paid for with the game's own dollars ($), or Speed for the Money packs.

import { useEffect, useRef, useState } from 'react';
import { ZONES, formatMoney } from '../shared/gameData.js';
import { ZONE_BOX_STYLE } from '../game/entities/BlockStage.js';
import { ZONE_PHONES, ZONE_PHONE_BY_KEY, TIER_BG, GUARDIAN_EGG, PROMAX_EGG, RANDOM_PHONE, PACKS } from '../game/entities/PhoneCatalog.js';
import {
  PASSES, GEAR_BY_ID, LIMITED, SPEED_DOUBLE, STRENGTH_PACKS, MONEY_PACKS, POTIONS, LUCK_BOOST, dexReward, dexZoneReward,
} from '../game/systems/shopData.js';
import { Look3D, ShoeArt, CashArt } from './shopArt.jsx';
import { CashStackIcon, SpeedShoeIcon, GiftIcon } from './art.jsx';
import { CookieIcon, CloverCoin, MoneyBag, SafeIcon } from './art2.jsx';
import { uiStore } from './store.js';
import './hud3.css';
import { ACHIEVEMENT_BY_KEY } from '../shared/achievements.js';

const short = (n) => formatMoney(Math.max(0, n || 0)).slice(1);
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const open = (patch) => uiStore.set(patch);
const FREE_EGG_SECS = 30 * 60;

// ================================================================== icons (SVG, lit by #fx3d)

const INK = '#16131f';

function CartIcon() {
  return (
    <svg viewBox="0 0 48 40" className="h3-ico">
      <path d="M3 6 H10 L15 27 H38 L43 11 H12" fill="none" stroke={INK} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M3 6 H10 L15 27 H38 L43 11 H12" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M14 14 H40 L37 24 H16 Z" fill="#fff" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="18" cy="34" r="3.6" fill="#fff" stroke={INK} strokeWidth="2.4" />
      <circle cx="35" cy="34" r="3.6" fill="#fff" stroke={INK} strokeWidth="2.4" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg viewBox="0 0 40 42" className="h3-ico">
      <path d="M8 4 H32 Q35 4 35 7 V34 H11 Q8 34 8 37 Z" fill="#fff" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M8 37 Q8 40 11 40 H35 V34" fill="#d8e8f4" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M8 4 V37" stroke={INK} strokeWidth="2.8" />
      <path d="M15 12 H29 M15 18 H26" stroke="#3aa0e8" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// a gold trophy cup (the Achievements button)
function TrophyIcon() {
  return (
    <svg viewBox="0 0 44 40" className="h3-ico">
      <path d="M12 4 H32 V14 C32 22 27 26 22 26 C17 26 12 22 12 14 Z" fill="#ffd23a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M12 8 H5 C5 16 9 18 13 18 M32 8 H39 C39 16 35 18 31 18" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M19 26 H25 V31 H19 Z M13 31 H31 V37 H13 Z" fill="#f0a21a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M17 7 V15" stroke="#fff6c0" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function SwapIcon() {
  const arrow = (d, key) => (
    <g key={key}>
      <path d={d} fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
  return (
    <svg viewBox="0 0 44 40" className="h3-ico">
      {arrow('M6 13 H36 M28 5 L37 13 L28 21', 'a')}
      {arrow('M38 28 H8 M16 20 L7 28 L16 36', 'b')}
    </svg>
  );
}

// an egg in the middle of a glossy button
function EggIcon3({ color = '#fbf6ea', shade = '#d8ccb4' }) {
  return (
    <svg viewBox="0 0 40 48" className="h3-ico">
      <defs>
        <radialGradient id="h3egg" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stopColor="#ffffff" /><stop offset="0.45" stopColor={color} /><stop offset="1" stopColor={shade} /></radialGradient>
      </defs>
      <path d="M20 3 C31 3 37 20 37 30 C37 40 29 46 20 46 C11 46 3 40 3 30 C3 20 9 3 20 3 Z" fill="url(#h3egg)" stroke={INK} strokeWidth="2.6" />
      <ellipse cx="13" cy="17" rx="3.4" ry="5.6" fill="#fff" opacity="0.85" transform="rotate(18 13 17)" />
    </svg>
  );
}

// a phone with a green screen and a little face on it
function PhoneGuy() {
  return (
    <svg viewBox="0 0 40 48" className="h3-ico">
      <rect x="7" y="2" width="26" height="44" rx="5" fill="#2a2d38" stroke={INK} strokeWidth="2.6" />
      <rect x="10" y="7" width="20" height="31" rx="2" fill="#3cf06a" />
      <rect x="10" y="7" width="20" height="10" rx="2" fill="#8cff9a" opacity="0.5" />
      <rect x="14" y="15" width="4" height="5" fill={INK} /><rect x="22" y="15" width="4" height="5" fill={INK} />
      <path d="M14 26 H26 V29 H14 Z" fill={INK} />
      <circle cx="20" cy="42" r="2" fill="#5a5e6a" />
    </svg>
  );
}

// the Troll button: a grinning purple imp with little horns (our own character)
function ImpFace() {
  return (
    <svg viewBox="0 0 48 46" className="h3-ico">
      <path d="M9 12 L5 1 L17 8 Z M39 12 L43 1 L31 8 Z" fill="#ffd23a" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <ellipse cx="24" cy="25" rx="20" ry="18" fill="#b05aff" stroke={INK} strokeWidth="2.8" />
      <ellipse cx="17" cy="15" rx="7" ry="4" fill="#d8a8ff" opacity="0.7" />
      <path d="M11 19 L20 22 M37 19 L28 22" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="16" cy="25" rx="3" ry="3.4" fill="#fff" stroke={INK} strokeWidth="1.6" /><circle cx="17" cy="25.6" r="1.5" fill={INK} />
      <ellipse cx="32" cy="25" rx="3" ry="3.4" fill="#fff" stroke={INK} strokeWidth="1.6" /><circle cx="31" cy="25.6" r="1.5" fill={INK} />
      <path d="M9 30 Q24 46 39 30 Q24 36 9 30 Z" fill="#fff" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M15 32.6 V36.4 M20 34 V39 M24 34.4 V40 M28 34 V39 M33 32.6 V36.4" stroke={INK} strokeWidth="1.4" />
    </svg>
  );
}

// the free egg: a pixel egg in pink and cyan, broken by glitch bars, a warning sign on its front
export function GlitchEgg({ big = false }) {
  const px = [];
  for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) {
    const u = (x - 4.5) / 5, v = (y - 6.6) / 6.2;
    if (u * u * (v < 0 ? 1.55 : 1) + v * v > 1) continue;
    const c = (x * 7 + y * 13) % 5 === 0 ? '#2af0ff' : (x + y) % 2 ? '#ff3ad8' : '#c81ea8';
    px.push(<rect key={`${x}_${y}`} x={x * 4} y={y * 4} width="4.2" height="4.2" fill={(x * 3 + y * 5) % 11 === 0 ? '#1a0a24' : c} />);
  }
  return (
    <svg viewBox="-4 -4 48 56" className={`h3-ico glitch-egg ${big ? 'big' : ''}`}>
      <g className="ge-body">{px}</g>
      <rect className="ge-bar a" x="-3" y="14" width="22" height="3.4" fill="#2af0ff" />
      <rect className="ge-bar b" x="22" y="30" width="20" height="3" fill="#ffffff" />
      <path d="M20 17 L28 31 H12 Z" fill="#ffd23a" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M20 21.5 V26.5" stroke={INK} strokeWidth="2.2" strokeLinecap="round" /><circle cx="20" cy="29" r="1.1" fill={INK} />
    </svg>
  );
}

function MoonIcon({ sun }) {
  if (sun) {
    return (
      <svg viewBox="0 0 40 40" className="h3-ico">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <rect key={a} x="18" y="1" width="4" height="8" rx="2" fill="#ffb21a" transform={`rotate(${a} 20 20)`} />)}
        <circle cx="20" cy="20" r="10" fill="#ffd23a" stroke={INK} strokeWidth="2.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 44 34" className="h3-ico">
      <path d="M3 26 Q22 4 41 26 Q32 18 22 18 Q12 18 3 26 Z" fill="#e8eef8" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="30" cy="13" r="2" fill="#fff" /><circle cx="9" cy="10" r="1.4" fill="#fff" />
    </svg>
  );
}

// a round coin badge (the passes): a rim, a face, big text on it, sparkles round it
function Coin({ text, sub, face = '#3ad86a', rim = '#ffd23a', dark = '#1a8a3a', small }) {
  const id = `c${text}${face}`.replace(/[^a-z0-9]/gi, '');
  return (
    <svg viewBox="0 0 80 80" className={`h3-coin ${small ? 'small' : ''}`}>
      <defs>
        <radialGradient id={id} cx="0.35" cy="0.3" r="0.85"><stop offset="0" stopColor="#ffffff" stopOpacity="0.9" /><stop offset="0.25" stopColor={face} /><stop offset="1" stopColor={dark} /></radialGradient>
      </defs>
      <circle cx="40" cy="40" r="36" fill={rim} stroke={INK} strokeWidth="3" />
      <circle cx="40" cy="40" r="29" fill={`url(#${id})`} stroke={INK} strokeWidth="2" />
      {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx="40" cy="7.5" r="2.4" fill="#fff8c8" transform={`rotate(${a} 40 40)`} />)}
      <text x="40" y={sub ? 42 : 50} textAnchor="middle" className="h3-coin-t" fontSize={text.length > 2 ? 22 : 28}>{text}</text>
      {sub && <text x="40" y="58" textAnchor="middle" className="h3-coin-t" fontSize="11">{sub}</text>}
    </svg>
  );
}

function Crown() {
  return (
    <svg viewBox="0 0 60 30" className="h3-crown">
      <path d="M4 26 L8 6 L20 18 L30 3 L40 18 L52 6 L56 26 Z" fill="#ffd23a" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="30" cy="16" r="3.4" fill="#ff3a5a" stroke={INK} strokeWidth="1.4" /><circle cx="17" cy="21" r="2.4" fill="#3ab0ff" /><circle cx="43" cy="21" r="2.4" fill="#3ad86a" />
    </svg>
  );
}

// ================================================================== the screen

function SlowMode({ on, onToggle }) {
  return (
    <button type="button" className={`h3-slow ${on ? 'on' : ''}`} onClick={() => onToggle(!on)} aria-pressed={on}>
      <small>Slow Mode</small>
      <span className="h3-switch"><i /></span>
    </button>
  );
}

function SideBtn({ kind, icon, label, badge, onClick, active }) {
  return (
    <button type="button" className={`h3-btn ${kind} ${active ? 'on' : ''}`} onClick={onClick}>
      <i>{icon}</i><b>{label}</b>{badge ? <em className="h3-badge">{badge}</em> : null}
    </button>
  );
}

function RoundBtn({ kind, icon, label, badge, onClick, active }) {
  return (
    <button type="button" className={`h3-round ${kind} ${active ? 'on' : ''}`} onClick={onClick}>
      <span className="h3-round-face"><i>{icon}</i></span><b>{label}</b>{badge ? <em className="h3-badge">{badge}</em> : null}
    </button>
  );
}

const fmt = (n) => {
  if (n >= 1e12) return `${+(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9) return `${+(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${+(n / 1e3).toFixed(1)}K`;
  return `${Math.floor(n || 0)}`;
};

export function HudLeft({ ui, onSlowMode }) {
  const tog = (p) => open({ popup: ui.popup === p ? null : p });
  return (
    <div className="h3-left">
      <SlowMode on={!!ui.slowMode} onToggle={onSlowMode} />
      <SideBtn kind="shop" icon={<CartIcon />} label="Shop" onClick={() => tog('shop')} active={ui.popup === 'shop'} />
      <SideBtn kind="index" icon={<BookIcon />} label="Index" badge={ui.econ?.dexUnclaimed} onClick={() => tog('index')} active={ui.popup === 'index'} />
      <SideBtn kind="trade" icon={<SwapIcon />} label="Trade" onClick={() => tog('trade')} active={ui.popup === 'trade'} />
      <SideBtn kind="awards" icon={<TrophyIcon />} label="Awards" onClick={() => tog('achievements')} active={ui.popup === 'achievements'} />
    </div>
  );
}

export function HudStats({ ui }) {
  const stats = ui.stats || {};
  return (
    <div className="h3-stats">
      {ui.boosts?.banned > 0 && <div className="h3-status bad">NO STEALING {ui.boosts.banned}s</div>}
      {ui.boosts?.iced > 0 && <div className="h3-status ice">FROZEN {ui.boosts.iced}s</div>}
      <button type="button" className="h3-stat cookies" onClick={() => open({ popup: ui.popup === 'event' ? null : 'event' })} title="Christmas Event">
        <CookieIcon /><b>{fmt(ui.event?.cookies || 0)}</b>{ui.event?.ready > 0 && <em className="h3-badge">{ui.event.ready}</em>}
      </button>
      <div className="h3-stat speed"><SpeedShoeIcon /><b>Speed: {fmt(stats.strength || 0)}</b>
        {ui.strengthPop && <span className="h3-gain speed" key={ui.strengthPop.at}>+{fmt(ui.strengthPop.amount)}</span>}</div>
      <div className="h3-stat cash"><b>${fmt(stats.cash || 0)}</b><CashStackIcon />
        {stats.income > 0 && <small>+${fmt(stats.income)}/s</small>}
        {ui.cashPop && <span className="h3-gain cash" key={ui.cashPop.at}>+${fmt(ui.cashPop.amount)}</span>}</div>
    </div>
  );
}

export function HudRight({ ui }) {
  const panel = (p) => open({ panel: ui.panel === p ? null : p });
  const ready = (ui.eggsGrowing || []).filter((g) => g.left <= 0 && !g.opening).length;
  const left = ui.freeEggLeft ?? ui.econ?.freeEggLeft ?? FREE_EGG_SECS;
  return (
    <div className="h3-right">
      <RoundBtn kind="eggs" icon={<EggIcon3 />} label="Eggs" badge={ready || null} active={ui.panel === 'eggs'} onClick={() => panel('eggs')} />
      <RoundBtn kind="phones" icon={<PhoneGuy />} label="Hackers" active={ui.panel === 'phones'} onClick={() => panel('phones')} />
      <RoundBtn kind="troll" icon={<ImpFace />} label="Troll" active={ui.popup === 'troll'} onClick={() => open({ popup: ui.popup === 'troll' ? null : 'troll' })} />
      <button type="button" className={`h3-free ${left <= 0 ? 'ready' : ''}`} onClick={() => open({ popup: 'freeegg' })}>
        <small className="h3-free-top">EXCLUSIVE</small>
        <GlitchEgg />
        <b className="h3-free-bot">FREE</b>
        <small className="h3-free-time">{left <= 0 ? 'READY!' : mmss(left)}</small>
      </button>
    </div>
  );
}

export function NightTimer({ t }) {
  if (!t) return null;
  const m = Math.floor(t.secs / 60), s = t.secs % 60;
  return (
    <div className={`h3-night ${t.toNight ? 'tonight' : 'today'}`} title={t.toNight ? 'Night comes' : 'Day comes'}>
      <MoonIcon sun={!t.toNight} /><b>in {m}m {s}s</b>
    </div>
  );
}

// ================================================================== the window every popup shares

function Pop({ title, onClose, act, gift, className = '', children, below }) {
  return (
    <div className="h3-pop-wrap" onPointerDown={(e) => e.stopPropagation()}>
      <div className={`h3-pop ${className}`}>
        <header className="h3-pop-head">
          <h1>{title}</h1>
          {gift && <button type="button" className="h3-gift" onClick={() => act('gift')}><GiftIcon /><b>GIFT</b></button>}
        </header>
        <button type="button" className="h3-x" onClick={onClose} aria-label="Close">X</button>
        {children}
      </div>
      {below}
    </div>
  );
}

// the green price button ($ or Speed), a rainbow one for the best deals
function Price({ price, speed, can = true, owned, label, rainbow, onBuy, className = '' }) {
  if (owned) return <button type="button" className={`h3-price owned ${className}`} disabled><b>{label || 'OWNED'}</b></button>;
  return (
    <button type="button" className={`h3-price ${can ? '' : 'poor'} ${rainbow ? 'rainbow' : ''} ${className}`} onClick={onBuy}>
      {speed ? <SpeedShoeIcon /> : <CashStackIcon />}<b>{label || (speed ? short(speed) : `$${short(price)}`)}</b>
    </button>
  );
}

const Sec = ({ children, tone, r }) => <h2 ref={r} className={`h3-sec ${tone}`}><span>{children}</span></h2>;

// ================================================================== SHOP

function LimitedBanner({ it, econ, cash, act }) {
  const left = econ.limitedLeft?.[it.id] ?? it.stock;
  return (
    <section className={`h3-limited ${it.theme}`}>
      <i className="h3-rays" />
      <small className="h3-tag">LIMITED HACKER!</small>
      <div className="h3-limited-art"><Look3D look={{ limited: it }} className="big" /></div>
      <div className="h3-limited-mid">
        <h3>{it.name.toUpperCase()}</h3>
        <b className="h3-earn">EARNS <em>${short(it.money)}/s</em> FOR YOU!</b>
        <span className="h3-stock"><i style={{ width: `${Math.max(3, (left / it.stock) * 100)}%` }} /><b>{left.toLocaleString()}/{it.stock.toLocaleString()} LEFT!</b></span>
        <Price price={it.price} can={cash >= it.price && left > 0} rainbow label={left > 0 ? null : 'SOLD OUT'} onBuy={() => act('buy', 'limited', it.id)} />
      </div>
    </section>
  );
}

function RandomRow({ econ, cash, act }) {
  const pity = Math.max(1, RANDOM_PHONE.pity - (econ.spinPity || 0));
  const show = [RANDOM_PHONE.phones[2], RANDOM_PHONE.phones[9], RANDOM_PHONE.phones[14], RANDOM_PHONE.phones[19]];
  return (
    <section className="h3-random">
      <small className="h3-tag">RANDOM HACKER!</small>
      <i className="h3-tag right">1 OF {RANDOM_PHONE.phones.length}</i>
      <div className="h3-tiles">
        {show.map((p) => {
          const [a, b] = TIER_BG[p.rarity] || TIER_BG.Common;
          return (
            <div key={p.key} className="h3-tile" style={{ '--ta': a, '--tb': b }}>
              <Look3D look={{ phone: p.key }} />
              <b className="h3-tile-pct">{p.chance}%</b>
              <small className="h3-tile-name">{p.model}</small>
            </div>
          );
        })}
      </div>
      <div className="h3-random-foot">
        <small>Secret+ guaranteed in {pity} spin{pity > 1 ? 's' : ''}!</small>
        <Price price={RANDOM_PHONE.price} can={cash >= RANDOM_PHONE.price} label={`SPIN $${short(RANDOM_PHONE.price)}`} onBuy={() => act('spinPhone')} />
      </div>
    </section>
  );
}

function PackBanner({ p, econ, cash, act }) {
  const owned = !!econ.packs?.[p.id];
  return (
    <section className={`h3-pack ${p.theme}`}>
      <h3>{p.title} PACK!</h3>
      <div className="h3-pack-row">
        {p.phones.map((d, i) => (
          <div key={d.key} className="h3-pack-item">
            {i > 0 && <b className="h3-plus">+</b>}
            <Look3D look={{ phone: d.key }} />
            <small>{d.model}</small>
          </div>
        ))}
        <div className="h3-pack-item cash"><b className="h3-plus">+</b><CashArt kind="stack" /><small>${short(p.cash)}</small></div>
      </div>
      <Price price={p.price} can={cash >= p.price} owned={owned} onBuy={() => act('buyPack', p.id)} className="h3-pack-buy" />
    </section>
  );
}

function DarkPass({ coin, title, lines, price, owned, can, onBuy }) {
  return (
    <section className="h3-dark-pass">
      <div className="h3-dp-text"><h3>{title}</h3>{lines.map((l, i) => <b key={i} className={i === 0 ? 'h3-rainbow-text' : ''}>{l}</b>)}</div>
      <div className="h3-dp-coin">{coin}</div>
      <Price price={price} can={can} owned={owned} onBuy={onBuy} className="h3-dp-buy" />
    </section>
  );
}

function Tile2x({ tone, title, coin, line, price, owned, can, onBuy, label }) {
  return (
    <div className={`h3-2x ${tone}`}>
      <h3>{title}</h3>
      <div className="h3-2x-row">{coin}<b>{line}</b></div>
      <Price price={price} can={can} owned={owned} label={label} onBuy={onBuy} className="h3-2x-buy" />
    </div>
  );
}

function EggDeal({ egg, cash, act, econ }) {
  const pity = econ.eggPity?.[egg.id] || 0;
  return (
    <section className={`h3-egg ${egg.id}`}>
      <small className="h3-tag">{egg.title}</small>
      <div className="h3-egg-top">
        <div className="h3-egg-art"><Look3D look={{ style: egg.style, id: egg.id, color: egg.eggColor }} className="big" /></div>
        <div className="h3-tiles four">
          {egg.phones.slice(-4).map((p) => {
            const [a, b] = TIER_BG[p.rarity] || TIER_BG.Common;
            return <div key={p.key} className="h3-tile" style={{ '--ta': a, '--tb': b }}><Look3D look={{ phone: p.key }} /><b className="h3-tile-pct">{p.chance}%</b><small className="h3-tile-name">{p.model}</small></div>;
          })}
        </div>
      </div>
      <small className="h3-egg-pity">{egg.pity.text} ({pity}/{egg.pity.n})</small>
      <div className="h3-deals">
        {[...egg.deals].reverse().map((d) => (
          <div key={d.n} className="h3-deal"><small>BUY {d.n}!</small><Price price={d.price} can={cash >= d.price} rainbow={d.rainbow} onBuy={() => act('buyEgg', egg.id, d.n)} /></div>
        ))}
      </div>
    </section>
  );
}

const SHOP_TABS = [['featured', 'Featured'], ['passes', 'Passes'], ['boosts', 'Boosts'], ['eggs', 'Eggs'], ['money', 'Money'], ['speed', 'Speed'], ['codes', 'Codes']];

export function Shop3({ ui, act, onClose }) {
  const body = useRef(null);
  const refs = { featured: useRef(null), passes: useRef(null), boosts: useRef(null), eggs: useRef(null), money: useRef(null), speed: useRef(null), codes: useRef(null) };
  const [code, setCode] = useState('');
  const econ = ui.econ || {};
  const cash = ui.stats?.cash || 0, speed = ui.stats?.strength || 0;
  const pass = (id) => PASSES.find((p) => p.id === id);
  const jump = (k) => { const el = refs[k]?.current; if (el) body.current?.scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' }); };
  useEffect(() => { if (ui.shopSection && refs[ui.shopSection]) setTimeout(() => jump(ui.shopSection), 60); }, [ui.shopSection]); // eslint-disable-line react-hooks/exhaustive-deps
  const passProps = (id) => ({ price: pass(id).price, owned: econ.passes?.[id], can: cash >= pass(id).price, onBuy: () => act('buy', 'pass', id) });
  const lvl = econ.speedLevel || 0, dbl = SPEED_DOUBLE[lvl];
  const potion = (id) => POTIONS.find((p) => p.id === id);
  const left = (id) => econ.potions?.[id] || 0;
  return (
    <Pop title="SHOP" act={act} gift onClose={onClose} className="shop">
      <nav className="h3-tabs">{SHOP_TABS.map(([k, t]) => <button type="button" key={k} onClick={() => jump(k)}>{t}</button>)}</nav>
      <div className="h3-body" ref={body}>
        <div ref={refs.featured} />
        {LIMITED.map((it) => <LimitedBanner key={it.id} it={it} econ={econ} cash={cash} act={act} />)}
        <RandomRow econ={econ} cash={cash} act={act} />
        {PACKS.map((p) => <PackBanner key={p.id} p={p} econ={econ} cash={cash} act={act} />)}

        <Sec tone="gold" r={refs.passes}>PASSES</Sec>
        <DarkPass title="VIP" coin={<div className="h3-vip-coin"><Crown /><Coin text="VIP" face="#a85aff" dark="#4a1a8a" /></div>}
          lines={['1.5x cash and egg opening!', 'A VIP crown tag over your head', 'and a [VIP] tag in chat, forever!']} {...passProps('vip')} />
        <DarkPass title="AUTO TRAIN" coin={<Coin text="AT" face="#d8dce8" rim="#9aa0ab" dark="#6a7080" />}
          lines={['Speed comes in by itself!', 'You get Speed every second', 'without running.']} {...passProps('autotrain')} />
        <div className="h3-grid2">
          <Tile2x tone="yellow" title="x2 Money" coin={<Coin text="2x" sub="CASH" />} line="Everything your hackers earn, doubled." {...passProps('cash')} />
          <Tile2x tone="pink" title="x2 Egg Opening" coin={<Coin text="2x" sub="GROW" face="#ff5a9a" dark="#a81a5a" />} line="Eggs grow twice as fast." {...passProps('unbox')} />
          <Tile2x tone="purple" title={`${Math.pow(2, lvl + 1)}x Training`} coin={<Coin text="2x" sub="TRAIN" face="#ff8a2a" dark="#a8401a" />}
            line="Double the Speed from your treadmill!" price={dbl || 0} can={dbl != null && cash >= dbl} owned={dbl == null} label={dbl == null ? 'MAX' : null} onBuy={() => act('buy', 'double')} />
          <Tile2x tone="red" title="2x Carry" coin={<Coin text="2x" sub="CARRY" face="#3a9aff" dark="#1a4aa8" />} line="Carry two eggs at once!" {...passProps('carry')} />
        </div>
        <section className="h3-wide-gear">
          <div className="h3-wg-art"><Look3D look={{ gear: 'megatread' }} className="big" /></div>
          <div className="h3-dp-text"><h3>MEGA TREADMILL</h3><b className="h3-rainbow-text">4x the Speed</b><b>of your best treadmill, forever!</b></div>
          <Price price={GEAR_BY_ID.megatread.price} can={cash >= GEAR_BY_ID.megatread.price} owned={econ.gear?.includes('megatread')} onBuy={() => act('buyGear', 'megatread')} className="h3-dp-buy" />
        </section>

        <Sec tone="green" r={refs.boosts}>BOOSTS</Sec>
        <div className="h3-grid3">
          <div className="h3-boost luck"><CloverCoin /><b>x2 Luck</b><small>{econ.luckLeft > 0 ? mmss(econ.luckLeft) : `${LUCK_BOOST.minutes} min`}</small>
            <Price price={LUCK_BOOST.price} can={cash >= LUCK_BOOST.price} onBuy={() => act('buyLuck')} /></div>
          <div className="h3-boost cash"><CashArt kind="stacks" /><b>x2 Cash</b><small>{left('cash') > 0 ? mmss(left('cash')) : '15 min'}</small>
            <Price price={potion('cash').price} can={cash >= potion('cash').price} onBuy={() => act('buy', 'potion', 'cash')} /></div>
          <div className="h3-boost tread"><ShoeArt kind="two" /><b>x2 Speed</b><small>{left('strength') > 0 ? mmss(left('strength')) : '15 min'}</small>
            <Price price={potion('strength').price} can={cash >= potion('strength').price} onBuy={() => act('buy', 'potion', 'strength')} /></div>
        </div>

        <Sec tone="pink" r={refs.eggs}>EGGS</Sec>
        <EggDeal egg={GUARDIAN_EGG} econ={econ} cash={cash} act={act} />
        <EggDeal egg={PROMAX_EGG} econ={econ} cash={cash} act={act} />

        <Sec tone="lime" r={refs.money}>MONEY</Sec>
        <div className="h3-grid3">
          {MONEY_PACKS.map((p, i) => (
            <div key={p.id} className="h3-pack-card money">
              <div className="h3-pc-art">{i === 3 ? <MoneyBag /> : i === 4 ? <SafeIcon /> : <CashArt kind={p.art} />}</div>
              <b>${p.amount.toLocaleString()}</b>
              <Price speed={p.strength} can={speed >= p.strength} onBuy={() => act('buy', 'money', p.id)} />
            </div>
          ))}
        </div>

        <Sec tone="blue" r={refs.speed}>SPEED</Sec>
        <div className="h3-grid3">
          {STRENGTH_PACKS.map((p) => (
            <div key={p.id} className="h3-pack-card speed">
              <div className="h3-pc-art"><ShoeArt kind={p.art} /></div>
              <b>{short(p.amount)} Speed</b>
              <Price price={p.price} can={cash >= p.price} onBuy={() => act('buy', 'strength', p.id)} />
            </div>
          ))}
        </div>

        <Sec tone="purple" r={refs.codes}>CODES</Sec>
        <form className="h3-codes" onSubmit={(e) => { e.preventDefault(); act('redeem', code); setCode(''); }}>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Type a code here" maxLength={24} />
          <button type="submit" className="h3-price"><b>REDEEM</b></button>
        </form>
      </div>
    </Pop>
  );
}

// ================================================================== INDEX

// a stage as a little 3D block (built from CSS faces): its ground on top, its walls on the sides,
// its egg standing on it
function ZoneBlock({ z }) {
  const zone = ZONES[z - 1];
  const g = zone.ground || ['#4ccb3c', '#3a9a2a'];
  const wall = zone.wall || zone.stone || '#7a5a3a';
  return (
    <div className="h3-zb" style={{ '--top': g[0], '--top2': g[1] || g[0], '--side': typeof wall === 'string' ? wall : '#7a5a3a' }}>
      <div className="h3-zb-cube"><i className="t" /><i className="f" /><i className="r" /></div>
      <Look3D look={{ style: ZONE_BOX_STYLE[z], id: `dx${z}`, color: g[0] }} className="h3-zb-egg" />
      <b>{zone.name}</b>
    </div>
  );
}

export function Index3({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const dex = econ.dex || {};
  const [sel, setSel] = useState(Object.keys(dex)[0] || ZONE_PHONES[1][0].key);
  const def = ZONE_PHONE_BY_KEY[sel] || ZONE_PHONES[1][0];
  const rec = dex[def.key];
  const z = def.zone, list = ZONE_PHONES[z] || [];
  const zoneDone = list.every((p) => dex[p.key]), zoneClaimed = econ.dexZones?.[z];
  const rw = dexReward(def);
  const unclaimed = econ.dexUnclaimed || 0;
  const found = Object.keys(dex).length;
  return (
    <Pop title="HACKER INDEX" onClose={onClose} className="index">
      <div className="h3-ix">
        <div className="h3-ix-list h3-body">
          {ZONES.map((zone) => {
            const ps = ZONE_PHONES[zone.id] || [];
            const n = ps.filter((p) => dex[p.key]).length;
            return (
              <section key={zone.id} className="h3-ix-zone">
                <ZoneBlock z={zone.id} />
                <div className="h3-ix-right">
                  <div className="h3-ix-grid">
                    {ps.map((p) => {
                      const r = dex[p.key];
                      return (
                        <button type="button" key={p.key} className={`h3-ix-card ${r ? 'got' : ''} ${sel === p.key ? 'sel' : ''}`} onClick={() => setSel(p.key)}>
                          <small>{r ? p.model : '???'}</small>
                          <Look3D look={{ phone: p.key }} className={r ? '' : 'shadow'} />
                          {r && !r.claimed && <em className="h3-badge">!</em>}
                        </button>
                      );
                    })}
                  </div>
                  <span className="h3-ix-bar"><i style={{ width: `${(n / Math.max(1, ps.length)) * 100}%` }} /><b>{n}/{ps.length}</b></span>
                </div>
              </section>
            );
          })}
        </div>
        <aside className="h3-ix-side">
          <div className="h3-ix-preview">
            <Look3D look={{ phone: def.key }} className={`big ${rec ? '' : 'shadow'}`} />
            <b>{rec ? def.model : '???'}</b>
            <small className={`h3-rar ${def.rarity.toLowerCase()}`}>{rec ? def.rarity : '???'}</small>
            <em>${short(def.money)}/s</em>
            {rec && !rec.claimed && <button type="button" className="h3-price small" onClick={() => act('claimDex', def.key)}><b>CLAIM +${short(rw.cash)}</b></button>}
          </div>
          <div className="h3-ix-rewards">
            <small>{ZONES[z - 1].name} Rewards:</small>
            <div className="h3-ix-rw">
              <span><SpeedShoeIcon /><b>+{short(list.reduce((a, p) => a + dexReward(p).speed, 0))}</b></span>
              <span><CashStackIcon /><b>+${short(dexZoneReward(z))}</b></span>
            </div>
            {zoneClaimed
              ? <button type="button" className="h3-price owned" disabled><b>CLAIMED</b></button>
              : zoneDone
                ? <button type="button" className="h3-price" onClick={() => act('claimDexZone', z)}><b>CLAIM</b></button>
                : <button type="button" className="h3-price owned" disabled><b>LOCKED</b></button>}
          </div>
        </aside>
        <div className="h3-ix-foot">
          <b>Unlocked: {found}/{Object.values(ZONE_PHONES).flat().length}</b>
          <button type="button" className={`h3-price wide ${unclaimed ? '' : 'poor'}`} onClick={() => act('claimAllDex')}><b>CLAIM{unclaimed ? ` (${unclaimed})` : ''}</b></button>
        </div>
      </div>
    </Pop>
  );
}

// ================================================================== side panels

function SidePanel({ className, head, foot, onClose, children }) {
  return (
    <div className={`h3-side ${className}`} onPointerDown={(e) => e.stopPropagation()}>
      <button type="button" className="h3-side-close" onClick={onClose} aria-label="Close">&gt;</button>
      <div className="h3-side-box">
        <header>{head}</header>
        <div className="h3-side-body">{children}</div>
        {foot && <footer>{foot}</footer>}
      </div>
    </div>
  );
}

export function GrowingEggs({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const eggs = ui.eggsGrowing || [];
  const boost = econ.eggBoostLeft || 0, freeIn = econ.freeEggIn || 0;
  const cash = ui.stats?.cash || 0;
  return (
    <SidePanel className="eggs" onClose={onClose}
      head={<><EggIcon3 /><b>Growing Eggs</b><button type="button" className={`h3-grow ${boost > 0 || freeIn > 0 ? 'wait' : ''}`} onClick={() => act('freeEggBoost')}>{boost > 0 ? `x2 ${mmss(boost)}` : freeIn > 0 ? `x2 in ${Math.ceil(freeIn / 60000)}m` : 'Grow All x2'}</button></>}
      foot={<button type="button" className={`h3-price slim ${cash >= (econ.slotPrice || 0) ? '' : 'poor'}`} onClick={() => act('buy', 'slot')}><b>+1 Egg Slot ${short(econ.slotPrice || 0)}</b></button>}>
      {econ.eggSpeed > 1 && <small className="h3-side-note">Eggs grow x{econ.eggSpeed} faster!</small>}
      {!eggs.length && <small className="h3-side-empty">No eggs growing. Place an egg in your base!</small>}
      {eggs.map((g) => (
        <div key={g.uid} className={`h3-side-row ${g.left <= 0 ? 'ready' : ''}`}>
          <Look3D look={g.look} />
          <div><b>{g.name}</b><span className="h3-bar"><i style={{ width: `${Math.max(4, 100 - (g.left / g.total) * 100)}%` }} /></span>
            <small>{g.opening ? 'Hatching!' : g.left > 0 ? `${mmss(g.left)} left` : 'READY! Hold E by it'}</small></div>
        </div>
      ))}
    </SidePanel>
  );
}

export function ActiveList({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const placed = ui.placedPets || [];
  const cash = ui.stats?.cash || 0;
  return (
    <SidePanel className="active" onClose={onClose}
      head={<><PhoneGuy /><b>{placed.length}/{econ.slots || 0} Active</b><button type="button" className={`h3-slot ${cash >= (econ.slotPrice || 0) ? '' : 'poor'}`} onClick={() => act('buy', 'slot')}>+1 SLOT [${short(econ.slotPrice || 0)}]</button></>}
      foot={<><button type="button" className="h3-price red slim" onClick={() => act('unequipAll')}><b>UNEQUIP ALL</b></button><button type="button" className="h3-price slim" onClick={() => act('equipBest')}><b>EQUIP BEST</b></button></>}>
      {!placed.length && <small className="h3-side-empty">Nothing in your base yet</small>}
      {placed.map((p) => (
        <div key={p.uid} className="h3-side-row">
          {p.look ? <Look3D look={p.look} /> : <i />}
          <div><b style={{ color: TIER_BG[p.rarity]?.[0] }}>{p.name}</b><small>{p.isBox && !p.opened ? 'Egg, growing' : `+$${short(p.money)}/s`}</small></div>
          <button type="button" className="h3-price red tiny" onClick={() => act('unequip', p.uid)}><b>UNEQUIP</b></button>
        </div>
      ))}
    </SidePanel>
  );
}

// ================================================================== TROLL SHOP

const TROLLS = [
  { id: 'ban', tone: 'red', text: 'Smash a rival: they can\'t steal for 15 seconds!' },
  { id: 'bat', tone: 'orange', text: 'Bonk a guardian or a thief: thieves drop the egg!' },
  { id: 'freeze', tone: 'blue', text: 'Freeze a rival solid in a block of ice!' },
];

export function TrollShop({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const cash = ui.stats?.cash || 0;
  return (
    <Pop title="TROLL SHOP" act={act} gift onClose={onClose} className="troll">
      <div className="h3-troll">
        {TROLLS.map(({ id, tone, text }) => {
          const g = GEAR_BY_ID[id];
          const owned = econ.gear?.includes(id);
          return (
            <div key={id} className={`h3-troll-card ${tone}`}>
              <h3>{g.title}</h3><small>TROLL</small>
              <div className="h3-troll-art"><Look3D look={{ gear: id }} className="big" /></div>
              <p>{text}</p>
              <Price price={g.price} can={cash >= g.price} owned={owned} onBuy={() => act('buyGear', id)} />
            </div>
          );
        })}
      </div>
    </Pop>
  );
}

// ================================================================== FREE EGG

export function FreeEgg({ ui, act, onClose }) {
  const left = ui.freeEggLeft ?? ui.econ?.freeEggLeft ?? FREE_EGG_SECS;
  const done = FREE_EGG_SECS - left;
  const ready = left <= 0;
  return (
    <Pop title="FREE GLITCH EGG!" onClose={onClose} className="freeegg" below={<b className="h3-warn">⚠ RESETS IF YOU LEAVE! ⚠</b>}>
      <div className="h3-fe">
        <div className="h3-fe-art"><i className="h3-rays" /><GlitchEgg big /><i className="h3-spark a" /><i className="h3-spark b" /></div>
        <b className="h3-fe-excl">EXCLUSIVE</b>
        <b className="h3-fe-line">{ready ? 'YOUR GLITCH EGG IS READY!' : 'YOUR GLITCH EGG IS GROWING...'}</b>
        <span className="h3-fe-bar"><i style={{ width: `${Math.min(100, (done / FREE_EGG_SECS) * 100)}%` }} /><b>{mmss(done)}m / 30:00m</b></span>
        <button type="button" className={`h3-claim ${ready ? '' : 'wait'}`} onClick={() => act('claimFreeEgg')}><b>CLAIM!</b></button>
      </div>
    </Pop>
  );
}

// ================================================================== TRADE

// ---------------------------------------------------------------- ACHIEVEMENTS
// Every achievement with its progress. They are saved with your progress on the server (they stay with
// your account on every device), and a signed-in player gets each one as a Boxity Ribbon too.
const RARITY = {
  common: ['#c8ccd8', 'Common'], uncommon: ['#5ff04a', 'Uncommon'], rare: ['#3ab0ff', 'Rare'],
  epic: ['#c05aff', 'Epic'], legendary: ['#ffb21a', 'Legendary'],
};
export function Achievements({ ui, onClose }) {
  const a = ui.achievements || { list: [], got: 0, total: 0 };
  const [tab, setTab] = useState('all');
  const rows = a.list.filter((r) => (tab === 'got' ? r.got : tab === 'todo' ? !r.got : true))
    .sort((x, y) => (x.got === y.got ? (y.have / y.need) - (x.have / x.need) : x.got ? -1 : 1));
  return (
    <Pop title="ACHIEVEMENTS" onClose={onClose} className="ach">
      <div className="h3-ach-top">
        <span className="h3-ach-total"><b>{a.got} / {a.total}</b><i style={{ width: `${a.total ? (a.got / a.total) * 100 : 0}%` }} /></span>
        <div className="h3-ach-tabs">
          {[['all', 'All'], ['todo', 'To do'], ['got', 'Unlocked']].map(([k, t]) => (
            <button type="button" key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><b>{t}</b></button>
          ))}
        </div>
      </div>
      <div className="h3-ach-list h3-body">
        {!rows.length && <small className="h3-side-empty">Nothing here yet. Go steal some eggs!</small>}
        {rows.map((r) => {
          const d = ACHIEVEMENT_BY_KEY[r.key];
          if (!d) return null;
          const [color, rarity] = RARITY[d.rarity] || RARITY.common;
          return (
            <div key={r.key} className={`h3-ach-row ${r.got ? 'got' : ''}`} style={{ '--rc': color }}>
              <i className="h3-ach-ico">{d.icon}</i>
              <div className="h3-ach-mid">
                <b>{d.name} <small>{rarity}</small></b>
                <small>{d.desc}</small>
                {!r.got && <span className="h3-ach-bar"><i style={{ width: `${(r.have / r.need) * 100}%` }} /><em>{fmt(r.have)} / {fmt(r.need)}</em></span>}
              </div>
              {r.got && <b className="h3-ach-done">✔</b>}
            </div>
          );
        })}
      </div>
      <small className="h3-ach-note">Saved with your progress. Signed-in players also get them as Ribbons on their Boxity profile.</small>
    </Pop>
  );
}

export function Trade({ ui, onClose }) {
  const others = (ui.players || []).filter((p) => !p.me);
  return (
    <Pop title="TRADE" onClose={onClose} className="trade">
      <div className="h3-trade">
        <b className="h3-soon">TRADING IS COMING SOON!</b>
        <small>Soon you will swap hackers with the players in your server.</small>
        <div className="h3-trade-list h3-body">
          {!others.length && <small className="h3-side-empty">No other players in this server right now.</small>}
          {others.map((p) => (
            <div key={p.id} className="h3-trade-row">
              <img src={p.pfp} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
              <b>{p.name}</b>
              <button type="button" className="h3-price owned tiny" disabled><b>SOON</b></button>
            </div>
          ))}
        </div>
      </div>
    </Pop>
  );
}
