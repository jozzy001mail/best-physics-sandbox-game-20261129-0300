// Gravity Forge — the physics engine: rigid circles and boxes, gravity,
// impulse collisions with friction and restitution, stacking that settles.
import { add, clamp, cross, dot, length, normalize, rotate, scale, sub, vec } from './vec.js';
import { WORLD } from './config.js';

let nextBodyId = 1;

export function makeCircle(x, y, radius, options = {}) {
  const density = options.density ?? 1;
  const mass = Math.PI * radius * radius * density * 0.001;
  return {
    id: nextBodyId++,
    kind: 'circle',
    x, y, vx: 0, vy: 0,
    angle: 0, angVel: 0,
    radius,
    w: radius * 2, h: radius * 2,
    mass, invMass: options.static ? 0 : 1 / mass,
    inertia: 0.5 * mass * radius * radius,
    restitution: options.restitution ?? 0.45,
    friction: options.friction ?? 0.35,
    color: options.color ?? '#ff5d5d',
    label: options.label ?? '',
    static: !!options.static,
    pinned: !!options.pinned,
    asleep: false,
    sleepTimer: 0,
  };
}

export function makeBox(x, y, w, h, options = {}) {
  const density = options.density ?? 1;
  const mass = w * h * density * 0.001;
  return {
    id: nextBodyId++,
    kind: 'box',
    x, y, vx: 0, vy: 0,
    angle: options.angle ?? 0, angVel: 0,
    radius: 0,
    w, h,
    mass, invMass: options.static ? 0 : 1 / mass,
    inertia: (mass * (w * w + h * h)) / 12,
    restitution: options.restitution ?? 0.15,
    friction: options.friction ?? 0.55,
    color: options.color ?? '#e0a458',
    label: options.label ?? '',
    static: !!options.static,
    pinned: !!options.pinned,
    asleep: false,
    sleepTimer: 0,
  };
}

function bodyCorners(body) {
  const hw = body.w / 2;
  const hh = body.h / 2;
  return [
    rotate(vec(-hw, -hh), body.angle),
    rotate(vec(hw, -hh), body.angle),
    rotate(vec(hw, hh), body.angle),
    rotate(vec(-hw, hh), body.angle),
  ].map((p) => add(p, vec(body.x, body.y)));
}

function bodyAxes(body) {
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  return [vec(c, s), vec(-s, c)];
}

function projectOnto(points, axis) {
  let min = Infinity;
  let max = -Infinity;
  for (const p of points) {
    const d = dot(p, axis);
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

function pointInsideBox(px, py, box) {
  const local = rotate(sub(vec(px, py), vec(box.x, box.y)), -box.angle);
  return Math.abs(local.x) <= box.w / 2 + 0.5 && Math.abs(local.y) <= box.h / 2 + 0.5;
}

function boxBoxCollision(a, b) {
  const cornersA = bodyCorners(a);
  const cornersB = bodyCorners(b);
  const axes = [...bodyAxes(a), ...bodyAxes(b)];
  let smallestOverlap = Infinity;
  let smallestAxis = null;
  for (const axis of axes) {
    const pa = projectOnto(cornersA, axis);
    const pb = projectOnto(cornersB, axis);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (overlap < smallestOverlap) {
      smallestOverlap = overlap;
      smallestAxis = axis;
    }
  }
  const normal = dot(sub(vec(b.x, b.y), vec(a.x, a.y)), smallestAxis) < 0
    ? scale(smallestAxis, -1)
    : smallestAxis;
  // A contact manifold: the two corners sunk deepest into the other body.
  // One corner alone would turn a whole fall into spin; two opposing corners
  // share the impulse and the box lands flat instead of exploding.
  const minProjB = Math.min(...cornersB.map((p) => dot(p, normal)));
  const maxProjA = Math.max(...cornersA.map((p) => dot(p, normal)));
  const candidates = [];
  for (const p of cornersA) {
    if (pointInsideBox(p.x, p.y, b)) candidates.push({ point: p, depth: dot(p, normal) - minProjB });
  }
  for (const p of cornersB) {
    if (pointInsideBox(p.x, p.y, a)) candidates.push({ point: p, depth: maxProjA - dot(p, normal) });
  }
  candidates.sort((p, q) => q.depth - p.depth);
  const points = candidates.slice(0, 2).map((c) => c.point);
  if (points.length === 0) points.push(vec((a.x + b.x) / 2, (a.y + b.y) / 2));
  return { normal, depth: smallestOverlap, point: points[0], points };
}

function circleBoxCollision(circle, box) {
  const local = rotate(sub(vec(circle.x, circle.y), vec(box.x, box.y)), -box.angle);
  const hw = box.w / 2;
  const hh = box.h / 2;
  const closest = vec(clamp(local.x, -hw, hw), clamp(local.y, -hh, hh));
  const delta = sub(local, closest);
  const dist = length(delta);
  if (dist >= circle.radius) return null;
  let normalLocal;
  let depth;
  if (dist > 0.001) {
    normalLocal = scale(delta, 1 / dist);
    depth = circle.radius - dist;
  } else {
    // Circle centre is inside the box: push out along the shallowest face.
    const pushLeft = local.x + hw;
    const pushRight = hw - local.x;
    const pushUp = local.y + hh;
    const pushDown = hh - local.y;
    const minPush = Math.min(pushLeft, pushRight, pushUp, pushDown);
    if (minPush === pushLeft) normalLocal = vec(-1, 0);
    else if (minPush === pushRight) normalLocal = vec(1, 0);
    else if (minPush === pushUp) normalLocal = vec(0, -1);
    else normalLocal = vec(0, 1);
    depth = circle.radius + minPush;
  }
  const normal = rotate(normalLocal, box.angle);
  const point = add(vec(box.x, box.y), rotate(closest, box.angle));
  return { normal, depth, point, points: [point] };
}

function circleCircleCollision(a, b) {
  const delta = sub(vec(b.x, b.y), vec(a.x, a.y));
  const dist = length(delta);
  const minDist = a.radius + b.radius;
  if (dist >= minDist || dist === 0) return null;
  const point = vec((a.x + b.x) / 2, (a.y + b.y) / 2);
  return { normal: scale(delta, 1 / dist), depth: minDist - dist, point, points: [point] };
}

export function findCollision(a, b) {
  if (a.kind === 'circle' && b.kind === 'circle') return circleCircleCollision(a, b);
  if (a.kind === 'circle' && b.kind === 'box') {
    const hit = circleBoxCollision(a, b);
    return hit ? { normal: scale(hit.normal, -1), depth: hit.depth, point: hit.point } : null;
  }
  if (a.kind === 'box' && b.kind === 'circle') return circleBoxCollision(b, a);
  return boxBoxCollision(a, b);
}

function velocityAt(body, point) {
  const r = sub(point, vec(body.x, body.y));
  const tangent = vec(-r.y, r.x);
  return add(vec(body.vx, body.vy), scale(tangent, body.angVel));
}

function applyImpulse(body, impulse, point) {
  if (body.invMass === 0) return;
  body.vx += impulse.x * body.invMass;
  body.vy += impulse.y * body.invMass;
  const r = sub(point, vec(body.x, body.y));
  body.angVel += (cross(r, impulse) / body.inertia) * (body.pinned ? 0 : 1);
}

function resolveCollision(a, b, hit, onImpact) {
  const invMassSum = a.invMass + b.invMass;
  if (invMassSum === 0) return;
  // Positional correction: split the overlap by inverse mass.
  const correction = scale(hit.normal, hit.depth / invMassSum);
  if (!a.static && !a.pinned) { a.x -= correction.x * a.invMass; a.y -= correction.y * a.invMass; }
  if (!b.static && !b.pinned) { b.x += correction.x * b.invMass; b.y += correction.y * b.invMass; }

  const points = hit.points ?? [hit.point];
  for (const point of points) {
    resolveContactPoint(a, b, hit.normal, point, onImpact);
  }
}

function resolveContactPoint(a, b, normal, point, onImpact) {
  const relative = sub(velocityAt(b, point), velocityAt(a, point));
  const velAlong = dot(relative, normal);
  const impactSpeed = -velAlong;
  if (impactSpeed > 90 && onImpact) onImpact(a, b, impactSpeed, point);
  if (velAlong >= 0) return;

  // Effective mass at this contact: a corner hit spins the body, so the
  // rotational term dominates for long parts like planks. Ignoring it
  // overstates the impulse several times over and the body explodes.
  const rA = sub(point, vec(a.x, a.y));
  const rB = sub(point, vec(b.x, b.y));
  const rotA = a.invMass === 0 ? 0 : (cross(rA, normal) ** 2) / a.inertia;
  const rotB = b.invMass === 0 ? 0 : (cross(rB, normal) ** 2) / b.inertia;
  const effInvMass = a.invMass + b.invMass + rotA + rotB;

  // Gentle contacts do not bounce: only a real hit gets restitution.
  const restitution = impactSpeed > 80 ? Math.min(a.restitution, b.restitution) : 0;
  const impulseMag = (-(1 + restitution) * velAlong) / effInvMass;
  const impulse = scale(normal, impulseMag);
  applyImpulse(a, scale(impulse, -1), point);
  applyImpulse(b, impulse, point);

  // Friction along the contact tangent, with the same effective mass.
  const tangent = normalize(vec(-normal.y, normal.x));
  const tangentVel = dot(relative, tangent);
  const rotAT = a.invMass === 0 ? 0 : (cross(rA, tangent) ** 2) / a.inertia;
  const rotBT = b.invMass === 0 ? 0 : (cross(rB, tangent) ** 2) / b.inertia;
  const effInvMassT = a.invMass + b.invMass + rotAT + rotBT;
  const friction = Math.sqrt(a.friction * b.friction);
  const frictionMag = clamp(-tangentVel / effInvMassT, -friction * impulseMag, friction * impulseMag);
  const frictionImpulse = scale(tangent, frictionMag);
  applyImpulse(a, scale(frictionImpulse, -1), point);
  applyImpulse(b, frictionImpulse, point);
}

export function stepPhysics(bodies, dt, gravity, onImpact) {
  for (const body of bodies) {
    if (body.static || body.pinned) {
      body.vx = 0; body.vy = 0; body.angVel = 0;
      continue;
    }
    body.vy += gravity * dt;
    body.vx *= WORLD.airDrag;
    body.vy *= WORLD.airDrag;
    body.angVel *= 0.98;
    // Safety caps: no body may spin or fly fast enough to destabilise the solver.
    const speed = Math.hypot(body.vx, body.vy);
    if (speed > 1800) {
      body.vx *= 1800 / speed;
      body.vy *= 1800 / speed;
    }
    if (body.angVel > 25) body.angVel = 25;
    if (body.angVel < -25) body.angVel = -25;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    body.angle += body.angVel * dt;
  }

  for (let iter = 0; iter < WORLD.solverIterations; iter++) {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        if (a.invMass === 0 && b.invMass === 0) continue;
        const hit = findCollision(a, b);
        if (hit) resolveCollision(a, b, hit, iter === 0 ? onImpact : null);
      }
    }
  }

  // World bounds: ceiling and side walls. The floor is a static body, so a
  // pit in the ground is a real hole a part can fall into.
  const floorY = WORLD.height - WORLD.groundHeight;
  for (const body of bodies) {
    if (body.static || body.pinned) continue;
    const extent = body.kind === 'circle' ? body.radius : Math.max(body.w, body.h) / 2;
    if (body.y - extent < 0 && body.vy < 0) {
      body.y = extent;
      body.vy = -body.vy * body.restitution;
    }
    if (body.x - extent < 0 && body.vx < 0) {
      body.x = extent;
      body.vx = -body.vx * body.restitution;
    }
    if (body.x + extent > WORLD.width && body.vx > 0) {
      body.x = WORLD.width - extent;
      body.vx = -body.vx * body.restitution;
    }
  }
}

export function explode(bodies, x, y, radius, power, onImpact) {
  let hitCount = 0;
  for (const body of bodies) {
    if (body.static || body.pinned) continue;
    const delta = sub(vec(body.x, body.y), vec(x, y));
    const dist = length(delta);
    if (dist > radius + (body.kind === 'circle' ? body.radius : 30)) continue;
    const dir = dist > 1 ? scale(delta, 1 / dist) : vec(0, -1);
    const falloff = 1 - dist / (radius + 60);
    const strength = power * Math.max(0.25, falloff);
    body.vx += dir.x * strength;
    body.vy += dir.y * strength - strength * 0.35;
    body.angVel += (Math.random() - 0.5) * 14;
    body.asleep = false;
    hitCount++;
    if (onImpact) onImpact(body, null, strength, vec(x, y));
  }
  return hitCount;
}

export function pointHitsBody(body, x, y) {
  if (body.kind === 'circle') {
    return Math.hypot(x - body.x, y - body.y) <= body.radius;
  }
  const local = rotate(sub(vec(x, y), vec(body.x, body.y)), -body.angle);
  return Math.abs(local.x) <= body.w / 2 && Math.abs(local.y) <= body.h / 2;
}

export function topBodyAt(bodies, x, y) {
  for (let i = bodies.length - 1; i >= 0; i--) {
    if (!bodies[i].static && pointHitsBody(bodies[i], x, y)) return bodies[i];
  }
  return null;
}
