// The Shop, laid out like the reference: a green title bar with a red X, and a dark studded body that
// scrolls through FEATURED (the Limited Guardian Egg, the Pro Max Egg, the x2 Luck boost and the
// Random Phone), GEAR, PACKS, PASSES (x2 Egg Opening, x2 Money, VIP, Double Carry, Auto Train and the
// tools), MONEY, SPEED and CODES, with tabs down its right side that jump to each one.
// Everything is paid for with the dollars you earn in the game (the Money packs cost Speed).

import { useEffect, useRef, useState } from 'react';
import { formatMoney } from '../shared/gameData.js';
import { PASSES, STRENGTH_PACKS, MONEY_PACKS, POTIONS, GEAR, LUCK_BOOST, MORE_CASH, LIMITED } from '../game/systems/shopData.js';
import { GUARDIAN_EGG, PROMAX_EGG, RANDOM_PHONE, PACKS, TIER_BG, SECRET_PLUS } from '../game/entities/PhoneCatalog.js';
import { GiftIcon, ShopBoxIcon, CashStackIcon, SpeedShoeIcon } from './art.jsx';
import { Look3D, CrownArt, ShoeArt, CashArt } from './shopArt.jsx';
import { CloverCoin, ClockIcon, X2Coin, EggCrate, AutoHand, MoneyBag, SafeIcon, BigGift, QMark, YellowArrow, EggIcon, PhoneIcon } from './art2.jsx';
import './shop.css';
import './shop2.css';

const short = (n) => formatMoney(n).slice(1); // 1500000 -> 1.5M
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// The green buy button: a bill and the price in dollars (or a shoe and the price in Speed)
export function Buy({ price, speed, can = true, owned, label, onBuy, rainbow, className = '' }) {
  if (owned) return <button type="button" className="gp-buy owned" disabled><b>{label || 'OWNED'}</b></button>;
  return (
    <button type="button" className={`gp-buy ${can ? '' : 'poor'} ${rainbow ? 'best-deal' : ''} ${className}`} onClick={onBuy}>
      {speed ? <SpeedShoeIcon /> : <CashStackIcon />}<b>{label || (speed ? short(speed) : `$${short(price)}`)}</b>
    </button>
  );
}

export function Gift({ act }) {
  return <button type="button" className="gp-gift" onClick={() => act('gift')} aria-label="Gift"><GiftIcon /></button>;
}

// The window every popup shares: the title bar (its colours by theme), the red X, the body.
export function Popup({ title, icon, theme = 'rainbow', className = '', onClose, children, side, hint }) {
  return (
    <div className="gp-wrap" onPointerDown={(e) => e.stopPropagation()}>
      {side?.left}
      <div className={`gp ${className}`}>
        <div className="gp-top">
          <header className={`gp-bar ${theme}`}><i className="gp-ico">{icon}</i><h1>{title}</h1>{hint}</header>
          <button type="button" className="gp-x" onClick={onClose} aria-label="Close">X</button>
        </div>
        {children}
      </div>
      {side?.right}
    </div>
  );
}

// a phone on a card the colour of its rarity: its 3D picture, its chance, its name (and $/s)
export function PhoneTile({ def, chance, money, name = true, className = '' }) {
  const [a, b] = TIER_BG[def.rarity] || TIER_BG.Common;
  return (
    <div className={`s2-tile ${def.rarity.toLowerCase()} ${className}`} style={{ '--ta': a, '--tb': b }} title={`${def.brand} ${def.model} · ${def.rarity} · $${short(def.money)}/s`}>
      {def.rarity === 'Divine' && <i className="s2-divine">DIVINE</i>}
      {money && <b className="s2-tile-money">${short(def.money)}{money === 'ps' ? '/s' : ''}</b>}
      <Look3D look={{ phone: def.key }} />
      {chance != null && <b className="s2-tile-chance">{chance}%</b>}
      {name && <small className="s2-tile-name">{def.model.toUpperCase()}</small>}
    </div>
  );
}

// a deal: the gift button, the price, what you get under it
function Deal({ d, unit, can, act, onBuy }) {
  return (
    <div className="s2-deal">
      {d.was && <s className="s2-was">${short(d.was)}</s>}
      <div className="gp-row"><Gift act={act} /><Buy price={d.price} can={can} rainbow={d.rainbow} onBuy={onBuy} /></div>
      <b className="s2-deal-n">{d.n} {unit}{d.n > 1 ? 's' : ''}</b>
    </div>
  );
}

function EggCard({ egg, econ, cash, act, theme }) {
  const pity = econ.eggPity?.[egg.id] || 0;
  return (
    <section className={`s2-card s2-egg ${theme}`}>
      <i className="s2-new">NEW!</i>
      <div className="s2-egg-top">
        <div className="s2-egg-art"><Look3D look={{ style: egg.style, id: egg.id, color: egg.eggColor }} className="big" /></div>
        <div className="s2-egg-info">
          <h2 className="s2-title">{egg.title}</h2>
          <small className="s2-sub">Each egg opens into 1 of {egg.phones.length} hackers:</small>
          <div className="s2-tiles">{egg.phones.map((p) => <PhoneTile key={p.key} def={p} chance={p.chance} money={egg.id === 'guardian' ? 'ps' : null} />)}</div>
          {egg.line && <b className="s2-line">{egg.line}</b>}
          <b className="s2-pity">{egg.pity.text} <em>({pity}/{egg.pity.n})</em></b>
        </div>
      </div>
      <div className="s2-deals">{egg.deals.map((d) => <Deal key={d.n} d={d} unit="Egg" can={cash >= d.price} act={act} onBuy={() => act('buyEgg', egg.id, d.n)} />)}</div>
    </section>
  );
}

function LuckCard({ econ, cash, act }) {
  const left = econ.luckLeft || 0;
  return (
    <section className="s2-card s2-luck">
      <div className="s2-luck-art"><CloverCoin /></div>
      <div className="s2-luck-mid">
        <h2 className="s2-title">BOOST YOUR LUCK</h2>
        <div className="s2-x"><b>x1</b><YellowArrow /><b className="gold">x2</b></div>
        <small>Rarer hackers out of every egg you steal or buy!</small>
      </div>
      <div className="s2-luck-buy">
        <b className="s2-min">{left > 0 ? clock(left) : `${LUCK_BOOST.minutes} MIN`}</b>
        <small>{left > 0 ? 'ADD 15 MIN' : 'START x2'}</small>
        <Buy price={LUCK_BOOST.price} can={cash >= LUCK_BOOST.price} onBuy={() => act('buyLuck')} />
      </div>
    </section>
  );
}

function RandomCard({ econ, cash, act, onOdds }) {
  const left = Math.max(1, RANDOM_PHONE.pity - (econ.spinPity || 0));
  const best = RANDOM_PHONE.phones.filter((p) => ['Uncommon', 'Secret', 'Divine'].includes(p.rarity)).slice(-4);
  const show = [RANDOM_PHONE.phones[2], RANDOM_PHONE.phones[14], RANDOM_PHONE.phones[18], RANDOM_PHONE.phones[19]].filter(Boolean);
  return (
    <section className="s2-card s2-random">
      <i className="s2-new red">New!</i>
      <div className="s2-qs">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <i key={i} style={{ '--i': i }}><QMark color={['#ffffff', '#ffd23a', '#5ad8ff', '#7dff5a'][i % 4]} /></i>)}</div>
      <div className="s2-random-art"><span className="s2-rays" /><Look3D look={{ phone: 'r_18pm' }} className="big" /></div>
      <div className="s2-random-mid">
        <h2 className="s2-rainbow-title"><span>Random</span> Hacker</h2>
        <div className="s2-random-line"><b className="s2-price"><CashStackIcon />${short(RANDOM_PHONE.price)}</b><b>1 random phone from {RANDOM_PHONE.phones.length}!</b></div>
        <b className="s2-pity">Guaranteed Secret+ in {left} spin{left > 1 ? 's' : ''}</b>
        <div className="s2-tiles four">{(show.length ? show : best).map((p) => <PhoneTile key={p.key} def={p} chance={p.chance} />)}</div>
        <small className="s2-note">A Secret, Eternal or Divine hacker restarts it</small>
      </div>
      <div className="s2-random-buy">
        <button type="button" className={`gp-buy big ${cash >= RANDOM_PHONE.price ? '' : 'poor'}`} onClick={() => act('spinPhone')}><b>BUY</b></button>
        <button type="button" className="gp-buy odds" onClick={onOdds}><b>ODDS</b></button>
      </div>
    </section>
  );
}

function GearCard({ g, econ, cash, act }) {
  const owned = (g.gives || [g.id]).every((x) => econ.gear?.includes(x)) && econ.gear?.includes(g.gives ? g.gives[0] : g.id);
  return (
    <div className={`s2-card s2-gear ${g.theme}`}>
      <span className="s2-rays" />
      <h3>{g.title}</h3>
      <div className="s2-gear-art"><Look3D look={{ gear: g.id }} /></div>
      <b className="s2-gear-line">{g.line[0]}<br />{g.line[1]}</b>
      <div className="gp-row"><Gift act={act} /><Buy price={g.price} can={cash >= g.price} owned={owned} onBuy={() => act('buyGear', g.id)} /></div>
    </div>
  );
}

function PackCard({ p, econ, cash, act }) {
  const owned = !!econ.packs?.[p.id];
  return (
    <section className={`s2-card s2-pack ${p.theme}`}>
      <div className="s2-confetti" />
      <h2 className="s2-pack-title">{p.title}</h2>
      <i className="s2-pack-tag">PACK!</i>
      <div className="s2-pack-row">
        {p.phones.map((d) => (
          <div key={d.key} className="s2-pack-phone">
            <span className="s2-glow" /><Look3D look={{ phone: d.key }} /><b>{d.brand === 'Pear' ? '' : `${d.brand} `}{d.model.toUpperCase()}</b>
          </div>
        ))}
        <div className="s2-pack-cash"><CashArt kind="stack" /><b>${short(p.cash)}</b></div>
      </div>
      <div className="s2-pack-foot">
        <b className="s2-one">1 PER PLAYER!</b>
        <div className="gp-row"><Buy price={p.price} can={cash >= p.price} owned={owned} label={owned ? 'OWNED' : null} onBuy={() => act('buyPack', p.id)} /><Gift act={act} /></div>
      </div>
    </section>
  );
}

function PassCard({ title, line, art, theme, price, owned, can, onBuy, act }) {
  return (
    <div className={`s2-card s2-pass ${theme}`}>
      <span className="s2-rays" />
      <h3>{title}</h3>
      <div className="s2-pass-art">{art}</div>
      <b className="s2-pass-line">{line[0]}<br />{line[1]}</b>
      <div className="gp-row"><Gift act={act} /><Buy price={price} can={can} owned={owned} onBuy={onBuy} /></div>
    </div>
  );
}

// all 20 of the Random Phone, with their chances
function Odds({ onClose }) {
  return (
    <div className="s2-odds" onClick={onClose}>
      <div className="s2-odds-box" onClick={(e) => e.stopPropagation()}>
        <h2 className="s2-title">RANDOM HACKER ODDS</h2>
        <div className="s2-odds-grid">{RANDOM_PHONE.phones.map((p) => <PhoneTile key={p.key} def={p} chance={p.chance} money="ps" />)}</div>
        <button type="button" className="gp-buy red" onClick={onClose}><b>CLOSE</b></button>
      </div>
    </div>
  );
}

const TABS = [['featured', 'Featured', <EggIcon key="e" />], ['gear', 'Gear', <PhoneIcon key="p" />], ['packs', 'Packs', <BigGift key="g" />], ['passes', 'Passes', <CrownArt key="c" />], ['money', 'Money', <MoneyBag key="m" />], ['speed', 'Speed', <ShoeArt key="s" kind="one" />], ['codes', 'Codes', <BigGift key="b" box="#3ab0ff" />]];

export default function Shop({ ui, act, onClose }) {
  const body = useRef(null);
  const refs = Object.fromEntries(TABS.map(([k]) => [k, useRef(null)])); // eslint-disable-line react-hooks/rules-of-hooks
  const [code, setCode] = useState('');
  const [odds, setOdds] = useState(false);
  const econ = ui.econ || {};
  const stats = ui.stats || {};
  const cash = stats.cash || 0, speed = stats.strength || 0;
  const jump = (k) => { const el = refs[k]?.current; if (el) body.current?.scrollTo({ top: el.offsetTop - 6, behavior: 'smooth' }); };
  useEffect(() => { if (ui.shopSection) setTimeout(() => jump(ui.shopSection), 60); }, [ui.shopSection]); // eslint-disable-line react-hooks/exhaustive-deps
  const pass = (id) => PASSES.find((p) => p.id === id);
  const gear = (id) => GEAR.find((g) => g.id === id);
  const vip = pass('vip');
  const cashPotion = POTIONS.find((p) => p.id === MORE_CASH.potion);
  const cashLeft = econ.potions?.cash || 0;

  const tabs = (
    <nav className="gp-tabs s2-tabs">
      {TABS.map(([k, t, icon]) => <button type="button" key={k} className={`s2-tab-${k}`} onClick={() => jump(k)}><i>{icon}</i><span>{t}</span></button>)}
    </nav>
  );

  const passCard = (id, art) => {
    const p = pass(id);
    return <PassCard key={id} title={p.title} line={p.line} art={art} theme={p.theme} price={p.price} owned={econ.passes?.[id]} can={cash >= p.price} onBuy={() => act('buy', 'pass', id)} act={act} />;
  };

  return (
    <Popup title="Shop" icon={<ShopBoxIcon />} theme="green" className="shop s2" onClose={onClose} side={{ right: tabs }}>
      <div className="gp-body" ref={body}>
        <h2 ref={refs.featured} className="gp-sec gold">FEATURED</h2>
        <EggCard egg={GUARDIAN_EGG} econ={econ} cash={cash} act={act} theme="night" />
        <EggCard egg={PROMAX_EGG} econ={econ} cash={cash} act={act} theme="sunset" />
        <LuckCard econ={econ} cash={cash} act={act} />
        <RandomCard econ={econ} cash={cash} act={act} onOdds={() => setOdds(true)} />
        <div className="gp-grid two">
          {LIMITED.map((it) => {
            const left = econ.limitedLeft?.[it.id] ?? it.stock;
            return (
              <div key={it.id} className={`s2-card s2-limited ${it.theme}`}>
                <span className="s2-rays" />
                <i className="s2-new">{it.tag}</i>
                <b className="s2-left">{left.toLocaleString()} Left</b>
                <h3>{it.name}</h3>
                <Look3D look={{ limited: it }} className="big" />
                <b className="s2-amount"><em>${short(it.money)}/s</em></b>
                <div className="gp-row"><Gift act={act} /><Buy price={it.price} can={cash >= it.price && left > 0} label={left > 0 ? null : 'SOLD OUT'} onBuy={() => act('buy', 'limited', it.id)} /></div>
              </div>
            );
          })}
        </div>

        <h2 ref={refs.gear} className="gp-sec pink">GEAR</h2>
        <div className="gp-grid two">{GEAR.filter((g) => g.section === 'gear').map((g) => <GearCard key={g.id} g={g} econ={econ} cash={cash} act={act} />)}</div>

        <h2 ref={refs.packs} className="gp-sec orange">PACKS</h2>
        {PACKS.map((p) => <PackCard key={p.id} p={p} econ={econ} cash={cash} act={act} />)}

        <h2 ref={refs.passes} className="gp-sec gold">PASSES</h2>
        <div className="gp-grid two">
          {passCard('unbox', <ClockIcon />)}
          {passCard('cash', <X2Coin />)}
        </div>
        <section className="s2-card s2-vip">
          <span className="s2-rays" />
          <div className="s2-vip-art"><CrownArt /></div>
          <div className="s2-vip-mid">
            <h2 className="s2-title">{vip.title}</h2>
            <div className="s2-vip-perks">
              <div><CashStackIcon /><b><em>1.5x</em> Cash</b></div>
              <div><EggIcon color="#f4d8e8" spots="#c8a8b8" /><b><em className="sky">1.5x</em> Egg Opening</b></div>
              <div><CrownArt /><b>VIP <em className="gold">Crown</em> Tag</b></div>
              <div><CrownArt /><b><em className="gold">[VIP]</em> Chat Tag</b></div>
            </div>
          </div>
          <div className="s2-vip-buy">
            <b className="s2-forever">FOREVER!</b>
            <div className="gp-row"><Gift act={act} /><Buy price={vip.price} can={cash >= vip.price} owned={econ.passes?.vip} onBuy={() => act('buy', 'pass', 'vip')} /></div>
          </div>
        </section>
        <div className="gp-grid two">
          {passCard('carry', <EggCrate />)}
          {passCard('autotrain', <AutoHand />)}
        </div>
        <div className="s2-center">{[gear('combo')].map((g) => <GearCard key={g.id} g={g} econ={econ} cash={cash} act={act} />)}</div>
        <div className="gp-grid two">{['ban', 'freeze'].map((id) => <GearCard key={id} g={gear(id)} econ={econ} cash={cash} act={act} />)}</div>

        <h2 ref={refs.money} className="gp-sec lime">MONEY</h2>
        <p className="gp-note">Trade some of your Speed for dollars!</p>
        <div className="gp-grid three">
          {MONEY_PACKS.map((p, i) => (
            <div key={p.id} className={`s2-card s2-money ${p.wide ? 'wide' : ''}`}>
              <span className="s2-rays" />
              <div className="s2-money-art">{i === 3 ? <MoneyBag /> : i === 4 ? <SafeIcon /> : <CashArt kind={p.art} />}</div>
              <b className="s2-amount">${p.amount.toLocaleString()}</b>
              <div className="gp-row"><Gift act={act} /><Buy speed={p.strength} can={speed >= p.strength} onBuy={() => act('buy', 'money', p.id)} /></div>
            </div>
          ))}
        </div>
        <section className="s2-card s2-more">
          <div className="s2-more-art"><CashArt kind="stacks" /></div>
          <div className="s2-more-mid">
            <h2 className="s2-title"><em>MORE</em> CASH!</h2>
            <div className="s2-x"><b>x1</b><YellowArrow /><b className="gold">x2</b></div>
          </div>
          <div className="s2-more-buy">
            <b className="s2-min">{cashLeft > 0 ? clock(cashLeft) : '15 MIN'}</b>
            <Buy price={cashPotion.price} can={cash >= cashPotion.price} onBuy={() => act('buy', 'potion', 'cash')} />
          </div>
        </section>

        <h2 ref={refs.speed} className="gp-sec blue">SPEED</h2>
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

        <h2 ref={refs.codes} className="gp-sec purple">CODES</h2>
        <section className="s2-card s2-codes">
          <span className="s2-rays" />
          <div className="s2-codes-art"><BigGift /></div>
          <div className="s2-codes-mid">
            <h2 className="s2-title gold">Know a secret code?</h2>
            <b className="s2-green">Type it in for free gifts!</b>
            <form onSubmit={(e) => { e.preventDefault(); act('redeem', code); setCode(''); }}>
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Type code here" maxLength={24} />
              <button type="submit" className="gp-buy"><b>Redeem</b></button>
            </form>
            <small className="s2-note">One use per player!</small>
          </div>
        </section>
      </div>
      {odds && <Odds onClose={() => setOdds(false)} />}
    </Popup>
  );
}

export { SECRET_PLUS };
