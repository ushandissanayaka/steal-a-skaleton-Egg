// Builds the world: the wide walled Starting Place in the reference video's look (studded lavender
// walls with pillars, a spiked railing and Christmas lights; the 7 frames, five along the back wall and
// one by each side wall, each with a steel tower; the striped stalls, the gift and the machines either
// side of the opening in its north wall; the tall blue leaderboards against that wall; billboards on
// posts), and the long track running north through the eleven stages, each with its protector keeping
// its boxes on a raised platform. The track ends in the wall after Stage 11.

import * as THREE from 'three';
import { WORLD, PLAZA, ZONES } from '../../shared/gameData.js';
import { buildWalls } from '../entities/Walls.js';
import { pillarsAlong } from '../entities/PlazaWalls.js';
import { buildGround } from '../entities/Zones.js';
import { buildLootBox, BOX_H, FarmerZombie, SwampZombie, MummyZombie, BonesZombie, IceZombie, LavaZombie, PirateSkeleton, TRexSkeleton, VoidGuardian, HellGuardian, AngelGuardian, CandyGuardian } from '../entities/BlockStage.js';
import { Pens } from '../entities/PlayerBase.js';
import { Leaderboard } from '../entities/Leaderboard.js';
import { buildMarketStall, buildBigGift, buildWallBoard, buildFuseBox, buildLuckyWheel } from '../entities/PlazaSet.js';
import { buildRedLine } from '../entities/ZoneGate.js';
import { buildTrackGate } from '../entities/TrackGate.js';
import { buildBonusStage } from '../entities/BonusStages.js';
import { BoxSpawner } from '../entities/BoxSpawner.js';
import { shineRing, updateShineRings } from '../util/geometry.js';
import { canvasTexture } from '../util/canvasText.js';

// Where everyone appears: a flat grey spawn plate on the ground with a white ring and star on it.
function spawnPad(scene, { x, z }) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#7d828c';
  g.beginPath(); g.roundRect(8, 8, 496, 496, 60); g.fill();
  g.lineWidth = 14; g.strokeStyle = '#a6abb4'; g.stroke();
  g.lineWidth = 26; g.strokeStyle = '#ffffff';
  g.beginPath(); g.arc(256, 256, 170, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#ffffff';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 50 : 118;
    g.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r);
  }
  g.closePath(); g.fill();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshLambertMaterial({ map: canvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.1, z);
  m.renderOrder = 1;
  m.receiveShadow = true;
  scene.add(m);
  // a white column of light rising from the plate
  const light = shineRing(7.5, '#f4f6fa', '#ffffff', { beamHeight: 40, beamOpacity: 1.7, additive: false });
  light.position.set(x, 0, z);
  light.traverse((o) => { o.userData.noCull = true; });
  scene.add(light);
}

export class StartingPlace {
  constructor(scene, physics) {
    this.scene = scene;
    this.updaters = [];
    const add = (fn) => this.updaters.push(fn);

    buildGround(scene);
    const walls = buildWalls(scene, physics); // the studded walls round the Starting Place, the rock walls along the track
    add((dt) => { if (!this.quality?.isCalm) walls.update(dt); }); // the grass and the lights keep still while the game must stay light
    this.pens = new Pens(scene, physics);
    add((dt, t, player) => this.pens.update(dt, t, player, !!this.quality?.isCalm));
    // the spawn plate on the ground
    spawnPad(scene, PLAZA.spawn);

    // ---- across the opening: the red line, and "Safe Zone" painted behind it
    buildRedLine(scene);

    // ---- the props either side of the opening, each turned to face the spawn
    const S = 3; // the props stand three times their built size: big, to suit the wide Starting Place
    const SHOP_S = 4.2; // the shop stalls are bigger still (keep in step with the shop triggers in BoxHunt.updateShops)
    const prop = (object, at, { box = null, faceSpawn = true, ry = null, scale = S } = {}) => {
      object.position.set(at.x, 0, at.z);
      object.scale.setScalar(scale);
      // turned towards the spawn, but only a little, so the row still faces the plaza
      if (ry != null) object.rotation.y = ry;
      else if (faceSpawn) object.rotation.y = Math.max(-0.45, Math.min(0.45, Math.atan2(PLAZA.spawn.x - at.x, PLAZA.spawn.z - at.z)));
      scene.add(object);
      // each prop keeps its own clock (its swaps and bobbing run on it)
      // (it keeps still while the player is far up the track and cannot see it, saving the work)
      if (object.userData.update) { let clock = 0; add((dt, t, player) => { clock += dt; if (player && player.z < WORLD.lineZ - 400) return; object.userData.update(dt, clock); }); }
      if (box) physics.addBox(at.x - box[0] * scale, at.x + box[0] * scale, at.z - box[1] * scale, at.z + box[1] * scale, box[2] && box[2] * scale);
      return object;
    };
    // right of the opening: the Shop stall (green, white and red, like the video's Christmas stall),
    // the free gift and the Trails stall (a little yellow-striped table)
    prop(buildMarketStall({ title: 'CHRISTMAS', stripes: ['#2fbf3a', '#ffffff', '#e8202e', '#ffffff'], ring: '#ffffff', titleFill: '#ff2a3a', titleStroke: '#ffffff', goods: 'shop', shirt: '#2fbf3a', hat: '#e8202e', hatBand: '#ffffff' }), PLAZA.hammerShop, { box: [5.6, 3.6], scale: SHOP_S });
    prop(buildBigGift(), PLAZA.freeGift, { box: [2.2, 2.2, 4], faceSpawn: false });
    prop(buildMarketStall({ title: 'TRAILS SHOP', stripes: ['#ffd21f', '#ffffff'], ring: '#ffe12a', titleFill: '#ffd21f', titleStroke: '#3a2a00', goods: 'trails', small: true }), PLAZA.auraShop, { box: [4.1, 2.6], scale: SHOP_S });
    // left of the opening: the Sell stall (red and white), the fuse machine and the
    // capsule with the lucky wheel in it
    prop(buildMarketStall({ title: 'SELL', stripes: ['#e8202e', '#ffffff'], ring: '#ff2a2a', titleFill: '#ff2a3a', titleStroke: '#ffffff', goods: 'sell', shirt: '#c8202e', hat: '#1a1a24' }), PLAZA.sellStall, { box: [5.6, 3.6], scale: SHOP_S });
    prop(buildFuseBox(), PLAZA.fuse, { box: [4, 3] });
    prop(buildLuckyWheel(), PLAZA.wheel, { box: [2.9, 2.9] });

    // ---- big picture boards hung on the walls, each in the gap between two pillars, high over the
    // heads of the players: two on the north wall either side of the opening, one on each side wall
    const W = WORLD.startHalfX, O = WORLD.openingHalf;
    const gapMid = (from, to, near) => {
      const us = pillarsAlong(from, to);
      let best = null;
      for (let i = 0; i < us.length - 1; i++) {
        const m = (us[i] + us[i + 1]) / 2;
        if (best == null || Math.abs(m - near) < Math.abs(best - near)) best = m;
      }
      return best;
    };
    const BOARD_SCALE = 2.4, BOARD_Y = 16;
    for (const [art, x, z, ry] of [
      ['xmas', gapMid(-W, -O, PLAZA.bike.x), WORLD.lineZ, 0],
      ['secret', gapMid(O, W, -PLAZA.bike.x), WORLD.lineZ, 0],
      ['friends', -W, gapMid(WORLD.lineZ, WORLD.southZ, 200), Math.PI / 2],
      ['xmas', W, gapMid(WORLD.lineZ, WORLD.southZ, 200), -Math.PI / 2],
    ]) {
      const board = prop(buildWallBoard(art), { x, z }, { ry });
      board.scale.setScalar(art === 'xmas' ? 2.32 : BOARD_SCALE); // the Christmas banners fill the gap between the pillars
      board.position.y = BOARD_Y;
    }

    // ---- the leaderboards against the north wall: tall blue boards on glowing pedestals
    this.leaderboards = PLAZA.leaderboards.map((lb) => {
      const board = new Leaderboard(scene, {
        x: lb.x, z: WORLD.lineZ + 9, title: lb.id === 'most_money' ? 'MOST MONEY' : lb.id === 'most_strength' ? 'MOST SPEED' : 'MOST PLAYTIME', color: lb.color,
        unit: lb.id === 'most_money' ? '/s' : lb.id === 'most_playtime' ? 'm' : '', facing: 0, style: 'wall',
      });
      const LB_SCALE = 2.1; // big: they stand nearly as tall as the wall and read from far away
      board.root.scale.setScalar(LB_SCALE);
      const f = board.footprint();
      const grow = (a, b) => [(a + b) / 2 - ((b - a) / 2) * LB_SCALE, (a + b) / 2 + ((b - a) / 2) * LB_SCALE];
      const [minX, maxX] = grow(f.minX, f.maxX);
      const [minZ, maxZ] = grow(f.minZ, f.maxZ);
      physics.addBox(minX, maxX, minZ, maxZ);
      return board;
    });
    add((dt) => this.leaderboards.forEach((b) => b.update(dt)));

    // ---- the opening onto the track: no archway over it (the day/night wall comes down here)
    // the big steel gate where the track starts, both its leaves swung open against the track walls
    buildTrackGate(scene, physics);
    // "SAFE ZONE" painted big on the ground just inside the opening: white slanted letters with a thick
    // black outline, read standing in the Starting Place looking out to the track
    {
      const cv = document.createElement('canvas');
      cv.width = 2048; cv.height = 360;
      const g = cv.getContext('2d');
      g.font = 'italic 900 270px Fredoka, "Arial Black", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = 46; g.strokeStyle = '#0d0d12';
      g.strokeText('SAFE ZONE', 1024, 190);
      g.fillStyle = '#f2f2f2';
      g.fillText('SAFE ZONE', 1024, 190);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      const W = 120, H = W * cv.height / cv.width;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0.12, WORLD.lineZ + 22);
      m.renderOrder = 1;
      m.receiveShadow = true;
      scene.add(m);
    }
    // The stages' egg places, each with its protector and its eggs (players lift the eggs: see BoxHunt).
    // All twelve stages are the videos' (BonusStages.js), each guarded by a skeleton: Jungle Bonus (a
    // farmer), Swamp Bonus (a swamp zombie), Desert Tomb (a mummy), Jungle Bones (an explorer), Frost
    // Crypt (ice), Lava Bones (lava), Sunken Bones (a pirate), Fossil Pit (a T-rex), Void Bones (a
    // witch's hat), Grave Bones (a skull on fire), Heaven Bones (an angel), Candy Bones (candy).
    const bonus = (i) => (group) => buildBonusStage(group, physics, i);
    this.blockStages = [
      [ZONES[0], FarmerZombie, 'bone', bonus(0)], [ZONES[1], SwampZombie, 'bone', bonus(1)],
      [ZONES[2], MummyZombie, 'melon', bonus(2)], [ZONES[3], BonesZombie, 'lagoon', bonus(3)], [ZONES[4], IceZombie, 'gem', bonus(4)],
      [ZONES[5], LavaZombie, 'magma', bonus(5)], [ZONES[6], PirateSkeleton, 'aqua', bonus(6)], [ZONES[7], TRexSkeleton, 'planet', bonus(7)],
      [ZONES[8], VoidGuardian, 'rainbow', bonus(8)], [ZONES[9], HellGuardian, 'flame', bonus(9)], [ZONES[10], AngelGuardian, 'gem', bonus(10)], [ZONES[11], CandyGuardian, 'rainbow', bonus(11)],
    ].map(([zone, Keeper, style, build]) => {
      const group = new THREE.Group();
      group.userData.noCull = true; // it has its own distance check (below), and its protector moves about
      scene.add(group);
      const stage = build(group, zone);
      const spawner = new BoxSpawner(group, zone, { spots: stage.spots, y: stage.y, height: BOX_H, style, mesh: (kind) => buildLootBox(style, kind) });
      const keeper = new Keeper(group, zone, stage);
      let saved = 0, tick = zone.id;
      add((dt, t, player) => {
        // drawn only while the player is near (or its protector is out chasing)
        const pz = player ? player.z : 0, q = this.quality?.settings, NEAR = q?.stageNear ?? 1100;
        group.visible = (pz < zone.maxZ + NEAR && pz > zone.minZ - NEAR) || !!keeper.hunted;
        if (!group.visible) return;
        // a stage the player is not on animates less often on the lower tiers (its time is saved up,
        // so it never runs slow); the one they are on, or one whose protector is chasing, every frame
        const inside = pz < zone.maxZ + 150 && pz > zone.minZ - 150;
        saved += dt;
        if (!inside && !keeper.hunted && ++tick % (q?.farAnimEvery || 1)) return;
        dt = saved; saved = 0;
        stage.update(dt, t); spawner.update(dt, t); if (!keeper.hunted) keeper.update(dt, t, null);
      });
      return { stage, spawner, keeper, group, style };
    });
    // One real spotlight for the egg places (lighting every stage at once would cost too much): it
    // shines from the floodlight of the stage the player is on, onto its eggs and its protector.
    const eggSpot = new THREE.SpotLight('#ffd76a', 0, 0, 0.3, 0.5, 0);
    eggSpot.castShadow = false;
    scene.add(eggSpot, eggSpot.target);
    add((dt, t, player) => {
      const pz = player ? player.z : 0;
      const on = this.blockStages.find((b) => b.stage.flood && pz < b.spawner.zone.maxZ + 40 && pz > b.spawner.zone.minZ - 40);
      if (!on) { eggSpot.intensity = 0; return; }
      const { lamp, target, radius } = on.stage.flood;
      if (eggSpot.userData.at !== on) {
        eggSpot.userData.at = on;
        eggSpot.position.copy(lamp);
        eggSpot.target.position.copy(target);
        eggSpot.angle = Math.atan2(radius + 6, lamp.distanceTo(target));
      }
      eggSpot.intensity = 2.6;
    });
  }

  // Every egg place's eggs, and the protector of the place an egg was taken from (sp: its spawner; a
  // stage can have more than one place), or else the stage's first.
  spawners() { return this.blockStages.map((s) => s.spawner); }
  guardianFor(zoneId, sp = null) {
    return (sp && this.blockStages.find((s) => s.spawner === sp)?.keeper) || this.blockStages.find((s) => s.spawner.zone?.id === zoneId)?.keeper || null;
  }

  inWater(x, z) {
    return this.blockStages.some((s) => s.stage.inWater(x, z));
  }

  update(dt, time, player = null) {
    updateShineRings(time, dt);
    for (const fn of this.updaters) fn(dt, time, player);
  }
}
