// VOID HARVEST — random: a tiny seeded RNG so a run is reproducible
// from its seed (used by the screenshot states), plus unseeded helpers.

let seed = 1;

export function setSeed(s) {
  seed = (s >>> 0) || 1;
}

// mulberry32 — small, fast, good enough for a game.
export function rand() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randRange(a, b) {
  return a + (b - a) * rand();
}

export function pick(arr) {
  return arr[Math.floor(rand() * arr.length)];
}

export function randInt(a, b) {
  return Math.floor(randRange(a, b + 1));
}
