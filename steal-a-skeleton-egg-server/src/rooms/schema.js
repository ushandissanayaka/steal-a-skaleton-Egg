// What every client in a room sees of every player: where they are, how they look, which frame is
// theirs and the boxes and PCs in their frame. (Each player's protector chase is not shared: everyone
// sees only their own protector.)

import { Schema, MapSchema, defineTypes } from '@colyseus/schema';

export class PlayerState extends Schema {
  constructor() {
    super();
    this.name = ''; this.pfp = ''; this.plot = -1;
    this.x = 0; this.y = 0; this.z = 0; this.ry = 0; this.anim = 'idle';
    this.look = '';   // JSON of the Boxity equipped ids (never URLs)
    this.pets = '';   // JSON [{ b: [style, id, colour] | r: [kind, variant, colour, body, rgb, height], x, z }] in their frame
    this.penLevel = 1; // their frame's level (how high it stands, its colours)
    this.bell = 0;     // their treadmill's level
    this.gear = 'starter|'; // "hammer|aura": the hammer in their hand and the aura they wear
    this.carry = '';   // the egg over their head: JSON [style, id, colour] ('' = none)
    this.traps = '';   // the traps they put down: JSON [[x, y, z, id, sprung]]
    this.trapped = 0;  // 1 while caught in someone's trap
    this.uid = '';     // their Boxity account id ('' for a guest): Boxity chat names a sender by it
  }
}
defineTypes(PlayerState, {
  name: 'string', pfp: 'string', plot: 'number',
  x: 'number', y: 'number', z: 'number', ry: 'number', anim: 'string',
  look: 'string', pets: 'string', penLevel: 'number', bell: 'number', gear: 'string',
  uid: 'string', carry: 'string', traps: 'string', trapped: 'number',
});

export class RoomState extends Schema {
  constructor() { super(); this.players = new MapSchema(); }
}
defineTypes(RoomState, { players: { map: PlayerState } });
