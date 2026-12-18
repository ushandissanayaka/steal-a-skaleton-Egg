// The windows of the Starting Place's stalls, like the reference video's:
//   Trails Shop: rows of trail cards (name, rarity, a runner wrapped in the trail, its Speed Gain, a
//     red price button); bought ones show EQUIP / EQUIPPED.
//   Sell: PCs / Boxes tabs and a sort button beside it, your PCs (or boxes) as cards to pick, and
//     Select All, the total and SELL along the bottom.
//   Free Chest: free every day, dollars and x2 money + x2 speed for a while.
//   and the window that shows what came out of the crates you just bought.

import { useEffect, useMemo, useState } from 'react';
import { formatMoney } from '../shared/gameData.js';
import { TRAILS, FREE_CHEST, HACKER_CRATE, LIMITED } from '../game/systems/shopData.js';
import { CashStackIcon } from './art.jsx';
import { Look3D, TrailLook, CashArt, ShoeArt } from './shopArt.jsx';
import { Popup } from './Shop.jsx';
import { EggIcon, PhoneIcon, ClockIcon } from './art2.jsx';
import { phoneStock, phoneShopSlot, PHONE_SHOP, TIER_BG } from '../game/entities/PhoneCatalog.js';
import './shop2.css';

const short = (n) => formatMoney(n).slice(1);

function ShoeTabIcon() {
  return <svg viewBox="0 0 160 120" className="fx3d"><g transform="translate(80 64) scale(1.6)"><path d="M-30 6 Q-30 -14 -16 -18 L-8 -8 Q8 -10 22 -2 Q32 4 30 12 L-28 12 Q-32 10 -30 6 Z" fill="#3a9aff" stroke="#16131f" strokeWidth="4" /><path d="M-30 10 L30 10 L30 18 Q28 21 22 21 L-24 21 Q-30 21 -30 16 Z" fill="#fff" stroke="#16131f" strokeWidth="4" /></g></svg>;
}

export function TrailsShop({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const cash = ui.stats?.cash || 0;
  const owned = new Set(econ.trails || []);
  return (
    <Popup title="Signal Trails" icon={<ShoeTabIcon />} className="trails" onClose={onClose}>
      <p className="gp-lead">Trails multiply the speed you gain on treadmills!</p>
      <div className="gp-body trail-row">
        {TRAILS.map((t) => {
          const have = owned.has(t.id), on = econ.trail === t.id;
          return (
            <div key={t.id} className="trail-card" style={{ '--tc': t.bg }}>
              <h3>{t.name}</h3>
              <b className="rar">{t.rarity}</b>
              <div className="trail-art"><TrailLook trail={t} /></div>
              <span className="gain"><em>x{t.mult}</em> Speed Gain</span>
              {have
                ? <button type="button" className={`gp-buy ${on ? 'owned' : ''}`} onClick={() => act('equipTrail', t.id)}><b>{on ? 'EQUIPPED' : 'EQUIP'}</b></button>
                : <button type="button" className={`gp-buy ${cash >= t.price ? '' : 'poor'}`} onClick={() => act('buyTrail', t.id)}><CashStackIcon /><b>${short(t.price)}</b></button>}
            </div>
          );
        })}
      </div>
    </Popup>
  );
}

// The Sell stall: Eggs / Phones tabs down the right, your eggs (or phones) as cards (all picked to
// start with; tap one to keep it), the Total Value and SELL along the bottom.
export function SellStall({ ui, act, onClose }) {
  const [tab, setTab] = useState('eggs');
  const [keep, setKeep] = useState(() => new Set());
  const all = [...(ui.placedPets || []), ...(ui.bag || [])].filter((b) => b.isBox && (tab === 'phones' ? b.opened : !b.opened));
  const list = useMemo(() => [...all].sort((a, b) => b.sell - a.sell), [all.length, tab, ui.placedPets, ui.bag]);
  useEffect(() => setKeep(new Set()), [tab]);
  const picked = list.filter((b) => !keep.has(b.uid));
  const total = picked.reduce((s, b) => s + b.sell, 0);
  const toggle = (uid) => setKeep((p) => { const n = new Set(p); if (n.has(uid)) n.delete(uid); else n.add(uid); return n; });
  const side = (
    <nav className="sl2-tabs">
      <button type="button" className={tab === 'eggs' ? 'on' : ''} onClick={() => setTab('eggs')}><b>Eggs</b><EggIcon /></button>
      <button type="button" className={tab === 'phones' ? 'on' : ''} onClick={() => setTab('phones')}><b>Phones</b><PhoneIcon /></button>
    </nav>
  );
  return (
    <Popup title={tab === 'eggs' ? 'Sell Eggs' : 'Sell Hackers'} icon={<BoxIcon />} theme="lime" className="sl2" onClose={onClose} side={{ right: side }}>
      <div className="gp-body sl2-grid">
        {!list.length && <b className="sl2-empty">No {tab} to sell!</b>}
        {list.map((b) => {
          const on = !keep.has(b.uid);
          return (
            <button type="button" key={b.uid} className={`sl2-card ${on ? 'on' : ''} ${(b.tier || b.rarity || '').toLowerCase()}`} onClick={() => toggle(b.uid)}>
              {b.look && <Look3D look={b.look} />}
              <b className="nm">{b.name}</b>
              <span className="val">${short(b.sell)}</span>
              <i className="tick">{on ? '✓' : ''}</i>
            </button>
          );
        })}
      </div>
      <div className="sl2-foot">
        <b className="sl2-lbl">Total Value:</b>
        <span className="sl2-total"><CashStackIcon /><b>${short(total)}</b></span>
        {list.length > 0 && <button type="button" className="sl2-all" onClick={() => setKeep(new Set(keep.size ? [] : list.map((b) => b.uid)))}>{keep.size ? 'Select All' : 'Select None'}</button>}
        <button type="button" className={`sl2-sell ${picked.length ? 'go' : ''}`} disabled={!picked.length} onClick={() => { act('sellItems', picked.map((b) => b.uid)); setKeep(new Set()); }}>Sell</button>
      </div>
    </Popup>
  );
}

function BoxIcon() {
  return (
    <svg viewBox="0 0 160 120" className="fx3d"><g transform="translate(80 62)" stroke="#16131f" strokeWidth="5" strokeLinejoin="round">
      <path d="M-40 -18 L0 -38 L40 -18 L0 2 Z" fill="#e8a860" />
      <path d="M-40 -18 L0 2 L0 46 L-40 26 Z" fill="#c07a3a" />
      <path d="M0 2 L40 -18 L40 26 L0 46 Z" fill="#a8622a" />
      <path d="M-20 -28 L20 -8 L20 6" fill="none" stroke="#f4d0a0" strokeWidth="6" />
      <path d="M10 20 l5 -6 l5 6 M15 14 v12 M24 16 l5 -6 l5 6 M29 10 v12" fill="none" stroke="#16131f" strokeWidth="2.5" />
    </g></svg>
  );
}

// The Phone Shop stall: 6 phones on sale for cash, a few of each, a new stock every 5 minutes.
export function PhoneShop({ ui, act, onClose }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const slot = phoneShopSlot(now);
  const stock = useMemo(() => phoneStock(slot), [slot]);
  const econ = ui.econ || {};
  const cash = ui.stats?.cash || 0;
  const leftOf = (s) => (econ.stockSlot === slot && econ.stockLeft?.[s.def.key] != null ? econ.stockLeft[s.def.key] : s.stock);
  const wait = (slot + 1) * PHONE_SHOP.every - now;
  const mm = Math.floor(wait / 60000), ss = String(Math.floor((wait % 60000) / 1000)).padStart(2, '0');
  return (
    <Popup title="Hacker Shop" icon={<PhoneIcon />} theme="blue" className="ps2" onClose={onClose}
      hint={<span className="ps2-timer"><ClockIcon />New stock in <em>{mm}:{ss}</em></span>}>
      <p className="gp-lead">Fresh hackers for your base! Buy them with your cash.</p>
      <div className="gp-body ps2-grid">
        {stock.map((s) => {
          const left = leftOf(s), [a, b] = TIER_BG[s.def.rarity] || TIER_BG.Common;
          return (
            <div key={s.def.key} className={`ps2-card ${left ? '' : 'out'}`} style={{ '--ta': a, '--tb': b }}>
              <i className="s2-rays" />
              <b className={`ps2-rar dx-rarity ${s.def.rarity.toLowerCase()}`}>{s.def.rarity}</b>
              <b className="ps2-left">x{left} left</b>
              <div className="ps2-art"><Look3D look={{ phone: s.def.key }} /></div>
              <b className="ps2-name">{s.def.model}</b>
              <span className="ps2-money">+${short(s.def.money)}/s</span>
              {left
                ? <button type="button" className={`gp-buy ${cash >= s.price ? '' : 'poor'}`} onClick={() => act('buyStockPhone', s.def.key)}><CashStackIcon /><b>${short(s.price)}</b></button>
                : <button type="button" className="gp-buy grey" disabled><b>SOLD OUT</b></button>}
            </div>
          );
        })}
      </div>
    </Popup>
  );
}

function CashArtInline() {
  return (
    <g transform="translate(80 70) scale(1.4)">
      <path d="M-30 -2 L0 -16 L32 -4 L2 12 Z" fill="#3fb83a" stroke="#16131f" strokeWidth="4" strokeLinejoin="round" />
      <path d="M-30 -2 L2 12 L2 24 L-30 10 Z" fill="#2a8a2a" stroke="#16131f" strokeWidth="4" strokeLinejoin="round" />
      <path d="M2 12 L32 -4 L32 8 L2 24 Z" fill="#ffb21a" stroke="#16131f" strokeWidth="4" strokeLinejoin="round" />
    </g>
  );
}

// a little picture of a game page's buttons, with a red arrow pointing at the one to press
function StepPic({ kind }) {
  return (
    <div className={`fc-pic ${kind}`}>
      {kind === 'group' ? <div className="fc-join"><span>Join Community</span><i>···</i></div> : <div className="fc-play">▶</div>}
      {kind !== 'group' && (
        <div className="fc-icons"><span className={kind === 'fav' ? 'hot' : ''}>☆<small>Favorite</small></span><span>🔔<small>Notify</small></span><span className={kind === 'like' ? 'hot' : ''}>👍<small>75%</small></span><span>👎</span></div>
      )}
      <b className="fc-arrow">➜</b>
    </div>
  );
}

export function FreeChest({ ui, act, onClose }) {
  const at = ui.econ?.freeChestAt || 0;
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const wait = Math.max(0, at + FREE_CHEST.every - now);
  const hh = Math.floor(wait / 3600000), mm = Math.floor((wait % 3600000) / 60000), ss = Math.floor((wait % 60000) / 1000);
  return (
    <Popup title="Free Chest!" icon={null} theme="sky" className="freechest" onClose={onClose}>
      <div className="gp-body fc-body">
        <div className="fc-top">
          <div className="fc-art"><CashArt kind="heap" /><div className="fc-shoes"><ShoeArt kind="two" /></div><b className="fc-x2">x2</b></div>
          <div className="fc-text">
            <b className="fc-daily">~ FREE EVERY DAY! ~</b>
            <b className="fc-cash">+${short(FREE_CHEST.cash)} CASH!</b>
            <b className="fc-boost"><span>x2 MONEY</span> + <span className="g">x2 SPEED!</span></b>
            <b className="fc-for">for {FREE_CHEST.minutes} minutes!</b>
          </div>
        </div>
        <div className="fc-steps">
          <div className="fc-step"><b>1. Like the game!</b><StepPic kind="like" /></div>
          <div className="fc-step"><b>2. Favorite the game!</b><StepPic kind="fav" /></div>
          <div className="fc-step"><b>3. Join the group!</b><StepPic kind="group" /></div>
        </div>
        <button type="button" className={`fc-claim ${wait ? 'wait' : ''}`} onClick={() => act('claimFreeChest')}>
          {wait ? `Next chest in ${hh}h ${mm}m ${ss}s` : 'Claim your Free Chest!'}
        </button>
      </div>
    </Popup>
  );
}

// What came out of the crates (or the limited PC) you just bought.
export function CrateWin({ win, onClose }) {
  const items = win.ids.map((id) => HACKER_CRATE.pcs.find((p) => p.id === id) || LIMITED.find((l) => l.id === id)).filter(Boolean);
  const counts = {};
  for (const it of items) counts[it.id] = (counts[it.id] || 0) + 1;
  const uniq = Object.keys(counts).map((id) => items.find((x) => x.id === id));
  useEffect(() => { const t = setTimeout(onClose, 6000); return () => clearTimeout(t); }, [win.at]);
  return (
    <div className="crate-win" onPointerDown={(e) => { e.stopPropagation(); onClose(); }}>
      <h2>YOU GOT!</h2>
      <div className="cw-items">
        {uniq.map((it) => (
          <div key={it.id} className={`cw-item ${(it.tier || '').toLowerCase()}`}>
            <Look3D look={it.stock ? { limited: it } : { pc: it.id }} />
            <b>{it.name}{counts[it.id] > 1 ? ` x${counts[it.id]}` : ''}</b>
            <small>${short(it.money)}/sec</small>
          </div>
        ))}
      </div>
      <p>Place them in your frame from the hotbar!</p>
    </div>
  );
}
