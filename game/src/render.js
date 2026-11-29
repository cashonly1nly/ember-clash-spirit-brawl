// Ember Clash renderer: the shrine arena at sunset, the two spirit fighters,
// hit sparks, dust, floating damage numbers and the HUD. All art is drawn in code.
import { STAGE, ARENA, ROUND } from './config.js';
import { paletteFor } from './fighters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_SELECT = 'select';
export const SCREEN_HOWTO = 'howto';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_RESULTS = 'results';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawArena(ctx, time) {
  const { w, h } = STAGE;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, ARENA.skyTop);
  sky.addColorStop(0.45, ARENA.skyMid);
  sky.addColorStop(0.75, ARENA.skyLow);
  sky.addColorStop(1, '#3d2b3f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // Sun, low and warm.
  ctx.fillStyle = ARENA.sun;
  ctx.beginPath();
  ctx.arc(700, 300, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,217,160,0.25)';
  ctx.beginPath();
  ctx.arc(700, 300, 86, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,190,160,0.35)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((time * 0.12 + i * 260) % (w + 200)) - 100;
    const cy = 70 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40, cy + 6, 50, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mountains.
  ctx.fillStyle = ARENA.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.lineTo(180, 210); ctx.lineTo(360, 360);
  ctx.lineTo(560, 240); ctx.lineTo(760, 360);
  ctx.lineTo(900, 260); ctx.lineTo(960, 360);
  ctx.lineTo(960, 460); ctx.lineTo(0, 460);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ARENA.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, 400);
  ctx.lineTo(240, 300); ctx.lineTo(480, 400);
  ctx.lineTo(720, 310); ctx.lineTo(960, 400);
  ctx.lineTo(960, 470); ctx.lineTo(0, 470);
  ctx.closePath();
  ctx.fill();
  drawTorii(ctx, 88, 330, 0.9);
  drawTorii(ctx, 872, 330, 0.9);
  // Lanterns on posts.
  drawLantern(ctx, 150, 392, time);
  drawLantern(ctx, 810, 392, time);
  // Ground.
  ctx.fillStyle = ARENA.ground;
  ctx.fillRect(0, STAGE.floor, w, h - STAGE.floor);
  ctx.fillStyle = ARENA.groundTop;
  ctx.fillRect(0, STAGE.floor, w, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 8; i += 1) ctx.fillRect(40 + i * 115, STAGE.floor + 26 + (i % 3) * 18, 70, 3);
  // Falling ember petals.
  ctx.fillStyle = 'rgba(255,180,90,0.7)';
  for (let i = 0; i < 14; i += 1) {
    const px = (i * 173 + time * 0.35) % w;
    const py = (i * 97 + time * 0.9) % 430;
    ctx.beginPath();
    ctx.arc(px, py, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTorii(ctx, x, y, s) {
  ctx.fillStyle = ARENA.toriiDark;
  ctx.fillRect(x - 52 * s, y - 78 * s, 10 * s, 78 * s);
  ctx.fillRect(x + 42 * s, y - 78 * s, 10 * s, 78 * s);
  ctx.fillStyle = ARENA.torii;
  ctx.fillRect(x - 66 * s, y - 88 * s, 132 * s, 12 * s);
  ctx.fillRect(x - 56 * s, y - 64 * s, 112 * s, 9 * s);
  ctx.fillStyle = '#2b1a2e';
  ctx.fillRect(x - 12 * s, y - 102 * s, 24 * s, 16 * s);
}

function drawLantern(ctx, x, y, time) {
  const flicker = 0.85 + Math.sin(time * 0.15 + x) * 0.15;
  ctx.fillStyle = '#241a20';
  ctx.fillRect(x - 3, y - 58, 6, 58);
  ctx.fillStyle = `rgba(255,179,71,${flicker})`;
  ctx.beginPath();
  ctx.ellipse(x, y - 66, 13, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,179,71,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y - 66, 26, 30, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Draw one fighter. `tinted` marks a mirror match.
export function drawFighter(ctx, f, tinted, time) {
  const pal = paletteFor(f.defId, tinted);
  const h = f.crouching || f.state === 'crouch' ? f.def.crouchHeight : f.def.height;
  const w = f.def.width;
  const top = f.y - h;
  const cx = f.x;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(time * 0.08 + f.id * 2) * 2 : 0;
  const crouchDrop = f.crouching ? 14 : 0;
  ctx.save();
  if (f.state === 'ko') {
    ctx.translate(cx, f.y - 12);
    ctx.rotate(dir * 1.35);
    ctx.translate(-cx, -(f.y - 12));
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, STAGE.floor + 6, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail (behind body), sways with the walk.
  const wag = Math.sin(time * 0.12 + f.id) * 6 + (f.state === 'walk' ? Math.sin(time * 0.3) * 8 : 0);
  ctx.strokeStyle = pal.tail;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - dir * w * 0.32, f.y - 52 - crouchDrop * 0.5);
  ctx.quadraticCurveTo(cx - dir * (w * 0.8), f.y - 70 + wag, cx - dir * (w * 0.95), f.y - 92 + wag);
  ctx.stroke();
  ctx.strokeStyle = pal.tailTip;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx - dir * (w * 0.88), f.y - 86 + wag);
  ctx.lineTo(cx - dir * (w * 0.95), f.y - 92 + wag);
  ctx.stroke();
  // Legs.
  const legSwing = f.state === 'walk' ? Math.sin(time * 0.35 + f.id) * 10 : 0;
  ctx.strokeStyle = pal.bodyDark;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cx - 8, f.y - 46 - crouchDrop * 0.5);
  ctx.lineTo(cx - 10 + legSwing, f.y);
  ctx.moveTo(cx + 8, f.y - 46 - crouchDrop * 0.5);
  ctx.lineTo(cx + 10 - legSwing, f.y);
  ctx.stroke();
  // Body.
  const flash = f.flash > 0;
  ctx.fillStyle = flash ? '#ffffff' : pal.body;
  rr(ctx, cx - w / 2, top + 26 - crouchDrop * 0.4 + bob, w, h - 26 - (h - 26) * 0 + crouchDrop * 0.4 - 20, 14);
  ctx.fill();
  // Belly.
  ctx.fillStyle = flash ? '#ffffff' : pal.belly;
  rr(ctx, cx - w / 2 + 8 + (dir < 0 ? 6 : 0), top + 40 - crouchDrop * 0.4 + bob, w - 16, 34, 10);
  ctx.fill();
  // Head.
  const hy = top + 2 + bob;
  ctx.fillStyle = flash ? '#ffffff' : pal.body;
  ctx.beginPath();
  ctx.arc(cx + dir * 4, hy + 12, 21, 0, Math.PI * 2);
  ctx.fill();
  // Ears: fox tall and pointed, wolf shorter and wider (height differs by def).
  const earH = f.defId === 'ember' ? 26 : 18;
  ctx.fillStyle = flash ? '#ffffff' : pal.ear;
  ctx.beginPath();
  ctx.moveTo(cx - 14, hy + 2);
  ctx.lineTo(cx - 18, hy - earH);
  ctx.lineTo(cx - 4, hy - 4);
  ctx.closePath();
  ctx.moveTo(cx + 12, hy + 2);
  ctx.lineTo(cx + 18, hy - earH + 2);
  ctx.lineTo(cx + 26, hy - 2);
  ctx.closePath();
  ctx.fill();
  // Snout + eye.
  ctx.fillStyle = flash ? '#ffffff' : pal.belly;
  ctx.beginPath();
  ctx.ellipse(cx + dir * 16, hy + 16, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.eye;
  ctx.beginPath();
  ctx.arc(cx + dir * 8, hy + 8, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // Arms: extended during an attack, guard up while blocking.
  const armY = top + 44 - crouchDrop * 0.4 + bob;
  ctx.strokeStyle = flash ? '#ffffff' : pal.body;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  if (f.state === 'attack' && f.attack) {
    const reach = f.attack.key === 'kick' ? 0 : f.attack.key === 'sweep' ? 0 : 1;
    const ext = f.attack.phase === 'active' ? 46 : f.attack.phase === 'startup' ? 18 : 26;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 10, armY);
    ctx.lineTo(cx + dir * (10 + ext * reach), armY + (f.attack.key === 'sweep' ? 22 : -4));
    ctx.stroke();
    // Kick leg extends instead.
    if (f.attack.key === 'kick' || f.attack.key === 'sweep') {
      ctx.strokeStyle = flash ? '#ffffff' : pal.bodyDark;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx + dir * 6, f.y - 30);
      ctx.lineTo(cx + dir * (6 + ext + 12), f.y - (f.attack.key === 'sweep' ? 6 : 34));
      ctx.stroke();
    }
  } else if (f.blocking) {
    ctx.beginPath();
    ctx.moveTo(cx + dir * 8, armY);
    ctx.lineTo(cx + dir * 20, armY - 16);
    ctx.moveTo(cx + dir * 8, armY + 8);
    ctx.lineTo(cx + dir * 20, armY - 6);
    ctx.stroke();
  } else {
    const swing = f.state === 'walk' ? Math.sin(time * 0.35 + f.id) * 6 : 0;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 10, armY);
    ctx.lineTo(cx + dir * 16 + swing, armY + 18);
    ctx.moveTo(cx - dir * 10, armY);
    ctx.lineTo(cx - dir * 16 - swing, armY + 18);
    ctx.stroke();
  }
  // Spirit glow when the meter is full enough for a bolt.
  if (f.meter >= 25) {
    ctx.strokeStyle = pal.bolt;
    ctx.globalAlpha = 0.5 + Math.sin(time * 0.2) * 0.25;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, top + h / 2, 34 + Math.sin(time * 0.1) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawProjectiles(ctx, match) {
  for (const p of match.projectiles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(p.x - p.dir * 16, p.y, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.core;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawParticles(ctx, match) {
  for (const pt of match.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / 26);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  for (const fl of match.floaters) {
    ctx.globalAlpha = Math.max(0, fl.life / 45);
    ctx.fillStyle = fl.color;
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
}

function bar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 4);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  ctx.fillStyle = frac > 0.25 ? color : '#ff5040';
  if (flip) { rr(ctx, x + w - fw, y, fw, h, 3); ctx.fill(); }
  else { rr(ctx, x, y, fw, h, 3); ctx.fill(); }
  ctx.strokeStyle = '#fff3e0';
  ctx.lineWidth = 1.5;
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 4);
  ctx.stroke();
}

export function drawHud(ctx, match, p1Name, p2Name) {
  const { w } = STAGE;
  // Health bars.
  bar(ctx, 40, 26, 360, 20, match.p1.hp / ROUND.maxHp, '#ff5a3c', false);
  bar(ctx, w - 400, 26, 360, 20, match.p2.hp / ROUND.maxHp, '#ff5a3c', true);
  // Spirit meters.
  bar(ctx, 40, 52, 360, 10, match.p1.meter / ROUND.maxMeter, '#ffb347', false);
  bar(ctx, w - 400, 52, 360, 10, match.p2.meter / ROUND.maxMeter, '#7fd4ff', true);
  ctx.fillStyle = '#fff3e0';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(p1Name, 40, 82);
  ctx.textAlign = 'right';
  ctx.fillText(p2Name, w - 40, 82);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.textAlign = 'left';
  ctx.fillText('SPIRIT', 40, 96);
  ctx.textAlign = 'right';
  ctx.fillText('SPIRIT', w - 40, 96);
  // Timer.
  ctx.fillStyle = '#2b1a2e';
  ctx.beginPath();
  ctx.arc(w / 2, 44, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff3e0';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(match.timer / 60))), w / 2, 53);
  // Round pips.
  for (let i = 0; i < ROUND.roundsToWin; i += 1) {
    ctx.fillStyle = i < match.p1.wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(400 + i * 18, 44, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < match.p2.wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(560 - i * 18, 44, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#fff3e0';
  ctx.fillText(`ROUND ${match.round}`, w / 2, 92);
}

export function drawCenterBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color || '#ffd23e';
  ctx.fillText(text, STAGE.w / 2, 250);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#fff3e0';
    ctx.fillText(sub, STAGE.w / 2, 292);
  }
  ctx.restore();
}
