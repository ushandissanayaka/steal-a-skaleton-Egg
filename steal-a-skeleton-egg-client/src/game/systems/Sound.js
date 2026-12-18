// All the game's sound, made in the browser with the Web Audio API (no sound files to download, so
// it starts instantly on any connection):
//   music   two Christmas tracks, both arranged from public-domain carols:
//             "Merry Dash" (exploring): Jingle Bells (a fast march with a full beat), We Wish You
//             a Merry Christmas (a quick waltz) and Joy to
//             the World, at a lively 176 BPM, with sleigh bells, a glockenspiel melody, an
//             oom-pah-pah bass, piano, a warm pad and soft drums
//           "Sleigh Chase" (from the moment you steal an egg until the chase ends): God Rest Ye
//             Merry Gentlemen in E minor at 184 BPM, with driving drums, a pulsing bass, string
//             stabs, a lead and frantic sleigh bells
//           "Crab Rave Mix" (during the Crab Event, an original DJ track): a fast 138 BPM dance
//             beat in A minor, four-on-the-floor kick, claps, open hats, a rolling 16th bass, chord
//             stabs, a bright arpeggio and a hook, a riser and a snare roll into every drop
//           setMusic('chase' | 'main') swaps between them with a quick crossfade; setRave(true)
//           plays the DJ beat for the whole Crab Event: nothing else is heard then, not even the
//           chase music (by the eggs, where the DJ screen is off, the beat only turns down)
//   hit     a heavy thump (a box starting to open)
//   click   every UI button: a Christmas bell chime with a jingle
//   coins   upgrades: a shower of coins being collected
//   (roar / growl: the protector's old growl; no longer played, it shouts at you instead)
// It follows Bloxity's master volume (the speaker button on the profile card) and music volume.
// Browsers only allow sound after the player touches the page, so it starts on the first tap / key.

import { bloxity } from '../../bloxity/bloxity.js';

// note number -> frequency (69 = A4)
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

// chords: n = the notes of the chord (around middle C), b = its bass note
const CHORDS = {
  C: { n: [60, 64, 67], b: 36 }, F: { n: [57, 60, 65], b: 41 }, G: { n: [55, 59, 62], b: 43 }, G7: { n: [55, 59, 65], b: 43 },
  D: { n: [57, 62, 66], b: 38 }, D7: { n: [54, 60, 62], b: 38 }, Dm: { n: [57, 62, 65], b: 38 },
  A: { n: [57, 61, 64], b: 45 }, A7: { n: [55, 61, 64], b: 45 }, Am: { n: [57, 60, 64], b: 45 },
  Em: { n: [55, 59, 64], b: 40 }, B7: { n: [57, 59, 63], b: 47 }, Bm: { n: [59, 62, 66], b: 47 },
};

// A section: steps = 16ths in a bar (12: a waltz in 3/4, 16: 4/4), its chords bar by bar, and its
// melody bar by bar as [note, length in 16ths] (null = a rest).

// ---- "Merry Dash" (exploring)

// We Wish You a Merry Christmas, in G, as a quick waltz. Each line's first word is the last note of
// the bar before (the pickup).
const WISH_VERSE = {
  name: 'wish', steps: 12,
  chords: ['G', 'C', 'A7', 'D', 'B7', 'Em', 'D7', 'G'],
  mel: [
    [[67, 4], [67, 2], [69, 2], [67, 2], [66, 2]], [[64, 4], [64, 4], [64, 4]],   // wish you a merry Christmas, we
    [[69, 4], [69, 2], [71, 2], [69, 2], [67, 2]], [[66, 4], [62, 4], [62, 4]],   // wish you a merry Christmas, we
    [[71, 4], [71, 2], [72, 2], [71, 2], [69, 2]], [[67, 4], [64, 4], [62, 2], [62, 2]], // wish you a merry Christmas and a
    [[64, 4], [69, 4], [66, 4]], [[67, 8], [62, 4]],                              // happy new year! Good
  ],
};
const WISH_CHORUS = {
  name: 'wishchorus', steps: 12,
  chords: ['G', 'D', 'A7', 'D', 'Em', 'G', 'D7', 'G'],
  mel: [
    [[67, 4], [67, 4], [67, 4]], [[66, 8], [66, 4]],                              // tidings we bring to
    [[67, 4], [66, 4], [64, 4]], [[62, 8], [69, 4]],                              // you and your kin, good
    [[71, 4], [69, 4], [67, 4]], [[74, 4], [62, 4], [62, 2], [62, 2]],            // tidings for Christmas and a
    [[64, 4], [69, 4], [66, 4]], [[67, 8], [62, 4]],                              // happy new year! (we)
  ],
};
// Joy to the World, in D, marching.
const JOY = {
  name: 'joy', steps: 16,
  chords: ['D', 'D', 'A7', 'D', 'D', 'D', 'A7', 'G', 'D'],
  mel: [
    [[74, 4], [73, 3], [71, 1], [69, 6], [67, 2]],                                // Joy to the world! The
    [[66, 4], [64, 4], [62, 6], [69, 2]],                                         // Lord is come! Let
    [[71, 6], [71, 2], [73, 6], [73, 2]],                                         // earth receive her
    [[74, 12], [74, 2], [74, 2]],                                                 // King! Let ev-
    [[73, 2], [71, 2], [69, 3], [69, 1], [67, 2], [66, 4], [66, 2]],              // -ery heart prepare Him room, and
    [[66, 2], [66, 2], [66, 2], [66, 1], [67, 1], [69, 6], [67, 2]],              // heaven and nature sing, and
    [[66, 2], [64, 2], [64, 2], [64, 1], [66, 1], [67, 6], [66, 2]],               // heaven and nature sing, and
    [[74, 4], [71, 2], [69, 3], [67, 1], [66, 2], [67, 2], [66, 2]],              // heaven, and heaven and na-
    [[64, 4], [62, 8], [62, 4]],                                                  // -ture sing! (we)
  ],
};
// Jingle Bells (the chorus), in G, a fast sleigh-ride march with a full beat (drive).
const JINGLE = {
  name: 'jingle', steps: 16, drive: true,
  chords: ['G', 'G', 'G', 'G', 'C', 'G', 'A7', 'D7', 'G', 'G', 'G', 'G', 'C', 'G', 'D7', 'G'],
  mel: [
    [[71, 4], [71, 4], [71, 8]], [[71, 4], [71, 4], [71, 8]],                    // jingle bells, jingle bells,
    [[71, 4], [74, 4], [67, 6], [69, 2]], [[71, 16]],                              // jingle all the way!
    [[72, 4], [72, 4], [72, 6], [72, 2]], [[72, 4], [71, 4], [71, 4], [71, 2], [71, 2]], // oh what fun it is to
    [[71, 4], [69, 4], [69, 4], [71, 4]], [[69, 8], [74, 8]],                      // ride in a one-horse open sleigh, hey!
    [[71, 4], [71, 4], [71, 8]], [[71, 4], [71, 4], [71, 8]],
    [[71, 4], [74, 4], [67, 6], [69, 2]], [[71, 16]],
    [[72, 4], [72, 4], [72, 6], [72, 2]], [[72, 4], [71, 4], [71, 4], [71, 2], [71, 2]],
    [[74, 4], [74, 4], [72, 4], [69, 4]], [[67, 12], [62, 4]],                     // one-horse open sleigh! (we)
  ],
};
const MAIN = {
  bpm: 176,
  intro: { name: 'intro', steps: 16, chords: ['G', 'D7'], drive: true, mel: [[[null, 16]], [[null, 16]]] },
  song: [JINGLE, WISH_VERSE, WISH_CHORUS, { ...JINGLE, bright: true }, { ...JOY, drive: true }, { ...WISH_VERSE, bright: true }, { ...WISH_CHORUS, bright: true }],
};

// ---- "Sleigh Chase" (a protector is after you)

// God Rest Ye Merry Gentlemen, in E minor, then a driving tag of its own.
const REST_LINE = [[[64, 4], [71, 4], [71, 4], [69, 4]], [[67, 4], [66, 4], [64, 4], [62, 4]], [[64, 4], [66, 4], [67, 4], [69, 4]]];
const REST_A = {
  name: 'restA', steps: 16,
  chords: ['Em', 'Em', 'Em', 'B7', 'Em', 'Em', 'Em', 'B7'],
  mel: [...REST_LINE, [[71, 12], [64, 4]], ...REST_LINE, [[71, 12], [71, 4]]],
};
const REST_B = {
  name: 'restB', steps: 16,
  chords: ['Am', 'G', 'Em', 'Am', 'Em', 'D', 'B7', 'Em'],
  mel: [
    [[72, 4], [69, 4], [71, 4], [72, 4]], [[74, 4], [76, 4], [71, 4], [69, 4]],
    [[67, 4], [64, 4], [66, 4], [67, 4]], [[69, 8], [67, 4], [69, 4]],
    [[71, 4], [71, 2], [69, 2], [67, 4], [64, 4]], [[66, 4], [67, 4], [69, 8]],
    [[71, 2], [71, 2], [69, 2], [67, 2], [66, 4], [62, 4]], [[64, 12], [64, 4]],
  ],
};
const CHASE = {
  bpm: 184, chase: true,
  intro: { name: 'intro', steps: 16, chords: ['B7'], mel: [[[null, 12], [64, 4]]] },
  song: [REST_A, REST_B, { ...REST_A, bright: true }, REST_B],
};

// ---- "Crab Rave Mix" (the Crab Event): Am F C G round and round
const RAVE_ARP = {
  name: 'arp', steps: 16,
  chords: ['Am', 'F', 'C', 'G'],
  mel: [
    [[69, 2], [72, 2], [76, 2], [81, 2], [76, 2], [72, 2], [76, 2], [72, 2]],
    [[65, 2], [69, 2], [72, 2], [77, 2], [72, 2], [69, 2], [72, 2], [69, 2]],
    [[67, 2], [72, 2], [76, 2], [79, 2], [76, 2], [72, 2], [76, 2], [72, 2]],
    [[67, 2], [71, 2], [74, 2], [79, 2], [74, 2], [71, 2], [74, 2], [79, 2]],
  ],
};
const RAVE_HOOK = {
  name: 'hook', steps: 16, bright: true, drop: true,
  chords: ['Am', 'F', 'C', 'G'],
  mel: [
    [[76, 3], [76, 3], [74, 2], [72, 4], [69, 4]],
    [[72, 3], [72, 3], [74, 2], [76, 8]],
    [[79, 3], [79, 3], [76, 2], [74, 4], [72, 4]],
    [[74, 3], [76, 3], [74, 2], [71, 8]],
  ],
};
const RAVE = {
  bpm: 138, rave: true,
  intro: { name: 'intro', steps: 16, chords: ['Am'], mel: [[[null, 16]]] },
  song: [RAVE_ARP, RAVE_HOOK, { ...RAVE_ARP, drop: true }, RAVE_HOOK],
};

const TRACKS = { main: MAIN, chase: CHASE, rave: RAVE };
// every bar of a track, in order: the intro once, then the song round and round
const barsOf = (tr) => tr.song.flatMap((sec) => sec.mel.map((_, i) => ({ sec, i })));

class SoundSystem {
  constructor() {
    this.ctx = null;
    this.started = false;
    this.nextBar = 0;
    this.barNo = 0;
    this.lastRoar = 0;
    this.track = 'main';
  }

  // Create the audio graph on the first touch / click / key (browsers block sound before that).
  // A tap / click / key means the player is looking at the game (an ad covers it while it plays), so
  // it always wakes the sound up: even after an ad break whose "end" never came.
  unlock() {
    // iPhone / iPad: play through the silent switch, like a game should (Safari 16.4+)
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch {}
    if (this.ctx) {
      if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    this.ctx = ctx;
    this.master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();               // keeps loud moments from clipping
    comp.threshold.value = -12; comp.ratio.value = 4;
    this.master.connect(comp).connect(ctx.destination);
    this.musicBus = ctx.createGain();
    this.musicBus.connect(this.master);
    this.duck = ctx.createGain();                              // turns the DJ beat down by the eggs
    this.duck.gain.value = this.raveDown ? 0.35 : 1;
    this.duck.connect(this.musicBus);
    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(this.master);
    // a short noise buffer for drums, cracks and splashes
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    bloxity.onSettings?.(() => this.applyVolume());
    this.applyVolume();
    this.startMusic();
    // silent while the page is hidden and for the whole of an ad break (ads only play while loading)
    const quiet = () => document.hidden || bloxity.inAdBreak?.();
    const apply = () => { if (!this.ctx) return; if (quiet()) this.ctx.suspend(); else this.ctx.resume(); };
    document.addEventListener('visibilitychange', apply);
    bloxity.onAdBreak?.(apply);
  }

  applyVolume() {
    if (!this.ctx) return;
    const s = bloxity.settings || {};
    const master = Math.max(0, Math.min(1, Number(s.master_volume ?? 80) / 100));
    const music = Math.max(0, Math.min(1, Number(s.music_volume ?? 80) / 100));
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(master, t, 0.05);
    this.musicBus.gain.setTargetAtTime(music * 0.42, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(0.9, t, 0.05);
  }

  // ---------------------------------------------------------------- music

  // where the music being scheduled goes: the playing track's own gain (so a swap can fade it out)
  out() { return this.trackOut || this.musicBus; }

  // (re)start a track from its intro, on a fresh gain node, fading the one before away
  beginTrack(name, at) {
    const ctx = this.ctx, tr = TRACKS[name];
    if (this.trackOut) {
      const old = this.trackOut, t = ctx.currentTime;
      old.gain.cancelScheduledValues(t);
      old.gain.setValueAtTime(old.gain.value, t);
      old.gain.linearRampToValueAtTime(0.0001, t + 0.35);
      setTimeout(() => { try { old.disconnect(); } catch {} }, 1500);
    }
    this.trackOut = ctx.createGain();
    this.trackOut.gain.setValueAtTime(0.0001, at);
    this.trackOut.gain.linearRampToValueAtTime(1, at + 0.25);
    this.trackOut.connect(name === 'rave' ? this.duck : this.musicBus);
    this.track = name;
    this.bars = barsOf(tr);
    this.step = 60 / tr.bpm / 4;
    this.barNo = 0;
    this.nextBar = at;
    if (tr.chase) { this.crash(at); this.riser(at); }       // a cymbal and a whoosh into the chase
    if (tr.rave) { this.riser(at); this.raveStart = at + this.step * 16; } // the beat drops after the intro bar
  }

  // 'chase' while a protector is after you, 'main' the rest of the time
  setMusic(name) {
    if (!TRACKS[name]) return;
    this.wantTrack = name;
    this.playWanted();
  }

  // the Crab Event's DJ track: on while it lasts, in place of the merry music
  setRave(on) {
    this.raveOn = !!on;
    if (!on) this.duckRave(false);
    this.playWanted();
  }

  // the DJ beat turned down (by the eggs, where the DJ screen is off) or back up
  duckRave(down) {
    this.raveDown = !!down;
    if (!this.ctx || !this.duck) return;
    this.duck.gain.setTargetAtTime(down ? 0.35 : 1, this.ctx.currentTime, 0.25);
  }

  // the track to play now: the chase first, then the DJ track in the Crab Event, then the merry one
  // (while the DJ plays, only the DJ beat is heard: no merry music, no chase music)
  wanted() {
    return this.raveOn ? 'rave' : (this.wantTrack || 'main');
  }

  playWanted() {
    const name = this.wanted();
    if (!this.ctx || !this.started || name === this.track) return;
    this.beginTrack(name, this.ctx.currentTime + 0.08);
  }

  // where the DJ track's beat is now (in beats since it dropped), for the DJ lights; null when it is
  // not playing (or there is no sound yet)
  raveBeat() {
    if (!this.ctx || this.track !== 'rave' || this.raveStart == null) return null;
    return (this.ctx.currentTime - this.raveStart) / (this.step * 4);
  }

  startMusic() {
    if (this.started) return;
    this.started = true;
    this.beginTrack(this.wanted(), this.ctx.currentTime + 0.15);
    // schedule a little ahead, a bar at a time
    const tick = () => {
      if (!this.ctx) return;
      while (this.nextBar < this.ctx.currentTime + 0.6) {
        const tr = TRACKS[this.track];
        const intro = this.barNo < tr.intro.mel.length;
        const at = intro ? { sec: tr.intro, i: this.barNo } : this.bars[(this.barNo - tr.intro.mel.length) % this.bars.length];
        this.scheduleBar(this.nextBar, at.sec, at.i, intro, tr);
        this.nextBar += this.step * at.sec.steps;
        this.barNo++;
      }
    };
    tick();
    this.timer = setInterval(tick, 120);
  }

  scheduleBar(t0, sec, i, intro, tr) {
    if (tr.chase) this.chaseBar(t0, sec, i, intro);
    else if (tr.rave) this.raveBar(t0, sec, i, intro);
    else this.mainBar(t0, sec, i, intro);
  }

  // the melody of a bar: a glockenspiel / lead, with a soft line an octave over it in bright parts
  melody(t0, sec, i, { lead = 'triangle', vol = 0.07, cutoff = 2600, bell = 0.05, up = 0 } = {}) {
    const M = this.out(), STEP = this.step;
    let at = 0;
    for (const [note, len] of sec.mel[i]) {
      if (note !== null) {
        const t = t0 + at * STEP, dur = STEP * len, n = note + up;
        this.tone(M, lead, hz(n), t, Math.max(dur * 0.92, 0.1), vol, { cutoff, vibrato: len >= 8 });
        if (bell) this.bell(hz(n + 12), t, Math.min(1.1, dur + 0.35), bell);
        if (sec.bright) this.tone(M, 'sine', hz(n + 24), t, Math.min(0.45, dur), 0.02);
      }
      at += len;
    }
  }

  // "Merry Dash": a waltz (oom-pah-pah) or a march, sleigh bells on every eighth
  mainBar(t0, sec, i, intro) {
    const M = this.out(), STEP = this.step, N = sec.steps, waltz = N === 12;
    const ch = CHORDS[sec.chords[i]];
    for (let s = 0; s < N; s++) {
      const t = t0 + s * STEP;
      if (s % 2 === 0 || sec.bright) this.sleigh(t, s % 4 === 0 ? 1 : 0.55);
      if (intro && s < N - 4) continue;
      if (waltz) {
        // oom (the bass on one) - pah - pah (piano chords on two and three)
        if (s === 0) { this.kick(t, 0.42); this.tone(M, 'triangle', hz(ch.b), t, STEP * 3.4, 0.22); this.tone(M, 'sine', hz(ch.b - 12), t, STEP * 3, 0.16); }
        if (s === 4 || s === 8) {
          this.brush(t);
          for (const c of ch.n) this.tone(M, 'triangle', hz(c + 12), t, STEP * 1.6, 0.045, { cutoff: 3200 });
          if (s === 8 && i % 2) this.tone(M, 'triangle', hz(ch.b + 7), t, STEP * 2.4, 0.14);  // a walk to the fifth
        }
      } else {
        if (sec.drive) {                                                      // a fast, bouncy beat
          if (s % 4 === 0) this.kick(t, 0.5);
          if (s % 4 === 2) this.hat(t, 0.06, 0.07);
          if (s === 4 || s === 12) this.clap(t);
        } else if (s === 0 || s === 8) this.kick(t, 0.45);
        if (s === 4 || s === 12) { this.brush(t); for (const c of ch.n) this.tone(M, 'triangle', hz(c + 12), t, STEP * 1.4, 0.04, { cutoff: 3000 }); }
        const walk = { 0: 0, 6: 7, 8: 7, 12: 12, 14: 7 };
        if (walk[s] !== undefined) { this.tone(M, 'triangle', hz(ch.b + walk[s]), t, STEP * 2.6, 0.2); this.tone(M, 'sine', hz(ch.b + walk[s] - 12), t, STEP * 2.2, 0.15); }
      }
    }
    for (const c of ch.n) this.tone(M, 'sine', hz(c), t0, STEP * N * 0.98, 0.026);   // the warm pad
    if (!intro && i === 0) this.bell(hz(84), t0, 2, 0.07);                           // a chime at each part
    this.melody(t0, sec, i, { vol: 0.075, bell: sec.bright ? 0.07 : 0.05 });
  }

  // "Sleigh Chase": four-on-the-floor kick, snare on two and four, 16th hats and sleigh bells, a
  // pulsing octave bass, syncopated string stabs, and the tune on a bright lead
  chaseBar(t0, sec, i, intro) {
    const M = this.out(), STEP = this.step, N = sec.steps;
    const ch = CHORDS[sec.chords[i]];
    for (let s = 0; s < N; s++) {
      const t = t0 + s * STEP;
      this.sleigh(t, s % 4 === 0 ? 1 : 0.5);
      this.hat(t, s % 4 === 2 ? 0.09 : 0.035, s % 4 === 2 ? 0.1 : 0.05);
      if (intro) { if (s >= 8 && s % 2 === 0) this.snare(t); continue; }       // a snare roll into it
      if (s % 4 === 0) this.kick(t, 0.62);
      if (s === 4 || s === 12) this.snare(t);
      if (s % 2 === 0) {                                                       // the bass: eighths, root and octave
        const n = ch.b + (s % 4 === 2 ? 12 : 0);
        this.tone(M, 'sawtooth', hz(n), t, STEP * 1.6, 0.11, { cutoff: 900 });
        this.tone(M, 'sine', hz(n - 12), t, STEP * 1.6, 0.14);
      }
      if (s === 0 || s === 3 || s === 6 || s === 10 || s === 12) {           // string stabs
        for (const c of ch.n) this.tone(M, 'sawtooth', hz(c + 12), t, STEP * 1.1, 0.022, { cutoff: 2400 });
      }
    }
    if (!intro && i === 0) this.crash(t0);
    this.melody(t0, sec, i, { lead: 'square', vol: 0.05, cutoff: 3000, bell: 0.06, up: 0 });
  }

  // "Crab Rave Mix": a big four-on-the-floor kick, claps on two and four, closed 16th hats and open
  // hats on the off-beats, a rolling 16th bass that ducks under every kick, detuned chord stabs on the
  // off-beats in the drops, the arpeggio or the hook on a bright lead, and a snare roll and a riser
  // at the end of every section into the next
  raveBar(t0, sec, i, intro) {
    const M = this.out(), STEP = this.step, N = sec.steps;
    const ch = CHORDS[sec.chords[i]];
    const last = i === sec.mel.length - 1;
    for (let s = 0; s < N; s++) {
      const t = t0 + s * STEP;
      if (intro) {                                                         // a build: hats and a snare roll
        this.hat(t, 0.03, 0.04);
        if (s >= 8) this.snare(t);
        continue;
      }
      if (s % 4 === 0) this.kick(t, 0.85);
      if (s === 4 || s === 12) this.clap(t);
      this.hat(t, s % 4 === 2 ? 0.16 : 0.03, s % 4 === 2 ? 0.09 : 0.04);   // closed 16ths, open off-beats
      if (s % 4 !== 0) {                                                   // the rolling bass, ducking the kick
        const n = ch.b + 12 + (s % 4 === 3 ? 12 : 0);
        this.tone(M, 'sawtooth', hz(n), t, STEP * 0.9, 0.09, { cutoff: sec.drop ? 1200 : 750 });
        this.tone(M, 'sine', hz(n - 12), t, STEP * 0.9, 0.12);
      }
      if (sec.drop && s % 4 === 2) {                                       // off-beat chord stabs, detuned
        for (const c of ch.n) for (const d of [1, 1.007]) this.tone(M, 'sawtooth', hz(c + 12) * d, t, STEP * 1.2, 0.018, { cutoff: 3600 });
      }
      if (last && s >= 12) this.snare(t);                                  // a roll into the next part
    }
    if (last) this.riser(t0 + STEP * 10);
    if (i === 0) this.crash(t0);
    this.melody(t0, sec, i, { lead: 'square', vol: sec.bright ? 0.055 : 0.04, cutoff: 3800, bell: sec.bright ? 0.05 : 0, up: sec.bright ? 12 : 0 });
  }

  // a dance clap: three quick bursts of noise
  clap(t) {
    for (const d of [0, 0.011, 0.024]) this.noiseHit(this.out(), t + d, d === 0.024 ? 0.18 : 0.03, 0.26, { type: 'bandpass', freq: 1500, q: 1.1 });
  }

  // a rising whoosh (into the chase)
  riser(t) {
    const ctx = this.ctx, src = ctx.createBufferSource();
    src.buffer = this.noise; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(6000, t + 0.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
    src.connect(f).connect(g).connect(this.out());
    src.start(t); src.stop(t + 0.8);
  }

  // a glockenspiel / church-bell strike: a pure tone with its bright, slightly out-of-tune overtones
  bell(f, t, dur, vol, bus = this.out()) {
    const ctx = this.ctx, g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(bus);
    for (const [m, v] of [[1, 1], [2.76, 0.32], [5.4, 0.12]]) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * m; og.gain.value = v;
      o.connect(og).connect(g);
      o.start(t); o.stop(t + (m > 1 ? dur * 0.5 : dur) + 0.02);
    }
  }

  // sleigh bells: a bright jingly shake (filtered noise with a little metallic ring)
  sleigh(t, v = 1) {
    this.noiseHit(this.out(), t, 0.08 + v * 0.05, 0.05 * v, { type: 'highpass', freq: 7200 });
    this.noiseHit(this.out(), t + 0.018, 0.06, 0.03 * v, { type: 'bandpass', freq: 9800, q: 3 });
    const f = 5600 + Math.random() * 1600;
    this.tone(this.out(), 'sine', f, t + 0.01, 0.07, 0.008 * v);
  }

  brush(t) { this.noiseHit(this.out(), t, 0.14, 0.12, { type: 'bandpass', freq: 3000, q: 0.5 }); }

  tone(bus, type, freq, t, dur, vol, { cutoff = 0, vibrato = false } = {}) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    let node = o;
    if (vibrato) {
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 6; lg.gain.value = freq * 0.012;
      lfo.connect(lg).connect(o.frequency);
      lfo.start(t + 0.08); lfo.stop(t + dur + 0.05);
    }
    if (cutoff) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; node.connect(f); node = f; }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(vol * 0.6, t + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    node.connect(g).connect(bus);
    o.start(t); o.stop(t + dur + 0.02);
  }

  noiseHit(bus, t, dur, vol, { type = 'highpass', freq = 7000, q = 0.7 } = {}) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }

  kick(t, v = 0.7) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(this.out());
    o.start(t); o.stop(t + 0.24);
  }
  snare(t) {
    this.noiseHit(this.out(), t, 0.16, 0.32, { type: 'bandpass', freq: 2200, q: 0.6 });
    this.tone(this.out(), 'triangle', 190, t, 0.1, 0.2);
  }
  hat(t, dur, vol) { this.noiseHit(this.out(), t, dur, vol, { type: 'highpass', freq: 8000 }); }
  crash(t) { this.noiseHit(this.out(), t, 1.2, 0.12, { type: 'highpass', freq: 5000 }); }

  // ---------------------------------------------------------------- sound effects

  now() { return this.ctx ? this.ctx.currentTime : 0; }

  // a deep thud, a woody knock and a sharp crack
  hit(strength = 1) {
    if (!this.ctx) return;
    const t = this.now(), ctx = this.ctx, bus = this.sfxBus;
    const pitch = 0.9 + Math.random() * 0.2;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(180 * pitch, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.18);
    g.gain.setValueAtTime(0.9 * strength, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(bus);
    o.start(t); o.stop(t + 0.32);
    this.tone(bus, 'square', 320 * pitch, t, 0.07, 0.22, { cutoff: 1400 });          // the knock
    this.noiseHit(bus, t, 0.09, 0.55 * strength, { type: 'bandpass', freq: 3200, q: 1.2 }); // the crack
    this.noiseHit(bus, t + 0.02, 0.05, 0.3, { type: 'highpass', freq: 6000 });
  }

  // bones clattering down on the floor: a dull thump and a rattle of dry little knocks
  bones(big = 1) {
    if (!this.ctx) return;
    const t = this.now();
    this.hit(0.6 * big);
    for (let i = 0; i < 9; i++) {
      const at = t + 0.03 + i * (0.035 + Math.random() * 0.04);
      this.tone(this.sfxBus, 'square', 700 + Math.random() * 1500, at, 0.03, 0.08 * big, { cutoff: 3200 });
      this.noiseHit(this.sfxBus, at, 0.04, 0.16 * big, { type: 'bandpass', freq: 2200 + Math.random() * 2600, q: 3 });
    }
  }

  // a box bursting open: a bigger crack and a sparkle
  smash() {
    if (!this.ctx) return;
    const t = this.now();
    this.hit(1.3);
    this.noiseHit(this.sfxBus, t + 0.03, 0.4, 0.5, { type: 'bandpass', freq: 1800, q: 0.5 });
    [84, 88, 91, 96].forEach((n, i) => this.tone(this.sfxBus, 'triangle', hz(n), t + 0.08 + i * 0.05, 0.25, 0.12));
  }

  // a button: a Christmas bell: a bright chime (each press a note of a happy pentatonic run, so a
  // few quick presses play a little tune) with a jingle-bell shake on top
  click() {
    if (!this.ctx) return;
    const t = this.now();
    if (t - (this.lastClick || 0) < 0.045) return;          // one ring for one press (no doubling)
    const gap = t - (this.lastClick || 0);
    this.lastClick = t;
    const RUN = [79, 81, 83, 86, 88, 91];                    // G A B D E G
    this.clickNo = gap > 1.2 ? 0 : ((this.clickNo || 0) + 1) % RUN.length;
    const n = RUN[this.clickNo];
    this.bell(hz(n), t, 0.9, 0.16, this.sfxBus);            // the chime
    this.bell(hz(n + 12), t + 0.004, 0.45, 0.05, this.sfxBus); // its sparkle an octave up
    // the jingle: two quick shakes of little sleigh bells
    for (const [d, v] of [[0, 1], [0.05, 0.6]]) {
      this.noiseHit(this.sfxBus, t + d, 0.09, 0.07 * v, { type: 'highpass', freq: 7000 });
      this.noiseHit(this.sfxBus, t + d + 0.012, 0.07, 0.05 * v, { type: 'bandpass', freq: 9500, q: 3 });
      this.tone(this.sfxBus, 'sine', 5200 + Math.random() * 1800, t + d + 0.006, 0.08, 0.018 * v);
    }
  }

  // an upgrade: a cascade of coins being collected: each one a metal "clink" (a coin's bright,
  // out-of-tune ring) and a two-note "ka-ching" rising, then a sparkle as they land in your pocket
  coins(count = 7) {
    if (!this.ctx) return;
    const t = this.now();
    for (let i = 0; i < count; i++) {
      const at = t + i * 0.065 + Math.random() * 0.02;
      const n = 83 + (i % 4) * 2 + Math.floor(i / 4) * 5;
      this.clink(at, 3800 + Math.random() * 900, 0.16);
      this.tone(this.sfxBus, 'square', hz(n), at, 0.06, 0.07, { cutoff: 5000 });
      this.tone(this.sfxBus, 'square', hz(n + 5), at + 0.05, 0.22, 0.07, { cutoff: 5000 });
      this.tone(this.sfxBus, 'sine', hz(n + 17), at + 0.05, 0.3, 0.05);
    }
    const end = t + count * 0.065 + 0.05;
    this.tone(this.sfxBus, 'triangle', hz(96), end, 0.5, 0.12);   // the final shine
    [100, 103, 108].forEach((m, i) => this.tone(this.sfxBus, 'sine', hz(m), end + 0.04 + i * 0.05, 0.35, 0.04));
  }

  // one coin hitting the others: a short metallic ring (partials that are not in tune with each other)
  clink(t, f, vol) {
    const ctx = this.ctx, g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    g.connect(this.sfxBus);
    for (const [m, v] of [[1, 0.5], [1.48, 0.35], [2.31, 0.25], [3.17, 0.15]]) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * m; og.gain.value = v;
      o.connect(og).connect(g);
      o.start(t); o.stop(t + 0.3);
    }
    this.noiseHit(this.sfxBus, t, 0.025, vol * 0.8, { type: 'highpass', freq: 9000 });
  }

  // the guardian's roar: a deep, rough, wobbling growl that swells and dies away (behind you)
  roar(big = 1) {
    if (!this.ctx) return;
    const t = this.now(), ctx = this.ctx;
    if (t - this.lastRoar < 2.5) return;
    this.lastRoar = t;
    const dur = 1.6 + big * 0.4;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(1.0, t + 0.18);
    out.gain.setValueAtTime(1.0, t + dur * 0.55);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    // it sounds from behind: a little panned and muffled
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(1300, t + 0.25); lp.frequency.linearRampToValueAtTime(500, t + dur);
    if (pan) { pan.pan.value = (Math.random() < 0.5 ? -1 : 1) * 0.25; out.connect(lp).connect(pan).connect(this.sfxBus); } else out.connect(lp).connect(this.sfxBus);
    // the voice: detuned saws gliding down, with a fast rough wobble
    const wob = ctx.createOscillator(), wg = ctx.createGain();
    wob.frequency.value = 26; wg.gain.value = 18;
    wob.connect(wg);
    for (const [f, v] of [[92, 0.3], [95, 0.25], [61, 0.3], [138, 0.12]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * 1.25, t);
      o.frequency.linearRampToValueAtTime(f, t + 0.3);
      o.frequency.linearRampToValueAtTime(f * 0.72, t + dur);
      wg.connect(o.frequency);
      g.gain.value = v;
      o.connect(g).connect(out);
      o.start(t); o.stop(t + dur + 0.05);
    }
    wob.start(t); wob.stop(t + dur + 0.05);
    // breath and rasp
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.8;
    const ng = ctx.createGain(); ng.gain.value = 0.7;
    src.connect(bp).connect(ng).connect(out);
    src.start(t); src.stop(t + dur + 0.05);
    // a ground-shaking rumble under it
    const sub = ctx.createOscillator(), sg = ctx.createGain();
    sub.type = 'sine'; sub.frequency.setValueAtTime(48, t); sub.frequency.linearRampToValueAtTime(34, t + dur);
    sg.gain.value = 0.5;
    sub.connect(sg).connect(out);
    sub.start(t); sub.stop(t + dur + 0.05);
  }
}

// The protector's growl while it chases you: a low, rough, wobbling voice that keeps going until the
// chase ends. near: 0..1, how close it is (louder, higher and rougher up close).
SoundSystem.prototype.growl = function (on, near = 0) {
  if (!this.ctx) return;
  const ctx = this.ctx, t = ctx.currentTime;
  if (on && !this.growlNodes) {
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
    out.connect(lp).connect(this.sfxBus);
    const wob = ctx.createOscillator(), wg = ctx.createGain();
    wob.frequency.value = 22; wg.gain.value = 14;
    wob.connect(wg);
    const voices = [[70, 0.3], [73, 0.24], [47, 0.3], [105, 0.1]].map(([f, v]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; g.gain.value = v;
      wg.connect(o.frequency);
      o.connect(g).connect(out);
      o.start(t);
      return { o, f };
    });
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 380; bp.Q.value = 0.9;
    const ng = ctx.createGain(); ng.gain.value = 0.55;
    src.connect(bp).connect(ng).connect(out);
    src.start(t);
    // a slow swell and fade, so it breathes in and out instead of droning
    const breath = ctx.createOscillator(), bg = ctx.createGain();
    breath.frequency.value = 0.55; bg.gain.value = 0.25;
    breath.connect(bg).connect(out.gain);
    breath.start(t);
    wob.start(t);
    this.growlNodes = { out, lp, voices, stop: [wob, src, breath, ...voices.map((v) => v.o)] };
  }
  const gn = this.growlNodes;
  if (!gn) return;
  if (on) {
    const k = Math.max(0, Math.min(1, near));
    // your heart pounding under the growl, faster the closer it gets ("lub-dub")
    if (!this.beatAt || this.beatAt < t) this.beatAt = t + 0.05;
    if (this.beatAt < t + 0.2) {
      const bt = this.beatAt;
      for (const [dt, v] of [[0, 0.55], [0.16, 0.4]]) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(70, bt + dt); o.frequency.exponentialRampToValueAtTime(38, bt + dt + 0.14);
        g.gain.setValueAtTime(0.0001, bt + dt); g.gain.exponentialRampToValueAtTime(v * (0.5 + k * 0.5), bt + dt + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, bt + dt + 0.2);
        o.connect(g).connect(this.sfxBus); o.start(bt + dt); o.stop(bt + dt + 0.22);
      }
      this.beatAt = bt + (0.85 - k * 0.42);
    }
    gn.out.gain.setTargetAtTime(0.35 + k * 0.55, t, 0.15);
    gn.lp.frequency.setTargetAtTime(450 + k * 900, t, 0.2);
    for (const v of gn.voices) v.o.frequency.setTargetAtTime(v.f * (0.9 + k * 0.25), t, 0.3);
  } else {
    gn.out.gain.cancelScheduledValues(t);
    gn.out.gain.setTargetAtTime(0.0001, t, 0.25);
    for (const n of gn.stop) { try { n.stop(t + 1.2); } catch {} }
    this.growlNodes = null;
    this.beatAt = 0;
  }
};

// Under a protector's spoken line: the rough, deep growl in its throat. A low buzzing "voice box"
// (detuned saws round 60-90 Hz with a fast rough wobble) and a breathy rasp, pulsing to the rhythm of
// speech (about 4-5 syllables a second) and kept under 1 kHz so the words stay clear over it.
// dur: how long the line lasts (s). loud: a shout (louder, rougher). robot: the robot's buzz instead.
SoundSystem.prototype.voiceGrit = function (dur = 1.2, { loud = false, robot = false } = {}) {
  if (!this.ctx) return;
  const ctx = this.ctx, t = ctx.currentTime + 0.02, end = t + dur;
  const out = ctx.createGain();
  const peak = (loud ? 0.5 : 0.36) * (robot ? 0.7 : 1);
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(peak, t + 0.06);
  out.gain.setValueAtTime(peak, end - 0.12);
  out.gain.exponentialRampToValueAtTime(0.0001, end + 0.15);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = robot ? 1400 : loud ? 1000 : 800; lp.Q.value = 0.9;
  // the syllables: the growl swells and dips like speech does
  const syl = ctx.createGain(); syl.gain.value = 0.6;
  const am = ctx.createOscillator(), amg = ctx.createGain();
  am.type = robot ? 'square' : 'sine'; am.frequency.value = 4.2 + Math.random() * 1.2; amg.gain.value = 0.4;
  am.connect(amg).connect(syl.gain);
  syl.connect(out); out.connect(lp).connect(this.sfxBus);
  // the rough wobble in the throat
  const wob = ctx.createOscillator(), wg = ctx.createGain();
  wob.frequency.value = robot ? 60 : 28 + Math.random() * 8; wg.gain.value = robot ? 6 : 9;
  wob.connect(wg);
  const base = robot ? 110 : 62 + Math.random() * 10;
  const nodes = [am, wob];
  for (const [m, v] of [[1, 0.26], [1.02, 0.2], [0.5, 0.22], [1.5, 0.08]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = robot ? 'square' : 'sawtooth';
    o.frequency.setValueAtTime(base * m * (loud ? 1.15 : 1), t);
    o.frequency.linearRampToValueAtTime(base * m * 0.88, end);           // it falls away at the end
    wg.connect(o.frequency);
    g.gain.value = v;
    o.connect(g).connect(syl);
    nodes.push(o);
  }
  if (!robot) {
    // the breathy rasp
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.8;
    const ng = ctx.createGain(); ng.gain.value = loud ? 0.5 : 0.35;
    src.connect(bp).connect(ng).connect(syl);
    nodes.push(src);
  }
  for (const n of nodes) { n.start(t); n.stop(end + 0.25); }
};

export const sound = new SoundSystem();

// Start on the first touch / click / key, and give every button its bell.
export function startSound() {
  const unlock = () => sound.unlock();
  // (phones only allow sound from the END of a touch: touchend / pointerup / click, so listen to all)
  for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'touchstart', 'touchend', 'click', 'keydown']) {
    window.addEventListener(ev, unlock, { capture: true, passive: true });
  }
  window.addEventListener('click', (e) => {
    const b = e.target.closest?.('button');
    if (b && !b.disabled) sound.click();
  }, { capture: true });
}
