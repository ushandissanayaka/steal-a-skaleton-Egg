// The Crab Event's DJ, on the screen: while the DJ plays, the whole screen is washed in soft colours
// that slowly turn round, and on every beat of the DJ track a colour flashes over it and dies away
// before the next one (a bigger flash on the first beat of every bar). It follows the track's own beat
// (sound.raveBeat), so the flashes land on the music. It fades in and out with the DJ.
import { useEffect, useRef } from 'react';
import { sound } from '../game/systems/Sound.js';

const BEAT_MS = 60000 / 138;   // (the DJ track's tempo, used until its sound has started)
const COLORS = ['#ff2a8a', '#2ae0ff', '#7aff2a', '#a04aff', '#ffb21a', '#ff3a3a', '#3a6aff', '#ffe14a'];

export default function DjScreen({ on }) {
  const root = useRef(null), wash = useRef(null), flash = useRef(null);
  const onRef = useRef(on);
  onRef.current = on;
  useEffect(() => {
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, level = 0, last = performance.now(), lastBeat = -1, shown = '';
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      level += ((onRef.current ? 1 : 0) - level) * Math.min(1, dt * (onRef.current ? 2 : 3));
      const el = root.current;
      if (!el) return;
      if (level < 0.01) { if (shown !== 'off') { shown = 'off'; el.style.opacity = '0'; } return; }
      shown = '';
      el.style.opacity = level.toFixed(3);
      const beat = sound.raveBeat?.() ?? now / BEAT_MS;
      const n = Math.floor(beat), f = beat - n;
      if (n !== lastBeat) {                                   // a new beat: the next colour
        lastBeat = n;
        flash.current.style.background = `radial-gradient(circle at 50% 50%, transparent 25%, ${COLORS[n % COLORS.length]} 100%), ${COLORS[(n + 3) % COLORS.length]}`;
      }
      const bar = n % 4 === 0 ? 1.35 : 1;
      const k = calm ? 0.35 : Math.pow(1 - f, 2.2) * bar;   // bright on the beat, gone before the next
      flash.current.style.opacity = (0.06 + k * 0.24).toFixed(3);
      wash.current.style.transform = `rotate(${(beat * 6) % 360}deg) scale(2)`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="dj-screen" ref={root} aria-hidden="true">
      <div className="dj-wash" ref={wash} />
      <div className="dj-flash" ref={flash} />
    </div>
  );
}
