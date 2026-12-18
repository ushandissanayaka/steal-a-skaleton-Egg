// The popups and panels that came with the new HUD buttons:
//   SpeedShop     Double Your Speed, Upgrade Treadmill, the Mega Treadmill, x2 Speed and Speed packs
//   EventPopup    the Christmas Event: Daily and Weekly quests paying cookies, and its Shop
//   OpeningEggs   the eggs growing in your base (and a free x2 egg speed every 30 minutes)
//   ActivePhones  what is placed in your base: unequip one, unequip all, equip the best, +1 MAX
//   SpinReel      the Random Phone's reel, landing on what you won
//   GotPhones     the phones a pack (or the event shop) just gave you

import { useEffect, useMemo, useState } from 'react';
import { formatMoney } from '../shared/gameData.js';
import { SPEED_DOUBLE, TREADMILLS, STRENGTH_PACKS, POTIONS, GEAR_BY_ID, QUEST_BY_ID, EVENT_SHOP, RESTOCK_PRICE, EVENT } from '../game/systems/shopData.js';
import { RANDOM_PHONE, ALL_SHOP_PHONES, ZONE_PHONE_BY_KEY, TIER_BG } from '../game/entities/PhoneCatalog.js';
import { Popup, Buy, Gift, PhoneTile } from './Shop.jsx';
import { Look3D, ShoeArt, CashArt } from './shopArt.jsx';
import { CashStackIcon, SpeedShoeIcon } from './art.jsx';
import { CookieIcon, TreeIcon, SantaIcon, EggIcon, PhoneIcon, YellowArrow, BoltTread, SnowFlake, BigGift, CloverCoin } from './art2.jsx';
import './shop2.css';

const short = (n) => formatMoney(n).slice(1);
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const hms = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(s % 60).padStart(2, '0')}s`;
};

// ------------------------------------------------------------------ the Speed Shop

export function SpeedShop({ ui, act, onClose }) {
  const econ = ui.econ || {}, cash = ui.stats?.cash || 0;
  const lvl = econ.speedLevel || 0, dbl = SPEED_DOUBLE[lvl];
  const t = econ.dumbbell || 0, cur = TREADMILLS[t], next = TREADMILLS[t + 1];
  const mega = GEAR_BY_ID.megatread, megaOwned = econ.gear?.includes('megatread');
  const pot = POTIONS.find((p) => p.id === 'strength'), potLeft = econ.potions?.strength || 0;
  return (
    <Popup title="Speed Shop" icon={<SpeedShoeIcon />} theme="blue" className="s2 speedshop" onClose={onClose}>
      <div className="gp-body">
        <section className="s2-card s2-double">
          <h2 className="s2-title"><em>DOUBLE</em> Your SPEED</h2>
          <div className="s2-double-row">
            <div className="s2-x big"><b>x{Math.pow(2, lvl)}</b><YellowArrow /><b className="gold">{dbl != null ? `x${Math.pow(2, lvl + 1)}` : 'MAX'}</b></div>
            <Buy price={dbl || 0} can={dbl != null && cash >= dbl} owned={dbl == null} label={dbl == null ? 'MAX' : null} onBuy={() => act('buy', 'double')} />
          </div>
        </section>
        <section className="s2-card s2-upgrade">
          <h2 className="s2-title"><span className="s2-rainbow-word">UPGRADE</span> TREADMILL!</h2>
          <div className="s2-up-row">
            <div className="s2-up-side"><b>Lv {t + 1} {cur.name}</b><em>+{short(cur.perRep)}/step</em><Look3D look={{ tread: t }} className="big" /></div>
            <svg viewBox="0 0 60 40" className="fx3d s2-red-arrow"><path d="M4 14 H32 V4 L56 20 L32 36 V26 H4 Z" fill="#ff3a3a" stroke="#16131f" strokeWidth="4" strokeLinejoin="round" /></svg>
            {next
              ? <div className="s2-up-side"><b>Lv {t + 2} {next.name}</b><em>+{short(next.perRep)}/step</em><Look3D look={{ tread: t + 1 }} className="big" /></div>
              : <div className="s2-up-side"><b>MAX LEVEL</b><em>Your treadmill is the best!</em></div>}
          </div>
          {next && <Buy price={next.price} can={cash >= next.price} onBuy={() => act('buy', 'dumbbell')} />}
          <small className="s2-note">Each level is a new treadmill: bigger, a new shape and new colours!</small>
        </section>
        <div className="gp-grid two">
          <div className="s2-card s2-gear pink">
            <span className="s2-rays" />
            <h3>{mega.title}</h3>
            <div className="s2-gear-art"><Look3D look={{ gear: 'megatread' }} /></div>
            <b className="s2-gear-line">{mega.line[0]}<br />{mega.line[1]}</b>
            <div className="gp-row"><Gift act={act} /><Buy price={mega.price} can={cash >= mega.price} owned={megaOwned} onBuy={() => act('buyGear', 'megatread')} /></div>
          </div>
          <div className="s2-card s2-gear sky">
            <span className="s2-rays" />
            <h3>x2 Speed</h3>
            <div className="s2-gear-art"><BoltTread /></div>
            <b className="s2-gear-line">{potLeft > 0 ? `Active: ${clock(potLeft)}` : 'x2 treadmill Speed'}<br />for 15 minutes</b>
            <div className="gp-row"><Gift act={act} /><Buy price={pot.price} can={cash >= pot.price} onBuy={() => act('buy', 'potion', 'strength')} /></div>
          </div>
        </div>
        <h2 className="gp-sec blue">SPEED</h2>
        <div className="gp-grid three">
          {STRENGTH_PACKS.map((p) => (
            <div key={p.id} className="s2-card s2-speed">
              <span className="s2-rays" />
              <ShoeArt kind={p.art} />
              <b className="s2-amount"><em className={p.amount >= 5e7 ? 'gold' : ''}>+{short(p.amount)}</em> SPEED</b>
              <div className="gp-row"><Gift act={act} /><Buy price={p.price} can={cash >= p.price} onBuy={() => act('buy', 'strength', p.id)} /></div>
            </div>
          ))}
        </div>
      </div>
    </Popup>
  );
}

// ------------------------------------------------------------------ the Christmas Event

const QUEST_ICON = {
  egg: <EggIcon />, shoe: <SpeedShoeIcon />, gift: <BigGift box="#ff3a5a" />, cash: <CashStackIcon />, tree: <TreeIcon />, phone: <PhoneIcon />,
};

function QuestRow({ q, onClaim }) {
  const def = QUEST_BY_ID[q.id];
  const have = Math.min(q.n, Math.floor(q.have)), done = have >= q.n;
  return (
    <div className={`ev-row ${q.claimed ? 'claimed' : done ? 'ready' : ''}`}>
      <i className="ev-ico">{QUEST_ICON[def?.icon] || <TreeIcon />}</i>
      <div className="ev-mid">
        <b>{def ? def.text(q.n) : q.id}</b>
        <span className="ev-bar"><i style={{ width: `${(have / q.n) * 100}%` }} /><small>{short(have)} / {short(q.n)}</small></span>
      </div>
      <b className="ev-cookies"><CookieIcon />+{q.cookies}</b>
      <button type="button" className={`gp-buy ev-claim ${done && !q.claimed ? '' : 'grey'}`} disabled={!done || q.claimed} onClick={onClaim}><b>{q.claimed ? 'Claimed' : 'Claim!'}</b></button>
    </div>
  );
}

export function EventPopup({ ui, act, onClose }) {
  const [tab, setTab] = useState('daily');
  const e = ui.event || { daily: [], weekly: [], cookies: 0 };
  const cash = ui.stats?.cash || 0;
  const dot = (list) => list.some((q) => !q.claimed && q.have >= q.n);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const opened = useMemo(() => Date.now(), []);
  const resetIn = Math.max(0, (e.resetIn || 0) - (now - opened));
  const weekLeft = (() => { const d = new Date(); const days = (8 - d.getDay()) % 7 || 7; return days; })();
  return (
    <div className="gp-wrap ev-wrap" onPointerDown={(ev) => ev.stopPropagation()}>
      <div className="gp s2 event">
        {[...Array(10)].map((_, i) => <i key={i} className="ev-snow" style={{ '--x': `${(i * 37) % 100}%`, '--d': `${4 + (i % 4)}s`, '--delay': `${i * 0.6}s` }}><SnowFlake /></i>)}
        <div className="gp-top">
          <header className="gp-bar red">
            <i className="gp-ico"><CookieIcon /></i><h1>{EVENT.name}</h1>
            <i className="ev-gifts"><BigGift box="#3ab83a" ribbon="#ff3a3a" /></i>
            <span className="ev-count"><CookieIcon /><b>{e.cookies}</b></span>
          </header>
          <button type="button" className="gp-x" onClick={onClose} aria-label="Close">X</button>
        </div>
        <div className="ev-tabs">
          {[['daily', 'Daily', dot(e.daily)], ['weekly', 'Weekly', dot(e.weekly)], ['shop', 'Shop', false]].map(([k, t, d]) => (
            <button type="button" key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}{d && <i className="ev-dot" />}</button>
          ))}
          <b className="ev-reset">{tab === 'weekly' ? `New quests in ${weekLeft}d` : tab === 'daily' ? `New quests in ${hms(resetIn)}` : `${e.cookies} ${EVENT.currency}`}</b>
        </div>
        <div className="gp-body ev-body">
          {tab !== 'shop' && (e[tab] || []).map((q, i) => <QuestRow key={`${q.id}${i}`} q={q} onClaim={() => act('claimQuest', tab, i)} />)}
          {tab === 'daily' && (
            <div className="ev-restock">
              <small>Want different quests? Get a brand-new Daily set now. Finished quests are collected first; progress on the others is lost.</small>
              <button type="button" className={`gp-buy ${cash >= RESTOCK_PRICE ? '' : 'poor'}`} onClick={() => act('restockQuests')}><b>Restock</b><CashStackIcon /><b>${short(RESTOCK_PRICE)}</b></button>
            </div>
          )}
          {tab === 'shop' && (
            <div className="gp-grid three ev-shop">
              {EVENT_SHOP.map((it) => {
                const def = ALL_SHOP_PHONES[it.id];
                const [a, b] = def ? TIER_BG[def.rarity] : ['#ff6a5a', '#a01a2a'];
                return (
                  <div key={it.id} className="s2-card ev-item" style={{ '--ta': a, '--tb': b }}>
                    <span className="s2-rays" />
                    <h3>{def ? def.model : it.title}</h3>
                    <div className="ev-item-art">{def ? <Look3D look={{ phone: def.key }} /> : it.kind === 'luck' ? <CloverCoin /> : it.kind === 'cash' ? <CashArt kind="stacks" /> : <ShoeArt kind="two" />}</div>
                    <small>{def ? `${def.rarity} · $${short(def.money)}/s` : it.sub}</small>
                    <button type="button" className={`gp-buy ${e.cookies >= it.cost ? '' : 'poor'}`} onClick={() => act('buyEventItem', it.id)}><CookieIcon /><b>{it.cost}</b></button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <i className="ev-santa"><SantaIcon /></i>
        <i className="ev-tree"><TreeIcon /></i>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ the side panels

export function OpeningEggs({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const eggs = ui.eggsGrowing || [];
  const freeIn = econ.freeEggIn || 0, boost = econ.eggBoostLeft || 0;
  return (
    <div className="side-panel eggs" onPointerDown={(e) => e.stopPropagation()}>
      <button type="button" className="side-close" onClick={onClose} aria-label="Close">&gt;</button>
      <header>
        <i><EggIcon color="#3ad86a" spots="#1a8a3a" /></i><b>Opening Eggs</b>
        <button type="button" className={`side-free ${boost > 0 || freeIn > 0 ? 'wait' : ''}`} onClick={() => act('freeEggBoost')}>
          {boost > 0 ? `x2 ${clock(boost)}` : freeIn > 0 ? `x2 in ${Math.ceil(freeIn / 60000)}m` : 'FREE x2'}
        </button>
      </header>
      <div className="side-body">
        {econ.eggSpeed > 1 && <small className="side-speed">Eggs grow x{econ.eggSpeed} faster!</small>}
        {!eggs.length && <b className="side-empty">No eggs unlocking</b>}
        {eggs.map((g) => (
          <div key={g.uid} className={`side-egg ${g.left <= 0 ? 'ready' : ''}`}>
            <Look3D look={g.look} />
            <div>
              <b>{g.name}</b>
              <span className="side-bar"><i style={{ width: `${Math.max(4, 100 - (g.left / g.total) * 100)}%` }} /></span>
              <small>{g.opening ? 'Hatching!' : g.left > 0 ? `${g.left}s left` : 'READY! Hold E by it'}</small>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ActivePhones({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const placed = ui.placedPets || [];
  const cash = ui.stats?.cash || 0;
  return (
    <div className="side-panel phones" onPointerDown={(e) => e.stopPropagation()}>
      <button type="button" className="side-close" onClick={onClose} aria-label="Close">&gt;</button>
      <header>
        <i><PhoneIcon /></i><b>{placed.length}/{econ.slots || 0} Active</b>
        <button type="button" className={`side-max ${cash >= (econ.slotPrice || 0) ? '' : 'poor'}`} onClick={() => act('buy', 'slot')}>+1 MAX [${short(econ.slotPrice || 0)}]</button>
      </header>
      <div className="side-body">
        {placed.map((p) => (
          <div key={p.uid} className="side-phone">
            {p.look ? <Look3D look={p.look} /> : <i />}
            <div><b style={{ color: TIER_BG[p.rarity]?.[0] }}>{p.name}</b><small>{p.isBox && !p.opened ? 'Egg, growing' : `+$${short(p.money)}/s`}</small></div>
            <button type="button" className="gp-buy red small" onClick={() => act('unequip', p.uid)}><b>UNEQUIP</b></button>
          </div>
        ))}
        {!placed.length && <b className="side-empty">Nothing in your base yet</b>}
        <b className="side-hint">!TAP YOUR SLOTS BELOW TO SEE UNEQUIPPED HACKERS!</b>
      </div>
      <footer>
        <button type="button" className="gp-buy red" onClick={() => act('unequipAll')}><b>Unequip All</b></button>
        <button type="button" className="gp-buy" onClick={() => act('equipBest')}><b>Equip Best</b></button>
      </footer>
    </div>
  );
}

// ------------------------------------------------------------------ the Random Phone's reel

export function SpinReel({ spin, onClose }) {
  const [landed, setLanded] = useState(false);
  const win = ALL_SHOP_PHONES[spin.key];
  // a strip of 40 phones, the winner at 34; the strip slides until it sits under the marker
  const strip = useMemo(() => {
    const list = [];
    for (let i = 0; i < 40; i++) list.push(i === 34 ? win : RANDOM_PHONE.phones[Math.floor(Math.random() * RANDOM_PHONE.phones.length)]);
    return list;
  }, [spin.at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setLanded(false);
    const t = setTimeout(() => setLanded(true), 3200);
    return () => clearTimeout(t);
  }, [spin.at]);
  if (!win) return null;
  return (
    <div className="spin-wrap" onPointerDown={(e) => e.stopPropagation()}>
      <div className="spin-box">
        <h2 className="s2-rainbow-title"><span>Random</span> Hacker</h2>
        <div className="spin-window">
          <div className="spin-strip" key={spin.at}>{strip.map((p, i) => <PhoneTile key={i} def={p} name={false} />)}</div>
          <i className="spin-marker" />
        </div>
        {landed ? (
          <div className="spin-win">
            <b style={{ color: TIER_BG[win.rarity][0] }}>{win.rarity.toUpperCase()}!</b>
            <h3>{win.model}</h3>
            <em>+${short(win.money)}/s</em>
            <button type="button" className="gp-buy" onClick={onClose}><b>AWESOME!</b></button>
          </div>
        ) : <b className="spin-rolling">Spinning…</b>}
      </div>
    </div>
  );
}

export function GotPhones({ got, onClose }) {
  return (
    <div className="spin-wrap" onPointerDown={(e) => e.stopPropagation()} onClick={onClose}>
      <div className="spin-box got" onClick={(e) => e.stopPropagation()}>
        <h2 className="s2-title gold">{got.title}</h2>
        <div className="got-row">
          {got.keys.map((k) => { const d = ALL_SHOP_PHONES[k] || ZONE_PHONE_BY_KEY[k]; return d && <PhoneTile key={k} def={d} money="ps" />; })}
          {got.cash > 0 && <div className="s2-tile cash"><CashArt kind="stack" /><b className="s2-tile-money">${short(got.cash)}</b></div>}
        </div>
        <small className="s2-note">Your new hackers are in your slots: tap one in your base to place it!</small>
        <button type="button" className="gp-buy" onClick={onClose}><b>OK!</b></button>
      </div>
    </div>
  );
}
