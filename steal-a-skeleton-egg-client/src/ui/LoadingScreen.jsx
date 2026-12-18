// The game's loading page (index.html draws the same page before this code has downloaded, and this
// takes over at once): the game's picture blurred behind, its icon, title and "User Created Game",
// and at the bottom what it is doing now ("Building the world", "Joining a server"...) over a bar
// that follows the real loading. When the game is ready it fades straight into the game.

import { useEffect, useState } from 'react';
import { useUi } from './store.js';
import { removeBootScreen } from './boot.js';

export default function LoadingScreen() {
  const ui = useUi();
  const [gone, setGone] = useState(false);
  const playing = ui.phase === 'playing';
  useEffect(() => { removeBootScreen(); }, []);
  useEffect(() => {
    if (!playing) return undefined;
    const t = setTimeout(() => setGone(true), 700); // after the fade
    return () => clearTimeout(t);
  }, [playing]);
  if (gone) return null;
  const failed = ui.phase === 'failed';
  const pct = Math.max(3, Math.round((playing ? 1 : ui.loading?.progress || 0) * 100));
  return (
    <div className={`ld ${playing ? 'out' : ''}`} role="status">
      <div className="ld-bg" />
      <div className="ld-shade" />
      <div className="ld-center">
        <div className="ld-icon"><img src="./loading/icon.jpg" alt="" /><i /><i /><i /></div>
        <h1 className="ld-title">
          Steal a Skeleton Egg
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#22c55e" /><path d="M7 12.5 L10.5 16 L17.5 8.5" stroke="#fff" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </h1>
        <p className="ld-sub">User Created Game</p>
        <div className="ld-dots"><i /><i /><i /></div>
      </div>
      <div className="ld-bottom">
        <div className={`ld-status ${failed ? 'err' : ''}`}>{failed ? `Could not start: ${ui.error}` : (ui.loading?.text || 'Loading')}</div>
        {!failed && <div className="ld-bar"><b style={{ width: `${pct}%` }} /></div>}
      </div>
    </div>
  );
}
