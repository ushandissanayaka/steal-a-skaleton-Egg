// The Phone Index, like the reference: a blue title bar, then a page for every stage, one under the
// other: the stage's picture with its name, its 8 phones as cards the colour of their rarity (found
// ones in 3D, the rest a dark silhouette under "???") and how many you have found (n/8). On the
// right: the chosen phone (its picture, name, rarity and $/s), its rewards and CLAIM; along the
// bottom CLAIM ALL. A phone is found when one hatches out of an egg in your base.

import { useState } from 'react';
import { ZONES, formatMoney } from '../shared/gameData.js';
import { ZONE_BOX_STYLE } from '../game/entities/BlockStage.js';
import { ZONE_PHONES, ZONE_PHONE_BY_KEY, TIER_BG } from '../game/entities/PhoneCatalog.js';
import { dexReward, dexZoneReward } from '../game/systems/shopData.js';
import { BlueBookIcon, CashStackIcon, SpeedShoeIcon } from './art.jsx';
import { Look3D } from './shopArt.jsx';
import { Popup } from './Shop.jsx';
import './shop2.css';

const short = (n) => formatMoney(n).slice(1);
const ALL = Object.values(ZONE_PHONES).flat();

// each stage's picture: its sky over its ground, its egg standing in the middle
function StageArt({ z }) {
  const zone = ZONES[z - 1];
  const g = zone.ground || ['#4ccb3c', '#3a9a2a'];
  const sky = { 5: '#3a6a5a', 7: '#5a2a1a', 10: '#2a1a5a' }[z] || '#7ad8ff';
  return (
    <div className="dx-art" style={{ '--sky': sky, '--g1': g[0], '--g2': g[1] || g[0] }}>
      <b>{zone.name.split(' ').slice(-1)[0]}</b>
      <span className="dx-sun" />
      <Look3D look={{ style: ZONE_BOX_STYLE[z], id: `dx${z}`, color: g[0] }} />
    </div>
  );
}

export default function PhoneIndex({ ui, act, onClose }) {
  const econ = ui.econ || {};
  const dex = econ.dex || {};
  const found = Object.keys(dex).length;
  const [sel, setSel] = useState(Object.keys(dex)[0] || ZONE_PHONES[1][0].key);
  const def = ZONE_PHONE_BY_KEY[sel];
  const rec = dex[sel];
  const rw = dexReward(def);
  const unclaimed = econ.dexUnclaimed || 0;
  return (
    <Popup title="Phone Index" icon={<BlueBookIcon />} theme="sky" className="s2 dex" onClose={onClose}
      hint={<span className="ix-progress"><b className="pct">{Math.floor((found / ALL.length) * 100)}% complete</b><small>{found}/{ALL.length} found</small></span>}>
      <div className="dx-layout">
        <div className="dx-main">
          <div className="gp-body dx-list">
            {ZONES.map((zone) => {
              const z = zone.id, list = ZONE_PHONES[z] || [];
              const n = list.filter((p) => dex[p.key]).length;
              const done = n === list.length, claimed = econ.dexZones?.[z];
              return (
                <section key={z} className="dx-stage">
                  <StageArt z={z} />
                  <div className="dx-right">
                    <div className="dx-grid">
                      {list.map((p) => {
                        const r = dex[p.key];
                        const [a, b] = TIER_BG[p.rarity];
                        return (
                          <button type="button" key={p.key} className={`dx-card ${p.rarity.toLowerCase()} ${sel === p.key ? 'sel' : ''} ${r ? 'got' : ''}`} style={{ '--ta': a, '--tb': b }} onClick={() => setSel(p.key)}>
                            <b className="dx-name">{r ? p.model : '???'}</b>
                            <Look3D look={{ phone: p.key }} className={r ? '' : 'shadow'} />
                            <i className="dx-shine" />
                            {r && !r.claimed && <em className="bang">!</em>}
                          </button>
                        );
                      })}
                    </div>
                    <div className="dx-count">
                      <i style={{ width: `${(n / list.length) * 100}%` }} /><b>{n}/{list.length}</b>
                      {done && !claimed && <button type="button" className="gp-buy small" onClick={() => act('claimDexZone', z)}><b>+${short(dexZoneReward(z))}</b></button>}
                      {claimed && <small className="dx-done">COMPLETE!</small>}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
          <button type="button" className={`gp-buy dx-claim-all ${unclaimed ? '' : 'grey'}`} onClick={() => act('claimAllDex')}><CashStackIcon /><b>CLAIM ALL{unclaimed ? ` (${unclaimed})` : ''}!</b></button>
        </div>
        <aside className="dx-side">
          <div className="dx-detail" style={{ '--ta': TIER_BG[def.rarity][0], '--tb': TIER_BG[def.rarity][1] }}>
            <Look3D look={{ phone: def.key }} className={`big ${rec ? '' : 'shadow'}`} />
            <b className="dx-dname">{rec ? def.model : '???'}</b>
            <span className={`dx-rarity ${def.rarity.toLowerCase()}`}>{def.rarity}</span>
            <b className="dx-money">${short(def.money)}/s</b>
            <small>Stage {def.zone}: {ZONES[def.zone - 1].name} · {def.chance}%</small>
          </div>
          <div className="dx-rewards">
            <b>Rewards:</b>
            <div className="ix-rw">
              <div><CashStackIcon /><b>${short(rw.cash)}</b></div>
              <div><SpeedShoeIcon /><b>+{short(rw.speed)}</b></div>
            </div>
            {rec
              ? <button type="button" className={`gp-buy ${rec.claimed ? 'owned' : ''}`} disabled={rec.claimed} onClick={() => act('claimDex', sel)}><b>{rec.claimed ? 'CLAIMED' : 'CLAIM!'}</b></button>
              : <button type="button" className="gp-buy grey" disabled><b>HATCH IT!</b></button>}
          </div>
        </aside>
      </div>
    </Popup>
  );
}
