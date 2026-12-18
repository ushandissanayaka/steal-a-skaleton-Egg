// The local player: a Bloxity avatar with a hammer in hand, walking with WASD / the joystick relative
// to the camera, jumping with Space. Slower while wading through the canal.

import * as THREE from 'three';
import { BloxityAvatar } from './BloxityAvatar.js';
import { createNameTag } from './NameTag.js';

const JUMP_VELOCITY = 38;
const TAG_HEIGHT = 5.9;

function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export class LocalPlayer {
  constructor({ name, x, z, equipped, proportions, skinUrl, outfitKey }) {
    this.avatar = new BloxityAvatar({ equipped, proportions, skinUrl, outfitKey });
    this.root = new THREE.Group();
    this.root.add(this.avatar.root);
    this.setName(name);
    this.body = { pos: new THREE.Vector3(x, 0, z), vel: new THREE.Vector3(), radius: 1.3, grounded: true };
    this.ry = Math.PI; // facing north, towards the track
    this.walkSpeed = 30;
    this.slow = false;
    this.rideHeight = 0;  // riding a pet: how high its back is
    this.rideSpeed = 34;
    this.treadmill = null; // the way the treadmill faces while you run on it
    this.deadT = 0;       // caught by a guardian: lying on the ground until it runs out
    this.root.position.copy(this.body.pos);
  }

  setName(name) {
    if (this.tag && this.name === name) return;
    if (this.tag) this.root.remove(this.tag);
    this.name = name;
    this.tag = createNameTag(name);
    this.tag.position.y = TAG_HEIGHT;
    this.root.add(this.tag);
  }

  update(dt, input, cameraYaw, physics, world) {
    if (this.deadT > 0) {
      // knocked flat on your back, then up again where you fell
      this.deadT = Math.max(0, this.deadT - dt);
      const fall = this.deadT > 0.4 ? Math.min(1, (2.4 - this.deadT) / 0.3) : this.deadT / 0.4;
      this.avatar.root.rotation.x = -fall * Math.PI / 2;
      this.avatar.root.position.y = fall * 0.6;
      this.body.vel.set(0, 0, 0);
      physics.step(this.body, dt);
      this.root.position.copy(this.body.pos);
      this.avatar.anim = 'idle';
      this.avatar.update(dt);
      return;
    }
    this.avatar.root.rotation.x = 0;
    this.avatar.root.position.y = 0;
    const move = this.frozen || this.iced || this.trapped ? { x: 0, y: 0 } : input.moveVector(); // frozen: the day is changing (DayNight); iced: hit by a Freeze Gun
    if (this.frozen || this.iced || this.trapped) input.consumeJump();
    const fx = -Math.sin(cameraYaw), fz = -Math.cos(cameraYaw);
    const rx = Math.cos(cameraYaw), rz = -Math.sin(cameraYaw);
    let wx = fx * move.y + rx * move.x;
    let wz = fz * move.y + rz * move.x;
    const len = Math.hypot(wx, wz);
    if (len > 1) { wx /= len; wz /= len; }

    const wading = this.body.grounded && this.body.pos.y < 0.5 && world?.inWater(this.body.pos.x, this.body.pos.z);
    const speed = (this.rideHeight ? this.rideSpeed : this.walkSpeed) * (this.slow ? 0.5 : 1) * (wading && !this.rideHeight ? 0.55 : 1) * (this.speedBoost || 1) * (this.runScale || 1) * (this.moveScale || 1); // runScale: your Speed stat (BoxHunt); moveScale: a Boxity event
    const k = 1 - Math.exp(-dt * (this.body.grounded ? 18 : 6));
    this.body.vel.x += (wx * speed - this.body.vel.x) * k;
    this.body.vel.z += (wz * speed - this.body.vel.z) * k;

    if (input.consumeJump() && this.body.grounded) {
      this.body.vel.y = JUMP_VELOCITY * (this.jumpScale || 1); // jumpScale: a Boxity event
      this.body.grounded = false;
    }

    // fast runners move in small steps, so they never pass through a thin wall in one frame
    const steps = Math.min(6, Math.max(1, Math.ceil(Math.hypot(this.body.vel.x, this.body.vel.z) * dt / 1.2)));
    for (let i = 0; i < steps; i++) physics.step(this.body, dt / steps);
    if (len > 0.05) this.ry = lerpAngle(this.ry, Math.atan2(wx, wz), 1 - Math.exp(-dt * 14));

    let moving = Math.hypot(this.body.vel.x, this.body.vel.z);
    let anim = 'idle';
    if (!this.body.grounded) anim = this.body.vel.y > 0 ? 'jump' : 'fall';
    else if (moving > 0.8 && len > 0) anim = 'walk';
    // on a treadmill (this.treadmill is the way it faces): with no input, run in place facing the console
    if (this.treadmill != null && this.body.grounded && len <= 0.05 && !this.rideHeight) {
      anim = 'run';
      moving = 16;
      this.ry = lerpAngle(this.ry, this.treadmill, 1 - Math.exp(-dt * 10));
    }

    this.root.position.copy(this.body.pos);
    if (wading && !this.rideHeight) this.root.position.y -= 0.35; // up to the ankles in the water
    if (this.rideHeight) { this.root.position.y += this.rideHeight - 1.2; anim = 'ride'; } // sitting on the pet's back
    this.root.rotation.y = this.ry;
    this.avatar.toolOut = this.treadmill == null; // the hammer goes on the back while running on the treadmill
    this.avatar.anim = anim;
    this.avatar.speed = moving;
    this.avatar.update(dt);
    if (this.treadmill != null && this.avatar.tool) this.avatar.tool.visible = false;
  }

  dispose() {
    this.root.parent?.remove(this.root);
    this.avatar.dispose();
  }
}
