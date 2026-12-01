// VOID HARVEST — input: keyboard state, read once per frame.
// Keys: WASD / arrows to fly, Space to fire the mining laser,
// Enter to start, R to restart after game over, P to pause.

const keys = new Set();
const pressedThisFrame = new Set();
let anyKeyPressed = false;

const GAME_KEYS = [
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space',
  'Enter', 'KeyR', 'KeyP',
];

export function installInput() {
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      anyKeyPressed = true;
      pressedThisFrame.add(e.code);
    }
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
}

// Call once at the end of each frame so pressed() is one-shot.
export function endFrame() {
  pressedThisFrame.clear();
}

export function isDown(code) {
  return keys.has(code);
}

export function axis() {
  // Returns {x, y} in [-1, 1] for the ship's thrust direction.
  let x = 0;
  let y = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = 1 / Math.SQRT2;
    x *= inv;
    y *= inv;
  }
  return { x, y };
}

export function firing() {
  return keys.has('Space');
}

export function consumeAnyKey() {
  const v = anyKeyPressed;
  anyKeyPressed = false;
  return v;
}

export function pressed(code) {
  // One-shot: true only on the frame the key went down.
  return pressedThisFrame.has(code);
}
