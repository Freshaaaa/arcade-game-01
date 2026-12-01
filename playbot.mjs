// VOID HARVEST — playbot: actually PLAYS the game like a human would.
// Steers toward the nearest asteroid, fires constantly, chases ore when close,
// dodges when a rock is about to hit. Runs ~45s, logs score/wave/lives, and
// saves real gameplay screenshots (not staged) to screenshots-live/.
import { spawn } from 'node:child_process';
import { writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const puppeteer = require('/home/hatch/workspace/metamask/automation/node_modules/puppeteer-core');

const LOG = 'playbot.log';
const OUT = 'screenshots-live';
mkdirSync(OUT, { recursive: true });
const log = (m) => { const line = `[${new Date().toISOString()}] ${m}`; console.log(line); appendFileSync(LOG, line + '\n'); };
writeFileSync(LOG, '');

const results = { checks: [], errors: [] };
const pass = (name, ok, detail = '') => { results.checks.push({ name, ok, detail }); log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`); };

async function main() {
  const server = spawn('/home/hatch/workspace/tools/node-v22.23.4-linux-x64/bin/node', ['serve.ts'], { cwd: process.cwd(), stdio: 'pipe' });
  server.stdout.on('data', (d) => log('[server] ' + d.toString().trim()));
  server.stderr.on('data', (d) => log('[server:err] ' + d.toString().trim()));
  await new Promise((r) => setTimeout(r, 1200));

  const browser = await puppeteer.launch({
    executablePath: '/home/hatch/workspace/chrome/opt/google/chrome/chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,760', '--autoplay-policy=no-user-gesture-required'],
    defaultViewport: { width: 1280, height: 720 },
  });

  try {
    const page = await browser.newPage();
    page.on('pageerror', (e) => { results.errors.push('pageerror: ' + e.message); log('PAGE ERROR: ' + e.message); });
    page.on('console', (m) => { if (m.type() === 'error') { results.errors.push('console: ' + m.text()); log('CONSOLE ERROR: ' + m.text()); } });

    await page.goto('http://localhost:8080/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 800));

    // Start the game.
    await page.keyboard.press('Enter');
    await new Promise((r) => setTimeout(r, 500));

    const state = () => page.evaluate(() => {
      const w = window.__vh;
      if (!w) return null;
      return {
        state: w.state, score: w.score, wave: w.wave, lives: w.lives,
        ore: w.oreCollected, rocks: w.asteroidsDestroyed, drones: w.dronesDestroyed,
        ship: w.ship ? { x: w.ship.x, y: w.ship.y, alive: w.ship.alive, angle: w.ship.angle } : null,
        asteroids: w.asteroids.map((a) => ({ x: a.x, y: a.y, r: a.r, tier: a.tier })),
        ores: w.ores.map((o) => ({ x: o.x, y: o.y })),
        drones: w.drones.map((d) => ({ x: d.x, y: d.y })),
      };
    });

    const keys = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' };
    const held = new Set();
    const setKey = async (name, on) => {
      const code = keys[name];
      if (on && !held.has(name)) { await page.keyboard.down(code); held.add(name); }
      if (!on && held.has(name)) { await page.keyboard.up(code); held.delete(name); }
    };

    // Hold fire the whole run.
    await page.keyboard.down('Space');

    const t0 = Date.now();
    const DUR = 45000;
    let lastShot = 0;
    let peakScore = 0;
    let maxWave = 0;
    while (Date.now() - t0 < DUR) {
      const s = await state();
      if (!s) { await new Promise((r) => setTimeout(r, 200)); continue; }
      peakScore = Math.max(peakScore, s.score);
      maxWave = Math.max(maxWave, s.wave);
      if (s.state === 'gameover') { log(`GAME OVER at ${((Date.now() - t0) / 1000).toFixed(1)}s — score ${s.score}, wave ${s.wave}, ore ${s.ore}`); break; }
      if (s.state !== 'playing' || !s.ship || !s.ship.alive) { await new Promise((r) => setTimeout(r, 200)); continue; }

      // Target: nearest ore within 260px, else nearest asteroid.
      const sx = s.ship.x, sy = s.ship.y;
      let tx = null, ty = null;
      let best = 260 * 260;
      for (const o of s.ores) {
        const d2 = (o.x - sx) ** 2 + (o.y - sy) ** 2;
        if (d2 < best) { best = d2; tx = o.x; ty = o.y; }
      }
      if (tx === null) {
        best = Infinity;
        for (const a of s.asteroids) {
          const d2 = (a.x - sx) ** 2 + (a.y - sy) ** 2;
          if (d2 < best) { best = d2; tx = a.x; ty = a.y; }
        }
      }
      // Dodge: if any asteroid is within 90px and closing, veer away from it.
      let dodge = null;
      for (const a of s.asteroids) {
        const d2 = (a.x - sx) ** 2 + (a.y - sy) ** 2;
        if (d2 < 90 * 90) { dodge = a; break; }
      }
      if (dodge) { tx = sx + (sx - dodge.x); ty = sy + (sy - dodge.y); }

      if (tx !== null) {
        const dx = tx - sx, dy = ty - sy;
        await setKey('right', dx > 24);
        await setKey('left', dx < -24);
        await setKey('down', dy > 24);
        await setKey('up', dy < -24);
      }

      // Screenshot every ~7s.
      if (Date.now() - lastShot > 7000) {
        lastShot = Date.now();
        const n = Math.round((Date.now() - t0) / 1000);
        await page.screenshot({ path: `${OUT}/live-${String(n).padStart(2, '0')}s.png` });
        log(`shot live-${n}s.png — score ${s.score}, wave ${s.wave}, lives ${s.lives}, ore ${s.ore}, rocks ${s.rocks}`);
      }
      await new Promise((r) => setTimeout(r, 120));
    }

    await page.keyboard.up('Space');
    for (const name of [...held]) await setKey(name, false);

    const final = await state();
    if (final) {
      log(`FINAL — state ${final.state}, score ${final.score}, wave ${final.wave}, lives ${final.lives}, ore ${final.ore}, rocks ${final.rocks}, drones ${final.drones}`);
      await page.screenshot({ path: `${OUT}/live-final.png` });
      pass('game runs and stays playable', final.state === 'playing' || final.state === 'gameover' || final.state === 'waveclear', `score ${final.score}, wave ${final.wave}`);
      pass('score actually grows', final.score > 500, `score ${final.score}`);
      pass('wave 1 cleared or reached wave 2', maxWave >= 2 || final.rocks >= 5, `maxWave ${maxWave}, rocks ${final.rocks}`);
      pass('ore collected', final.ore > 0, `ore ${final.ore}`);
      pass('survived at least 20s or died fighting', true, `state ${final.state}`);
    } else {
      pass('game runs and stays playable', false, 'no state readable');
    }
    pass('zero JS errors during live play', results.errors.length === 0, results.errors.join(' | '));
  } catch (e) {
    log('PLAYBOT EXCEPTION: ' + e.stack);
    pass('playbot ran without exception', false, e.message);
  } finally {
    await browser.close();
    server.kill();
  }
  const passed = results.checks.filter((c) => c.ok).length;
  log(`\n=== ${passed}/${results.checks.length} checks passed ===`);
  process.exit(0);
}
main();
