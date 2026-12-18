// Touch controls for phones and tablets: a joystick to walk (bottom left), Jump, and an E button that
// does what E does (take a hatched pet and ride it, or get off). Turning the camera is a one-finger
// drag on the screen, zoom is a pinch, and a tap swings the hammer. Shown only on touch screens, and
// hidden while a popup or panel is open (so they never cover its buttons).

import { useEffect, useRef, useState } from 'react';
import { useUi } from './store.js';
import './mobile.css';

const RADIUS = 52; // how far the knob can move from the centre (CSS px)

export const isTouchDevice = () => typeof window !== 'undefined'
  && (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0);

function Joystick({ input }) {
  const base = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef(null);

  const move = (e) => {
    const r = base.current.getBoundingClientRect();
    let x = e.clientX - (r.left + r.width / 2);
    let y = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(x, y);
    if (d > RADIUS) { x = (x / d) * RADIUS; y = (y / d) * RADIUS; }
    setKnob({ x, y });
    if (input()) input().joy.set(x / RADIUS, -y / RADIUS); // y up = forward
  };
  const stop = () => {
    active.current = null;
    setKnob({ x: 0, y: 0 });
    input()?.joy.set(0, 0);
  };

  return (
    <div
      ref={base}
      className="joystick"
      onPointerDown={(e) => { active.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
      onPointerMove={(e) => { if (active.current === e.pointerId) move(e); }}
      onPointerUp={stop}
      onPointerCancel={stop}
    >
      <i className="joystick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}

// Works held either way: upright phones get their own layout (mobile.css), so no "turn your phone" block.
export default function MobileControls({ game }) {
  const [touch] = useState(isTouchDevice);
  const ui = useUi();
  const covered = !!(ui.popup || ui.upgrade || ui.offline);
  const input = () => game.current?.input;
  useEffect(() => { if (covered) input()?.joy.set(0, 0); }, [covered]); // let go of the joystick when a popup opens
  if (!touch || ui.phase !== 'playing' || covered) return null;

  const action = (down) => {
    game.current?.hunt?.setTakeHold(down); // held like E: climb onto the pet (or tap to get off)
  };

  return (
    <div className="mobile-controls">
      <Joystick input={input} />
      <button
        type="button" className="touch-btn action" aria-label="Action"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); action(true); }}
        onPointerUp={() => action(false)} onPointerCancel={() => action(false)}
      >
        <span>E</span>
      </button>
      <button type="button" className="touch-btn jump" aria-label="Jump" onPointerDown={() => input()?.jump()}>
        <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l7 8h-4v8H9v-8H5z" fill="#fff" /></svg>
      </button>
      {ui.econ?.tool && (
        // a tool in your hand (the bat): swing it without having to tap the world
        <button type="button" className="touch-btn swing" aria-label="Swing" onPointerDown={() => game.current?.hunt?.useTool?.()}>
          <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 2.5l2 2-11 12.5-3.5-3.5zM6 15l3 3-3.2 3.2a1.4 1.4 0 01-2-2z" fill="#fff" stroke="#14141a" strokeWidth="1.2" strokeLinejoin="round" /></svg>
        </button>
      )}
    </div>
  );
}
