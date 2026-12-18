import { useEffect, useRef } from 'react';
import { Game } from './game/Game.js';
import { bloxity } from './bloxity/bloxity.js';
import Hud from './ui/Hud.jsx';
import MobileControls from './ui/MobileControls.jsx';
import LoadingScreen from './ui/LoadingScreen.jsx';
import { uiStore } from './ui/store.js';

export default function App() {
  const container = useRef(null);
  const game = useRef(null);

  useEffect(() => {
    const instance = new Game(container.current, uiStore);
    if (import.meta.env.DEV) window.__game = instance; // dev server only: for test scripts
    game.current = instance;
    instance.start().catch((err) => {
      console.error(err);
      bloxity.loadingEnd();
      bloxity.adScreen?.('gameplay'); // leave the lobby ad screen: no ads on the error page either
      uiStore.set({ phase: 'failed', error: err?.message || String(err) });
    });
    return () => instance.dispose();
  }, []);

  return (
    <div className="app">
      <div className="viewport" ref={container} />
      <Hud
        onSlowMode={(on) => game.current?.setSlowMode(on)}
        onBuyUpgrade={() => game.current?.buyUpgrade()}
        onCloseUpgrade={() => game.current?.closeUpgrade()}
        onTakeHold={(down) => game.current?.hunt?.setTakeHold(down)}
        onPlace={(uid) => game.current?.placePet(uid)}
        act={(action, ...args) => game.current?.shop(action, ...args)}
      />
      <MobileControls game={game} />
      <LoadingScreen />
    </div>
  );
}
