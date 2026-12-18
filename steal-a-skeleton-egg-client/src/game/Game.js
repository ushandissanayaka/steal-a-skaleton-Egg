// The game: three.js renderer, lights and sky, the world (StartingPlace), the local player and the
// camera, and the main loop. Multiplayer (Colyseus) plugs in later through net/connection.js; until
// then the world runs on its own so it can be walked round and checked.

import * as THREE from 'three';
import { InputSystem } from './systems/InputSystem.js';
import { CameraController } from './systems/CameraController.js';
import { PhysicsWorld } from './systems/PhysicsWorld.js';
import { StartingPlace } from './scenes/StartingPlace.js';
import { LocalPlayer } from './entities/Player.js';
import { BoxHunt } from './systems/BoxHunt.js';
import { Multiplayer } from '../net/Multiplayer.js';
import { Sky } from './entities/Sky.js';
import { DayNight } from './systems/DayNight.js';
import { preloadAvatar } from './entities/BloxityAvatar.js';
import { loadFonts } from './util/canvasText.js';
import { WORLD, PLAZA, ZONES, zoneAt, formatMoney } from '../shared/gameData.js';
import { FRAME_SLOTS } from './systems/BoxHunt.js';
import { FRAME_LEVELS, MAX_FRAME_LEVEL } from './entities/PlayerBase.js';
import { DUMBBELLS, FRAME_PRICES } from './systems/shopData.js';
import { bloxity } from '../bloxity/bloxity.js';
import { QualityManager } from './systems/QualityManager.js';
import { sound } from './systems/Sound.js';
import { removeBootScreen } from '../ui/boot.js';
import { Weather } from './systems/Weather.js';
import { GiftDrop } from './entities/GiftDrop.js';
import { loadEmotes } from '../bloxity/emotes.js';

const SUN_OFFSET = new THREE.Vector3(60, 110, 40);

export class Game {
  constructor(container, ui) {
    this.container = container;
    this.ui = ui;
    this.time = 0;
    this.running = false;
  }

  step(text, progress) {
    this.ui.set({ loading: { text, progress } });
    bloxity.loadingStep(text);
  }

  async start() {
    bloxity.loadingStart();
    bloxity.adScreen('lobby'); // ads only while the game loads
    this.step('Loading fonts', 0.1);
    await loadFonts();

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#cfe9ff', 420, 1300);
    this.scene = scene;
    this.camera = new THREE.PerspectiveCamera(70, this.container.clientWidth / this.container.clientHeight, 0.5, 3000);

    // bright, cheerful light: a strong sun from the south-east and a sky/grass fill
    scene.add(new THREE.HemisphereLight('#f2f8ff', '#b8e89a', 1.9));
    const sun = new THREE.DirectionalLight('#fff6e0', 1.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = 90;
    Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 400 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.4;
    scene.add(sun, sun.target);
    this.sun = sun;

    // auto quality: follows the frame rate and the signal (see QualityManager)
    this.quality = new QualityManager({ renderer, scene, camera: this.camera, sun });

    this.sky = new Sky();
    // the sky pass: the sky with its block clouds, drawn first, behind everything in the world
    this.skyScene = new THREE.Scene();
    this.skyScene.add(this.sky.mesh);

    this.step('Building the world', 0.35);
    await new Promise((r) => setTimeout(r, 0));
    this.physics = new PhysicsWorld();
    this.world = new StartingPlace(scene, this.physics);
    this.world.quality = this.quality;
    // far-off small details are hidden deep in the fog (see QualityManager.track); the player is not in it
    this.quality.track(scene);
    // clear skies, no snow (an event can change the weather for a while)
    this.weather = new Weather(scene, this.quality);
    this.gifts = new GiftDrop(this); // gift boxes that fall on the track at each change of day and night
    this.weather.set('none');

    this.step('Loading your avatar', 0.7);
    await preloadAvatar();
    this.input = new InputSystem();
    this.cameraCtl = new CameraController(this.camera, renderer.domElement);
    this.cameraCtl.yaw = 0; // behind the player, looking north over the plaza
    this.player = new LocalPlayer({
      name: bloxity.displayName?.() || 'Player',
      x: PLAZA.spawn.x, z: PLAZA.spawn.z,
      equipped: bloxity.equipped, proportions: bloxity.proportions, skinUrl: bloxity.skinTextureUrl?.(), outfitKey: bloxity.outfitKey(),
    });
    scene.add(this.player.root);
    await this.player.avatar.ready?.catch?.(() => {});

    // ?at=x,z&yaw=&pitch=&dist= starts the player and camera somewhere else (for checking the world)
    const q = new URLSearchParams(location.search);
    if (q.has('at')) {
      const [x, z] = q.get('at').split(',').map(Number);
      this.player.body.pos.set(x, 0, z);
    }
    if (q.has('yaw')) this.cameraCtl.yaw = Number(q.get('yaw'));
    if (q.has('pitch')) this.cameraCtl.pitch = Number(q.get('pitch'));
    if (q.has('dist')) this.cameraCtl.distance = this.cameraCtl.targetDistance = Number(q.get('dist'));
    if (q.has('board')) this.openUpgrade(this.world.pens.signs[Number(q.get('board'))]); // ?board=n opens a board's window
    this.hunt = new BoxHunt(this);
    this.hunt.syncBag();
    this.refreshBoards();

    // online: your frame and saved progress come from the server, and you see the other players
    this.net = new Multiplayer(this);
    this.step('Joining a server', 0.85);
    await Promise.race([this.net.start(), new Promise((r) => setTimeout(r, 15000))]);

    // the top-right card: your Bloxity name and picture (or, signed out, a random name and the
    // base character's picture), the speaker and your Gems
    const refreshProfile = async () => {
      const muted = bloxity.settings.master_volume === '0';
      const card = { name: bloxity.displayName(), pfp: bloxity.pfp(), muted, gems: this.ui.get().profile?.gems ?? 0 };
      this.ui.set({ profile: card });
      this.player.setName(card.name);
      this.hunt?.showMyPin(); // your location pin over your frame
    };
    bloxity.onUser(async () => {
      refreshProfile();
      const gems = await bloxity.gemsBalance();
      this.ui.set({ profile: { ...this.ui.get().profile, gems: gems ?? 0 } });
    });
    bloxity.onAvatar(refreshProfile);
    // your look changed (Boxity's customizer, signing in): your character is drawn again
    bloxity.onAvatar(() => this.player.avatar.setLook({
      equipped: bloxity.equipped, proportions: bloxity.proportions, outfitKey: bloxity.outfitKey(), skinUrl: bloxity.skinTextureUrl?.(),
    }));
    bloxity.onSettings(refreshProfile);
    // Boxity ad breaks (it may run one at any time): the game pauses until it ends
    bloxity.onAdBreak((on) => { this.paused = on; });

    // Boxity's menu and emote picker: an emote plays on your character (and everyone else sees it);
    // "Reset Character" takes you home to your base
    loadEmotes();
    bloxity.onPlayerEvent(({ event, data }) => {
      if (event === 'play_emote' && typeof data === 'string') {
        this.player.avatar.playEmote(data);
        this.net?.emote(data);
      } else if (event === 'respawn_request') this.hunt?.goHome();
    });
    // Boxity's synced settings: graphics (the highest quality the auto quality may use), camera
    // sensitivity and the FPS counter (volumes are applied by Sound.js, chat bubbles by Multiplayer.js)
    bloxity.onSettings((s) => {
      this.quality.setUserCap(s.graphics_quality);
      const sens = parseFloat(s.camera_sensitivity);
      this.cameraCtl.sensitivity = Number.isFinite(sens) ? Math.min(5, Math.max(0.1, sens)) : 1;
      this.ui.set({ showFps: s.show_fps === 'true' });
    });

    // clicks on the world: the upgrade boards (and placing what you hold)
    renderer.domElement.addEventListener('pointerup', this.onClick);
    renderer.domElement.addEventListener('pointerdown', this.onPress);
    renderer.domElement.addEventListener('pointermove', this.onHover);
    this.input.onKey((k) => {
    });

    window.addEventListener('resize', this.onResize);
    this.quality.prewarm(); // every shader ready (with and without shadows) before play: no freeze later
    this.step('Ready', 1);
    removeBootScreen();
    bloxity.loadingEnd();
    bloxity.adScreen('gameplay'); // no banners while playing (gameplay ads are off)
    bloxity.gameplayStart();
    this.ui.set({ phase: 'playing' });

    this.clock = new THREE.Clock();
    this.running = true;
    renderer.setAnimationLoop(this.frame);
  }

  // Boxity events: the live knob values from the server (never trusted outside their ranges there).
  // The look (weather, brightness), the rules (walk speed, jump, gravity) and the multipliers on the
  // cash and Speed you earn (BoxHunt.cashMult / speedMult read this.knobs).
  applyKnobs(knobs = {}) {
    const num = (v, lo, hi, d = 1) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : d);
    this.knobs = {
      coinsMultiplier: num(knobs.coinsMultiplier, 1, 3), speedMultiplier: num(knobs.speedMultiplier, 1, 3),
      lightIntensity: num(knobs.lightIntensity, 0.4, 1.4), weather: typeof knobs.weather === 'string' ? knobs.weather : 'none',
      moveSpeed: num(knobs.moveSpeed, 0.8, 1.5), jumpPower: num(knobs.jumpPower, 0.8, 1.5), gravity: num(knobs.gravity, 0.5, 1),
    };
    if (this.player) {
      this.player.moveScale = this.knobs.moveSpeed;
      this.player.jumpScale = this.knobs.jumpPower;
      this.player.body.gravity = this.knobs.gravity;
    }
    (this.weather ??= new Weather(this.scene, this.quality)).set(this.knobs.weather); // ('none': clear skies)
    this.hunt?.syncShop?.();
  }

  // a click that did not drag the camera swings the hammer
  onPress = (e) => { this.pressAt = { x: e.clientX, y: e.clientY }; };
  onClick = (e) => {
    if (e.button !== 0 || !this.pressAt) return;
    if (Math.hypot(e.clientX - this.pressAt.x, e.clientY - this.pressAt.y) >= 6) return;
    if (this.hunt?.click(e)) return;
    // phones / small screens: the boards are upgraded by walking up to them and pressing E instead
    if (e.pointerType === 'touch' || window.innerWidth < 900) return;
    const board = this.boardAt(e);
    if (board) {
      const { kind, pen } = board.userData.upgrade;
      if (pen !== this.hunt?.penIndex) this.hunt?.toast('That is not your base! Upgrade the boards in your own base.', '#ffd23a');
      else if (this.boardHit?.object.userData.isButton) this.upgradeNow(kind, pen); // the green button buys it
      else this.openUpgrade(board);
    }
  };

  // The upgrade board (Upgrade Frame / Upgrade Treadmill) under the pointer, if any.
  boardAt(e) {
    const signs = this.world?.pens?.signs;
    if (!signs) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer = this.pointer || new THREE.Vector2();
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster = this.raycaster || new THREE.Raycaster();
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObjects(signs, true)[0];
    this.boardHit = hit;
    if (!hit || hit.distance > 160) return null;
    for (let o = hit.object; o; o = o.parent) if (o.userData.upgrade) return o;
    return null;
  }

  onHover = (e) => {
    if (e.buttons) return;
    const t = performance.now();
    if (t - (this.hoverAt || 0) < 80) return;
    this.hoverAt = t;
    this.renderer.domElement.style.cursor = this.boardAt(e) ? 'pointer' : '';
  };

  // Levels and prices: each level costs more than the last.
  // The frame goes up to level 6 (each level 2 steps higher and 2 more pets); the treadmill's levels
  // are the Shop's (TREADMILLS), so both places sell the same upgrade.
  levels = { pen: {}, dumbbell: {} };
  upgradeInfo(kind, pen) {
    const h = this.hunt;
    if (kind === 'pen') {
      const level = this.levels.pen[pen] || 1;
      const slots = h ? h.capacity() : 0;
      return {
        kind, pen, level, max: level >= MAX_FRAME_LEVEL, maxLevel: MAX_FRAME_LEVEL,
        title: 'Upgrade Frame',
        perk: level >= MAX_FRAME_LEVEL ? 'Your frame is fully upgraded!' : `Holds ${slots} → ${slots + FRAME_SLOTS} pets, new colours, lamps on every post and power pillars`,
        cost: FRAME_PRICES[level] || 0,
      };
    }
    const lv = h ? h.dumbbell : 0, next = DUMBBELLS[lv + 1];
    return {
      kind, pen, level: lv + 1, max: !next, maxLevel: DUMBBELLS.length,
      title: 'Upgrade Treadmill',
      perk: next ? `${next.name} Treadmill: +${DUMBBELLS[lv].perRep} → +${next.perRep} Speed per step` : 'Your treadmill is fully upgraded!',
      cost: next ? next.price : 0,
    };
  }

  // The three leaderboards in the Starting Place: the server's top 10 and your place on each (every
  // minute), with your own numbers kept live in between. Without a server they show just you.
  refreshLeaderboards(fromServer = false) {
    const boards = this.world?.leaderboards, h = this.hunt;
    if (!boards || !h) return;
    const me = this.player?.name || 'You';
    // the boards stand Money, Speed, Playtime (playtime: minutes played, kept on this device for now)
    [['money', h.stats.income], ['strength', h.stats.strength], ['playtime', Math.floor((this.playSeconds || 0) / 60)]].forEach(([field, live], i) => {
      const b = boards[i];
      if (!b) return;
      const d = this.leaders?.[field];
      if (!d) { b.setRows(live > 0 ? [{ name: me, value: live, me: true }] : []); b.setYou({ rank: live > 0 ? 1 : 0, value: live }); return; }
      if (fromServer) {
        b.setRows(d.top);
        b.setNext(this.leaders.next || 60);
      }
      b.setYou({ rank: d.you?.rank || 0, value: live });
    });
  }

  // What the boards in your base say: the level, and the price on the green button.
  refreshBoards() {
    const h = this.hunt;
    if (!h || !this.world) return;
    const short = (n) => formatMoney(n).slice(1);
    this.boardKey = `${h.penIndex}|${h.placed.length}|${h.capacity()}`;
    for (const b of this.world.pens.signs) {
      const { kind, pen } = b.userData.upgrade;
      const title = kind === 'pen' ? 'Upgrade Frame' : 'Upgrade';
      if (pen !== h.penIndex) { b.userData.setInfo({ title, line: 'Empty plot', price: 'UPGRADE' }); continue; }
      const u = this.upgradeInfo(kind, pen);
      // the level, where the next upgrade takes it, what it gives and (on the button) what it costs
      const line = u.max ? `Level ${u.level} · MAX` : `Level ${u.level} > Level ${u.level + 1}`;
      let sub;
      if (kind === 'pen') {
        const used = `${h.placed.length}/${h.capacity()} used`;
        sub = u.max ? used : `${used} • +${FRAME_SLOTS} slots`;
      } else {
        const cur = DUMBBELLS[u.level - 1], next = DUMBBELLS[u.level];
        sub = next ? `+${short(cur.perRep)} > +${short(next.perRep)} Speed/step` : `+${short(cur.perRep)} Speed/step`;
      }
      b.userData.setInfo({ title, line, sub, price: u.max ? 'MAX' : formatMoney(u.cost) });
    }
  }

  // Buy the next level straight away (the green button on a board, or the window's buy button).
  upgradeNow(kind, pen) {
    const h = this.hunt;
    if (!h || pen !== h.penIndex) return false;
    const u = this.upgradeInfo(kind, pen);
    if (u.max) { h.toast('Already at max level!', '#ffd23a'); return false; }
    if (h.stats.cash < u.cost) { h.toast(`Not enough cash! You need ${formatMoney(u.cost)}.`, '#ff6a5a'); return false; }
    if (kind === 'pen') {
      h.stats.cash -= u.cost;
      this.levels.pen[pen] = u.level + 1;
      h.applyLevels();
      h.toast(`Frame Level ${u.level + 1}! It now holds ${h.capacity()} pets.`, '#8cff5a');
      sound.coins(10);
      // pop the player up onto the new floor if they were standing in the frame
      const p = this.player.body.pos;
      if (h.inMyPen(p.x, p.z, 2)) p.y = Math.max(p.y, h.penHeight());
      h.poof?.(this.world.pens.pens[pen].penSign.position, 1.4);
    } else {
      h.buy('dumbbell');
    }
    this.ui.set({ stats: { ...h.stats } });
    h.syncShop();
    this.refreshBoards();
    this.net?.save?.();
    if (this.ui.get().upgrade) this.ui.set({ upgrade: this.upgradeInfo(kind, pen) });
    return true;
  }

  openUpgrade(board) {
    const { kind, pen } = board.userData.upgrade;
    this.ui.set({ upgrade: this.upgradeInfo(kind, pen) });
  }

  buyUpgrade() {
    const u = this.ui.get().upgrade;
    if (!u) return;
    if (!this.upgradeNow(u.kind, u.pen) && !u.max && this.hunt.stats.cash < u.cost) this.ui.set({ upgrade: { ...u, error: 'Not enough cash!' } });
  }

  closeUpgrade() {
    this.ui.set({ upgrade: null });
  }

  shop(action, ...args) { this.hunt?.[action]?.(...args); }
  placePet(uid) { this.hunt?.placeFromBag(uid); }

  setSlowMode(on) {
    if (this.player) this.player.slow = on;
    this.ui.set({ slowMode: on });
  }


  onResize = () => {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  frame = () => {
    const raw = this.clock.getDelta();
    const dt = Math.min(0.05, raw);
    this.quality.update(raw);
    this.boardT = (this.boardT || 0) - raw;
    if (this.boardT <= 0) { this.boardT = 1; this.refreshLeaderboards(); }
    this.statusT = (this.statusT || 0) - raw;
    if (this.statusT <= 0) { this.statusT = 1; this.ui.set({ netStatus: this.quality.status() }); }
    if (this.paused) { this.draw(); return; }
    this.time += dt;
    this.playSeconds = (this.playSeconds || 0) + dt;
    this.input.update();

    this.player.update(dt, this.input, this.cameraCtl.yaw, this.physics, this.world);
    const focus = this.player.root.position.clone();
    focus.y += 3.4 + (this.player.rideHeight || 0);
    this.cameraCtl.update(dt, focus, this.input.cameraTurn(false), this.input.cameraPitch());
    // never let the camera swing into a wall: keep it inside the plaza / the track (below the wall tops)
    const cam = this.camera.position;
    if (cam.y < WORLD.trackWallHeight + 4) {
      const { startHalfX, halfX, openingHalf, southZ, lineZ } = WORLD;
      const m = 1.5;
      const before = cam.clone();
      if (cam.z > lineZ + m || Math.abs(cam.x) > openingHalf) {
        cam.x = Math.max(-startHalfX + m, Math.min(startHalfX - m, cam.x));
        cam.z = Math.min(southZ - m, cam.z);
        if (Math.abs(cam.x) > openingHalf - m) cam.z = Math.max(lineZ + m, cam.z);
      } else {
        cam.x = Math.max(-halfX + m, Math.min(halfX - m, cam.x));
      }
      if (!cam.equals(before)) this.camera.lookAt(this.cameraCtl.focus);
    }
    this.world.update(dt, this.time, this.player.root.position);
    this.hunt.update(dt, this.time);
    // the frame board shows how many pets are in it: redraw it when that changes
    const h = this.hunt;
    if (h.penIndex != null && this.boardKey !== `${h.penIndex}|${h.placed.length}|${h.capacity()}`) this.refreshBoards();
    this.net?.update(dt);
    this.sky.update(dt, this.camera.position);
    this.dayNight ??= new DayNight(this);
    this.dayNight.update(dt);
    this.gifts.update(dt, this.dayNight.now);
    this.stageSky(dt);
    this.weather?.update(dt, this.camera, this.dayNight.now?.night || 0);


    // the sun's shadow box follows the player
    const p = this.player.root.position;
    // snapped to whole shadow-map texels, so shadow edges stay still on the walls instead of crawling
    const texel = (2 * this.quality.settings.shadowBox) / this.sun.shadow.mapSize.x;
    const sx = Math.round(p.x / texel) * texel, sz = Math.round(p.z / texel) * texel;
    this.sun.target.position.set(sx, 0, sz);
    this.sun.position.set(sx, 0, sz).add(SUN_OFFSET);

    // entering a zone: its name shows for a few seconds
    const zone = zoneAt(p.z);
    const zoneId = zone ? zone.id : 0;
    if (zoneId !== this.zoneId) {
      const first = this.zoneId === undefined;
      this.zoneId = zoneId;
      if (zone && !first) this.ui.set({ zone: { id: zone.id, name: zone.name, strength: zone.strength, at: Date.now() } });
    }

    this.draw();
  };

  // The last four stages have their own skies: outer space (Void Bones), blood red (Grave Bones),
  // heaven (Heaven Bones) and candy (Candy Bones). Walking into one, the sky, the mist and the light
  // turn to it (and back again on leaving).
  stageSky(dt) {
    const id = zoneAt(this.player.root.position.z)?.id;
    const k = Math.min(1, dt * 1.2);
    this.skySpace = (this.skySpace || 0) + ((id === 9 ? 1 : 0) - (this.skySpace || 0)) * k;
    this.skyHell = (this.skyHell || 0) + ((id === 10 ? 1 : 0) - (this.skyHell || 0)) * k;
    this.skyHeaven = (this.skyHeaven || 0) + ((id === 11 ? 1 : 0) - (this.skyHeaven || 0)) * k;
    this.skyCandy = (this.skyCandy || 0) + ((id === 12 ? 1 : 0) - (this.skyCandy || 0)) * k;
    const sp = this.skySpace, he = this.skyHell, hv = this.skyHeaven, ca = this.skyCandy;
    this.sky.setTheme(sp, he, hv, ca);
    if (sp + he + hv + ca < 0.002) return;
    const c = (this._skyC ??= new THREE.Color());
    // (these stages are never in the night: the light comes back up to day over them)
    const day = Math.max(sp, he, hv, ca), d = this.dayNight?.base;
    if (d) { this.sun.intensity += (d.sun * (this.knobs?.lightIntensity ?? 1) - this.sun.intensity) * day; this.scene.fog.color.lerp(d.fog, day); this.sun.color.lerp(d.sunColor, day); }
    this.scene.fog.color.lerp(c.set('#3a2270'), sp).lerp(c.set('#6a0a12'), he).lerp(c.set('#fbf6ea'), hv).lerp(c.set('#f8d4ec'), ca);
    this.sun.color.lerp(c.set('#d8c0ff'), sp * 0.5).lerp(c.set('#ff7a6a'), he * 0.6).lerp(c.set('#fff4da'), hv * 0.5).lerp(c.set('#ffe0f0'), ca * 0.4);
    const hemi = this.dayNight?.hemi;
    if (hemi) {
      if (d) { hemi.intensity += (d.hemi * (this.knobs?.lightIntensity ?? 1) - hemi.intensity) * day; hemi.color.lerp(d.hemiSky, day); hemi.groundColor.lerp(d.hemiGround, day); }
      hemi.color.lerp(c.set('#a88aff'), sp * 0.5).lerp(c.set('#ff5a4a'), he * 0.6).lerp(c.set('#fff8e8'), hv * 0.4).lerp(c.set('#ffd0ec'), ca * 0.4);
      hemi.groundColor.lerp(c.set('#3a2a8a'), sp * 0.8).lerp(c.set('#5a1a1a'), he * 0.8).lerp(c.set('#fff6ea'), hv * 0.9).lerp(c.set('#ffd0ea'), ca * 0.9);
      hemi.intensity *= 1 - he * 0.35;
    }
  }

  // The sky pass, then the world over it.
  draw() {
    const r = this.renderer;
    r.autoClear = false;
    r.clear();
    r.render(this.skyScene, this.camera);
    r.clearDepth();
    r.render(this.scene, this.camera);
  }

  dispose() {
    this.running = false;
    this.renderer?.setAnimationLoop(null);
    window.removeEventListener('resize', this.onResize);
    this.input?.dispose();
    this.player?.dispose();
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }
}
