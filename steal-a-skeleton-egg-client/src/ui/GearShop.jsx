// The Hammer Shop and the Aura Shop: the popups of the two stalls in the Starting Place. A row of
// cards you scroll sideways, each with the item's name and rarity, its 3D picture on bright rays, what
// it does (damage per hit / strength multiplier) and its button: the price (green when you can
// afford it, red when you can't), EQUIP once you own it, or EQUIPPED. Bought with your cash.

import { useEffect, useRef, useState } from 'react';
import { formatMoney, RARITY_COLOR } from '../shared/gameData.js';
import { HAMMER_SHOP, AURA_SHOP } from '../game/systems/shopData.js';
import { hammerIcon, auraIcon } from './gearIcons.js';
import { FlexIcon } from './art.jsx';
import './gearshop.css';

const short = (n) => formatMoney(n).slice(1);

export default function GearShop({ kind, ui, act, onClose }) {
  const hammer = kind === 'hammer';
  const items = hammer ? HAMMER_SHOP : AURA_SHOP;
  const econ = ui.econ || {};
  const cash = ui.stats?.cash || 0;
  const owned = new Set(hammer ? econ.hammers || ['starter'] : econ.auras || []);
  const equipped = hammer ? econ.hammer || 'starter' : econ.aura || '';
  const row = useRef(null);
  const [bar, setBar] = useState({ left: 0, width: 1 });
  const onScroll = () => {
    const el = row.current;
    if (!el) return;
    const w = el.clientWidth / el.scrollWidth;
    setBar({ left: (el.scrollLeft / el.scrollWidth) * 100, width: w * 100 });
  };
  useEffect(() => { onScroll(); const r = () => onScroll(); window.addEventListener('resize', r); return () => window.removeEventListener('resize', r); }, []);
  const next = items.find((it) => !owned.has(it.id)); // the arrow points at the next one to get

  return (
    <div className="popup-wrap" onPointerDown={(e) => e.stopPropagation()}>
      <div className={`popup gear-shop ${kind}`}>
        <header className={hammer ? 'blue' : 'purple'}><h1>{hammer ? 'Hammer Shop' : 'Aura Shop'}</h1><button type="button" className="close" onClick={onClose}>✕</button></header>
        <div className="gear-body">
          <div className="gear-row" ref={row} onScroll={onScroll}>
            {items.map((it) => {
              const has = owned.has(it.id), on = equipped === it.id, can = cash >= it.price;
              return (
                <div key={it.id} className={`gear-card ${on ? 'on' : ''}`} style={{ '--c1': it.bg[0], '--c2': it.bg[1] }}>
                  <b className="g-name">{it.name}</b>
                  <span className="g-rarity" style={{ color: RARITY_COLOR[it.rarity] }}>{it.rarity}</span>
                  <div className="g-art"><img src={hammer ? hammerIcon(it.id) : auraIcon(it)} alt="" draggable="false" /></div>
                  <div className="g-stat">
                    {hammer ? <img className="g-mini" src={hammerIcon('starter')} alt="" /> : <span className="g-flex"><FlexIcon /></span>}
                    {hammer ? <><em>{short(it.damage)}</em> Damage</> : <><em>x{it.mult}</em> Strength</>}
                    {next === it && !has && <i className="g-arrow" aria-hidden="true">⬇</i>}
                  </div>
                  <div className="g-buy">
                    {on ? <button type="button" className="g-btn grey" disabled>EQUIPPED</button>
                      : has ? <button type="button" className="g-btn blue" onClick={() => act(hammer ? 'equipHammer' : 'equipAura', it.id)}>EQUIP</button>
                        : <button type="button" className={`g-btn green ${can ? '' : 'poor'}`} onClick={() => act(hammer ? 'buyHammer' : 'buyAura', it.id)}>${short(it.price)}</button>}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="gear-scroll"><i style={{ left: `${bar.left}%`, width: `${Math.max(12, bar.width)}%` }} /></div>
        </div>
      </div>
    </div>
  );
}
