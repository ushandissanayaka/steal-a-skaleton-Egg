// 3D icons for the Shop and the Index: the game's own models (PCs, boxes) rendered once into small
// pictures by a little renderer of their own, and kept. They are made one per frame, so opening a
// window full of them never stalls the game.

import * as THREE from 'three';
import { useEffect, useState } from 'react';

const SIZE = 256;
const cache = new Map();   // key -> data URL
const queue = [];
let renderer = null, scene = null, camera = null, busy = false;

function setup() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#5a6078', 2.4));
  const sun = new THREE.DirectionalLight('#ffffff', 2.4);
  sun.position.set(4, 7, 8);
  scene.add(sun);
  camera = new THREE.PerspectiveCamera(28, 1, 0.1, 2000);
}

const _box = new THREE.Box3(), _size = new THREE.Vector3(), _mid = new THREE.Vector3();

function render(make, { yaw = -0.6, pitch = 0.22, fill = 0.92 } = {}) {
  if (!renderer) setup();
  const holder = new THREE.Group();
  const obj = make();
  obj.userData.update?.(0.4);
  obj.traverse((o) => { if (o.userData.highlight) o.visible = false; }); // no ground rings or halos in a picture
  holder.add(obj);
  holder.rotation.y = yaw;
  scene.add(holder);
  holder.updateMatrixWorld(true);
  _box.setFromObject(holder);
  _box.getSize(_size);
  _box.getCenter(_mid);
  const r = _size.length() / 2;
  const dist = (r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * fill;
  camera.position.set(_mid.x, _mid.y + Math.sin(pitch) * dist, _mid.z + Math.cos(pitch) * dist);
  camera.lookAt(_mid);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  scene.remove(holder);
  return url;
}

// a few icons each frame, as many as fit in a few milliseconds (at least one)
function pump() {
  if (busy || !queue.length) return;
  busy = true;
  setTimeout(() => {
    const t0 = performance.now();
    do {
      const job = queue.shift();
      let url = cache.get(job.key);
      if (!url) {
        try { url = render(job.make, job.opts); } catch (err) { console.warn('[icon3d]', job.key, err); url = ''; }
        cache.set(job.key, url);
      }
      job.done.forEach((fn) => fn(url));
    } while (queue.length && performance.now() - t0 < 6);
    busy = false;
    pump();
  }, 16);
}

export function iconFor(key, make, opts) {
  if (cache.has(key)) return Promise.resolve(cache.get(key));
  const waiting = queue.find((j) => j.key === key);
  return new Promise((resolve) => {
    if (waiting) waiting.done.push(resolve);
    else { queue.push({ key, make, opts, done: [resolve] }); pump(); }
  });
}

// The picture for key (made by make() the first time), or null until it is ready.
export function useIcon(key, make, opts) {
  const [url, setUrl] = useState(() => cache.get(key) || null);
  useEffect(() => {
    if (cache.has(key)) { setUrl(cache.get(key)); return undefined; }
    let live = true;
    iconFor(key, make, opts).then((u) => { if (live) setUrl(u); });
    return () => { live = false; };
  }, [key]);
  return url;
}
