// Flat ground with raised floors on it (the arched bridge), and the player as a circle against boxes
// (walls, fences, stalls) and circles (tree trunks).

const GRAVITY = 110;
const STEP_UP = 1.6; // the highest ledge you walk straight up; anything taller is a wall

export class PhysicsWorld {
  constructor() {
    this.boxes = [];    // { minX, maxX, minZ, maxZ, top }
    this.circles = [];  // { x, z, r, active }
    this.surfaces = []; // { minX, maxX, minZ, maxZ, height: number | (x, z) => number }
  }

  addBox(minX, maxX, minZ, maxZ, top = Infinity) {
    const box = {
      minX: Math.min(minX, maxX), maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ), maxZ: Math.max(minZ, maxZ), top,
    };
    this.boxes.push(box);
    return box;
  }

  addCircle(x, z, r) {
    const circle = { x, z, r, active: true };
    this.circles.push(circle);
    return circle;
  }

  // A raised floor: height is a number, or a function of (x, z) for a curved one like the bridge.
  addSurface(minX, maxX, minZ, maxZ, height) {
    const s = {
      minX: Math.min(minX, maxX), maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ), maxZ: Math.max(minZ, maxZ), height,
    };
    this.surfaces.push(s);
    return s;
  }

  // Take away boxes / surfaces added earlier (when something is rebuilt, like an upgraded frame).
  remove(items) {
    const gone = new Set(items);
    this.boxes = this.boxes.filter((b) => !gone.has(b));
    this.surfaces = this.surfaces.filter((s) => !gone.has(s));
    this.circles = this.circles.filter((c) => !gone.has(c));
  }

  groundAt(x, z) {
    let best = 0;
    for (const s of this.surfaces) {
      if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
      const h = typeof s.height === 'function' ? s.height(x, z) : s.height;
      if (h > best) best = h;
    }
    return best;
  }

  step(body, dt) {
    const p = body.pos;
    const fromX = p.x, fromZ = p.z;
    body.vel.y -= GRAVITY * (body.gravity ?? 1) * dt; // body.gravity: a Boxity event (low gravity)
    p.x += body.vel.x * dt;
    p.y += body.vel.y * dt;
    p.z += body.vel.z * dt;

    let ground = this.groundAt(p.x, p.z);
    if (ground > p.y + STEP_UP) {
      const xOk = this.groundAt(p.x, fromZ) <= p.y + STEP_UP;
      const zOk = this.groundAt(fromX, p.z) <= p.y + STEP_UP;
      if (xOk && !zOk) p.z = fromZ;
      else if (zOk && !xOk) p.x = fromX;
      else { p.x = fromX; p.z = fromZ; }
      ground = this.groundAt(p.x, p.z);
    }
    // walking down a slope (the far side of the bridge): stay on it instead of floating off
    if (body.grounded && body.vel.y <= 0 && p.y > ground && p.y - ground < 1.2) p.y = ground;
    if (p.y <= ground) {
      p.y = ground;
      body.vel.y = 0;
      body.grounded = true;
    } else {
      body.grounded = false;
    }

    for (const b of this.boxes) {
      if (p.y >= b.top) continue;
      const nx = Math.max(b.minX, Math.min(b.maxX, p.x));
      const nz = Math.max(b.minZ, Math.min(b.maxZ, p.z));
      const dx = p.x - nx;
      const dz = p.z - nz;
      const d = Math.hypot(dx, dz);
      if (d >= body.radius) continue;
      if (d > 1e-5) {
        p.x = nx + (dx / d) * body.radius;
        p.z = nz + (dz / d) * body.radius;
      } else {
        const left = p.x - b.minX, right = b.maxX - p.x, back = p.z - b.minZ, front = b.maxZ - p.z;
        const least = Math.min(left, right, back, front);
        if (least === left) p.x = b.minX - body.radius;
        else if (least === right) p.x = b.maxX + body.radius;
        else if (least === back) p.z = b.minZ - body.radius;
        else p.z = b.maxZ + body.radius;
      }
    }

    for (const c of this.circles) {
      if (!c.active) continue;
      const dx = p.x - c.x, dz = p.z - c.z;
      const reach = c.r + body.radius;
      const d = Math.hypot(dx, dz);
      if (d >= reach || d < 1e-5) continue;
      p.x = c.x + (dx / d) * reach;
      p.z = c.z + (dz / d) * reach;
    }
  }
}
