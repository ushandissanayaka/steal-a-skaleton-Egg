// The screen's buttons and windows, built like the reference video: big bevelled buttons with real 3D
// icons (blocks rendered into pictures, voxIcons.js), outlined white text, and windows on an orange
// wooden panel.
//
//   left:          Shop, Index, Trade, Slow Mode, Admin
//   bottom left:   Speed, Presents, money (each with a + that opens its Shop section), Friend Boost
//   right:         FREE (the Free Gifts), Eggs (growing eggs), Skeletons (what is in your base)
//   bottom right:  the next free gift, the server event (or the next quest reset), night / day
//   top right:     the limited skeleton, how many are left and its price
//   windows:       Shop, Skeleton Index, Welcome Back, Trading, Admin Panel, Free Gifts,
//                  Growing Eggs and Active side panels, the tutorial banner, jumpscares, admin messages
//
// Everything is paid for with the game's own dollars ($), or Speed where a price shows a shoe.

import { useEffect, useRef, useState } from 'react';
import { ZONES, formatMoney } from '../shared/gameData.js';
import { ZONE_BOX_STYLE } from '../game/entities/BlockStage.js';
import { ZONE_PHONES, ZONE_PHONE_BY_KEY, TIER_BG, GUARDIAN_EGG, PROMAX_EGG, PACKS } from '../game/entities/PhoneCatalog.js';
import {
  PASSES, GEAR_BY_ID, LIMITED, SPEED_DOUBLE, STRENGTH_PACKS, MONEY_PACKS, POTIONS, LUCK_BOOST, dexReward, dexZoneReward,
  ADMIN_TROLLS, ADMIN_EVENTS, ADMIN_EVENT_BY_ID, ADMIN_SAY, PRESENT_PACKS, FREE_GIFTS, XMAS_SHOP,
} from '../game/systems/shopData.js';
import { Look3D } from './shopArt.jsx';
import { useIcon } from './icon3d.js';
import { iconMaker, iconView, ICON_KEYS } from './voxIcons.js';
import { uiStore } from './store.js';
import './hudv.css';

const short = (n) => formatMoney(Math.max(0, n || 0)).slice(1);
const open = (patch) => uiStore.set(patch);
const fmt = (n) => {
  if (n >= 1e12) return `${+(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9) return `${+(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${+(n / 1e3).toFixed(1)}K`;
  return `${Math.floor(n || 0)}`;
};
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const ms = (s) => (s >= 60 ? <>{Math.floor(s / 60)}m<br />{Math.floor(s % 60)}s</> : `${Math.floor(s)}s`);
const ago = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m` : s >= 60 ? `${Math.floor(s / 60)}m` : `${Math.floor(s)}s`);

// ================================================================== a 3D icon

export function Vox({ k, className = '' }) {
  const url = useIcon(`vox:${k}`, iconMaker(k), iconView(k));
  return <span className={`vx ${className}`}>{url ? <img src={url} alt="" draggable="false" /> : null}</span>;
}

// the green buy button: a $ coin and the price (a shoe for Speed prices)
function Buy({ price, speed, can = true, owned, label, sub, onBuy, className = '' }) {
  if (owned) return <button type="button" className={`vh-buy owned ${className}`} disabled><b>{label || 'OWNED'}</b></button>;
  return (
    <button type="button" className={`vh-buy ${can ? '' : 'poor'} ${className}`} onClick={onBuy}>
      <span className="vh-buy-row">{!label && <Vox k={speed ? 'shoe1' : 'dollar'} className="vh-cur" />}<b>{label || short(speed || price)}</b></span>
      {sub && <small>{sub}</small>}
    </button>
  );
}

// ================================================================== the screen

function BigBtn({ kind, icon, label, badge, onClick, active }) {
  return (
    <button type="button" className={`vh-big ${kind} ${active ? 'on' : ''}`} onClick={onClick}>
      <Vox k={icon} className="vh-big-ico" /><b>{label}</b>{badge ? <em className="vh-badge">{badge}</em> : null}
    </button>
  );
}

export function HudLeftV({ ui, onSlowMode }) {
  const tog = (p) => open({ popup: ui.popup === p ? null : p });
  return (
    <div className="vh-left">
      <BigBtn kind="shop" icon="cart" label="Shop" onClick={() => tog('shop')} active={ui.popup === 'shop'} />
      <BigBtn kind="index" icon="book" label="Index" badge={ui.econ?.dexUnclaimed} onClick={() => tog('index')} active={ui.popup === 'index'} />
      <BigBtn kind="trade" icon="swap" label="Trade" onClick={() => tog('trade')} active={ui.popup === 'trade'} />
      <button type="button" className={`vh-slow ${ui.slowMode ? 'on' : ''}`} onClick={() => onSlowMode(!ui.slowMode)} aria-pressed={!!ui.slowMode}>
        <span className="vh-switch"><Vox k="snail" /></span><b>Slow Mode</b>
      </button>
      <BigBtn kind="admin" icon="crown" label="Admin" onClick={() => tog('admin')} active={ui.popup === 'admin'} />
    </div>
  );
}

export function HudStatsV({ ui }) {
  const stats = ui.stats || {};
  const shop = (s) => open({ popup: 'shop', shopSection: s, shopAt: Date.now() });
  return (
    <div className="vh-stats">
      {ui.boosts?.banned > 0 && <div className="vh-status bad">NO STEALING {ui.boosts.banned}s</div>}
      {ui.boosts?.iced > 0 && <div className="vh-status ice">FROZEN {ui.boosts.iced}s</div>}
      <div className="vh-stat speed">
        <button type="button" className="vh-stat-ico" onClick={() => shop('speed')}><Vox k="speedshoe" /><i className="vh-plus">+</i></button>
        <b>{fmt(stats.strength || 0)}</b>
        {ui.strengthPop && <span className="vh-gain speed" key={ui.strengthPop.at}>+{fmt(ui.strengthPop.amount)}</span>}
      </div>
      <div className="vh-stat presents">
        <button type="button" className="vh-stat-ico" onClick={() => shop('presents')}><Vox k="presents" /><i className="vh-plus">+</i></button>
        <b onClick={() => open({ popup: ui.popup === 'event' ? null : 'event' })}>{fmt(ui.event?.cookies || 0)}</b>
        {ui.event?.ready > 0 && <em className="vh-badge small">{ui.event.ready}</em>}
      </div>
      <div className="vh-stat cash">
        <button type="button" className="vh-stat-ico" onClick={() => shop('money')}><Vox k="moneybag" /><i className="vh-plus">+</i></button>
        <b>${fmt(stats.cash || 0)}</b>
        {ui.cashPop && <span className="vh-gain cash" key={ui.cashPop.at}>+${fmt(ui.cashPop.amount)}</span>}
      </div>
      <small className="vh-friend">Friend Boost: +10% per friend</small>
    </div>
  );
}

// when the next Free Gift is ready (0 = one is ready now)
function nextGift(gifts) {
  const secs = gifts?.secs || 0, claimed = new Set(gifts?.claimed || []);
  let best = null;
  FREE_GIFTS.forEach((g, i) => { if (!claimed.has(i)) { const l = Math.max(0, g.at - secs); if (best == null || l < best) best = l; } });
  return best;
}

export function HudRightV({ ui }) {
  const panel = (p) => open({ panel: ui.panel === p ? null : p });
  const ready = (ui.eggsGrowing || []).filter((g) => g.left <= 0 && !g.opening).length;
  const next = nextGift(ui.gifts);
  return (
    <div className="vh-right">
      <button type="button" className={`vh-free ${next === 0 ? 'ready' : ''}`} onClick={() => open({ popup: ui.popup === 'gifts' ? null : 'gifts' })}>
        <b className="vh-free-top">FREE</b>
        <Vox k="freegift" className="vh-tile-ico" />
        <b className="vh-free-bot">{next == null ? 'DONE' : next === 0 ? 'READY' : mmss(next)}</b>
      </button>
      <button type="button" className={`vh-tile eggs ${ui.panel === 'eggs' ? 'on' : ''}`} onClick={() => panel('eggs')}>
        <Vox k="egghand" className="vh-tile-ico" /><b>Eggs</b>{ready ? <em className="vh-badge">{ready}</em> : null}
      </button>
      <button type="button" className={`vh-tile skel ${ui.panel === 'phones' ? 'on' : ''}`} onClick={() => panel('phones')}>
        <Vox k="skull" className="vh-tile-ico" /><b>Skeletons</b>
      </button>
    </div>
  );
}

// the timers at the bottom right: the next free gift, the server event, night or day
export function TimersV({ ui, act }) {
  const next = nextGift(ui.gifts);
  const ev = ui.adminEv && ADMIN_EVENT_BY_ID[ui.adminEv.id];
  const crab = ui.crab;
  const t = ui.dayLeft;
  return (
    <div className="vh-timers">
      {next != null && (
        <button type="button" className="vh-timer" onClick={() => open({ popup: 'gifts' })}>
          <Vox k="tree" /><span><b>{next === 0 ? 'Gift ready!' : 'Gift in'}</b>{next > 0 && <em>{ms(next)}</em>}</span>
        </button>
      )}
      {crab && (
        <div className={`vh-timer crab${crab.active ? ' on' : ''}`}>
          <Vox k="crab" /><span><b>{crab.active ? 'Crab Event!' : 'Crab Event in'}</b><em>{crab.active ? `${crab.left}s left` : (crab.left >= 60 ? `${Math.floor(crab.left / 60)}m ${crab.left % 60}s` : `${crab.left}s`)}</em></span>
          {/* the DJ off / on switch: no flashing colours and no DJ beat for players who do not like it */}
          <button type="button" className={`vh-dj-btn${ui.djOff ? ' off' : ''}`} aria-pressed={!ui.djOff}
            title={ui.djOff ? 'Turn the Crab Event DJ back on' : 'Turn the Crab Event DJ off (no flashing colours, no DJ beat)'}
            onClick={(e) => { e.stopPropagation(); act?.('toggleDj'); }}>
            <i aria-hidden="true">🎧</i><b>DJ</b><small>{ui.djOff ? 'OFF' : 'ON'}</small>
          </button>
        </div>
      )}
      {ev && ev.id !== 'crab'
        && <div className="vh-timer ev"><Vox k={ev.icon} /><span><b>{ev.title.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase())}:</b><em>{ms(ui.adminEv.left)}</em></span></div>}
      {t && <div className="vh-timer big"><Vox k={t.toNight ? 'moon' : 'sun'} /><span><b>{t.toNight ? 'Night' : 'Day'} in {t.secs >= 60 ? `${Math.floor(t.secs / 60)}m ${t.secs % 60}s` : `${t.secs}s`}</b></span></div>}
    </div>
  );
}

// top right: the limited skeleton, turning between the limited ones
export function LimitedBadge({ ui }) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % LIMITED.length), 6000); return () => clearInterval(t); }, []);
  const it = LIMITED[i];
  const left = ui.econ?.limitedLeft?.[it.id] ?? it.stock;
  return (
    <button type="button" className="vh-limited" onClick={() => open({ popup: 'shop', shopSection: 'featured', shopAt: Date.now() })}>
      <i className="vh-rays" />
      <b className="vh-lim-name vh-rainbow-text">{it.name}</b>
      <b className="vh-lim-left">{left.toLocaleString()} LEFT!</b>
      <Look3D look={{ limited: it }} className="vh-lim-art" />
      <span className="vh-lim-price"><Vox k="dollar" className="vh-cur" /><b>{short(it.price)}</b></span>
    </button>
  );
}

// the tutorial across the top: a skull and what to do, and Skip Tutorial
export function TutorialBanner({ g, act }) {
  if (!g?.tutorial) return null;
  const text = g.key ? <>{g.text.split(g.key)[0]}<kbd>{g.key}</kbd>{g.text.split(g.key).slice(1).join(g.key)}</> : g.text;
  return (
    <div className="vh-tut" key={g.text}>
      <Vox k="skull" className="vh-tut-ico" />
      <b>{text}</b>
      <button type="button" className="vh-skip" onClick={() => act('skipTutorial')}>Skip Tutorial</button>
    </div>
  );
}

// a message from the Admin Panel's Say (or a server event starting): big across the top
export function AdminSayBanner({ say }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!say) return undefined;
    setShow(true);
    const t = setTimeout(() => setShow(false), 6500);
    return () => clearTimeout(t);
  }, [say?.at]);
  if (!say || !show) return null;
  return (
    <div className={`vh-say ${say.event ? 'event' : ''}`} key={say.at}>
      <Vox k="megaphone" /><span><small>{say.by} {say.event ? 'started a server event!' : 'says:'}</small><b>{say.text}</b></span>
    </div>
  );
}

// a goofy skull that pops up over the whole screen (the Admin Panel's JUMPSCARE)
export function Jumpscare({ js }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!js) return undefined;
    setShow(true);
    const t = setTimeout(() => setShow(false), 1800);
    return () => clearTimeout(t);
  }, [js?.at]);
  if (!js || !show) return null;
  return <div className="vh-scare" key={js.at}><Vox k="scare" /><b>{js.by} got you!</b></div>;
}

// ================================================================== the window every popup shares

function Win({ title, icon, head, sub, onClose, className = '', children }) {
  return (
    <div className="vh-wrap" onPointerDown={(e) => e.stopPropagation()}>
      <div className={`vh-win ${className}`}>
        {title && <h1 className="vh-title">{icon && <Vox k={icon} className="vh-title-ico" />}{title}</h1>}
        {head && <header className={`vh-head ${head}`}><h2>{head === 'plain' ? null : sub?.[0]}</h2>{sub?.[1] && <small>{sub[1]}</small>}</header>}
        <button type="button" className="vh-x" onClick={onClose} aria-label="Close">✕</button>
        <div className="vh-panel">{children}</div>
      </div>
    </div>
  );
}

const Sec = ({ children, tone, r }) => <h2 ref={r} className={`vh-sec ${tone}`}>{children}</h2>;

// ================================================================== SHOP

function LimitedBanner({ it, econ, cash, act }) {
  const left = econ.limitedLeft?.[it.id] ?? it.stock;
  return (
    <section className={`vh-limban ${it.theme}`}>
      <div className="vh-limban-art"><i className="vh-rays green" /><Look3D look={{ limited: it }} className="big" /></div>
      <div className="vh-limban-mid">
        <h3 className="vh-rainbow-text">{it.name.toUpperCase()}</h3>
        <b className="vh-green">EARNS ${short(it.money)}/s FOR YOU!</b>
        <small>{it.tier} skeleton: only a few in the game + everyone sees you buy it!</small>
        <div className="vh-limban-row">
          <span className="vh-only">ONLY {left.toLocaleString()} / {it.stock.toLocaleString()} LEFT!</span>
          <Buy price={it.price} can={cash >= it.price && left > 0} label={left > 0 ? null : 'SOLD OUT'} onBuy={() => act('buy', 'limited', it.id)} className="big" />
        </div>
      </div>
    </section>
  );
}

function EggBanner({ egg, econ, cash, act, tag }) {
  const pity = econ.eggPity?.[egg.id] || 0;
  const [help, setHelp] = useState(false);
  return (
    <section className={`vh-eggban ${egg.id}`}>
      <div className="vh-eggban-top">
        <span className="vh-new">New!</span>
        <h3>{egg.title.replace('LIMITED ', '')}</h3>
        <button type="button" className="vh-q" onClick={() => setHelp(!help)}>?</button>
        <span className="vh-op"><small>{tag}</small><b>OP!</b></span>
      </div>
      {help && <small className="vh-egg-help">{egg.line || 'Each egg hatches one of these skeletons.'} {egg.pity.text} ({pity}/{egg.pity.n})</small>}
      <small className="vh-egg-odds">Rare+ guaranteed: {egg.pity.text.replace(/ guaranteed.*/, '')} in {Math.max(1, egg.pity.n - pity)} eggs</small>
      <div className="vh-eggban-row">
        <Look3D look={{ style: egg.style, id: egg.id, color: egg.eggColor }} className="vh-eggban-egg" />
        {egg.phones.slice(-6).map((p) => (
          <div key={p.key} className="vh-egg-pet"><Look3D look={{ phone: p.key }} /><b>{p.chance}%</b></div>
        ))}
      </div>
      <div className="vh-deals">
        {[...egg.deals].reverse().map((d, i) => (
          <Buy key={d.n} price={d.price} can={cash >= d.price} sub={d.n > 1 ? `${d.n} Egg${d.n > 1 ? 's' : ''}` : null} onBuy={() => act('buyEgg', egg.id, d.n)} className={i === 0 ? 'rainbow' : ''} />
        ))}
      </div>
    </section>
  );
}

const PACK_LOOK = ['orange', 'purple', 'rainbow'];
function PackBanner({ p, i, econ, cash, act }) {
  const owned = !!econ.packs?.[p.id];
  return (
    <section className={`vh-pack ${PACK_LOOK[i] || 'orange'}`}>
      <div className="vh-pack-items">
        {p.phones.slice(0, 2).map((d) => (
          <div key={d.key} className="vh-pack-item" style={{ '--ta': TIER_BG[d.rarity]?.[0], '--tb': TIER_BG[d.rarity]?.[1] }}>
            <small>{d.rarity}</small><Look3D look={{ phone: d.key }} /><b>{d.model}</b>
          </div>
        ))}
        <div className="vh-pack-item cash"><Vox k="moneybag" /><b>+${short(p.cash)}</b></div>
      </div>
      <div className="vh-pack-side">
        <h3>{p.title.charAt(0) + p.title.slice(1).toLowerCase()} Pack</h3>
        <small className={i ? 'vh-pack-hot' : ''}>{i === 0 ? 'Special Offer' : 'ONLY 1 PER PLAYER!'}</small>
        <Buy price={p.price} can={cash >= p.price} owned={owned} onBuy={() => act('buyPack', p.id)} className="big" />
      </div>
    </section>
  );
}

function PassTile({ tone, title, icon, lines, price, owned, can, onBuy, label }) {
  return (
    <div className={`vh-pass ${tone}`}>
      <h3>{title}</h3>
      <div className="vh-pass-row"><Vox k={icon} /><b>{lines[0]}<br /><em>{lines[1]}</em></b></div>
      <Buy price={price} can={can} owned={owned} label={label} onBuy={onBuy} className="plain" />
    </div>
  );
}

const SPEED_ICON = { one: 'shoe1', two: 'shoe2', three: 'shoe3', box: 'shoebag', chest: 'shoechest', magic: 'shoemagic' };
const MONEY_ICON = ['cash1', 'cash2', 'cash3', 'moneybag', 'chest'];
const SHOP_SECS = ['featured', 'eggs', 'packs', 'presents', 'passes', 'boosts', 'speed', 'money', 'codes'];

export function ShopV({ ui, act, onClose }) {
  const body = useRef(null);
  const refs = Object.fromEntries(SHOP_SECS.map((k) => [k, useRef(null)])); // eslint-disable-line react-hooks/rules-of-hooks
  const [code, setCode] = useState('');
  const econ = ui.econ || {};
  const cash = ui.stats?.cash || 0;
  const pass = (id) => PASSES.find((p) => p.id === id);
  const passProps = (id) => ({ price: pass(id).price, owned: econ.passes?.[id], can: cash >= pass(id).price, onBuy: () => act('buy', 'pass', id) });
  const jump = (k) => { const el = refs[k]?.current; if (el) body.current?.scrollTo({ top: el.offsetTop - 6, behavior: 'smooth' }); };
  useEffect(() => { if (ui.shopSection) setTimeout(() => jump(ui.shopSection), 80); }, [ui.shopSection, ui.shopAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const lvl = econ.speedLevel || 0, dbl = SPEED_DOUBLE[lvl];
  const potion = (id) => POTIONS.find((p) => p.id === id);
  const left = (id) => econ.potions?.[id] || 0;
  return (
    <Win title="SHOP" icon="basket" onClose={onClose} className="shop">
      <div className="vh-body" ref={body}>
        <div ref={refs.featured} />
        {LIMITED.map((it) => <LimitedBanner key={it.id} it={it} econ={econ} cash={cash} act={act} />)}
        <div ref={refs.eggs} />
        <EggBanner egg={GUARDIAN_EGG} econ={econ} cash={cash} act={act} tag="Limited Egg!" />
        <EggBanner egg={PROMAX_EGG} econ={econ} cash={cash} act={act} tag="Rare Egg!" />
        <div ref={refs.packs} />
        {PACKS.map((p, i) => <PackBanner key={p.id} p={p} i={i} econ={econ} cash={cash} act={act} />)}

        <Sec tone="red" r={refs.presents}>PRESENTS</Sec>
        <div className="vh-grid2">
          {PRESENT_PACKS.map((p) => (
            <div key={p.id} className="vh-card red">
              {p.tag && <span className="vh-card-tag">{p.tag}</span>}
              <Vox k="presents" className="vh-card-ico" />
              <b>{p.amount.toLocaleString()}</b>
              <Buy price={p.price} can={cash >= p.price} onBuy={() => act('buyPresents', p.id)} className="plain" />
            </div>
          ))}
        </div>

        <Sec tone="gold" r={refs.passes}>PASSES</Sec>
        <div className="vh-grid2">
          <PassTile tone="rainbow" title="x2 Growth" icon="stopwatch" lines={['Eggs Grow', 'x2 faster!']} {...passProps('unbox')} />
          <PassTile tone="yellow" title="x2 Money" icon="coin2x" lines={['Get x2', 'Money']} {...passProps('cash')} />
          <PassTile tone="purple" title="VIP" icon="crown" lines={['1.5x cash + eggs', 'VIP tag!']} {...passProps('vip')} />
          <PassTile tone="blue" title="Double Carry" icon="egghand" lines={['Carry 2 eggs', 'at once!']} {...passProps('carry')} />
          <PassTile tone="green" title="Auto Train" icon="speedshoe" lines={['Speed comes', 'by itself!']} {...passProps('autotrain')} />
          <PassTile tone="orange" title={`${Math.pow(2, lvl + 1)}x Training`} icon="wingshoe" lines={['Double your', 'treadmill Speed!']}
            price={dbl || 0} can={dbl != null && cash >= dbl} owned={dbl == null} label={dbl == null ? 'MAX' : null} onBuy={() => act('buy', 'double')} />
          <PassTile tone="pink" title="Mega Treadmill" icon="megaspeed" lines={['4x the Speed', 'forever!']}
            price={GEAR_BY_ID.megatread.price} can={cash >= GEAR_BY_ID.megatread.price} owned={econ.gear?.includes('megatread')} onBuy={() => act('buyGear', 'megatread')} />
          <PassTile tone="red" title="Troll Tools" icon="ice" lines={['Ban Hammer +', 'Freeze Gun!']}
            price={GEAR_BY_ID.combo.price} can={cash >= GEAR_BY_ID.combo.price} owned={econ.gear?.includes('ban') && econ.gear?.includes('freeze')} onBuy={() => act('buyGear', 'combo')} />
        </div>

        <Sec tone="green" r={refs.boosts}>BOOSTS</Sec>
        <div className="vh-grid3">
          <div className="vh-card green"><Vox k="clover" className="vh-card-ico" /><b>x2 Luck</b><small>{econ.luckLeft > 0 ? mmss(econ.luckLeft) : `${LUCK_BOOST.minutes} min`}</small>
            <Buy price={LUCK_BOOST.price} can={cash >= LUCK_BOOST.price} onBuy={() => act('buyLuck')} className="plain" /></div>
          <div className="vh-card green"><Vox k="cash2" className="vh-card-ico" /><b>x2 Cash</b><small>{left('cash') > 0 ? mmss(left('cash')) : '15 min'}</small>
            <Buy price={potion('cash').price} can={cash >= potion('cash').price} onBuy={() => act('buy', 'potion', 'cash')} className="plain" /></div>
          <div className="vh-card green"><Vox k="shoe2" className="vh-card-ico" /><b>x2 Speed</b><small>{left('strength') > 0 ? mmss(left('strength')) : '15 min'}</small>
            <Buy price={potion('strength').price} can={cash >= potion('strength').price} onBuy={() => act('buy', 'potion', 'strength')} className="plain" /></div>
        </div>

        <Sec tone="cyan" r={refs.speed}>SPEED</Sec>
        <div className="vh-grid3">
          {STRENGTH_PACKS.map((p) => (
            <div key={p.id} className="vh-card cyan">
              <Vox k={SPEED_ICON[p.art] || 'shoe1'} className="vh-card-ico" />
              <b><em className={p.amount >= 1e7 ? 'gold' : ''}>+{short(p.amount)}</em> SPEED</b>
              <Buy price={p.price} can={cash >= p.price} onBuy={() => act('buy', 'strength', p.id)} className="plain" />
            </div>
          ))}
        </div>

        <Sec tone="lime" r={refs.money}>MONEY</Sec>
        <div className="vh-grid3 money">
          {MONEY_PACKS.map((p, i) => (
            <div key={p.id} className={`vh-card lime ${i >= 3 ? 'wide' : ''}`}>
              <Vox k={MONEY_ICON[i]} className="vh-card-ico" />
              <b>${short(p.amount)}</b>
              <Buy speed={p.strength} can={(ui.stats?.strength || 0) >= p.strength} onBuy={() => act('buy', 'money', p.id)} className="plain" />
            </div>
          ))}
        </div>

        <Sec tone="purple" r={refs.codes}>CODES</Sec>
        <form className="vh-codes" onSubmit={(e) => { e.preventDefault(); act('redeem', code); setCode(''); }}>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Type a code here" maxLength={24} />
          <button type="submit" className="vh-buy"><b>REDEEM</b></button>
        </form>
      </div>
    </Win>
  );
}

// ================================================================== SKELETON INDEX

export function IndexV({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const dex = econ.dex || {};
  const [sel, setSel] = useState(Object.keys(dex)[0] || ZONE_PHONES[1][0].key);
  const def = ZONE_PHONE_BY_KEY[sel] || ZONE_PHONES[1][0];
  const rec = dex[def.key];
  const rw = dexReward(def);
  const unclaimed = econ.dexUnclaimed || 0;
  return (
    <Win title="Skeleton Index" onClose={onClose} className="index">
      <div className="vh-ix">
        <div className="vh-ix-list vh-body">
          {ZONES.map((zone) => {
            const ps = ZONE_PHONES[zone.id] || [];
            const n = ps.filter((p) => dex[p.key]).length;
            const done = n === ps.length, claimed = econ.dexZones?.[zone.id];
            return (
              <section key={zone.id} className="vh-ix-zone">
                <div className="vh-ix-stage">
                  <b>{zone.name}</b>
                  <Look3D look={{ style: ZONE_BOX_STYLE[zone.id], id: `dx${zone.id}`, color: zone.ground?.[0] }} />
                  <small>{n}/{ps.length}</small>
                  {done && !claimed && <button type="button" className="vh-buy tiny" onClick={() => act('claimDexZone', zone.id)}><b>+${short(dexZoneReward(zone.id))}</b></button>}
                </div>
                <div className="vh-ix-grid">
                  {ps.map((p) => {
                    const r = dex[p.key];
                    const [a, b] = TIER_BG[p.rarity] || TIER_BG.Common;
                    return (
                      <button type="button" key={p.key} className={`vh-ix-card ${r ? 'got' : ''} ${sel === p.key ? 'sel' : ''}`} style={{ '--ta': a, '--tb': b }} onClick={() => setSel(p.key)}>
                        <small>{r ? p.model : '???'}</small>
                        <Look3D look={{ phone: p.key }} className={r ? '' : 'shadow'} />
                        {r && !r.claimed && <em className="vh-badge small">!</em>}
                      </button>
                    );
                  })}
                  <span className="vh-ix-bar"><i style={{ width: `${(n / Math.max(1, ps.length)) * 100}%` }} /><b>{n}/{ps.length}</b></span>
                </div>
              </section>
            );
          })}
        </div>
        <aside className="vh-ix-side">
          <div className="vh-ix-preview">
            <Look3D look={{ phone: def.key }} className={`big ${rec ? '' : 'shadow'}`} />
            <b>{rec ? def.model : '???'}</b>
            <span className="vh-rar" style={{ color: TIER_BG[def.rarity]?.[0] }}>{def.rarity}</span>
            <em>{rec ? `$${short(def.money)}/s` : '???'}</em>
          </div>
          <div className="vh-ix-rewards">
            <b>Rewards:</b>
            <div className="vh-ix-rw">
              <span><Vox k="speedshoe" /><b>+{short(rw.speed)}</b></span>
              <span><Vox k="cash2" /><b>${short(rw.cash)}</b></span>
            </div>
            <button type="button" className={`vh-claim grey ${rec && !rec.claimed ? 'ok' : ''}`} onClick={() => (rec && !rec.claimed ? act('claimDex', def.key) : null)}>
              <b>{rec?.claimed ? 'CLAIMED' : 'CLAIM!'}</b>
            </button>
          </div>
        </aside>
        <button type="button" className={`vh-claimall ${unclaimed ? '' : 'none'}`} onClick={() => act('claimAllDex')}>
          <b>CLAIM ALL</b>{unclaimed ? <em className="vh-badge">{unclaimed}</em> : null}
        </button>
      </div>
    </Win>
  );
}

// ================================================================== WELCOME BACK (offline cash)

export function WelcomeBack({ offline, speed, act }) {
  return (
    <div className="vh-wrap" onPointerDown={(e) => e.stopPropagation()}>
      <div className="vh-win welcome">
        <h1 className="vh-title center">Welcome Back!</h1>
        <button type="button" className="vh-x" onClick={() => act('claimOffline', false)} aria-label="Close">✕</button>
        <div className="vh-panel">
          <b className="vh-wb-line">Your skeletons hustled for <em>{ago(offline.away || 0)}</em> and made:</b>
          <div className="vh-wb-bar"><Vox k="cash2" /><b>{formatMoney(offline.amount)}</b><Vox k="cash1" /></div>
          <b className="vh-wb-x10">Earn <em>x10</em></b>
          <div className="vh-wb-btns">
            <button type="button" className="vh-claim blue" onClick={() => act('claimOffline', false)}><b>COLLECT</b></button>
            <b className="vh-or">or</b>
            <button type="button" className={`vh-claim green ${speed >= offline.price ? '' : 'poor'}`} onClick={() => act('claimOffline', true)}>
              <b>10x CASH!</b><small><Vox k="shoe1" className="vh-cur" />{short(offline.price)}</small>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ================================================================== TRADING

export function TradingV({ ui, act, onClose }) {
  const [q, setQ] = useState('');
  const list = (ui.players || []).filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="vh-wrap" onPointerDown={(e) => e.stopPropagation()}>
      <div className="vh-win trading">
        <h1 className="vh-title"><Vox k="swap" className="vh-title-ico" />Trading!</h1>
        <button type="button" className="vh-x red" onClick={onClose} aria-label="Close">X</button>
        <div className="vh-trade-list vh-body">
          {!list.length && <small className="vh-empty">{ui.players?.length ? 'Nobody by that name.' : 'No other players in this server right now.'}</small>}
          {list.map((p) => (
            <div key={p.id} className="vh-trade-row">
              <span className="vh-avatar">{p.pfp ? <img src={p.pfp} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} /> : <Vox k="person" />}</span>
              <span className="vh-trade-name"><b>{p.name}</b><small>{p.name}</small></span>
              <button type="button" className="vh-trade-btn" onClick={() => act('tradeAsk', p.id)}><b>Trade!</b></button>
            </div>
          ))}
        </div>
        <div className="vh-search"><Vox k="person" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" maxLength={30} /></div>
      </div>
    </div>
  );
}

// ================================================================== ADMIN PANEL

export function AdminPanel({ ui, act, onClose }) {
  const [tab, setTab] = useState('trolls');
  const [msg, setMsg] = useState('');
  const cash = ui.stats?.cash || 0;
  const ev = ui.adminEv;
  return (
    <div className="vh-wrap" onPointerDown={(e) => e.stopPropagation()}>
      <div className="vh-win admin">
        <header className="vh-head purple"><h2>Admin Panel</h2><small>Troll players &amp; start server events!</small></header>
        <button type="button" className="vh-x" onClick={onClose} aria-label="Close">✕</button>
        <div className="vh-panel">
          <nav className="vh-tabs">
            {[['trolls', 'TROLLS', 'fart'], ['events', 'EVENTS', 'bloodmoon'], ['say', 'SAY', 'megaphone']].map(([k, t, ic]) => (
              <button type="button" key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><b>{t}</b><Vox k={ic} /></button>
            ))}
          </nav>
          {tab === 'trolls' && (
            <div className="vh-admin-grid vh-body">
              {ADMIN_TROLLS.map((t) => (
                <button type="button" key={t.id} className={`vh-admin-card orange ${cash >= t.price ? '' : 'poor'}`} onClick={() => act('adminTroll', t.id)}>
                  <h3>{t.title}</h3><Vox k={t.icon} className="vh-admin-ico" /><b>{t.line}</b><span className="vh-price"><Vox k="dollar" className="vh-cur" />{short(t.price)}</span>
                </button>
              ))}
            </div>
          )}
          {tab === 'events' && (
            <div className="vh-admin-grid vh-body">
              {ev && <small className="vh-ev-now">{ADMIN_EVENT_BY_ID[ev.id]?.title} is running: {mmss(ev.left)} left</small>}
              {ADMIN_EVENTS.map((t) => (
                <button type="button" key={t.id} className={`vh-admin-card ${t.tone} ${cash >= t.price ? '' : 'poor'}`} onClick={() => act('adminEvent', t.id)}>
                  <h3>{t.title}</h3><Vox k={t.icon} className="vh-admin-ico" /><b>{t.line}</b><span className="vh-price"><Vox k="dollar" className="vh-cur" />{short(t.price)}</span>
                  {t.tag && <em className="vh-ribbon">{t.tag}</em>}
                </button>
              ))}
            </div>
          )}
          {tab === 'say' && (
            <div className="vh-say-tab">
              <b className="vh-say-line">Type a message, EVERYONE WILL SEE IT, JUST LIKE AN ADMIN!</b>
              <textarea value={msg} onChange={(e) => setMsg(e.target.value.slice(0, ADMIN_SAY.max))} placeholder="Your message for the whole game..." rows={2} />
              <div className="vh-say-btns">
                <button type="button" className="vh-say-btn" onClick={() => { act('adminSay', msg, false); setMsg(''); }}><b>THIS SERVER <Vox k="dollar" className="vh-cur" />{short(ADMIN_SAY.server)}</b><Vox k="megaphone" /></button>
                <button type="button" className="vh-say-btn" onClick={() => { act('adminSay', msg, true); setMsg(''); }}><b>ALL SERVERS <Vox k="dollar" className="vh-cur" />{short(ADMIN_SAY.all)}</b><Vox k="megaphone" /></button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ================================================================== FREE GIFTS

export function FreeGifts({ ui, act, onClose }) {
  const secs = ui.gifts?.secs || 0;
  const claimed = new Set(ui.gifts?.claimed || []);
  return (
    <div className="vh-wrap" onPointerDown={(e) => e.stopPropagation()}>
      <div className="vh-win gifts">
        <header className="vh-head green"><h2>Free Gifts</h2><small>Better gifts up to 60 minutes!</small></header>
        <button type="button" className="vh-x" onClick={onClose} aria-label="Close">✕</button>
        <div className="vh-panel">
          <div className="vh-gift-grid">
            {FREE_GIFTS.map((g, i) => {
              const left = Math.max(0, g.at - secs), done = claimed.has(i), ready = !done && left <= 0;
              return (
                <button type="button" key={g.name} className={`vh-gift ${ready ? 'ready' : ''} ${done ? 'done' : ''}`} onClick={() => act('claimGift', i)} disabled={done}>
                  <b className="vh-gift-name">{g.name}</b>
                  <Vox k={g.icon} className="vh-gift-ico" />
                  {!ready && !done && <i className="vh-gift-clock" style={{ '--p': `${(1 - left / g.at) * 360}deg` }} />}
                  <b className={`vh-gift-state ${ready ? 'claim' : ''}`}>{done ? 'CLAIMED' : ready ? 'CLAIM!' : mmss(left)}</b>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ================================================================== side panels

function Side({ className, head, foot, onClose, children }) {
  return (
    <div className={`vh-side ${className}`} onPointerDown={(e) => e.stopPropagation()}>
      <button type="button" className="vh-side-close" onClick={onClose} aria-label="Close">&gt;</button>
      <div className="vh-side-box">
        <header>{head}</header>
        <div className="vh-side-body">{children}</div>
      </div>
      {foot && <div className="vh-side-foot">{foot}</div>}
    </div>
  );
}

export function GrowingEggsV({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const eggs = ui.eggsGrowing || [];
  const boost = econ.eggBoostLeft || 0, freeIn = econ.freeEggIn || 0;
  return (
    <Side className="eggs" onClose={onClose}
      head={<><Vox k="egghand" /><b>Growing Eggs</b><button type="button" className={`vh-hbtn gold ${boost > 0 || freeIn > 0 ? 'wait' : ''}`} onClick={() => act('freeEggBoost')}>{boost > 0 ? `x2 ${mmss(boost)}` : freeIn > 0 ? `x2 in ${Math.ceil(freeIn / 60000)}m` : 'Grow All'}</button></>}>
      {econ.eggSpeed > 1 && <small className="vh-side-note">Eggs grow x{+econ.eggSpeed.toFixed(1)} faster!</small>}
      {!eggs.length && <b className="vh-side-empty">NO EGGS GROWING! PLACE AN EGG IN YOUR BASE!</b>}
      {eggs.map((g) => (
        <div key={g.uid} className={`vh-side-row ${g.left <= 0 ? 'ready' : ''}`}>
          <Look3D look={g.look} />
          <div><b>{g.name}</b><span className="vh-bar"><i style={{ width: `${Math.max(4, 100 - (g.left / g.total) * 100)}%` }} /></span>
            <small>{g.opening ? 'Hatching!' : g.left > 0 ? `${mmss(g.left)} left` : 'READY! Hold E by it'}</small></div>
        </div>
      ))}
    </Side>
  );
}

export function ActiveV({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const placed = ui.placedPets || [];
  const cash = ui.stats?.cash || 0;
  return (
    <Side className="active" onClose={onClose}
      head={<><Vox k="skull" /><b>{placed.length}/{econ.slots || 0} Active</b><button type="button" className={`vh-hbtn red ${cash >= (econ.slotPrice || 0) ? '' : 'poor'}`} onClick={() => act('buy', 'slot')}>+1 EQUIP [${short(econ.slotPrice || 0)}]</button></>}
      foot={<button type="button" className="vh-equipbest" onClick={() => act('equipBest')}><b>Equip Best</b></button>}>
      {placed.map((p) => (
        <div key={p.uid} className="vh-side-row">
          {p.look ? <Look3D look={p.look} /> : <i />}
          <div><b style={{ color: TIER_BG[p.rarity]?.[0] || '#5ff04a' }}>{p.name}</b><small>{p.isBox && !p.opened ? '(egg, growing)' : `($${short(p.money)}/s)`}</small></div>
          <button type="button" className="vh-unequip" onClick={() => act('unequip', p.uid)}><b>UNEQUIP</b></button>
        </div>
      ))}
      <b className="vh-side-empty">OPEN BACKPACK TO SEE UNEQUIPPED SKELETONS!</b>
    </Side>
  );
}

// ================================================================== CHRISTMAS SHOP (the Starting Place's Christmas stall)

export function ChristmasShop({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const x = econ.xmas || { owned: [] };
  const presents = ui.event?.cookies || 0;
  const isOn = (it) => (it.kind === 'trail' ? econ.trail === 'xmas' : it.kind === 'bat' ? x.bat === it.id : !!x[it.id]);
  return (
    <div className="vh-wrap" onPointerDown={(e) => e.stopPropagation()}>
      <div className="vh-win xmas">
        <header className="vh-xmas-head">
          <h2>Christmas Shop</h2>
          <Vox k="presents" className="vh-xmas-gift" />
          <b className="vh-xmas-count">{presents.toLocaleString()}</b>
          <button type="button" className="vh-xmas-plus" onClick={() => open({ popup: 'shop', shopSection: 'presents', shopAt: Date.now() })} aria-label="Get presents">+</button>
          <button type="button" className="vh-x" onClick={onClose} aria-label="Close">✕</button>
        </header>
        <div className="vh-panel">
          <div className="vh-xmas-row">
            {XMAS_SHOP.map((it) => {
              const owned = x.owned?.includes(it.id), on = owned && isOn(it);
              return (
                <div key={it.id} className={`vh-xmas-card ${on ? 'on' : ''}`}>
                  <h3>{it.name}</h3>
                  <small className="vh-limited-tag">Limited</small>
                  <Vox k={it.icon} className="vh-xmas-ico" />
                  <div className={`vh-xmas-info ${it.kind === 'bat' ? 'big' : ''}`}>
                    {it.kind === 'trail' ? <b><em>x{econ.trailMult && econ.trail === 'xmas' ? econ.trailMult : 1.6}</em> Speed (best trail +10%)</b>
                      : it.kind === 'bat' ? <b>Bat skin</b> : <b>{it.line}</b>}
                  </div>
                  {owned
                    ? <button type="button" className={`vh-buy ${on ? 'owned' : ''} xmas`} onClick={() => act('buyXmas', it.id)}><b>{on ? (it.kind === 'decor' ? 'ON' : 'EQUIPPED') : (it.kind === 'decor' ? 'TURN ON' : 'EQUIP')}</b></button>
                    : <button type="button" className={`vh-buy xmas ${presents >= it.price ? '' : 'poor'}`} onClick={() => act('buyXmas', it.id)}>
                      <span className="vh-buy-row"><Vox k="presents" className="vh-cur" /><b>{short(it.price)}</b></span>
                    </button>}
                </div>
              );
            })}
          </div>
        </div>
        <b className="vh-xmas-soon">NEW ITEMS COMING SOON!</b>
      </div>
    </div>
  );
}

// ================================================================== every icon at once (?voxgallery: a check page)

export function VoxGallery() {
  return (
    <div className="vh-gallery">
      {ICON_KEYS.map((k) => <div key={k}><Vox k={k} /><small>{k}</small></div>)}
    </div>
  );
}
