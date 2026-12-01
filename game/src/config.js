// VOID HARVEST — config: every tuning number lives here, one place.
// Canvas is 960x640 (16:10). Screenshots are taken at 1280x720 with the
// canvas scaled to fit, so the HUD stays readable when shrunk.

export const VIEW = { w: 960, h: 640 };

export const SHIP = {
  radius: 16,
  thrust: 620, // px/s^2
  drag: 0.86, // velocity kept per frame at 60fps
  maxSpeed: 340,
  fireCooldown: 0.16, // seconds between laser bolts
  invulnTime: 2.0, // seconds of shield after a hit
  startLives: 3,
};

export const BULLET = {
  speed: 560,
  radius: 4,
  life: 0.9, // seconds
};

export const ASTEROID = {
  // size tiers: [radius, hp, score, ore drops]
  tiers: [
    { r: 14, hp: 1, score: 40, ore: 2 },
    { r: 24, hp: 2, score: 80, ore: 3 },
    { r: 38, hp: 3, score: 150, ore: 4 },
  ],
  baseSpeed: 55,
  speedPerWave: 8,
  maxSpeed: 170,
};

export const ORE = {
  radius: 7,
  score: 15,
  life: 9, // seconds before it blinks out
  magnetRadius: 110, // ore drifts toward the ship inside this range
  magnetSpeed: 190,
};

export const DRONE = {
  radius: 13,
  hp: 2,
  score: 200,
  speed: 105,
  fireCooldown: 2.0,
  orbSpeed: 180,
  orbRadius: 5,
};

export const WAVES = {
  // asteroids per wave, drones per wave (drones start at wave 2)
  asteroids: (wave) => 8 + wave * 3,
  drones: (wave) => (wave < 2 ? 0 : Math.min(1 + Math.floor((wave - 2) / 2), 5)),
  betweenWaves: 2.5, // seconds of banner between waves
};

export const COMBO = {
  window: 2.5, // seconds to keep the combo alive by collecting ore
  max: 5, // x5 is the cap
};

// Palette: deep void, neon ore, hot danger. High contrast so the eye
// always finds the nearest threat.
export const COLORS = {
  bg: '#070a18',
  star: '#cdd6ff',
  ship: '#37e6ff',
  shipFlame: '#ff9d2e',
  bullet: '#ffe14d',
  ore: '#3dff9e',
  oreCore: '#d8ffe9',
  drone: '#ff4d6d',
  orb: '#ff8fa3',
  asteroidEdge: '#b8c4e8',
  asteroidFill: '#2a3352',
  hud: '#eaf2ff',
  hudDim: '#8fa3c8',
  gold: '#ffd23d',
  danger: '#ff4d6d',
};

export const SCORE = {
  ore: 15,
  drone: 200,
};
