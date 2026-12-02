// VOID HARVEST — shots: deterministic setups for the maker's screenshots.
// Open the game with ?shot=title | play | chaos | over and it stages that
// moment immediately, so the screenshots are real renders of the game's
// own code, taken in a browser. The query param never affects normal play.

import { VIEW } from './config.js';
import { makeAsteroid, makeOre, makeDrone } from './entities.js';
import { setSeed } from './random.js';
import { startWave } from './world.js';

export function applyShot(world, name) {
  if (!name) return false;
  if (name === 'title') {
    world.state = 'title';
    return true;
  }
  if (name === 'play') {
    // Wave 1, mid-action: ship near the centre, asteroids around it,
    // ore floating, score already ticking. Packed, not sparse.
    setSeed(1337);
    world.state = 'playing';
    startWave(world, 1);
    world.bannerTimer = 0;
    world.score = 1240;
    world.oreCollected = 18;
    world.ship.x = VIEW.w / 2;
    world.ship.y = VIEW.h * 0.55;
    world.ship.angle = -Math.PI / 3;
    const spots = [
      [200, 180, 2], [760, 150, 1], [640, 420, 2],
      [300, 460, 0], [850, 330, 1], [120, 350, 0],
      [520, 120, 0], [880, 520, 1], [90, 140, 1],
    ];
    for (const [x, y, tier] of spots) {
      world.asteroids.push(makeAsteroid(tier, 1, x, y));
    }
    world.spawnQueue = 0;
    for (const [x, y] of [[420, 300], [520, 380], [610, 300], [380, 420], [700, 260], [300, 300]]) {
      world.ores.push(makeOre(x, y));
    }
    // A laser bolt mid-flight so the shot reads as action, not a still life.
    world.bullets.push({ x: 540, y: 300, vx: 400, vy: -350, life: 0.8 });
    world.bullets.push({ x: 560, y: 320, vx: 400, vy: -350, life: 0.7 });
    return true;
  }
  if (name === 'chaos') {
    // Wave 4: drones hunting, orbs in the air, combo hot. The cover shot —
    // the busiest, most colourful moment in the game.
    setSeed(9021);
    world.state = 'playing';
    startWave(world, 4);
    world.bannerTimer = 0;
    world.score = 12480;
    world.oreCollected = 132;
    world.combo = 5;
    world.comboTimer = 2.0;
    world.ship.x = VIEW.w * 0.42;
    world.ship.y = VIEW.h * 0.6;
    world.ship.angle = -Math.PI / 4;
    for (const [x, y, tier] of [[180, 140, 2], [780, 120, 1], [700, 470, 2], [260, 500, 1], [880, 300, 0], [90, 280, 1], [480, 110, 1], [860, 560, 2], [60, 520, 0], [380, 180, 0]]) {
      world.asteroids.push(makeAsteroid(tier, 4, x, y));
    }
    world.spawnQueue = 0;
    const d1 = makeDrone(4); d1.x = 640; d1.y = 180; world.drones.push(d1);
    const d2 = makeDrone(4); d2.x = 300; d2.y = 240; world.drones.push(d2);
    const d3 = makeDrone(4); d3.x = 820; d3.y = 420; world.drones.push(d3);
    for (const [x, y] of [[460, 320], [540, 400], [430, 440], [600, 330], [380, 360], [660, 380], [500, 480], [480, 260], [620, 460]]) {
      world.ores.push(makeOre(x, y));
    }
    world.orbs.push({ x: 560, y: 300, vx: -60, vy: 90, life: 4 });
    world.orbs.push({ x: 700, y: 260, vx: -80, vy: 60, life: 4 });
    world.bullets.push({ x: 480, y: 340, vx: 400, vy: -350, life: 0.8 });
    world.bullets.push({ x: 500, y: 360, vx: 400, vy: -350, life: 0.7 });
    world.bullets.push({ x: 460, y: 320, vx: 380, vy: -380, life: 0.6 });
    return true;
  }
  if (name === 'over') {
    // Game over with a real final score.
    world.state = 'gameover';
    world.score = 18470;
    world.oreCollected = 168;
    world.wave = 5;
    world.asteroidsDestroyed = 94;
    world.dronesDestroyed = 12;
    world.lives = 0;
    world.ship.alive = false;
    return true;
  }
  return false;
}
