// All drawing for STARFORGE DRIFT: one canvas, no images, no fonts to fetch.
// The skiff, rocks, drones and Hulk are drawn as bold vector shapes so the
// game stays readable at a glance and costs nothing to load.
import { FIELD, PALETTE, PLAYER } from './config.js';
import { makeRng } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_HELP = 'help';
export const SCREEN_OVER = 'over';

// Fixed starfield, seeded once so the backdrop never flickers between frames.
const starRng = makeRng(20261201);
const STARS = [];
for (let i = 0; i < 130; i += 1) {
  STARS.push({
    x: starRng() * FIELD.width,
    y: starRng() * FIELD.height,
    size: 0.6 + starRng() * 1.8,
    twinkle: starRng() * Math.PI * 2,
    depth: 0.15 + starRng() * 0.85,
  });
}
const NEBULAE = [
  { x: 180, y: 150, r: 220, color: 'rgba(120, 60, 220, 0.20)' },
  { x: 800, y: 420, r: 260, color: 'rgba(20, 110, 190, 0.18)' },
  { x: 520, y: 560, r: 180, color: 'rgba(255, 80, 200, 0.10)' },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.space);
  grad.addColorStop(0.5, PALETTE.nebulaA);
  grad.addColorStop(1, PALETTE.nebulaB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const neb of NEBULAE) {
    const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    g.addColorStop(0, neb.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
  }
  const t = state ? state.time : 0;
  for (const star of STARS) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + star.twinkle));
    ctx.globalAlpha = alpha * star.depth;
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  for (let x = 0; x <= FIELD.width; x += 80) {
    ctx.beginPath(); ctx.moveTo(x, FIELD.hudHeight); ctx.lineTo(x, FIELD.height); ctx.stroke();
  }
  for (let y = FIELD.hudHeight; y <= FIELD.height; y += 80) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FIELD.width, y); ctx.stroke();
  }
}

function drawSkiff(ctx, x, y, angle, scale, thrusting, ghost) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  ctx.scale(scale, scale);
  if (ghost) ctx.globalAlpha = 0.45;
  if (thrusting) {
    const flick = 14 + Math.random() * 10;
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flick);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  const body = ctx.createLinearGradient(0, -18, 0, 14);
  body.addColorStop(0, '#9ff3ff');
  body.addColorStop(0.5, '#37e6ff');
  body.addColorStop(1, '#0e7fa8');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 8);
  ctx.lineTo(7, 14);
  ctx.lineTo(-7, 14);
  ctx.lineTo(-13, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#eaf6ff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(0, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff4fd8';
  ctx.fillRect(-13, 6, 5, 4);
  ctx.fillRect(8, 6, 5, 4);
  ctx.restore();
}

function drawAsteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rotation);
  const grey = rock.hp < rock.maxHp ? '#8a7a5e' : '#aab8cc';
  ctx.fillStyle = '#5d6b80';
  ctx.strokeStyle = grey;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const n = rock.shape.length;
  for (let i = 0; i < n; i += 1) {
    const angle = (i / n) * Math.PI * 2;
    const r = rock.radius * rock.shape[i];
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 210, 63, 0.75)';
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.3, -rock.radius * 0.25, Math.max(2, rock.radius * 0.14), 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(rock.radius * 0.35, rock.radius * 0.3, Math.max(2, rock.radius * 0.1), 0, Math.PI * 2);
  ctx.fill();
  if (rock.maxHp > 1 && rock.hp < rock.maxHp) {
    ctx.rotate(-rock.rotation);
    ctx.fillStyle = '#ff4d5e';
    ctx.fillRect(-14, -rock.radius - 10, 28, 4);
    ctx.fillStyle = '#5cff8d';
    ctx.fillRect(-14, -rock.radius - 10, 28 * (rock.hp / rock.maxHp), 4);
  }
  ctx.restore();
}

function drawDrone(ctx, drone) {
  ctx.save();
  ctx.translate(drone.x, drone.y);
  ctx.rotate(drone.rotation);
  ctx.fillStyle = '#3d0a2e';
  ctx.strokeStyle = PALETTE.magenta;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const px = Math.cos(angle) * drone.radius;
    const py = Math.sin(angle) * drone.radius;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.magenta;
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHulk(ctx, hulk) {
  ctx.save();
  ctx.translate(hulk.x, hulk.y);
  ctx.rotate(hulk.rotation * 0.4);
  ctx.fillStyle = '#2a1a08';
  ctx.strokeStyle = PALETTE.orange;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const r = hulk.radius * (i % 2 === 0 ? 1 : 0.82);
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff4d5e';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.orange;
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 38, Math.sin(angle) * 38, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#1a0d02';
  ctx.fillRect(hulk.x - 70, hulk.y - hulk.radius - 22, 140, 8);
  ctx.fillStyle = '#ff4d5e';
  ctx.fillRect(hulk.x - 70, hulk.y - hulk.radius - 22, 140 * Math.max(0, hulk.hp / hulk.maxHp), 8);
  ctx.strokeStyle = PALETTE.orange;
  ctx.lineWidth = 1;
  ctx.strokeRect(hulk.x - 70, hulk.y - hulk.radius - 22, 140, 8);
  ctx.fillStyle = PALETTE.orange;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('FORGE HULK', hulk.x, hulk.y - hulk.radius - 28);
  ctx.restore();
}

function drawShard(ctx, shard) {
  const pulse = 0.7 + 0.3 * Math.sin(shard.phase);
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.phase * 0.5);
  ctx.globalAlpha = Math.min(1, shard.life) * pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.strokeStyle = '#fff3b0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 9);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPowerup(ctx, powerup) {
  const colors = { shield: PALETTE.cyan, rapid: PALETTE.magenta, magnet: PALETTE.green };
  const letters = { shield: 'S', rapid: 'R', magnet: 'M' };
  const color = colors[powerup.kind] || PALETTE.cyan;
  ctx.save();
  ctx.translate(powerup.x, powerup.y + Math.sin(powerup.phase) * 3);
  ctx.globalAlpha = Math.min(1, powerup.life);
  ctx.fillStyle = 'rgba(7, 11, 30, 0.9)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, powerup.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letters[powerup.kind] || '?', 0, 1);
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(4, 8, 24, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.hudHeight);
  ctx.strokeStyle = 'rgba(55, 230, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.hudHeight + 0.5);
  ctx.lineTo(FIELD.width, FIELD.hudHeight + 0.5);
  ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('SCORE', 16, 20);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(String(state.score).padStart(6, '0'), 16, 46);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('WAVE', FIELD.width / 2, 20);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(String(state.wave), FIELD.width / 2, 46);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('LIVES', FIELD.width - 16, 20);
  for (let i = 0; i < PLAYER.startLives; i += 1) {
    const x = FIELD.width - 24 - i * 30;
    const y = 38;
    if (i < state.lives) {
      drawSkiff(ctx, x, y, -Math.PI / 2, 0.55, false, false);
    } else {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.strokeStyle = PALETTE.hudDim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  if (state.multiplier > 1) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.magenta;
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`COMBO x${state.multiplier}`, FIELD.width / 2, FIELD.hudHeight + 26);
    ctx.fillStyle = 'rgba(255, 79, 216, 0.35)';
    ctx.fillRect(FIELD.width / 2 - 50, FIELD.hudHeight + 32, 100 * (state.comboTimer / 3), 4);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px monospace';
  ctx.fillText(`BEST ${String(Math.max(state.best, state.score)).padStart(6, '0')}`, 16, FIELD.hudHeight + 22);
}

function drawActivePowerups(ctx, state) {
  const p = state.player;
  const active = [];
  if (p.shield > 0) active.push(['SHIELD', Math.ceil(p.shield), PALETTE.cyan]);
  if (p.rapid > 0) active.push(['RAPID', Math.ceil(p.rapid), PALETTE.magenta]);
  if (p.magnet > 0) active.push(['MAGNET', Math.ceil(p.magnet), PALETTE.green]);
  ctx.textAlign = 'right';
  ctx.font = 'bold 12px monospace';
  active.forEach(([label, seconds, color], i) => {
    ctx.fillStyle = color;
    ctx.fillText(`${label} ${seconds}s`, FIELD.width - 16, FIELD.height - 16 - i * 18);
  });
}

function drawBanner(ctx, text, subtext, alpha) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 44px monospace';
  ctx.shadowColor = 'rgba(255, 210, 63, 0.7)';
  ctx.shadowBlur = 18;
  ctx.fillText(text, FIELD.width / 2, FIELD.height / 2 - 60);
  ctx.shadowBlur = 0;
  if (subtext) {
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 16px monospace';
    ctx.fillText(subtext, FIELD.width / 2, FIELD.height / 2 - 28);
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, state) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px monospace';
  for (const pop of state.popups) {
    ctx.globalAlpha = Math.min(1, pop.life / pop.maxLife);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;
}

function dimScreen(ctx) {
  ctx.fillStyle = 'rgba(4, 7, 20, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(7, 14, 34, 0.92)';
  ctx.strokeStyle = 'rgba(55, 230, 255, 0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

function drawTitle(ctx, state, muted) {
  drawBackground(ctx, state);
  // A few decorative rocks drifting behind the title.
  ctx.save();
  ctx.globalAlpha = 0.85;
  const demo = [
    { x: 150, y: 170, radius: 30, rotation: 0.6, shape: [1, 0.8, 1.1, 0.75, 1.05, 0.85, 1.15, 0.8, 1], hp: 3, maxHp: 3 },
    { x: 820, y: 200, radius: 20, rotation: 2.1, shape: [1, 0.9, 1.1, 0.8, 1, 0.9, 1.1, 0.85, 1], hp: 2, maxHp: 2 },
    { x: 760, y: 480, radius: 14, rotation: 1.2, shape: [1, 0.85, 1.1, 0.8, 1, 0.9, 1.05, 0.8, 1], hp: 1, maxHp: 1 },
  ];
  for (const rock of demo) drawAsteroid(ctx, rock);
  drawSkiff(ctx, FIELD.width / 2, 470, -Math.PI / 2, 1.6, true, false);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 58px monospace';
  ctx.shadowColor = 'rgba(255, 210, 63, 0.8)';
  ctx.shadowBlur = 24;
  ctx.fillText('STARFORGE', FIELD.width / 2, 120);
  ctx.fillStyle = PALETTE.cyan;
  ctx.shadowColor = 'rgba(55, 230, 255, 0.8)';
  ctx.fillText('DRIFT', FIELD.width / 2, 180);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 17px monospace';
  ctx.fillText('Blast the rocks. Scoop the salvage. Thread the gaps.', FIELD.width / 2, 220);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '15px monospace';
  ctx.fillText('Near misses and combos pay double, triple, up to x8.', FIELD.width / 2, 246);
  ctx.fillText('A Forge Hulk guards every 5th wave.', FIELD.width / 2, 268);

  panel(ctx, FIELD.width / 2 - 250, 300, 500, 92);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 15px monospace';
  ctx.fillText('ARROWS / WASD — fly      SPACE / CLICK — fire', FIELD.width / 2, 330);
  ctx.fillText('P — pause      H — help      M — sound ' + (muted ? 'OFF' : 'ON'), FIELD.width / 2, 356);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 20px monospace';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', FIELD.width / 2, 378);

  if (state.best > 0) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`BEST SCORE  ${state.best}`, FIELD.width / 2, 540);
  }
  ctx.fillStyle = 'rgba(143, 179, 217, 0.7)';
  ctx.font = '12px monospace';
  ctx.fillText('An original arcade game — static files, no network, synth sound.', FIELD.width / 2, FIELD.height - 18);
}

function drawHelp(ctx) {
  dimScreen(ctx);
  panel(ctx, FIELD.width / 2 - 300, 90, 600, 460);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 28px monospace';
  ctx.fillText('HOW TO PLAY', FIELD.width / 2, 140);
  const lines = [
    ['Fly', 'Arrows or WASD. Your skiff has real drift — feather the keys.'],
    ['Fire', 'Hold Space, Z, or the mouse button. Bolts fly where you point.'],
    ['Rocks', 'Large rocks split into two smaller ones. Small rocks pay 30.'],
    ['Shards', 'Gold diamonds are salvage: 25 points each, and they feed combos.'],
    ['Near miss', 'Skim a rock without touching it: +25 and the combo climbs.'],
    ['Combo', 'Hits within 3 seconds stack the multiplier, up to x8.'],
    ['Power-ups', 'S shield · R rapid fire · M magnet — each lasts 10–12 seconds.'],
    ['Drones', 'Magenta shard drones weave down from wave 2. Worth 150.'],
    ['Forge Hulk', 'Every 5th wave a huge Hulk arrives and fires radial bursts.'],
    ['Lives', 'Three skiffs. A hit costs one — unless a shield eats it.'],
  ];
  ctx.textAlign = 'left';
  let y = 176;
  for (const [head, body] of lines) {
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(head, FIELD.width / 2 - 272, y);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '13px monospace';
    ctx.fillText(body, FIELD.width / 2 - 272 + 108, y);
    y += 30;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 16px monospace';
  ctx.fillText('PRESS H OR ESC TO RETURN', FIELD.width / 2, 516);
}

function drawPause(ctx) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 40px monospace';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '16px monospace';
  ctx.fillText('P or Esc to resume · R to restart · H for help', FIELD.width / 2, FIELD.height / 2 + 24);
}

function drawGameOver(ctx, state, isNewBest) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.red;
  ctx.font = 'bold 52px monospace';
  ctx.shadowColor = 'rgba(255, 77, 94, 0.7)';
  ctx.shadowBlur = 20;
  ctx.fillText('GAME OVER', FIELD.width / 2, 180);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 17px monospace';
  ctx.fillText(state.deathReason || 'The drift claims another skiff.', FIELD.width / 2, 216);

  panel(ctx, FIELD.width / 2 - 230, 250, 460, 190);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 13px monospace';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 282);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 46px monospace';
  ctx.fillText(String(state.score), FIELD.width / 2, 332);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '13px monospace';
  const stats = `WAVE ${state.wave}   ·   ROCKS ${state.rocksDestroyed}   ·   SHARDS ${state.shardsCollected}   ·   NEAR MISSES ${state.nearMisses}`;
  ctx.fillText(stats, FIELD.width / 2, 366);
  ctx.fillStyle = isNewBest ? PALETTE.green : PALETTE.hudDim;
  ctx.font = 'bold 15px monospace';
  ctx.fillText(isNewBest ? '★ NEW BEST SCORE ★' : `BEST ${state.best}`, FIELD.width / 2, 398);

  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 20px monospace';
  ctx.fillText('PRESS R OR ENTER TO FLY AGAIN', FIELD.width / 2, 490);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '14px monospace';
  ctx.fillText('Instant restart — the field is already waiting.', FIELD.width / 2, 518);
}

export function drawGame(ctx, state, screen, muted, isNewBest) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state);

  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, state, muted);
    ctx.restore();
    return;
  }

  for (const shard of state.shards) drawShard(ctx, shard);
  for (const powerup of state.powerups) drawPowerup(ctx, powerup);
  for (const rock of state.asteroids) drawAsteroid(ctx, rock);
  for (const drone of state.drones) drawDrone(ctx, drone);
  if (state.hulk) drawHulk(ctx, state.hulk);

  ctx.fillStyle = PALETTE.cyan;
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(55, 230, 255, 0.35)';
    ctx.fillRect(b.x - 1.5, b.y + 4, 3, 12);
    ctx.fillStyle = PALETTE.cyan;
  }
  ctx.fillStyle = PALETTE.orange;
  for (const b of state.enemyBullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const p = state.player;
  if (p.alive) {
    if (p.shield > 0) {
      ctx.strokeStyle = 'rgba(55, 230, 255, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
    }
    const ghost = p.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    drawSkiff(ctx, p.x, p.y, p.angle, 1, p.thrusting, ghost);
  }

  drawParticles(ctx, state);
  if (screen !== SCREEN_OVER) drawPopups(ctx, state);
  drawHud(ctx, state);
  drawActivePowerups(ctx, state);

  if (state.waveBanner > 0) {
    drawBanner(ctx, state.waveBannerText, state.wave === 1 ? 'Blast rocks · scoop shards · don’t get hit' : '', Math.min(1, state.waveBanner));
  }
  if (state.bossBanner > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.bossBanner);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.red;
    ctx.font = 'bold 26px monospace';
    ctx.fillText('⚠ FORGE HULK INBOUND ⚠', FIELD.width / 2, FIELD.hudHeight + 60);
    ctx.restore();
  }
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 240, 200, ${state.flash * 0.5})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  if (screen === SCREEN_PAUSE) drawPause(ctx);
  else if (screen === SCREEN_HELP) drawHelp(ctx);
  else if (screen === SCREEN_OVER) drawGameOver(ctx, state, isNewBest);
  ctx.restore();
}
