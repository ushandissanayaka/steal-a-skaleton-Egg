import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { bloxity } from './bloxity/bloxity.js';
import './index.css';
import './ui/layout.css'; // where every HUD group sits on every screen
import './ui/responsive.css'; // phones either way up, small windows, and the windows' sizes
import './ui/round3d.css'; // last: rounded corners and the 3D look on every popup and button
import { startResponsive } from './ui/responsive.js';
import { startSound } from './game/systems/Sound.js';
import { uiStore } from './ui/store.js';

// dev server only: lets a test script open any popup (window.__ui.set({ popup: 'shop' }))
if (import.meta.env.DEV) window.__ui = uiStore;

// fit the HUD and popups to this screen, and keep fitting them as it turns or resizes
startResponsive();
// the music and sound effects start on the first tap / click / key
startSound();

// Boxity: init once on boot and subscribe before anything else (see docs.bloxity.io "handshake").
bloxity.init();

createRoot(document.getElementById('root')).render(<App />);
