// Auto graphics quality: keeps the game smooth on every device and connection.
//
// It watches two things all the time:
//   - performance: the real frame rate (averaged, so one hitch doesn't count)
//   - signal: the browser's connection info (2g/3g, data saver, its round trip) and the measured ping
//     to the game server
// and picks one of four tiers. It starts at Medium (Low on a weak phone or a poor connection), drops a
// tier as soon as the game runs slow or the signal gets bad, and climbs one tier at a time, slowly,
// while everything stays smooth, up to what the signal allows. Low switches the shadows off.
//
// Never blurry: the drawing resolution never goes below the screen's own pixels (pixel ratio 1), and
// on sharp (high-DPI) phone screens it stays above that from Low up, so the player and everything near
// them stay sharp at every tier.
//
// Never a freeze: the shadow shaders are compiled while the loading screen is up (prewarm), there is
// one shadow-map type for every tier, and shadows fade in and out instead of switching, so a change
// of tier or of signal never makes the game stop to rebuild its shaders. What the low tiers save on is the
// extra sharpness of high-DPI screens, shadows, how far away things are drawn (a soft fog hides
// the cut-off), and how often far-off scenery animates.

import * as THREE from 'three';

export const TIERS = [
  // Lite: for very weak phones and very poor connections; still never below the screen's own pixels
  // detailK: a thing of radius r stays drawn out to r * detailK (but always to well inside the fog);
  // lodNear: other players closer than this animate every frame and show their name
  { name: 'Lite', dpr: 1, shadows: false, shadowMap: 512, shadowBox: 50, shadowEvery: 4, fogNear: 170, fogFar: 470, far: 560, stageNear: 450, farAnimEvery: 4, detailK: 14, lodNear: 110 },
  { name: 'Low', dpr: 1.25, shadows: false, shadowMap: 512, shadowBox: 50, shadowEvery: 4, fogNear: 240, fogFar: 640, far: 760, stageNear: 650, farAnimEvery: 3, detailK: 22, lodNear: 150 },
  // Medium: a few shadows, only round the player (a small shadow box, redrawn every other frame)
  { name: 'Medium', dpr: 1.5, shadows: true, shadowMap: 1024, shadowBox: 55, shadowEvery: 2, fogNear: 330, fogFar: 950, far: 1150, stageNear: 900, farAnimEvery: 2, detailK: 36, lodNear: 220 },
  { name: 'High', dpr: 1.75, shadows: true, shadowMap: 2048, shadowBox: 90, shadowEvery: 1, fogNear: 420, fogFar: 1300, far: 2600, stageNear: 1100, farAnimEvery: 1, detailK: 70, lodNear: 320 },
  { name: 'Ultra', dpr: 2, shadows: true, shadowMap: 2048, shadowBox: 110, shadowEvery: 1, fogNear: 520, fogFar: 1600, far: 3000, stageNear: 1300, farAnimEvery: 1, detailK: 120, lodNear: 420 },
];

// Never hidden, on any tier: everything this close to the camera (the player and all round them).
const KEEP_NEAR = 90;
const CULL_EVERY = 0.25;   // seconds between detail checks

const CHECK_EVERY = 1;     // seconds between decisions
const SLOW_FPS = 45;       // below this (on average) it drops a tier
const SMOOTH_FPS = 55;     // above this for UP_AFTER seconds it may climb a tier
const UP_AFTER = 8;
const VERY_SLOW_FPS = 30;  // below this it drops at once; between this and SLOW_FPS only when slow twice in a row
const SHADOW_FADE = 0.8;   // seconds for the shadows to fade in or out

export class QualityManager {
  constructor({ renderer, scene, camera, sun }) {
    Object.assign(this, { renderer, scene, camera, sun });
    this.fps = 60;
    this.ping = 0;          // ms, measured against the server (0 until known)
    this.smoothFor = 0;
    this.checkT = CHECK_EVERY;
    this.listeners = new Set();
    const weak = this.weakDevice();
    this.tier = weak ? 1 : 2; // Low on weak devices, else Medium
    this.perfTier = this.tier; // what the device's performance alone allows (the signal never lowers this)
    this.viewK = 1;            // how far the fog lets you see, eased between 0.55 and 1 (see view())
    this.shadowOk = false;     // shadows only once the signal and the frame rate are both great
    this.shadowFor = 0;
    this.slowChecks = 0;
    this.shadowWant = false;
    // one shadow-map type for every tier: changing it makes every material rebuild its shader (a freeze)
    renderer.shadowMap.type = THREE.PCFShadowMap;
    if (sun) sun.castShadow = false; // off until the signal and the frame rate are both great
    this.apply(true);
  }

  // While the loading screen is up: draw the world once with the sun's shadows and once without, so
  // both versions of every shader are ready. Turning shadows on or off later is then instant.
  prewarm() {
    const { renderer, scene, camera, sun } = this;
    if (!sun) return;
    const was = sun.castShadow, inten = sun.shadow.intensity;
    try {
      for (const on of [true, false]) {
        sun.castShadow = on;
        this.allVisible(() => renderer.compile(scene, camera)); // every object in the world, on screen or not, shown or hidden
        renderer.shadowMap.needsUpdate = true;
        renderer.render(scene, camera);  // (and the shadow map's own depth shaders)
      }
    } catch (e) { console.warn('[quality] prewarm:', e?.message || e); }
    sun.castShadow = was; sun.shadow.intensity = inten;
    renderer.shadowMap.needsUpdate = true;
  }

  // compile with everything counted, hidden things too (compile only reads the flags; nothing is drawn)
  allVisible(fn) {
    const hidden = [];
    this.scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    try { return fn(); } finally { for (const o of hidden) o.visible = false; }
  }

  // Before the shadows come on, the shaders they need (for anything new in the world since loading)
  // are made ready while the game keeps drawing without them: in the background where the browser
  // compiles in parallel, else a few each frame within a small time budget. Only then do they fade in.
  warmShadows() {
    const { renderer, scene, camera, sun } = this;
    const before = new Set(renderer.info.programs);
    sun.castShadow = true;
    try { this.allVisible(() => renderer.compile(scene, camera)); } catch (e) { console.warn('[quality] warm:', e?.message || e); }
    sun.castShadow = false; // (drawn without them until they are ready)
    this.warm = { list: renderer.info.programs.filter((p) => !before.has(p)), parallel: renderer.extensions.has('KHR_parallel_shader_compile') };
  }
  stepWarm() {
    const w = this.warm, t0 = performance.now();
    if (w.parallel) w.list = w.list.filter((p) => { try { return !p.isReady(); } catch { return false; } });
    else while (w.list.length && performance.now() - t0 < 4) { const p = w.list.shift(); try { p.getUniforms(); } catch {} }
    if (!w.list.length) { this.warm = null; this.shadowReady = true; }
  }

  // the shadows fade in and out (never a sudden switch); fully faded out, the sun stops casting them
  // at all, so a device that can't afford them pays nothing
  fadeShadows(rawDt) {
    const sun = this.sun;
    if (!sun) return;
    const sh = sun.shadow, want = this.shadowWant ? 1 : 0;
    if (want && !sun.castShadow) {
      if (!this.shadowReady) { if (this.warm) this.stepWarm(); else this.warmShadows(); return; }
      sun.castShadow = true; sh.intensity = 0; this.renderer.shadowMap.needsUpdate = true;
    }
    if (!sun.castShadow) return;
    const step = Math.min(rawDt, 0.1) / SHADOW_FADE;
    sh.intensity = want ? Math.min(1, sh.intensity + step) : Math.max(0, sh.intensity - step);
    // fully off: next time they come on, anything new in the world since is compiled first, too
    if (!want && sh.intensity <= 0) { sun.castShadow = false; this.shadowReady = false; }
    if (!want) this.warm = null;
  }

  // A phone with little memory or few cores starts at Low.
  weakDevice() {
    const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
    const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    return mem <= 3 || cores <= 3 || (mobile && mem <= 4);
  }

  // The signal: 0 = poor, 1 = fair, 2 = good (from the measured ping and the browser's own estimate).
  signal() {
    const c = navigator.connection;
    let s = 2;
    if (c) {
      if (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')) s = 0;
      else if (c.effectiveType === '3g' || (c.rtt && c.rtt > 300) || (c.downlink && c.downlink < 1.5)) s = 1;
    }
    if (this.ping > 450 || (this.jitter || 0) > 150) s = 0;   // slow, or not stable
    else if ((this.jitter || 0) > 70) s = Math.min(s, 1);
    else if (this.ping > 220) s = Math.min(s, 1);
    if (typeof navigator.onLine === 'boolean' && !navigator.onLine) s = 0;
    if (this.lastPongAt && performance.now() - this.lastPongAt > 6000) s = 0; // the server has stopped answering
    return s;
  }

  // The best tier the signal allows: poor signal keeps it at Low, fair at Medium.
  cap() { return Math.min([1, 2, 4][this.signal()], this.userCap ?? 4); }

  // Boxity's graphics_quality setting: the highest tier the auto quality may climb to
  setUserCap(name) {
    const cap = { Low: 1, Medium: 2, High: 3, Ultra: 4 }[name];
    this.userCap = cap ?? 4;
    if (this.tier > this.userCap) { this.tier = this.userCap; this.apply(); }
  }

  // the ping, and how much it jumps about (jitter): an unstable signal counts as a poor one
  setPing(ms) {
    this.lastPongAt = performance.now();
    if (this.ping) this.jitter = (this.jitter || 0) * 0.7 + Math.abs(ms - this.ping) * 0.3;
    this.ping = this.ping ? this.ping * 0.7 + ms * 0.3 : ms;
  }

  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  get settings() { return TIERS[this.tier]; }

  // Calm: the scenery keeps still (the grass on the walls stops swaying)
  // whenever the game is on Lite or Low, the signal is poor, or the frame rate dips, so the game
  // itself never lags. It moves again once things are smooth.
  calm() {
    const want = this.tier <= 1 || this.signal() === 0 || this.fps < 40;
    if (want) this.calmFor = 3;                      // stay still a few seconds after it last dipped
    else this.calmFor = Math.max(0, (this.calmFor || 0) - (this.lastDt || 0));
    return this.calmFor > 0;
  }

  // ---------------------------------------------------------------- detail culling
  // Far away, small things are not drawn: they vanish only deep inside the fog (where they are
  // already almost gone), so nothing pops in front of you, and big landmarks stay to the horizon.
  // Nothing within KEEP_NEAR of the camera is ever hidden, so the player and everything near them
  // always look whole. Hidden things are taken off the camera's layer (their own `visible` stays
  // the game's to set), and come back the moment you get close.
  track(root, maxRadius = 45) {
    this.details = this.details || [];
    const box = new THREE.Box3(), sphere = new THREE.Sphere();
    const visit = (node) => {
      if (node.userData.noCull || node.isLight || node.isCamera) return;
      box.setFromObject(node);
      if (box.isEmpty()) return;
      box.getBoundingSphere(sphere);
      if (sphere.radius <= maxRadius && node !== root) {
        this.details.push({ node, center: sphere.center.clone(), radius: Math.max(0.5, sphere.radius), hidden: false });
        return;
      }
      for (const c of node.children) visit(c);
    };
    visit(root);
    this.cullT = 0;
    return this.details.length;
  }

  cullDetails(rawDt) {
    if (!this.details?.length) return;
    this.cullT -= rawDt;
    if (this.cullT > 0) return;
    this.cullT = CULL_EVERY;
    const t = { ...this.settings, ...this.view() }, cam = this.camera.position;
    const deep = t.fogNear + (t.fogFar - t.fogNear) * 0.6;   // 60% into the fog
    let hidden = 0;
    for (const d of this.details) {
      const reach = Math.min(t.far, Math.max(KEEP_NEAR, deep, d.radius * t.detailK)) + d.radius;
      const hide = cam.distanceTo(d.center) > reach;
      if (hide !== d.hidden) {
        d.hidden = hide;
        d.node.traverse((n) => { if (hide) n.layers.disable(0); else n.layers.enable(0); });
      }
      if (hide) hidden++;
    }
    this.hiddenDetails = hidden;
  }

  // Call every frame with the real (unclamped) frame time.
  update(rawDt) {
    this.lastDt = Math.min(rawDt, 1);
    this.cullDetails(rawDt);
    this.isCalm = this.calm();
    this.fadeShadows(rawDt);
    if (rawDt > 0 && rawDt < 1) this.fps += (1 / rawDt - this.fps) * Math.min(1, rawDt * 2); // ~0.5 s average
    // Medium redraws the sun's shadows every other frame; High and Ultra every frame
    this.frameNo = (this.frameNo || 0) + 1;
    const sm = this.renderer.shadowMap;
    if (this.sun?.castShadow) { sm.autoUpdate = false; if (this.frameNo % this.settings.shadowEvery === 0) sm.needsUpdate = true; }
    this.easeView(rawDt);
    if (document.hidden) return;
    this.checkT -= rawDt;
    if (this.checkT > 0) return;
    this.checkT = CHECK_EVERY;
    // the device's own tier, by its frame rate alone: drop at once when slow (two steps when very
    // slow, and wait before trying higher again); one step up after a while of smooth running
    const top = this.userCap ?? 4;
    let perf = Math.min(this.perfTier, top);
    // (slow twice in a row, or very slow once: one hitch, a GC pause or a tab switch, changes nothing)
    this.slowChecks = this.fps < SLOW_FPS ? this.slowChecks + 1 : 0;
    if ((this.fps < VERY_SLOW_FPS || this.slowChecks >= 2) && perf > 0) { perf -= this.fps < 25 && perf > 1 ? 2 : 1; this.smoothFor = -6; this.slowChecks = 0; }
    else if (this.fps > SMOOTH_FPS) {
      this.smoothFor += CHECK_EVERY;
      if (this.smoothFor >= UP_AFTER && perf < top) { perf += 1; this.smoothFor = 0; }
    } else this.smoothFor = Math.max(0, this.smoothFor);
    // the shadows: on only while the signal is great and the game runs smooth (for a few seconds),
    // off the moment either dips
    const great = this.signal() === 2 && this.fps > SMOOTH_FPS;
    this.shadowFor = great ? this.shadowFor + CHECK_EVERY : 0;
    const shadowOk = this.shadowOk ? this.signal() === 2 && this.fps >= SLOW_FPS : this.shadowFor >= 4;
    // everything else follows the lower of the two: the device and the signal
    const next = Math.min(perf, this.cap());
    if (next !== this.tier || perf !== this.perfTier || shadowOk !== this.shadowOk) {
      this.perfTier = perf; this.tier = next; this.shadowOk = shadowOk;
      this.apply();
    }
  }

  // How far you see right now. The fog closes in a little, smoothly, while the signal is weak or the
  // game runs slow (fewer far things to load and draw), and opens again when things are good. Its
  // near edge never comes closer than KEEP_NEAR + 60, so the player and all round them stay clear.
  view() {
    const t = this.settings, k = this.viewK;
    const fogNear = Math.max(KEEP_NEAR + 60, t.fogNear * k);
    const fogFar = Math.max(fogNear + 220, t.fogFar * k);
    return { fogNear, fogFar, far: Math.min(t.far, fogFar + 120) };
  }
  easeView(rawDt) {
    const s = this.signal();
    let want = [0.6, 0.8, 1][s];
    if (this.fps < SLOW_FPS) want -= 0.15;
    if (this.fps < 25) want -= 0.1;
    want = Math.max(0.55, want);
    const dt = Math.min(rawDt, 0.25);
    const before = this.viewK;
    // closing in is a bit quicker than opening up again (about 3 s against 8 s), never a jump
    this.viewK += (want - this.viewK) * Math.min(1, dt * (want < this.viewK ? 0.35 : 0.12));
    if (Math.abs(this.viewK - (this.viewApplied ?? -1)) > 0.01) this.applyView();
    return before !== this.viewK;
  }
  applyView() {
    this.viewApplied = this.viewK;
    const v = this.view();
    if (this.scene.fog) { this.scene.fog.near = v.fogNear; this.scene.fog.far = v.fogFar; }
    this.camera.far = v.far;
    this.camera.updateProjectionMatrix();
  }

  apply(first = false) {
    const t = this.settings;
    const { renderer, scene, camera, sun } = this;
    // the resolution follows the device's performance only, never the signal: whatever the signal,
    // the player and everything near them stay sharp (and never under the screen's own pixels)
    const sharp = TIERS[Math.max(this.tier, Math.min(this.perfTier ?? this.tier, this.userCap ?? 4))];
    renderer.setPixelRatio(Math.max(1, Math.min(window.devicePixelRatio || 1, sharp.dpr)));
    this.shadowWant = t.shadows && this.shadowOk; // (fadeShadows does the rest, a little each frame)
    if (sun) {
      // the shadows cover only so far round the player (smaller on Medium)
      const b = sun.shadow.camera;
      if (b.right !== t.shadowBox) { Object.assign(b, { left: -t.shadowBox, right: t.shadowBox, top: t.shadowBox, bottom: -t.shadowBox }); b.updateProjectionMatrix(); }
      if (sun.shadow.mapSize.x !== t.shadowMap) {
        sun.shadow.mapSize.set(t.shadowMap, t.shadowMap);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
    }
    renderer.shadowMap.needsUpdate = true;
    this.applyView();
    // (the listeners only hear of a new tier, not of the shadows coming and going)
    if (!first && this.notifiedTier !== this.tier) for (const fn of this.listeners) fn(this);
    this.notifiedTier = this.tier;
  }

  // For the HUD: signal bars (1-4), ping, fps and the tier's name.
  status() {
    const s = this.signal();
    const bars = !this.ping ? [1, 3, 4][s] : this.ping < 90 ? 4 : this.ping < 180 ? 3 : this.ping < 350 ? 2 : 1;
    return { bars: Math.min(bars, [1, 3, 4][s]), ping: Math.round(this.ping), fps: Math.round(this.fps), tier: this.settings.name, shadows: !!this.sun?.castShadow && this.sun.shadow.intensity > 0.5, view: Math.round(this.viewK * 100) };
  }

  // How far away another player still animates every frame and shows their name.
  lodNear() { return this.settings.lodNear;
  }
}
