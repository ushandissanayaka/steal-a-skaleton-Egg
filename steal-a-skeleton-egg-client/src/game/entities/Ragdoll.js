// A player knocked to pieces by a protector. Every visible part of the avatar (head, body, arms, legs
// and what is worn on them) is copied as it is posed right now into a loose piece in the world. The
// pieces fly off apart, away from whoever struck, spinning and tumbling, bounce and slide along the
// ground and then lie still where they land, keeping their full size, until dispose().

import * as THREE from 'three';

const GRAVITY = 70;
const _v = new THREE.Vector3();

function visibleInTree(o) {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

// One part of the avatar, as it is posed now, in world space, centred on its own middle.
function bakePart(o) {
  const src = o.geometry.attributes.position;
  const pos = new Float32Array(src.count * 3);
  for (let i = 0; i < src.count; i++) {
    o.getVertexPosition(i, _v); // skinned parts come out posed
    if (!(o.isSkinnedMesh && o.bindMode === THREE.DetachedBindMode)) _v.applyMatrix4(o.matrixWorld); // detached skins are already in world space
    pos[i * 3] = _v.x; pos[i * 3 + 1] = _v.y; pos[i * 3 + 2] = _v.z;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (o.geometry.attributes.uv) g.setAttribute('uv', o.geometry.attributes.uv.clone());
  if (o.geometry.index) g.setIndex(o.geometry.index.clone());
  for (const grp of o.geometry.groups) g.addGroup(grp.start, grp.count, grp.materialIndex);
  g.computeBoundingBox();
  const c = g.boundingBox.getCenter(new THREE.Vector3());
  g.translate(-c.x, -c.y, -c.z);
  g.computeVertexNormals();
  g.computeBoundingBox();
  const m = new THREE.Mesh(g, o.material);
  m.userData.name = (o.isSkinnedMesh ? "S:" : "") + o.name;
  m.position.copy(c);
  m.castShadow = true;
  return m;
}

// root: the avatar's root; groundAt(x, z): the floor height there; from: where the blow came from
// (a point, or null). Returns { update(dt), dispose() }.
export function bakeRagdoll(root, scene, groundAt, from = null) {
  root.updateWorldMatrix(true, true); // its parents too: the player may have just moved
  const pieces = [];
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position || !visibleInTree(o)) return;
    // paired accessories (gloves, shoes) are placed by hand each frame; they stay with the avatar
    for (let q = o; q && q !== root; q = q.parent) if (!q.matrixAutoUpdate) return;
    if (o.geometry.attributes.position.count > 20000) return;
    pieces.push(bakePart(o));
  });
  const centre = new THREE.Vector3();
  root.getWorldPosition(centre);
  // anything that did not come out where the avatar stands (a part drawn with its own world matrix) is
  // left out
  for (let i = pieces.length - 1; i >= 0; i--) {
    if (pieces[i].position.distanceTo(centre) > 12) { pieces[i].geometry.dispose(); pieces.splice(i, 1); }
  }
  // the blow knocks them away from the attacker (or every way, if nobody)
  const away = from ? new THREE.Vector3(centre.x - from.x, 0, centre.z - from.z) : new THREE.Vector3();
  if (away.lengthSq() < 0.01) away.set(Math.random() - 0.5, 0, Math.random() - 0.5);
  away.normalize();
  const parts = pieces.map((m) => {
    scene.add(m);
    const box = m.geometry.boundingBox;
    const half = Math.max(0.3, (box.max.y - box.min.y) / 2, (box.max.x - box.min.x) / 2 * 0.6);
    const out = new THREE.Vector3(m.position.x - centre.x, 0, m.position.z - centre.z);
    const spread = (Math.random() - 0.5) * 1.6;
    const dir = away.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, spread).addScaledVector(out, 0.3).normalize();
    const speed = 16 + Math.random() * 16;
    return {
      m, half,
      v: new THREE.Vector3(dir.x * speed, 18 + Math.random() * 16, dir.z * speed),
      w: new THREE.Vector3((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 18),
      still: false,
    };
  });

  return {
    parts,
    update(dt) {
      dt = Math.min(dt, 0.05);
      for (const p of parts) {
        if (p.still) continue;
        p.v.y -= GRAVITY * dt;
        p.m.position.addScaledVector(p.v, dt);
        p.m.rotation.x += p.w.x * dt;
        p.m.rotation.y += p.w.y * dt;
        p.m.rotation.z += p.w.z * dt;
        const floor = groundAt(p.m.position.x, p.m.position.z) + p.half * 0.55;
        if (p.m.position.y < floor) {
          p.m.position.y = floor;
          if (Math.abs(p.v.y) < 6) {
            // sliding to a stop on the ground, then lying there
            p.v.y = 0;
            p.v.x *= 1 - Math.min(1, dt * 6);
            p.v.z *= 1 - Math.min(1, dt * 6);
            p.w.multiplyScalar(1 - Math.min(1, dt * 7));
            if (Math.hypot(p.v.x, p.v.z) < 0.4) p.still = true;
          } else {
            p.v.y *= -0.35; // a bounce
            p.v.x *= 0.7; p.v.z *= 0.7;
            p.w.multiplyScalar(0.6);
          }
        }
      }
    },
    dispose() {
      for (const p of parts) { scene.remove(p.m); p.m.geometry.dispose(); }
    },
  };
}
