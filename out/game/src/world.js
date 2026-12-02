// VOID HARVEST — world: the game state, the waves, the rules.
// One object holds everything; main.js ticks it, render.js draws it.

import { VIEW, SHIP, BULLET, ASTEROID, ORE, DRONE, WAVES, COMBO, SCORE } from './config.js';
import { makeShip, makeBullet, makeAsteroid, makeOre, makeDrone, makeOrb, wrap } from './entities.js';
import { rand, randRange, setSeed } from './random.js';
import { axis, firing } from './input.js';
import { sfxLaser, sfxOre, sfxBreak, sfxHit, sfxWave, sfxGameOver } from './audio.js';

export function newWorld(seedValue) {
  setSeed(seedValue ?? ((Math.random() * 1e9) | 0));
  return {
    state: 'title', // title | playing | waveclear | gameover
    time: 0,
    score: 0,
    oreCollected: 0,
    asteroidsDestroyed: 0,
    dronesDestroyed: 0,
    lives: SHIP.startLives,
    wave: 0,
    combo: 0,
    comboTimer: 0,
    waveTimer: 0,
    spawnQueue: 0,
    spawnTimer: 0,
    dronesQueued: 0,
    ship: makeShip(),
    bullets: [],
    asteroids: [],
    ores: [],
    drones: [],
    orbs: [],
    particles: [],
    banner: '', // "WAVE 2" text shown between waves
    bannerTimer: 0,
    shake: 0,
    flash: 0,
    best: 0,
  };
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = randRange(0, Math.PI * 2);
    const s = randRange(speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: randRange(0.3, 0.7),
      maxLife: 0.7,
      color,
      size: randRange(2, 5),
    });
  }
}

export function startWave(world, wave) {
  world.wave = wave;
  world.spawnQueue = WAVES.asteroids(wave);
  world.dronesQueued = WAVES.drones(wave);
  world.spawnTimer = 0;
  world.banner = `WAVE ${wave}`;
  world.bannerTimer = 1.8;
  sfxWave();
}

function spawnAsteroid(world) {
  // Tier mix shifts heavier as waves climb.
  const roll = rand();
  let tier = 0;
  if (world.wave >= 3 && roll < 0.25) tier = 2;
  else if (world.wave >= 2 && roll < 0.55) tier = 1;
  // Enter from the top or the sides, never on top of the ship.
  let x, y;
  const side = rand();
  if (side < 0.6) { x = randRange(40, VIEW.w - 40); y = -50; }
  else if (side < 0.8) { x = -50; y = randRange(60, VIEW.h * 0.5); }
  else { x = VIEW.w + 50; y = randRange(60, VIEW.h * 0.5); }
  world.asteroids.push(makeAsteroid(tier, world.wave, x, y));
}

function dropOre(world, x, y, n) {
  for (let i = 0; i < n; i++) world.ores.push(makeOre(x, y));
}

function destroyAsteroid(world, idx, byBullet) {
  const a = world.asteroids[idx];
  world.asteroids.splice(idx, 1);
  world.asteroidsDestroyed++;
  world.score += a.score;
  dropOre(world, a.x, a.y, a.oreDrops);
  burst(world, a.x, a.y, '#b8c4e8', 10 + a.tier * 5, 160);
  // Big rocks split into two small ones — the field never feels empty.
  if (a.tier > 0) {
    for (let i = 0; i < 2; i++) {
      const child = makeAsteroid(a.tier - 1, world.wave, a.x, a.y);
      child.vx = randRange(-90, 90);
      child.vy = randRange(30, 120);
      world.asteroids.push(child);
    }
  }
  sfxBreak();
}

function hitShip(world) {
  const ship = world.ship;
  if (ship.invuln > 0 || !ship.alive) return;
  world.lives--;
  world.combo = 0;
  world.shake = 0.5;
  world.flash = 0.35;
  burst(world, ship.x, ship.y, '#37e6ff', 26, 260);
  sfxHit();
  if (world.lives <= 0) {
    ship.alive = false;
    world.state = 'gameover';
    world.best = Math.max(world.best, world.score);
    sfxGameOver();
  } else {
    ship.invuln = SHIP.invulnTime;
    ship.x = VIEW.w / 2;
    ship.y = VIEW.h / 2;
    ship.vx = 0;
    ship.vy = 0;
  }
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function updateWorld(world, dt) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);
  if (world.bannerTimer > 0) world.bannerTimer -= dt;

  // Particles always animate, even on the title screen.
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }

  if (world.state !== 'playing' && world.state !== 'waveclear') return;

  const ship = world.ship;

  // --- combo decay ---
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  // --- spawning ---
  if (world.spawnQueue > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnAsteroid(world);
      world.spawnQueue--;
      world.spawnTimer = Math.max(0.2, 0.45 - world.wave * 0.03);
    }
  }
  if (world.dronesQueued > 0 && world.asteroids.length > 0) {
    world.dronesQueued--;
    world.drones.push(makeDrone(world.wave));
  }

  // --- ship ---
  if (ship.alive) {
    const a = axis();
    ship.vx += a.x * SHIP.thrust * dt;
    ship.vy += a.y * SHIP.thrust * dt;
    ship.vx *= Math.pow(SHIP.drag, dt * 60);
    ship.vy *= Math.pow(SHIP.drag, dt * 60);
    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > SHIP.maxSpeed) {
      ship.vx = (ship.vx / sp) * SHIP.maxSpeed;
      ship.vy = (ship.vy / sp) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.x = Math.max(SHIP.radius, Math.min(VIEW.w - SHIP.radius, ship.x));
    ship.y = Math.max(SHIP.radius, Math.min(VIEW.h - SHIP.radius, ship.y));
    if (a.x !== 0 || a.y !== 0) ship.angle = Math.atan2(a.y, a.x);
    if (ship.invuln > 0) ship.invuln -= dt;

    ship.fireTimer -= dt;
    if (firing() && ship.fireTimer <= 0) {
      ship.fireTimer = SHIP.fireCooldown;
      const nx = ship.x + Math.cos(ship.angle) * (SHIP.radius + 6);
      const ny = ship.y + Math.sin(ship.angle) * (SHIP.radius + 6);
      world.bullets.push(makeBullet(nx, ny, ship.angle));
      sfxLaser();
    }
  }

  // --- bullets ---
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > VIEW.w + 20 || b.y < -20 || b.y > VIEW.h + 20) {
      world.bullets.splice(i, 1);
    }
  }

  // --- asteroids ---
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.rotSpeed * dt;
    a.x = wrap(a.x, VIEW.w);
    a.y = wrap(a.y, VIEW.h);
  }

  // --- ore: drift, magnet toward the ship, expire ---
  for (let i = world.ores.length - 1; i >= 0; i--) {
    const o = world.ores[i];
    o.bob += dt * 4;
    o.life -= dt;
    if (ship.alive) {
      const d2 = dist2(o.x, o.y, ship.x, ship.y);
      if (d2 < ORE.magnetRadius * ORE.magnetRadius) {
        const d = Math.sqrt(d2) || 1;
        o.vx += ((ship.x - o.x) / d) * ORE.magnetSpeed * dt * 3;
        o.vy += ((ship.y - o.y) / d) * ORE.magnetSpeed * dt * 3;
      }
      if (d2 < (SHIP.radius + ORE.radius + 4) ** 2) {
        world.ores.splice(i, 1);
        world.oreCollected++;
        world.combo = Math.min(world.combo + 1, COMBO.max);
        world.comboTimer = COMBO.window;
        const mult = 1 + (world.combo - 1) * 0.5;
        world.score += Math.round(SCORE.ore * mult);
        burst(world, o.x, o.y, '#3dff9e', 5, 90);
        sfxOre(world.combo);
        continue;
      }
    }
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.vx *= 0.98;
    o.vy *= 0.98;
    o.x = wrap(o.x, VIEW.w);
    o.y = wrap(o.y, VIEW.h);
    if (o.life <= 0) world.ores.splice(i, 1);
  }

  // --- drones: hunt the ship, shoot orbs ---
  for (let i = world.drones.length - 1; i >= 0; i--) {
    const d = world.drones[i];
    if (ship.alive) {
      const dx = ship.x - d.x;
      const dy = ship.y - d.y;
      const dist = Math.hypot(dx, dy) || 1;
      const want = 170; // preferred range: close in, then strafe
      const toward = dist > want ? 1 : -0.4;
      d.vx += (dx / dist) * DRONE.speed * toward * dt * 2;
      d.vy += (dy / dist) * DRONE.speed * toward * dt * 2;
      const sp = Math.hypot(d.vx, d.vy);
      if (sp > DRONE.speed * 1.4) {
        d.vx = (d.vx / sp) * DRONE.speed * 1.4;
        d.vy = (d.vy / sp) * DRONE.speed * 1.4;
      }
      d.rot = Math.atan2(dy, dx);
      d.fireTimer -= dt;
      if (d.fireTimer <= 0 && dist < 420) {
        d.fireTimer = DRONE.fireCooldown * randRange(0.85, 1.2);
        world.orbs.push(makeOrb(d.x, d.y, ship.x, ship.y));
      }
    }
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.x = Math.max(20, Math.min(VIEW.w - 20, d.x));
    d.y = Math.max(20, Math.min(VIEW.h - 20, d.y));
  }

  // --- orbs ---
  for (let i = world.orbs.length - 1; i >= 0; i--) {
    const o = world.orbs[i];
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.life -= dt;
    if (o.life <= 0 || o.x < -20 || o.x > VIEW.w + 20 || o.y < -20 || o.y > VIEW.h + 20) {
      world.orbs.splice(i, 1);
    }
  }

  // --- bullet vs asteroid / drone ---
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    let spent = false;
    for (let j = world.asteroids.length - 1; j >= 0; j--) {
      const a = world.asteroids[j];
      if (dist2(b.x, b.y, a.x, a.y) < (a.r + BULLET.radius) ** 2) {
        a.hp--;
        burst(world, b.x, b.y, '#ffe14d', 4, 120);
        if (a.hp <= 0) destroyAsteroid(world, j, true);
        spent = true;
        break;
      }
    }
    if (!spent) {
      for (let j = world.drones.length - 1; j >= 0; j--) {
        const d = world.drones[j];
        if (dist2(b.x, b.y, d.x, d.y) < (DRONE.radius + BULLET.radius) ** 2) {
          d.hp--;
          burst(world, b.x, b.y, '#ff4d6d', 4, 120);
          if (d.hp <= 0) {
            world.drones.splice(j, 1);
            world.dronesDestroyed++;
            world.score += SCORE.drone;
            dropOre(world, d.x, d.y, 2);
            burst(world, d.x, d.y, '#ff4d6d', 16, 200);
            sfxBreak();
          }
          spent = true;
          break;
        }
      }
    }
    if (spent) world.bullets.splice(i, 1);
  }

  // --- ship vs asteroid / drone / orb ---
  if (ship.alive && ship.invuln <= 0) {
    for (const a of world.asteroids) {
      if (dist2(ship.x, ship.y, a.x, a.y) < (SHIP.radius + a.r - 4) ** 2) {
        hitShip(world);
        break;
      }
    }
  }
  if (ship.alive && ship.invuln <= 0) {
    for (let i = world.drones.length - 1; i >= 0; i--) {
      const d = world.drones[i];
      if (dist2(ship.x, ship.y, d.x, d.y) < (SHIP.radius + DRONE.radius - 2) ** 2) {
        world.drones.splice(i, 1);
        hitShip(world);
        break;
      }
    }
  }
  if (ship.alive && ship.invuln <= 0) {
    for (let i = world.orbs.length - 1; i >= 0; i--) {
      const o = world.orbs[i];
      if (dist2(ship.x, ship.y, o.x, o.y) < (SHIP.radius + DRONE.orbRadius - 2) ** 2) {
        world.orbs.splice(i, 1);
        hitShip(world);
        break;
      }
    }
  }

  // --- wave clear: nothing left to fight and nothing left to spawn ---
  if (
    world.state === 'playing' &&
    world.spawnQueue === 0 &&
    world.dronesQueued === 0 &&
    world.asteroids.length === 0 &&
    world.drones.length === 0
  ) {
    world.state = 'waveclear';
    world.waveTimer = WAVES.betweenWaves;
    world.score += 100 * world.wave; // wave-clear bonus
  }
  if (world.state === 'waveclear') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) {
      world.state = 'playing';
      startWave(world, world.wave + 1);
    }
  }
}
