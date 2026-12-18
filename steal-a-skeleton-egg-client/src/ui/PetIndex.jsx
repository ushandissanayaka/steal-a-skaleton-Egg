// The Index, like the reference video's: a blue title bar with the book, "x% complete" and "n/N
// discovered", a scrolling list of the stages (a coloured bar with its name and how many of its boxes
// you have found, then its boxes as cards: found ones in 3D, the rest a dark silhouette with "???"),
// and on the right the chosen box: its picture, rarity, its rewards (dollars and Speed) and CLAIM (or
// FIND IT, which tells you whose stage it is in). CLAIM ALL and "n / 12 Stages" along the bottom.

import { useState } from 'react';
import { ZONES, ZONE_BOXES, formatMoney } from '../shared/gameData.js';
import { ZONE_BOX_STYLE } from '../game/entities/BlockStage.js';
import { BOX_KINDS, boxIndexReward, boxZoneReward } from '../game/systems/BoxHunt.js';
import { BlueBookIcon, CashStackIcon, SpeedShoeIcon } from './art.jsx';
import { Look3D } from './shopArt.jsx';
import { Popup } from './Shop.jsx';

const short = (n) => formatMoney(n).slice(1);
const TOTAL = Object.keys(BOX_KINDS).length;
const look = (k) => ({ style: ZONE_BOX_STYLE[k.zone], id: k.id, color: k.color });
// each stage's row in a colour of its ground, made bright
const tint = (z) => z.ground?.[0] || '#5fd84a';

export default function PetIndex({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const found = econ.found || {};
  const have = Object.keys(found).filter((id) => BOX_KINDS[id]).length;
  const [sel, setSel] = useState(Object.keys(found)[0] || ZONE_BOXES[1][0].id);
  const k = BOX_KINDS[sel];
  const rec = found[sel];
  const rw = boxIndexReward(k);
  const stagesDone = ZONES.filter((z) => (ZONE_BOXES[z.id] || []).every((b) => found[b.id])).length;
  const pct = Math.floor((have / TOTAL) * 100);

  return (
    <Popup title="Index" icon={<BlueBookIcon />} theme="sky" className="index" onClose={onClose}
      hint={<span className="ix-progress"><b className="pct">{pct}% complete</b><small>{have}/{TOTAL} discovered</small></span>}>
      <div className="ix-layout">
        <div className="ix-main">
          <div className="gp-body ix-list">
            {ZONES.map((z) => {
              const kinds = ZONE_BOXES[z.id] || [];
              const n = kinds.filter((b) => found[b.id]).length;
              const done = n === kinds.length, claimed = econ.foundZones?.[z.id];
              return (
                <section key={z.id} className="ix-zone" style={{ '--zc': tint(z) }}>
                  <div className="ix-bar">
                    <b>{z.name}</b>
                    <span className="ix-count"><i style={{ width: `${(n / kinds.length) * 100}%` }} /><b>{n}/{kinds.length}</b></span>
                    {done && !claimed && <button type="button" className="gp-buy small" onClick={() => act('claimBoxZone', z.id)}><b>+${short(boxZoneReward(z.id))}</b></button>}
                  </div>
                  <div className="ix-cards">
                    {kinds.map((b) => {
                      const r = found[b.id];
                      return (
                        <button type="button" key={b.id} className={`ix-card ${sel === b.id ? 'sel' : ''} ${r ? 'got' : ''}`} onClick={() => setSel(b.id)}>
                          <Look3D look={look({ ...b, zone: z.id })} className={r ? '' : 'shadow'} />
                          <b>{r ? b.name : '???'}</b>
                          {r && !r.claimed && <em className="bang">!</em>}
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
          <div className="ix-foot">{stagesDone} / {ZONES.length} Stages</div>
        </div>
        <aside className="ix-side">
          <div className="ix-detail" style={{ '--zc': tint(ZONES[k.zone - 1]) }}>
            <b className="ix-name">{rec ? k.name : '???'}</b>
            <span className={`ix-rarity ${k.rarity.toLowerCase()}`}>{k.rarity}</span>
            <Look3D look={look(k)} className={`big ${rec ? '' : 'shadow'}`} />
            {!rec && <b className="ix-q">???</b>}
          </div>
          <div className="ix-rewards">
            <b>Rewards:</b>
            <div className="ix-rw">
              <div><CashStackIcon /><b>${short(rw.cash)}</b></div>
              <div><SpeedShoeIcon /><b>+{short(rw.speed)}</b></div>
            </div>
            {rec
              ? <button type="button" className={`gp-buy ${rec.claimed ? 'owned' : ''}`} disabled={rec.claimed} onClick={() => act('claimBox', sel)}><b>{rec.claimed ? 'CLAIMED' : 'CLAIM!'}</b></button>
              : <button type="button" className="gp-buy grey" onClick={() => act('findBox', sel)}><b>FIND IT</b></button>}
          </div>
          <button type="button" className={`gp-buy claim-all ${econ.unclaimed ? '' : 'grey'}`} onClick={() => act('claimAllBoxes')}><b>CLAIM ALL{econ.unclaimed ? ` (${econ.unclaimed})` : ''}</b></button>
        </aside>
      </div>
    </Popup>
  );
}
