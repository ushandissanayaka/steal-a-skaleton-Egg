// The protectors talk while they chase you: a comic speech bubble over the protector's head, and the
// line spoken out loud in a human voice (the browser's own text-to-speech, Web Speech API).
//
//   steal   you grab one of its eggs           "STOP, THIEF!"  "Hey! That's MY egg!"
//   slow    you grabbed it but are too slow     "Too slow! You're mine!"
//   chase   every few seconds while it runs      "Come back here!"  "Give it back!"
//   lunge   it reaches you and swings            "Gotcha!"
//   caught  it got you, the egg goes back        "Ha! Back where it belongs!"
//   bonk    you hit it with the bat              "OUCH!"  "Hey, that hurts!"
//   escape  you make it to the Safe Zone         "Grr... next time, thief!"
//
// Every protector speaks in a MAN's deep, rough, scary voice: the device's male voice (a different
// one per stage where it has several), pitched right down and a little slow, with a growling rumble
// in the throat under every word (sound.voiceGrit, started the moment the voice starts). On a device
// with only women's voices, the voice is pitched as low as it goes and the growl does the rest.
// Each protector has its own pitch and pace and a few lines of its own besides the shared ones.
// Speech follows the game's master volume and stays quiet when it is off; with no speech on the
// device, the bubbles still show and the growl still sounds.

import * as THREE from 'three';
import { bloxity } from '../../bloxity/bloxity.js';
import { sound } from './Sound.js';

// Shared lines, by moment
const LINES = {
  steal: ['STOP, THIEF!', "Hey! That's MY egg!", 'THIEF! THIEF!', 'Put that back!', "Oi! Drop it!", 'Not my eggs!'],
  slow: ["Too slow! You're mine!", "Ha! You can't outrun me!", "You're way too slow!"],
  chase: ['Come back here!', 'Give it back!', 'Stop right there!', "You can't hide!", 'Thief! Somebody stop them!', "I'm right behind you!", 'Get back here!', "Don't make me catch you!"],
  near: ["I've almost got you!", 'Nearly there...', "You're mine now!"],
  lunge: ['Gotcha!', 'HAH!', 'Got you!'],
  caught: ['Ha! Back where it belongs!', 'Nobody steals from me!', 'And STAY out!', 'Nice try, thief!'],
  bonk: ['OUCH!', 'Hey, that hurts!', 'Ow ow ow!', "You'll pay for that!"],
  escape: ['Grr... next time, thief!', 'You got lucky!', "I'll be watching you!", 'Come back and I will catch you!'],
};

// Each stage's protector: its voice and a few lines of its own (mixed in with the shared ones)
const WHO = {
  1: { pitch: 0.45, rate: 0.92, own: { steal: ['My eggs! Shoo, shoo!'], chase: ['Back to the forest with that egg!'], escape: ['Hmph! The forest remembers!'] } },
  2: { pitch: 0.35, rate: 0.9, own: { steal: ['Hands off my stones!'], chase: ["I've dug faster than you run!"], caught: ['Rock solid, that was!'] } },
  3: { pitch: 0.4, rate: 0.95, own: { steal: ['That melon is mine!'], chase: ['The sand slows everyone down!'], escape: ['Sand in my shoes... argh!'] } },
  4: { pitch: 0.45, rate: 0.93, own: { steal: ['Hey! I was on holiday!'], chase: ['You ruined my sunbathing!'], caught: ['Back to the beach chair!'] } },
  5: { pitch: 0.3, rate: 0.88, own: { steal: ['Freeze, thief!'], chase: ['I will turn you to ice!'], escape: ['Brr... you got away this time.'] } },
  6: { pitch: 0.35, rate: 0.92, own: { steal: ["You're playing with fire!"], chase: ["It's getting hot in here!"], caught: ['Too hot to handle!'] } },
  7: { pitch: 0.2, rate: 0.85, own: { steal: ['How DARE you!'], chase: ['You cannot escape the desert!'], escape: ['The sun will find you!'] } },
  8: { pitch: 0.45, rate: 0.95, own: { steal: ['Hey! I was making lunch!'], chase: ['Come back with my egg!'], caught: ['Order up, egg returned!'] } },
  9: { pitch: 0.4, rate: 0.9, own: { steal: ['Not my blossom eggs!'], chase: ['Petals or not, I will catch you!'], escape: ['Wilted luck... next time!'] } },
  10: { pitch: 0.25, rate: 0.86, own: { steal: ['A thief in my swamp?'], chase: ['The swamp has eyes everywhere!'], caught: ['Into the mud with you!'] } },
  11: { pitch: 0.3, rate: 0.85, robot: true, own: { steal: ['ERROR. THIEF DETECTED.'], chase: ['TARGET LOCKED. RETURN THE EGG.'], caught: ['THREAT REMOVED.'], escape: ['TARGET LOST. RECALCULATING.'] } },
};
const voiceOf = (g) => WHO[g?.zone?.id] || { pitch: 0.3, rate: 0.88, own: {} };

// (names of the voices browsers ship: Windows / Edge, Chrome's Google voices, Apple, Android)
const FEMALE = /female|woman|zira|samantha|susan|karen|moira|tessa|victoria|fiona|hazel|aria|jenny|libby|sonia|catherine|\bava\b|allison|serena|kate|michelle|emma|amber|clara|jane|nancy|sara|natasha|elizabeth|heera|veena|ellen|joanna|salli|kimberly|ivy|google us english$/i;
const MALE = /\bmale\b|david|mark|daniel|alex|fred|guy|ryan|george|james|thomas|oliver|arthur|aaron|\btom\b|christopher|eric|roger|steffan|andrew|brian|liam|william|connor|davis|tony|jason|matthew|rishi|gordon|lee|bruce|ralph|albert|junior|reed|rocko|grandpa|matthew|joey|justin|russell/i;

// ------------------------------------------------------------------ the bubble

// A white comic speech bubble with a thick dark outline and a little tail, the line inside it.
function bubbleCanvas(text, { robot = false } = {}) {
  const font = `900 64px 'Fredoka One', 'Fredoka', 'Segoe UI', sans-serif`;
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = font;
  // wrap into lines of at most ~18 characters' width
  const words = text.split(' '), lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (g.measureText(t).width > 620 && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  lines.push(cur);
  const lw = Math.max(...lines.map((l) => g.measureText(l).width));
  const LH = 74, padX = 44, padY = 30, tail = 46, border = 10;
  c.width = Math.ceil(lw + padX * 2 + border * 2);
  c.height = Math.ceil(lines.length * LH + padY * 2 + tail + border * 2);
  const W = c.width - border * 2, H = c.height - tail - border * 2, x0 = border, y0 = border, r = 38;
  const path = () => {
    g.beginPath();
    g.moveTo(x0 + r, y0); g.lineTo(x0 + W - r, y0); g.quadraticCurveTo(x0 + W, y0, x0 + W, y0 + r);
    g.lineTo(x0 + W, y0 + H - r); g.quadraticCurveTo(x0 + W, y0 + H, x0 + W - r, y0 + H);
    g.lineTo(x0 + W / 2 + 30, y0 + H); g.lineTo(x0 + W / 2 - 4, y0 + H + tail - 4); g.lineTo(x0 + W / 2 - 14, y0 + H);  // the tail
    g.lineTo(x0 + r, y0 + H); g.quadraticCurveTo(x0, y0 + H, x0, y0 + H - r);
    g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0, y0, x0 + r, y0);
    g.closePath();
  };
  path();
  g.fillStyle = robot ? '#e6fff0' : '#ffffff'; g.fill();
  g.lineJoin = 'round'; g.lineWidth = border * 2; g.strokeStyle = '#16131f'; g.stroke();
  path(); g.fillStyle = robot ? '#e6fff0' : '#ffffff'; g.fill();
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  const loud = /!/.test(text) && text === text.toUpperCase();
  g.fillStyle = robot ? '#0a8a3a' : loud ? '#e8282e' : '#16131f';
  lines.forEach((l, i) => g.fillText(l, x0 + W / 2, y0 + padY + LH * (i + 0.5)));
  return c;
}

// ------------------------------------------------------------------ the talker

export class GuardianTalk {
  constructor(scene) {
    this.scene = scene;
    this.bubble = null;          // { sprite, g, t, life }
    this.lastAt = -99;           // when it last spoke (s)
    this.time = 0;
    this.lastLine = {};
    this.speech = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
    this.voices = [];
    if (this.speech) {
      const load = () => { this.voices = this.speech.getVoices().filter((v) => /^en/i.test(v.lang)); };
      load();
      this.speech.addEventListener?.('voiceschanged', load);
    }
  }

  // the volume to speak at (0..1): the game's master volume (the speaker button)
  volume() {
    const s = bloxity.settings || {};
    return Math.max(0, Math.min(1, Number(s.master_volume ?? 80) / 100));
  }

  // a line for this moment: one of the protector's own now and then, never the same twice running
  pick(g, kind) {
    const own = voiceOf(g).own?.[kind] || [];
    const pool = [...(LINES[kind] || []), ...own, ...own]; // its own lines come up a bit more often
    if (!pool.length) return null;
    let line = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && line === this.lastLine[kind]) line = pool[(pool.indexOf(line) + 1) % pool.length];
    this.lastLine[kind] = line;
    return line;
  }

  // the device's voice for this protector: one that fits it, a different one for each stage
  // always a man's voice: a named male one first, then any that is not a woman's, and only on a
  // device with nothing else a woman's (pitched right down: speak())
  voiceFor(g) {
    if (!this.voices.length) return null;
    const id = g?.zone?.id || 0;
    let pool = this.voices.filter((v) => MALE.test(v.name) && !FEMALE.test(v.name));
    if (!pool.length) pool = this.voices.filter((v) => !FEMALE.test(v.name));
    if (!pool.length) pool = this.voices;
    return pool[id % pool.length];
  }

  // Say a line for this moment. force: even if it spoke a moment ago (the big moments).
  say(g, kind, { force = false } = {}) {
    if (!g) return;
    const gap = this.time - this.lastAt;
    if (!force && gap < 2.6) return;
    if (force && gap < 0.5 && this.bubble?.g === g) return;
    const text = this.pick(g, kind);
    if (!text) return;
    this.lastAt = this.time;
    this.showBubble(g, text);
    this.speak(g, text);
    // the same line on the screen too (the protector is often behind the camera while it chases you)
    this.onSay?.(text, g, this.bubble?.life || 2.5, !!voiceOf(g).robot);
  }

  showBubble(g, text) {
    this.clearBubble();
    const canvas = bubbleCanvas(text, { robot: voiceOf(g).robot });
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false }));
    sprite.renderOrder = 20;
    sprite.center.set(0.5, 0);   // anchored at its bottom (the tail) over the protector's head
    this.scene.add(sprite);
    const h = 7;                 // world units tall
    this.bubble = { sprite, g, t: 0, life: 2.2 + text.length * 0.06, h, w: h * (canvas.width / canvas.height) };
    this.place();
  }

  speak(g, text) {
    const s = this.speech, vol = this.volume();
    if (vol <= 0.01) return;
    const who = voiceOf(g);
    const rate = (who.rate ?? 1) * (/!/.test(text) ? 1.05 : 1);
    // how long the line takes to say, for the growl under it
    const dur = Math.min(4, 0.25 + text.replace(/[^a-z0-9]/gi, '').length * 0.075 / rate);
    const loud = /!|[A-Z]{3,}/.test(text);
    const grit = () => { try { sound.voiceGrit?.(dur, { loud, robot: !!who.robot }); } catch {} };
    if (!s) { grit(); return; }       // no speech on this device: at least the growl
    try {
      s.cancel(); // a new line cuts off the last one
      const u = new SpeechSynthesisUtterance(text.replace(/\.\.\./g, ', '));
      const v = this.voiceFor(g);
      if (v) u.voice = v;
      u.lang = v?.lang || 'en-US';
      // deep: a woman's voice (the device has no other) goes as low as it can
      u.pitch = v && FEMALE.test(v.name) ? 0.05 : (who.pitch ?? 0.35);
      u.rate = rate;
      u.volume = Math.min(1, vol * 1.1);
      // the growl starts with the voice (it can take a moment to start); if it never starts, growl anyway
      let started = false;
      u.onstart = () => { if (!started) { started = true; grit(); } };
      setTimeout(() => { if (!started) { started = true; grit(); } }, 700);
      s.speak(u);
    } catch { grit(); /* no speech here: the bubble still shows */ }
  }

  // keep the bubble over the protector's head, pop it in, and fade it away
  place() {
    const b = this.bubble;
    if (!b) return;
    const g = b.g, top = (g.root?.position.y || 0) + (g.height || 18) * 0.92;   // by its head
    b.sprite.position.set(g.pos.x, top, g.pos.z);
    const pop = b.t < 0.18 ? 0.4 + 0.6 * Math.sin((b.t / 0.18) * Math.PI / 2) * 1.12 : b.t < 0.28 ? 1.12 - (b.t - 0.18) * 1.2 : 1;
    const wob = 1 + Math.sin(b.t * 9) * 0.015;
    b.sprite.scale.set(b.w * pop * wob, b.h * pop * wob, 1);
    const left = b.life - b.t;
    b.sprite.material.opacity = left < 0.35 ? Math.max(0, left / 0.35) : 1;
  }

  clearBubble() {
    const b = this.bubble;
    if (!b) return;
    this.scene.remove(b.sprite);
    b.sprite.material.map?.dispose();
    b.sprite.material.dispose();
    this.bubble = null;
  }

  update(dt) {
    this.time += dt;
    const b = this.bubble;
    if (!b) return;
    b.t += dt;
    if (b.t >= b.life) { this.clearBubble(); return; }
    this.place();
  }

  // the chase is over for good (the game is leaving): stop talking
  hush() {
    this.clearBubble();
    try { this.speech?.cancel(); } catch {}
  }
}
