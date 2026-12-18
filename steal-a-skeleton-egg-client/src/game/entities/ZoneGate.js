// The red line across the opening from the Starting Place onto the track: carry a box over it and you
// are home in the Safe Zone (its protector gives up the chase).

import * as THREE from 'three';
import { WORLD } from '../../shared/gameData.js';

export function buildRedLine(scene) {
  const W = WORLD.openingHalf * 2;
  const line = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, 1.1), new THREE.MeshBasicMaterial({ color: '#ff2a5a' }));
  line.position.set(0, 0.06, WORLD.lineZ);
  scene.add(line);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(W, 4), new THREE.MeshBasicMaterial({ color: '#ff2a5a', transparent: true, opacity: 0.18, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, 0.04, WORLD.lineZ);
  scene.add(glow);
  return line;
}
