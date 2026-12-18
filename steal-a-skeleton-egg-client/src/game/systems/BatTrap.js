// The Bat and the Traps every player gets when they join (added to BoxHunt by installBatTrap).
//
//   the bat    in your hotbar from the start. Hit a player who carries an egg (one stolen off the track,
//              not yet put down in their base) and the egg flies off their head onto yours: it is
//              yours now, run it into your base. The player you hit goes flying up into the air.
//              Inside their own base nobody can take their egg.
//   the traps  two of them. Put one down anywhere (not in a base): a player who steps in it is
//              caught, held for a minute, and you (its owner) get red arrows leading to them, so you
//              can come and bat the egg off their head. A minute later the trap is gone, and it comes
//              back to your hotbar. A bat hit frees whoever is caught (they go flying).
//
// Small tips explain each one the first times you meet it (remembered in this browser).

import * as THREE from 'three';
import { PLOTS, inPen } from '../../shared/gameData.js';
import { buildTrap } from '../entities/Trap.js';
import { GuideArrows } from '../entities/GuideArrows.js';
import { buildLootBox } from '../entities/BlockStage.js';
import { sound } from './Sound.js';

export const TRAPS = 2;            // traps each player has
const HOLD_MS = 60_000;            // how long a trap holds whoever steps in it
const LIFE_MS = 5 * 60_000;        // a trap nobody stepped in goes back to your hotbar after this
const TRIGGER = 2.4;               // how close to its middle you must step
const TIPS_KEY = 'sase_battrap_tips_v1';

// The bat shines when a player is in its reach: its own wood and metal glow gold, and a shell of light
// pulses around it. makeBatGlow(mesh) gets it ready (on equipping); setBatGlow(glow, on, time) each frame.
const GLOW_MAT = new THREE.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: 0.45, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
export function makeBatGlow(root) {
  const mats = [], shells = [];
  const meshes = [];
  root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const o of meshes) {
    o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
    for (const m of [].concat(o.material)) if (m.emissive) mats.push({ m, e: m.emissive.clone(), i: m.emissiveIntensity ?? 1 });
    o.geometry.computeBoundingBox();
    const c = o.geometry.boundingBox.getCenter(new THREE.Vector3());
    const s = new THREE.Mesh(o.geometry, GLOW_MAT);
    s.position.copy(c).multiplyScalar(-0.22); s.scale.setScalar(1.22);   // (grown round its own middle)
    s.visible = false; s.renderOrder = 5;
    o.add(s); shells.push(s);
  }
  return { mats, shells, on: false };
}
const GOLD = new THREE.Color('#ffc21a');
export function setBatGlow(g, on, time) {
  if (!g) return;
  const k = 0.65 + Math.sin(time * 9) * 0.35;
  if (on || g.on) for (const x of g.mats) {
    if (on) { x.m.emissive.copy(GOLD); x.m.emissiveIntensity = 0.5 + k * 0.9; }
    else { x.m.emissive.copy(x.e); x.m.emissiveIntensity = x.i; }
  }
  for (const s of g.shells) { s.visible = on; if (on) s.scale.setScalar(1.18 + k * 0.12); }
  GLOW_MAT.opacity = 0.3 + k * 0.3;
  g.on = on;
}
const RED = { a: '#ff2a2a', b: '#ff9a3a', body: '#ff3a3a', emis: '#c81a1a', glow: '#ff5a4a', ripple: '#ffb03a' };

function loadTips() { try { return JSON.parse(localStorage.getItem(TIPS_KEY) || '{}') || {}; } catch { return {}; } }
const r1 = (v) => Math.round(v * 10) / 10;

const methods = {
  batTrapInit() {
    this.bt = {
      left: TRAPS, mine: [], seq: 1, seen: new Set(), trapped: null, chasing: null,
      others: new Map(), arrows: null, tips: loadTips(), hintT: 5, hintStep: 0, pushT: 0,
    };
  },

  // a small tip card over the hotbar (each one at most `times` times, ever, in this browser)
  btTip(key, icon, text, sub, times = 1) {
    const b = this.bt;
    const n = b.tips[key] || 0;
    if (n >= times) return;
    b.tips[key] = n + 1;
    try { localStorage.setItem(TIPS_KEY, JSON.stringify(b.tips)); } catch {}
    this.push({ btTip: { icon, text, sub, at: Date.now() } });
  },

  // ------------------------------------------------------------------ what others see of you

  // the egg over your head: [style, id, colour, eggs, in your base] ('' = none)
  carryShow() {
    const c = this.carry;
    if (!c?.item?.box) return '';
    const b = c.item.box;
    return JSON.stringify([b.style, b.id, b.color || '', 1 + (c.extra?.length || 0), this.inMyPen(this.pos.x, this.pos.z, 2) ? 1 : 0]);
  },
  // your traps: [[x, y, z, id, sprung]]
  trapShow() {
    return this.bt ? JSON.stringify(this.bt.mine.map((t) => [r1(t.x), r1(t.y), r1(t.z), t.id, t.sprung ? 1 : 0])) : '';
  },
  trappedShow() { return this.bt?.trapped ? 1 : 0; },

  // ------------------------------------------------------------------ the traps

  // the trap slot in the hotbar (or G): a trap goes down where you stand
  placeTrap() {
    const b = this.bt;
    if (!b || this.player.deadT > 0) return;
    if (b.trapped) { this.toast("You can't set a trap while you're caught!", '#ff6a5a'); return; }
    if (b.left <= 0) { this.toast('No traps left! A trap comes back to you when it is done (1 minute after it catches someone).', '#ffd23a'); return; }
    const p = this.pos;
    if (!this.player.body.grounded) { this.toast('Stand on the ground to set a trap!', '#ffd23a'); return; }
    if (PLOTS.some((pl) => inPen(pl, p.x, p.z, 6))) { this.toast("You can't set traps inside a base!", '#ffd23a'); return; }
    if (b.mine.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 8)) { this.toast('Too close to your other trap! Move away a bit.', '#ffd23a'); return; }
    const mesh = buildTrap(true);
    mesh.position.set(p.x, p.y, p.z);
    mesh.rotation.y = this.player.ry || 0;
    this.scene.add(mesh);
    b.mine.push({ id: b.seq++, x: p.x, y: p.y, z: p.z, mesh, at: Date.now(), sprung: false, caught: null, until: 0, caughtAt: 0 });
    b.left--;
    sound.smash?.();
    this.floatText('TRAP SET!', p.x, p.y + 7, p.z, '#ff5a4a', 3);
    this.toast(`Trap set! ${b.left} left. When someone steps in it, red arrows lead you to them.`, '#ff9a5a');
    this.btTip('set', 'trap', 'Trap set!', 'When a player steps in it they are stuck for 1 minute, and red arrows lead you to them. If they carry an egg, hit them with your bat and take it!', 2);
    this.syncBatTrap();
  },

  removeMyTrap(t, back = true) {
    const b = this.bt;
    t.mesh.parent?.remove(t.mesh);
    t.mesh.userData.trap?.dispose();
    b.mine = b.mine.filter((x) => x !== t);
    if (b.chasing?.trap === t.id) { b.chasing = null; b.arrows?.set(null); }
    if (back) b.left = Math.min(TRAPS, b.left + 1);
    this.syncBatTrap();
  },

  // the server: someone stepped in one of your traps
  trapCaught({ id, name, trap, egg }) {
    const b = this.bt;
    const t = b?.mine.find((x) => x.id === trap);
    if (!t || t.sprung) return;
    t.sprung = true; t.caught = id; t.caughtAt = Date.now(); t.until = Date.now() + HOLD_MS + 1500;
    t.mesh.userData.trap.spring();
    b.chasing = { id, name: name || 'A player', trap: t.id, egg: !!egg };
    sound.smash?.();
    this.toast(`${name || 'A player'} stepped in your trap!${egg ? ' They carry an egg: bat it off them!' : ''} Follow the red arrows!`, '#ff5a4a');
    this.btTip('caught', '🎯', `You caught ${name || 'a player'}!`, 'Follow the red arrows to them. Hit them with your bat (click or F): if they carry an egg, it is yours!', 2);
    this.syncBatTrap();
  },

  // you stepped in someone's trap
  stepInTrap(o, t, key) {
    const b = this.bt;
    b.seen.add(key);
    b.trapped = { owner: o.id, name: o.name || 'A player', key, x: t.x, y: t.y, z: t.z, until: Date.now() + HOLD_MS };
    this.player.trapped = true;
    const body = this.player.body;
    body.vel.set(0, Math.min(0, body.vel.y), 0);
    body.pos.x = t.x; body.pos.z = t.z;
    b.others.get(key)?.mesh.userData.trap.spring();
    this.game.net?.trapped?.(o.id, t.id, !!this.carry);
    sound.smash?.();
    sound.hit?.();
    this.floatText('SNAP!', t.x, t.y + 8, t.z, '#ff3a3a', 4);
    this.toast(`You stepped in ${b.trapped.name}'s trap! Stuck for 1 minute...`, '#ff5a4a');
    this.btTip('stuck', 'trap', 'Caught in a trap!', `You can't move for 1 minute. ${b.trapped.name} sees red arrows to you: if you carry an egg, they can bat it off you!`, 2);
    this.syncBatTrap();
  },

  freeTrap(how) {
    const b = this.bt;
    if (!b?.trapped) return;
    b.trapped = null;
    this.player.trapped = false;
    if (how === 'time') this.toast('The trap let go. You can move again!', '#8cff5a');
    this.syncBatTrap();
  },

  // ------------------------------------------------------------------ the bat

  // the bat hit you (the server tells you who): up you go, and the egg on your head goes to them,
  // unless you are inside your own base
  batHit(who, byId) {
    const p = this.pos, body = this.player.body;
    const by = byId && this.game.net?.others?.get(byId);
    let dx = p.x - (by ? by.root.position.x : p.x - 1), dz = p.z - (by ? by.root.position.z : p.z);
    const l = Math.hypot(dx, dz) || 1;
    dx /= l; dz /= l;
    const wasTrapped = !!this.bt?.trapped;
    this.freeTrap('bat');
    const c = this.carry;
    const home = this.inMyPen(p.x, p.z, 2);
    if (c && !home && byId) {
      const eggs = [c, ...(c.extra || [])];
      const items = eggs.map((x) => this.packItem(x.item));
      for (const x of eggs) x.mesh.parent?.remove(x.mesh);
      this.carry = null;
      this.player.avatar.carryUp = false;
      this.endChase();
      this.game.net?.give?.(JSON.stringify(items));
      this.toast(`🏏 ${who} hit you with the bat and took your ${eggs.length > 1 ? 'eggs' : 'egg'}!`, '#ff5a4a');
      this.btTip('robbed', '🏏', 'Your egg was taken!', 'Carry eggs straight into your base: inside your base nobody can take them. Use your own bat to take it back!', 2);
      this.game.net?.save?.();
    } else if (c && home) {
      this.toast(`🏏 ${who} hit you, but your egg is safe in your base!`, '#ffd23a');
    } else {
      this.toast(`🏏 ${who} hit you with the bat!${wasTrapped ? ' You are free of the trap!' : ''}`, '#ffd23a');
    }
    // flying up into the air (and away from whoever hit you)
    body.vel.set(dx * 30, 62, dz * 30);
    body.grounded = false;
  },

  // the server: the eggs the player you batted had on their head are yours now
  gotEgg({ items, from }) {
    let list = null;
    try { list = JSON.parse(items); } catch { return; }
    if (!Array.isArray(list)) return;
    let n = 0, first = null;
    for (const raw of list.slice(0, 3)) {
      const item = this.unpackItem(raw);
      if (!item?.box) continue;
      let mesh = null;
      try { mesh = buildLootBox(item.box.style, { id: item.box.id, color: item.box.color, name: item.box.name }); } catch { mesh = null; }
      if (!mesh) continue;
      mesh.scale.setScalar(0.5 * (item.titan ? 1.3 : item.reward?.skel?.g || 1));
      if (!this.carry) {
        mesh.position.set(0, 6.1, 0);
        this.player.root.add(mesh);
        this.player.avatar.carryUp = true;
        this.carry = { item, mesh, zone: null, need: 0, safe: true, stolen: true };
      } else {
        const c = this.carry;
        c.extra = c.extra || [];
        mesh.position.set(0, 6.1 + 3.9 * (c.extra.length + 1), 0);
        this.player.root.add(mesh);
        c.extra.push({ item, mesh, safe: true });
      }
      first = first || item;
      n++;
    }
    if (!n) return;
    const p = this.pos;
    this.floatText('EGG STOLEN!', p.x, p.y + 12, p.z, '#ffe14a', 4);
    sound.coins?.(6);
    this.toast(`🏏 You took ${from || 'their'}'s ${first.box.name}! Run into your base, there nobody can take it!`, '#8cff5a');
    this.btTip('stole', '🥚', 'You stole an egg!', 'Run into your base and tap to place it. Until it is in your base, other players can bat it off you!', 2);
    this.game.net?.save?.();
  },

  // the bat: the player nearest to you (in reach)
  batTarget(range) {
    const p = this.pos;
    let best = null, bd = Infinity;
    for (const o of this.game.net?.others?.values?.() || []) {
      const q = o.root.position, d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d > range || Math.abs(q.y - p.y) > 8) continue;
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  },

  // ------------------------------------------------------------------ every frame

  syncBatTrap() {
    const b = this.bt;
    if (!b) return;
    const t = b.trapped;
    this.push({
      batTrap: {
        left: b.left, max: TRAPS,
        trapped: t ? { name: t.name, secs: Math.max(0, Math.ceil((t.until - Date.now()) / 1000)) } : null,
        chasing: b.chasing ? { name: b.chasing.name, egg: b.chasing.egg } : null,
      },
    });
  },

  updateBatTrap(dt, time) {
    if (!this.bt) this.batTrapInit();
    const b = this.bt;
    const now = Date.now();
    // everyone has the bat
    if (!this.gear.has('bat')) { this.gear.add('bat'); this.syncShop?.(); }
    // the first tips: what you got when you joined
    if (b.hintT > 0) {
      b.hintT -= dt;
      if (b.hintT <= 0) this.btTip('start', '🏏', 'You got a Bat and 2 Traps!', 'Bat: hit a player carrying an egg to take it (click or F). Trap: tap the trap in your hotbar (or press G) to set it.', 3);
    }
    // G sets a trap
    const g = this.game.input?.keys.has('KeyG');
    if (g && !b.wasG) this.placeTrap();
    b.wasG = g;
    // the tip for the bat, the first times it is in your hand
    if (this.tool === 'bat' && !b.batTipped) { b.batTipped = true; this.btTip('bat', '🏏', 'Bat in your hand!', 'Get next to a player with an egg on their head, then click (or press F): the egg comes to you and they go flying!', 2); }
    if (this.tool !== 'bat') b.batTipped = false;
    // the bat shines while a player is in its reach (a hit now lands); a click made while it was
    // recharging swings the moment it is ready
    const reach = this.tool === 'bat' && this.player.deadT <= 0 ? this.batTarget(14) : null;
    setBatGlow(this.batGlow, !!reach, time);
    if (reach && !b.reachWas) sound.click?.();                 // (a little chime: in reach!)
    if (!!reach !== !!b.reachWas) this.push({ batReach: !!reach });   // (the hotbar's bat shines too)
    b.reachWas = !!reach;
    if (b.batQueued && this.tool === 'bat' && !((this.toolCool?.bat || 0) > 0)) { b.batQueued = false; this.useTool(); }
    if (this.tool !== 'bat') b.batQueued = false;

    // your traps
    for (const t of [...b.mine]) {
      t.mesh.userData.trap.update(dt, time);
      if (t.sprung) {
        const o = this.game.net?.others?.get(t.caught);
        const freed = now - t.caughtAt > 2500 && (!o || !o.trapped);
        if (now > t.until || freed) {
          this.removeMyTrap(t);
          this.toast(`Your trap is done and back in your hotbar (${b.left}/${TRAPS}).`, '#ff9a5a');
        }
      } else if (now - t.at > LIFE_MS) {
        this.removeMyTrap(t);
        this.toast(`Nobody stepped in your trap: it is back in your hotbar (${b.left}/${TRAPS}).`, '#ff9a5a');
      }
    }

    // everyone else's traps: shown, and you can step in them
    const p = this.pos, alive = this.player.deadT <= 0;
    const shown = new Set();
    const homeSafe = this.inMyPen(p.x, p.z, 2);
    for (const o of this.game.net?.others?.values?.() || []) {
      for (const t of o.trapList || []) {
        const key = `${o.id}:${t.id}`;
        shown.add(key);
        let s = b.others.get(key);
        if (!s) {
          const mesh = buildTrap(false);
          mesh.position.set(t.x, t.y, t.z);
          mesh.rotation.y = (t.id * 1.7) % (Math.PI * 2);
          this.scene.add(mesh);
          s = { mesh };
          b.others.set(key, s);
        }
        if (t.sprung) s.mesh.userData.trap.spring();
        s.mesh.userData.trap.update(dt, time);
        if (!t.sprung && alive && !b.trapped && !homeSafe && !b.seen.has(key)
          && Math.hypot(t.x - p.x, t.z - p.z) < TRIGGER && Math.abs(p.y - t.y) < 2.5) this.stepInTrap(o, t, key);
      }
    }
    for (const [key, s] of b.others) {
      if (shown.has(key)) continue;
      s.mesh.parent?.remove(s.mesh);
      s.mesh.userData.trap.dispose();
      b.others.delete(key);
    }

    // caught: held in place until the minute is up (a teleport, the day changing, sets you free)
    if (b.trapped) {
      const t = b.trapped, body = this.player.body;
      if (now > t.until || Math.hypot(body.pos.x - t.x, body.pos.z - t.z) > 15 || !alive) this.freeTrap('time');
      else {
        body.pos.x = t.x; body.pos.z = t.z;
        body.vel.x = 0; body.vel.z = 0;
        this.player.trapped = true;
      }
    } else this.player.trapped = false;

    // red arrows to whoever is caught in your trap
    if (b.chasing) {
      const o = this.game.net?.others?.get(b.chasing.id);
      if (!b.arrows) b.arrows = new GuideArrows(this.scene, RED);
      if (o) {
        const q = o.root.position;
        b.chasing.egg = !!o.carryInfo;
        b.arrows.set({ x: q.x, z: q.z, y: q.y, h: 7, r: 0.9 });
        b.arrows.update(dt, p, (x, z) => this.game.physics?.groundAt(x, z) || 0);
      } else b.arrows.set(null);
    } else b.arrows?.set(null);

    b.pushT -= dt;
    if (b.pushT <= 0) { b.pushT = 0.25; this.syncBatTrap(); }
  },
};

export function installBatTrap(Cls) {
  for (const [k, f] of Object.entries(methods)) Cls.prototype[k] = f;
}
