// Offline Cash (opens by itself when you come back: what your frame earned while you were away, to
// Claim or take 2x) and Playtime Gifts (12 gifts a day unlocked by playtime, opened from the gift
// button on the right, which counts down to the next one).

import { formatMoney } from '../shared/gameData.js';
import { PLAYTIME_GIFTS } from '../game/systems/shopData.js';
import { FlexIcon } from './art.jsx';

const O = '#16131f';
// $2.8K, $11.2K, $167K: one decimal below 100, like the reference
const cash = (n) => (n >= 1e3 && n < 1e5 ? `${(n / 1e3).toFixed(1).replace(/.0$/, '')}K` : formatMoney(n));
const COLORS = {
  pink: ['#ff6ab8', '#e8389a', '#ffffff', '#e6e6ee'],
  orange: ['#ffa53a', '#f07a1a', '#ffffff', '#e6e6ee'],
  red: ['#ff4a4a', '#d0202a', '#ffffff', '#e6e6ee'],
  gold: ['#ffd23a', '#f0a81a', '#9a5ae8', '#7a3ad0'],
};

export function GiftBox({ color = 'pink', clock = false }) {
  const [a, b, bow, bow2] = COLORS[color];
  return (
    <svg viewBox="0 0 100 92" className="gift-box">
      <path d="M50 26 Q30 2 22 14 Q18 24 50 26 Q82 24 78 14 Q70 2 50 26" fill={bow} stroke={O} strokeWidth="4" strokeLinejoin="round" />
      <path d="M50 26 Q38 12 30 16 Q32 22 50 26 Z M50 26 Q62 12 70 16 Q68 22 50 26 Z" fill={bow2} />
      <rect x="10" y="26" width="80" height="20" rx="4" fill={a} stroke={O} strokeWidth="4" />
      <rect x="16" y="44" width="68" height="42" rx="4" fill={b} stroke={O} strokeWidth="4" />
      <rect x="16" y="46" width="68" height="8" fill="#000" opacity="0.15" />
      <rect x="43" y="26" width="14" height="60" fill={bow} stroke={O} strokeWidth="3" />
      <rect x="14" y="29" width="72" height="5" rx="2" fill="#fff" opacity="0.35" />
      {clock && (
        <g transform="translate(70 66)">
          <circle r="17" fill="#ffffff" stroke={O} strokeWidth="4" />
          <path d="M0 -9 V0 L7 5" stroke={O} strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

const sparkle = <svg viewBox="0 0 20 20" className="spark"><path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z" fill="#fff" stroke={O} strokeWidth="1.5" /></svg>;

export const clock = (s) => {
  s = Math.max(0, Math.ceil(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
};

export function OfflineCash({ offline, act }) {
  return (
    <div className="popup-wrap" onPointerDown={(e) => e.stopPropagation()}>
      <div className="popup offline">
        <header className="green"><h1>Offline Cash</h1></header>
        <div className="offline-body">
          <div className="rays" />
          <b className="earned">You earned:</b>
          <div className="cash-pile">
            <svg viewBox="0 0 220 120">
              {[0, 1, 2, 3].map((i) => (
                <g key={i} transform={`translate(${110 - i * 4} ${80 - i * 14}) rotate(${-14 + i * 2})`}>
                  <rect x="-90" y="-26" width="180" height="52" rx="6" fill={i === 3 ? '#8ff09a' : '#5fd06a'} stroke={O} strokeWidth="5" />
                  {i === 3 && <><ellipse cx="0" cy="0" rx="22" ry="16" fill="#5fd06a" /><rect x="-16" y="-26" width="32" height="52" fill="#ffc21a" stroke={O} strokeWidth="4" /></>}
                </g>
              ))}
            </svg>
            <span className="amount">{formatMoney(offline.amount)}</span>
          </div>
          <div className="offline-buttons">
            <button type="button" className="claim-btn" onClick={() => act('claimOffline', false)}>Claim</button>
            <button type="button" className="double-btn" onClick={() => act('claimOffline', true)}>
              <FlexIcon />{formatMoney(offline.price).slice(1)}<em>2x</em>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PlaytimeGifts({ gifts, act, onClose }) {
  const secs = gifts?.secs || 0;
  const claimed = new Set(gifts?.claimed || []);
  const resetIn = (gifts?.resetIn || 0) / 1000;
  return (
    <div className="popup-wrap" onPointerDown={(e) => e.stopPropagation()}>
      <div className="playtime">
        <h1>Playtime Gifts!</h1>
        <button type="button" className="round-close" onClick={onClose}>✕</button>
        <b className="pt-sub">Get FREE rewards for playing!</b>
        <span className="pt-count">{claimed.size}/{PLAYTIME_GIFTS.length} Gifts Claimed</span>
        <div className="pt-grid">
          {PLAYTIME_GIFTS.map((g, i) => {
            const ready = secs >= g.at && !claimed.has(i);
            const done = claimed.has(i);
            return (
              <button type="button" key={i} className={`pt-gift ${ready ? 'ready' : ''} ${done ? 'done' : ''}`} onClick={() => act('claimGift', i)} disabled={!ready}>
                <span className="sp1">{sparkle}</span><span className="sp2">{sparkle}</span>
                <GiftBox color={g.color} />
                <i className="pt-time">{done ? '✔' : ready ? 'CLAIM!' : clock(g.at - secs)}</i>
                <em>{cash(g.cash)}</em>
              </button>
            );
          })}
        </div>
        <p className="pt-reset">Resets in {Math.floor(resetIn / 3600)}h {Math.floor((resetIn % 3600) / 60)}m - your playtime keeps counting if you leave!</p>
      </div>
    </div>
  );
}

// The button on the right: a gift with a clock, counting down to the next gift (or "CLAIM!").
export function GiftButton({ gifts, onOpen }) {
  const secs = gifts?.secs || 0;
  const claimed = new Set(gifts?.claimed || []);
  const ready = PLAYTIME_GIFTS.some((g, i) => secs >= g.at && !claimed.has(i));
  const next = PLAYTIME_GIFTS.find((g, i) => !claimed.has(i) && secs < g.at);
  return (
    <button type="button" className="side-btn gifts" aria-label="Playtime Gifts" onClick={onOpen}>
      <GiftBox color="pink" clock />
      <small className={ready ? 'ready' : ''}>{ready ? 'CLAIM!' : next ? clock(next.at - secs) : 'DONE'}</small>
    </button>
  );
}
