// Fits the HUD and the popups to any screen: phones (either way up), tablets and small windows.
//
// It measures the screen and sets, on <html>:
//   --ui     how big the HUD's buttons are
//   --pop    how big the popups are (always small enough to fit whole on the screen)
//   --pop3   how big the chunky windows are (Shop, Index, Troll, Free Egg, Trade)
//   --touch  how big the joystick and the touch buttons are
//   --safe-top / --safe-left / --safe-right  room kept for notches and Boxity's toolbar
// and the classes "touch" (a touch screen) and "portrait" / "landscape". mobile.css lays the screen
// out from these, so nothing overlaps and nothing runs off the edge.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// The HUD's icons and words drawn this much bigger than the fitted size (a computer, a touch screen)
const BIG = { desk: 1.3, touch: 1.2 };

export const isTouch = () => typeof window !== 'undefined'
  && (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0);

function fit() {
  const vv = window.visualViewport;
  const w = Math.round(vv?.width || window.innerWidth), h = Math.round(vv?.height || window.innerHeight);
  const touch = isTouch();
  const portrait = h > w;
  // --pop3: the size of the chunky windows (Shop, Index, Troll, Free Egg, Trade). They are laid out at
  // their own width (up to 640px, never wider than the screen at this size), then scaled by it
  let ui, pop, pop3;
  if (!touch) {
    // a computer (or any window with a mouse): small windows get the phone-like sizes too
    ui = clamp(Math.min(w / 1400, h / 820) * BIG.desk, 0.62, 1.3);
    pop = clamp(Math.min(w / 1000, h / 700), 0.5, 1);
    pop3 = clamp(Math.min(w / 760, h / 720), 0.6, 1.15);
  } else if (portrait) {
    // a phone held upright: the HUD follows the screen's width (a thumb's reach), big enough to tap
    ui = clamp((w / 430) * BIG.touch * 0.83, 0.68, 1.1);
    pop = clamp(Math.min(w / 720, h / 1150), 0.42, 1);
    pop3 = clamp(w / 560, 0.6, 1.05);
  } else {
    // on its side: the HUD follows the screen's height, so its columns fit above the joystick
    ui = clamp((h / 500) * BIG.touch * 0.83, 0.6, 1.05);
    pop = clamp(Math.min(w / 1000, h / 720), 0.42, 1);
    pop3 = clamp(Math.min(w / 760, h / 560), 0.6, 1.05);
  }
  const t = clamp(Math.min(w, h) / 520, 0.62, 1);
  const root = document.documentElement;
  root.style.setProperty('--ui', ui.toFixed(3));
  root.style.setProperty('--pop', pop.toFixed(3));
  root.style.setProperty('--pop3', pop3.toFixed(3));
  root.style.setProperty('--touch', t.toFixed(3));
  root.style.setProperty('--vw', `${w}px`);
  root.style.setProperty('--vh', `${h}px`);
  root.classList.toggle('touch', touch);
  root.classList.toggle('portrait', portrait);
  root.classList.toggle('landscape', !portrait);
}

export function startResponsive() {
  fit();
  let raf = 0;
  const again = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); };
  window.addEventListener('resize', again);
  window.addEventListener('orientationchange', () => setTimeout(fit, 250)); // some phones report the new size late
  window.visualViewport?.addEventListener('resize', again);
}
