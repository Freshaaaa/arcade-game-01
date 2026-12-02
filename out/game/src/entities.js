// VOID HARVEST — entities: the things that fly around.
// Plain data + small update functions; world.js owns the lists and the rules.

import { VIEW, SHIP, BULLET, ASTEROID, ORE, DRONE } from './config.js';
import { rand, randRange, pick } from './random.js';

export function makeShip() {
  return {
    x: VIEW.w / 2,
    y: VIEW.h / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose points up
    fireTimer: 0,
    invuln: 0,
    alive: true,
  };
}

export function makeBullet(x, y, angle) {
  return {
    x, y,
    vx: Math.cos(angle) * BULLET.speed,
    vy: Math.sin(angle) * BULLET.speed,
    life: BULLET.life,
  };
}

// An asteroid is a tumbling rock with a fixed jagged outline (seeded once
// so it keeps its shape while it spins).
export function makeAsteroid(tier, wave, x, y) {
  const t = ASTEROID.tiers[tier];
  const speed = Math.min(
    ASTEROID.baseSpeed + wave * ASTEROID.speedPerWave,
    ASTEROID.maxSpeed,
  ) * randRange(0.7, 1.3);
  const dir = randRange(0, Math.PI * 2);
  const verts = [];
  const n = 9 + tier * 2;
  for (let i = 0; i < n; i++) {
    verts.push(randRange(0.72, 1.12));
  }
  return {
    tier,
    r: t.r,
    hp: t.hp,
    maxHp: t.hp,
    score: t.score,
    oreDrops: t.ore,
    x: x ?? randRange(40, VIEW.w - 40),
    y: y ?? -60,
    vx: Math.cos(dir) * speed,
    vy: Math.abs(Math.sin(dir)) * speed * 0.6 + speed * 0.4,
    rot: randRange(0, Math.PI * 2),
    rotSpeed: randRange(-1.2, 1.2),
    verts,
  };
}

export function makeOre(x, y) {
  const a = randRange(0, Math.PI * 2);
  const s = randRange(20, 70);
  return {
    x, y,
    vx: Math.cos(a) * s,
    vy: Math.sin(a) * s,
    life: ORE.life,
    bob: randRange(0, Math.PI * 2),
  };
}

export function makeDrone(wave) {
  // Drones slide in from a random edge, then hunt the ship.
  const edge = pick(['top', 'left', 'right']);
  let x, y;
  if (edge === 'top') { x = randRange(60, VIEW.w - 60); y = -30; }
  else if (edge === 'left') { x = -30; y = randRange(80, VIEW.h - 120); }
  else { x = VIEW.w + 30; y = randRange(80, VIEW.h - 120); }
  return {
    x, y,
    vx: 0, vy: 0,
    hp: DRONE.hp,
    fireTimer: randRange(1.0, DRONE.fireCooldown),
    rot: 0,
  };
}

export function makeOrb(x, y, tx, ty) {
  const dx = tx - x;
  const dy = ty - y;
  const d = Math.hypot(dx, dy) || 1;
  return {
    x, y,
    vx: (dx / d) * DRONE.orbSpeed,
    vy: (dy / d) * DRONE.orbSpeed,
    life: 6,
  };
}

export function wrap(v, max) {
  // Screen wrap for asteroids and ore: they drift off one edge and return.
  if (v < -70) return max + 60;
  if (v > max + 70) return -60;
  return v;
}
