// Every player's saved progress, keyed by their account ('legion_<id>') or guest key. In MongoDB
// (MONGODB_URI, shared by every pod) or, locally, a JSON file in DATA_DIR. Writes are batched.

import fs from 'node:fs';
import path from 'node:path';
import { MongoClient } from 'mongodb';
import { LIFE_KEYS } from '../shared/achievements.js';

const DATA_DIR = process.env.DATA_DIR || './data';
const FILE = path.join(DATA_DIR, 'profiles.json');
let col = null;
let file = null;
const dirty = new Map();

export async function initProfiles() {
  if (process.env.MONGODB_URI) {
    const client = new MongoClient(process.env.MONGODB_URI);
    await client.connect();
    col = client.db().collection('profiles');
    console.log('[profiles] using MongoDB');
  } else {
    // A file is for local testing only: on Boxity hosting it lives inside one pod, is not shared
    // with the others and is lost on every redeploy, so players would lose their progress and
    // achievements. Hosted (a report token or production), say so loudly on every start.
    if (process.env.BLOXITY_REPORT_TOKEN || process.env.NODE_ENV === 'production') {
      console.error('[profiles] ERROR: MONGODB_URI is not set on a hosted server. Saves and achievements go to a local file that is lost on redeploy and not shared between pods. Set MONGODB_URI.');
    }
    try { file = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { file = {}; }
    console.log(`[profiles] using ${FILE}`);
  }
}

export async function loadProfile(key) {
  if (dirty.has(key)) return dirty.get(key);
  if (col) return (await col.findOne({ _id: key }))?.data || null;
  return file[key]?.data || null;
}

// The account's progress, or (first time signed in, nothing saved yet) the progress this browser
// made as a guest, moved over once; the guest save is then marked so it can't be copied again.
export async function loadForPlayer(who) {
  let data = await loadProfile(who.key);
  // first the Boxity guests this browser played as (Boxity's carriedFrom), then our own guest key
  for (const gid of (!data && who.account ? who.carriedFrom || [] : [])) {
    const gkey = `legion_${gid}`;
    if (gkey === who.key) continue;
    const guest = await loadProfile(gkey);
    if (guest && !guest.movedTo) {
      data = { ...guest };
      saveProfile(gkey, { ...guest, movedTo: who.key });
      saveProfile(who.key, data);
      break;
    }
  }
  if (!data && who.account && who.guestKey) {
    const guest = await loadProfile(who.guestKey);
    if (guest && !guest.movedTo) {
      data = { ...guest };
      saveProfile(who.guestKey, { ...guest, movedTo: who.key });
      saveProfile(who.key, data);
    }
  }
  return data;
}

export function saveProfile(key, data) { dirty.set(key, data); }

export async function flushProfiles() {
  if (!dirty.size) return;
  const batch = [...dirty];
  dirty.clear();
  if (col) {
    await col.bulkWrite(batch.map(([k, data]) => ({ updateOne: { filter: { _id: k }, update: { $set: { data, updatedAt: new Date() } }, upsert: true } })));
  } else {
    for (const [k, data] of batch) file[k] = { data, updatedAt: Date.now() };
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(file));
  }
}

setInterval(() => flushProfiles().catch((e) => console.error('[profiles] save failed:', e)), 5000).unref();

// What a client may save: numbers kept finite and not negative, lists capped, strings short.
// (big whole numbers such as times arrive as BigInt from the wire: Number() takes those too)
const toNum = (v) => { try { return Number(v); } catch { return NaN; } };
const num = (v, max = 1e18) => { const n = toNum(v); return Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : 0; };
const str = (v, n = 40) => String(v ?? '').slice(0, n);
const box = (b) => (b && typeof b === 'object' ? { style: str(b.style, 16), id: str(b.id, 24), name: str(b.name, 40), color: str(b.color, 16) } : undefined);
// what came out of a box: a PC, a horse or a titan, and how it looks
// (a hacker keeps its name, rarity, Index key and what it earns)
const colors = (o) => (o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).slice(0, 12).map(([k, v]) => [str(k, 16), str(v, 16)])) : undefined);
const reward = (r) => (r && typeof r === 'object' ? {
  kind: str(r.kind, 8), variant: str(r.variant, 16), color: str(r.color, 16), body: str(r.body, 16), rgb: !!r.rgb, name: str(r.name, 40), height: num(r.height, 200),
  ...(r.brand ? { brand: str(r.brand, 24) } : {}), ...(r.model ? { model: str(r.model, 40) } : {}), ...(r.rarity ? { rarity: str(r.rarity, 16) } : {}),
  ...(r.key ? { key: str(r.key, 24) } : {}), ...(r.money ? { money: num(r.money) } : {}), ...(r.mult ? { mult: num(r.mult, 1e4) } : {}),
  ...(r.big ? { big: true } : {}), ...(r.palette ? { palette: colors(r.palette) } : {}),
  // a skeleton egg's hatchling: human or animal, its stage and its species (Skeletons.js)
  ...(r.skel && (r.skel.t === 'h' || r.skel.t === 'a') ? { skel: { t: r.skel.t, z: num(r.skel.z, 99), sp: str(r.skel.sp, 16), ...(r.skel.v ? { v: Math.floor(num(r.skel.v, 1e6)) } : {}), ...(r.skel.g ? { g: Math.max(0.6, num(r.skel.g, 2.4)) } : {}) } } : {}),
} : undefined);
const quest = (q) => ({ id: str(q?.id, 16), n: num(q?.n), have: num(q?.have), claimed: !!q?.claimed, cookies: num(q?.cookies, 1e4) });
const petItem = (p) => ({
  uid: num(p?.uid, 1e9), name: str(p?.name), scale: num(p?.scale, 40), titan: !!p?.titan, money: num(p?.money), weight: num(p?.weight, 1e6),
  x: Number.isFinite(toNum(p?.x)) ? toNum(p.x) : 0, z: Number.isFinite(toNum(p?.z)) ? toNum(p.z) : 0,
  // where it stands inside the frame: the same spot in whichever frame the player gets next time
  ...(Number.isFinite(toNum(p?.lx)) && Number.isFinite(toNum(p?.lz)) ? { lx: toNum(p.lx), lz: toNum(p.lz) } : {}),
  ...(p?.box ? { box: box(p.box), reward: reward(p.reward), opened: !!p.opened, tier: str(p.tier, 16), readyAt: num(p.readyAt, 1e14) } : {}),
});
export function cleanSave(d) {
  if (!d || typeof d !== 'object') return null;
  const obj = (o, f) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).slice(0, 200).map(([k, v]) => [str(k), f(v)]));
  return {
    v: 1,
    strength: num(d.strength), cash: num(d.cash),
    passes: obj(d.passes, (v) => !!v),
    potions: obj(d.potions, (v) => num(v, 1e7)),
    dumbbell: num(d.dumbbell, 50), slotsBought: num(d.slotsBought, 200), penLevel: num(d.penLevel, 500),
    hammers: (Array.isArray(d.hammers) ? d.hammers : []).slice(0, 40).map((h) => str(h, 24)), hammer: str(d.hammer, 24),
    tutorial: num(d.tutorial, 20), tutorialV: num(d.tutorialV, 9),
    auras: (Array.isArray(d.auras) ? d.auras : []).slice(0, 40).map((a) => str(a, 24)), aura: str(d.aura, 24),
    codesUsed: (Array.isArray(d.codesUsed) ? d.codesUsed : []).slice(0, 50).map((c) => str(c, 24)),
    index: obj(d.index, (r) => ({ count: num(r?.count, 1e9), max: num(r?.max, 1e6), min: num(r?.min, 1e6), claimed: !!r?.claimed })),
    zoneClaimed: obj(d.zoneClaimed, (v) => !!v),
    found: obj(d.found, (r) => ({ count: num(r?.count, 1e9), claimed: !!r?.claimed })),
    foundZones: obj(d.foundZones, (v) => !!v),
    speedLevel: num(d.speedLevel, 10),
    limitedLeft: obj(d.limitedLeft, (v) => num(v, 1e5)),
    trails: (Array.isArray(d.trails) ? d.trails : []).slice(0, 40).map((t) => str(t, 24)), trail: str(d.trail, 24),
    freeChestAt: num(d.freeChestAt, 1e14),
    income: num(d.income),
    gifts: { start: num(d.gifts?.start, 1e14), secs: num(d.gifts?.secs, 86400), claimed: (Array.isArray(d.gifts?.claimed) ? d.gifts.claimed : []).slice(0, 12).map((i) => num(i, 11)) },
    bag: (Array.isArray(d.bag) ? d.bag : []).slice(0, 300).map(petItem),
    placed: (Array.isArray(d.placed) ? d.placed : []).slice(0, 60).map(petItem),
    // the new Shop, the Phone Index and the Christmas Event (Extras.js)
    gear: (Array.isArray(d.gear) ? d.gear : []).slice(0, 20).map((g) => str(g, 16)),
    dex: obj(d.dex, (r) => ({ count: num(r?.count, 1e9), claimed: !!r?.claimed })),
    dexZones: obj(d.dexZones, (v) => !!v),
    eggPity: obj(d.eggPity, (v) => num(v, 1e6)), spinPity: num(d.spinPity, 1e6),
    packs: obj(d.packs, (v) => !!v), freeEggAt: num(d.freeEggAt, 1e14), wheelAt: num(d.wheelAt, 1e14),
    event: {
      cookies: num(d.event?.cookies, 1e9), day: str(d.event?.day, 12), week: str(d.event?.week, 12),
      daily: (Array.isArray(d.event?.daily) ? d.event.daily : []).slice(0, 8).map(quest),
      weekly: (Array.isArray(d.event?.weekly) ? d.event.weekly : []).slice(0, 8).map(quest),
      bought: obj(d.event?.bought, (v) => num(v, 1e6)),
    },
    // the Christmas Shop: what was bought (presents) and what is switched on
    xmas: { owned: (Array.isArray(d.xmas?.owned) ? d.xmas.owned : []).slice(0, 20).map((x) => str(x, 16)), bat: str(d.xmas?.bat, 16), lights: !!d.xmas?.lights, canes: !!d.xmas?.canes },
    // lifetime counters for the achievements (eggs stolen, hatched...). The achievements themselves
    // (ach) are the server's: never taken from a client; the room adds them (see StartingPlaceRoom).
    life: Object.fromEntries(LIFE_KEYS.map((k) => [k, num(d.life?.[k])])),
    savedAt: Date.now(),
  };
}
