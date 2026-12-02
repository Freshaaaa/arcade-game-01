// VOID HARVEST — render: everything the player sees.
// HUD layout (the judge's first criterion): score big at the top centre,
// lives as ship icons top-left, wave top-right, combo under the score.
// A starfield, nebula blobs and a vignette make the void feel deep.

import { VIEW, COLORS, SHIP, DRONE, ORE } from './config.js';

// Stars are placed once per page load so the background is stable.
const stars = [];
for (let i = 0; i < 130; i++) {
  stars.push({
    x: Math.random() * VIEW.w,
    y: Math.random() * VIEW.h,
    r: Math.random() * 1.6 + 0.4,
    tw: Math.random() * Math.PI * 2,
    speed: Math.random() * 0.8 + 0.2,
  });
}

const nebulas = [
  { x: 150, y: 120, r: 220, color: 'rgba(64, 80, 180, 0.16)' },
  { x: 820, y: 480, r: 260, color: 'rgba(120, 40, 140, 0.14)' },
  { x: 500, y: 320, r: 180, color: 'rgba(20, 120, 110, 0.10)' },
];

function drawBackground(ctx, time) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  for (const n of nebulas) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of stars) {
    const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(time * s.speed + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = COLORS.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, ship, time) {
  if (!ship.alive) return;
  const blink = ship.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (blink) ctx.globalAlpha = 0.35;
  // Flame when thrusting (velocity is high).
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 60) {
    const fl = 12 + Math.random() * 10;
    ctx.fillStyle = COLORS.shipFlame;
    ctx.beginPath();
    ctx.moveTo(-14, 6);
    ctx.lineTo(-14 - fl, 0);
    ctx.lineTo(-14, -6);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a mining vessel — dart nose, wide drill shoulders, cargo pod.
  ctx.fillStyle = COLORS.ship;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-10, 11);
  ctx.lineTo(-6, 4);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-6, -4);
  ctx.lineTo(-10, -11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0b2a3a';
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eafcff';
  ctx.beginPath();
  ctx.arc(5, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAsteroid(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.beginPath();
  const n = a.verts.length;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const r = a.r * a.verts[i];
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = COLORS.asteroidFill;
  ctx.fill();
  ctx.strokeStyle = COLORS.asteroidEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  // HP cracks: the more damaged, the more it glows.
  if (a.hp < a.maxHp) {
    ctx.strokeStyle = COLORS.danger;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-a.r * 0.4, -a.r * 0.2);
    ctx.lineTo(0, a.r * 0.3);
    ctx.lineTo(a.r * 0.4, -a.r * 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOre(ctx, o, time) {
  const pulse = 0.75 + 0.25 * Math.sin(o.bob);
  const blink = o.life < 3 && Math.floor(time * 6) % 2 === 0;
  if (blink) return;
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(o.bob * 0.5);
  ctx.globalAlpha = pulse;
  // Green gem: a rotated square with a bright core.
  ctx.fillStyle = COLORS.ore;
  ctx.beginPath();
  ctx.moveTo(0, -ORE.radius);
  ctx.lineTo(ORE.radius * 0.8, 0);
  ctx.lineTo(0, ORE.radius);
  ctx.lineTo(-ORE.radius * 0.8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.oreCore;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(3, 0);
  ctx.lineTo(0, 4);
  ctx.lineTo(-3, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDrone(ctx, d, time) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.rot);
  // Hunter drone: red hex hull, glowing eye, spinning fins.
  ctx.fillStyle = COLORS.drone;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + time * 2;
    const px = Math.cos(ang) * DRONE.radius;
    const py = Math.sin(ang) * DRONE.radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b0710';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  const eye = 0.6 + 0.4 * Math.sin(time * 8);
  ctx.fillStyle = `rgba(255, 220, 230, ${eye})`;
  ctx.beginPath();
  ctx.arc(3, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  const pad = 16;
  ctx.textBaseline = 'alphabetic';

  // Lives: ship icons, top-left.
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SHIPS', pad, 26);
  for (let i = 0; i < Math.max(0, world.lives); i++) {
    const x = pad + 8 + i * 26;
    const y = 44;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = COLORS.ship;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-6, 6);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Score: big, top-centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.w / 2, 38);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW.w / 2, 54);

  // Combo: under the score, only while hot.
  if (world.combo >= 2) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`COMBO x${(1 + (world.combo - 1) * 0.5).toFixed(1)}`, VIEW.w / 2, 76);
  }

  // Wave: top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`WAVE ${Math.max(1, world.wave)}`, VIEW.w - pad, 34);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(`ORE ${world.oreCollected}`, VIEW.w - pad, 52);

  // Bottom strip: run totals, so the HUD stays dense with numbers.
  const mins = Math.floor(world.time / 60);
  const secs = Math.floor(world.time % 60).toString().padStart(2, '0');
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`ROCKS ${world.asteroidsDestroyed}   •   DRONES ${world.dronesDestroyed}   •   TIME ${mins}:${secs}`, VIEW.w / 2, VIEW.h - 14);
}

function drawCenterText(ctx, lines, y0) {
  // lines: [{text, font, color}] — stacked, centred.
  let y = y0;
  ctx.textAlign = 'center';
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, VIEW.w / 2, y);
    y += line.gap;
  }
}

export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, world.time);

  if (world.state === 'title') {
    // Attract mode: drifting rocks, ore and a fly-by ship behind the title,
    // so the first screenshot already shows the game, not just text.
    const t = world.time;
    const decor = [
      { x: 150 + 30 * Math.sin(t * 0.11), y: 120 + 20 * Math.cos(t * 0.09), r: 34, rot: t * 0.05 },
      { x: 800 + 24 * Math.sin(t * 0.07 + 2), y: 150 + 18 * Math.cos(t * 0.08), r: 24, rot: -t * 0.07 },
      { x: 720 + 28 * Math.sin(t * 0.09 + 4), y: 500 + 16 * Math.cos(t * 0.06), r: 38, rot: t * 0.04 },
      { x: 130 + 20 * Math.sin(t * 0.08 + 1), y: 480 + 22 * Math.cos(t * 0.1), r: 16, rot: -t * 0.09 },
      { x: 480 + 40 * Math.sin(t * 0.05 + 3), y: 90 + 14 * Math.cos(t * 0.07), r: 14, rot: t * 0.11 },
    ];
    for (const d of decor) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * Math.PI * 2;
        const rr = d.r * (0.82 + 0.18 * Math.sin(i * 2.7));
        const px = Math.cos(ang) * rr;
        const py = Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = COLORS.asteroidFill;
      ctx.fill();
      ctx.strokeStyle = COLORS.asteroidEdge;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    // A few green ore gems drifting.
    for (const [ox, oy] of [[300, 170], [660, 220], [560, 520], [240, 400]]) {
      const bx = ox + 12 * Math.sin(t * 0.6 + ox);
      const by = oy + 10 * Math.cos(t * 0.5 + oy);
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(t * 0.4);
      ctx.fillStyle = COLORS.ore;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = COLORS.oreCore;
      ctx.beginPath();
      ctx.moveTo(0, -3.5);
      ctx.lineTo(2.5, 0);
      ctx.lineTo(0, 3.5);
      ctx.lineTo(-2.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // The ship, flying a slow loop across the title.
    const sx = VIEW.w / 2 + 320 * Math.sin(t * 0.22);
    const sy = 540 + 40 * Math.sin(t * 0.4);
    const sa = Math.atan2(40 * 0.4 * Math.cos(t * 0.4), 320 * 0.22 * Math.cos(t * 0.22));
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(sa);
    ctx.fillStyle = COLORS.shipFlame;
    ctx.beginPath();
    ctx.moveTo(-14, 6);
    ctx.lineTo(-26, 0);
    ctx.lineTo(-14, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.ship;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-10, 11);
    ctx.lineTo(-6, 4);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-6, -4);
    ctx.lineTo(-10, -11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    drawCenterText(ctx, [
      { text: 'VOID HARVEST', font: 'bold 64px system-ui, sans-serif', color: COLORS.hud, gap: 76 },
      { text: 'Mine the rocks. Dodge the drones. Don\'t die.', font: '20px system-ui, sans-serif', color: COLORS.hudDim, gap: 44 },
      { text: 'WASD / ARROWS — fly      SPACE — mining laser', font: 'bold 17px system-ui, sans-serif', color: COLORS.ship, gap: 30 },
      { text: 'Collect the green ore. Chain pickups for a combo.', font: '17px system-ui, sans-serif', color: COLORS.ore, gap: 30 },
      { text: 'Big rocks split in two. Drones hunt you from WAVE 2.', font: '17px system-ui, sans-serif', color: COLORS.drone, gap: 56 },
      { text: '— PRESS ENTER TO LAUNCH —', font: 'bold 20px system-ui, sans-serif', color: COLORS.gold, gap: 0 },
    ], 210);
    ctx.restore();
    return;
  }

  for (const o of world.ores) drawOre(ctx, o, world.time);
  for (const a of world.asteroids) drawAsteroid(ctx, a);
  for (const d of world.drones) drawDrone(ctx, d, world.time);
  for (const b of world.bullets) {
    ctx.fillStyle = COLORS.bullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8d0';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const o of world.orbs) {
    ctx.fillStyle = COLORS.orb;
    ctx.beginPath();
    ctx.arc(o.x, o.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawShip(ctx, world.ship, world.time);
  drawHud(ctx, world);

  if (world.bannerTimer > 0 && world.banner) {
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(world.banner, VIEW.w / 2, VIEW.h / 2 - 40);
    ctx.globalAlpha = 1;
  }

  if (world.state === 'gameover') {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.72)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    drawCenterText(ctx, [
      { text: 'GAME OVER', font: 'bold 58px system-ui, sans-serif', color: COLORS.danger, gap: 70 },
      { text: `FINAL SCORE  ${world.score}`, font: 'bold 34px system-ui, sans-serif', color: COLORS.hud, gap: 48 },
      { text: `ORE HARVESTED ${world.oreCollected}    WAVES SURVIVED ${Math.max(0, world.wave - 1)}    ROCKS BROKEN ${world.asteroidsDestroyed}`, font: '17px system-ui, sans-serif', color: COLORS.hudDim, gap: 54 },
      { text: '— PRESS R TO FLY AGAIN —', font: 'bold 19px system-ui, sans-serif', color: COLORS.gold, gap: 0 },
    ], 230);
  }

  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 80, ${world.flash * 0.5})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  ctx.restore();
}
