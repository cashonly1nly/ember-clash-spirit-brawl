// Screens for Ember Clash: title, character select, how-to, pause and results.
// Each draw function returns the clickable buttons on that screen so main.js can
// route mouse clicks, and so the staged screenshots can reuse the same art.
import { STAGE } from './config.js';
import { FIGHTERS, FIGHTER_IDS } from './fighters.js';
import { drawArena, drawFighter, drawHud } from './render.js';

export function button(ctx, x, y, w, h, label, hover, accent) {
  ctx.fillStyle = hover ? (accent || '#ffd23e') : 'rgba(43,26,46,0.85)';
  ctx.strokeStyle = accent || '#ffd23e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hover ? '#2b1a2e' : '#fff3e0';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
  return { x, y, w, h, label };
}

export function drawTitle(ctx, time, hover) {
  drawArena(ctx, time);
  ctx.fillStyle = 'rgba(20,10,30,0.45)';
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 76px sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 20;
  ctx.fillText('EMBER CLASH', STAGE.w / 2, 150);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3e0';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('— Spirit Brawl —', STAGE.w / 2, 196);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('Ember the fox spirit vs Frost the wolf spirit. Best of 3 rounds, 60 seconds each.', STAGE.w / 2, 232);
  ctx.fillText('Two players, one keyboard — or take on the CPU.', STAGE.w / 2, 258);
  const buttons = [];
  buttons.push(button(ctx, 330, 300, 300, 52, '2 PLAYERS', hover === '2p', '#ff8c42'));
  buttons.push(button(ctx, 330, 364, 300, 52, 'VS CPU', hover === 'cpu', '#7fd4ff'));
  buttons.push(button(ctx, 330, 428, 300, 52, 'HOW TO PLAY', hover === 'howto'));
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(255,243,224,0.75)';
  ctx.fillText('P / Esc pause · M mute · Enter confirm', STAGE.w / 2, 512);
  return buttons;
}

// Character select. `p1`, `p2` are chosen ids (or null); `cursor` is which player
// is picking; `mode` is '2p' or 'cpu'. Returns { cards, confirm } click targets.
export function drawSelect(ctx, time, p1, p2, cursor, mode, hover) {
  drawArena(ctx, time);
  ctx.fillStyle = 'rgba(20,10,30,0.55)';
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('CHOOSE YOUR SPIRIT', STAGE.w / 2, 78);
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#fff3e0';
  ctx.fillText(cursor === 1 ? 'Player 1 — pick your fighter' : mode === 'cpu' ? 'CPU picks…' : 'Player 2 — pick your fighter', STAGE.w / 2, 112);
  const cards = [];
  FIGHTER_IDS.forEach((id, i) => {
    const x = 230 + i * 280;
    const y = 130;
    const w = 220;
    const h = 280;
    const def = FIGHTERS[id];
    const pickedBy = (p1 === id ? 1 : 0) + (p2 === id ? 2 : 0);
    ctx.fillStyle = hover === id ? 'rgba(255,210,62,0.25)' : 'rgba(43,26,46,0.9)';
    ctx.strokeStyle = pickedBy ? '#ffd23e' : '#8a6d8f';
    ctx.lineWidth = pickedBy ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();
    // Fighter portrait, drawn by the real renderer on a stand-in body.
    const ghost = { defId: id, def, x: x + w / 2, y: y + 190, facing: 1, state: 'idle', stateFrame: 0, crouching: false, blocking: false, meter: 30, flash: 0, id: i + 1, attack: null };
    drawFighter(ctx, ghost, false, time);
    ctx.fillStyle = '#fff3e0';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(def.name, x + w / 2, y + 218);
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(def.title, x + w / 2, y + 240);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = 'rgba(255,243,224,0.85)';
    wrapText(ctx, def.desc, x + w / 2, y + 258, w - 24, 16);
    if (pickedBy === 1) tag(ctx, x + 10, y + 10, 'P1');
    if (pickedBy === 2) tag(ctx, x + w - 52, y + 10, mode === 'cpu' ? 'CPU' : 'P2');
    if (pickedBy === 3) tag(ctx, x + w - 52, y + 10, 'P1+P2');
    cards.push({ x, y, w, h, id });
  });
  let confirm = null;
  if (p1 && p2) {
    confirm = button(ctx, 380, 432, 200, 48, 'FIGHT!', hover === 'fight', '#ff5a3c');
  }
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(255,243,224,0.7)';
  ctx.fillText('Click a card to pick · same fighter twice gets a tint so you can tell them apart', STAGE.w / 2, 500);
  return { cards, confirm };
}

function tag(ctx, x, y, text) {
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.roundRect(x, y, 42, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#2b1a2e';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, x + 21, y + 16);
}

function wrapText(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  const lines = [''];
  for (const word of words) {
    const test = (lines[lines.length - 1] + ' ' + word).trim();
    if (ctx.measureText(test).width > maxW && lines[lines.length - 1] !== '') lines.push(word);
    else lines[lines.length - 1] = test;
  }
  lines.forEach((line, i) => ctx.fillText(line, cx, y + i * lh));
}

export function drawHowto(ctx, hover) {
  drawArena(ctx, 0);
  ctx.fillStyle = 'rgba(20,10,30,0.6)';
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('HOW TO PLAY', STAGE.w / 2, 70);
  const rows = [
    ['Move', 'P1: A / D', 'P2: ← / →'],
    ['Jump', 'P1: W', 'P2: ↑'],
    ['Crouch', 'P1: S', 'P2: ↓'],
    ['Jab (fast, short)', 'P1: F', 'P2: J'],
    ['Kick (long, heavy)', 'P1: G', 'P2: K'],
    ['Tail sweep (low, knocks down)', 'P1: S + G', 'P2: ↓ + K'],
    ['Spirit bolt (25 spirit)', 'P1: H', 'P2: L'],
    ['Dash', 'Tap toward twice', 'Tap toward twice'],
  ];
  ctx.font = '17px sans-serif';
  rows.forEach((r, i) => {
    const y = 116 + i * 34;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)';
    ctx.fillRect(120, y - 22, 720, 30);
    ctx.fillStyle = '#ffd23e';
    ctx.textAlign = 'left';
    ctx.fillText(r[0], 140, y);
    ctx.fillStyle = '#fff3e0';
    ctx.fillText(r[1], 430, y);
    ctx.fillText(r[2], 660, y);
  });
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.textAlign = 'center';
  ctx.fillText('Block: hold AWAY from your foe. Crouch-block stops sweeps. Blocked hits chip and push you back.', STAGE.w / 2, 400);
  ctx.fillText('Bolts clash and cancel mid-air. Meter builds as you deal and take damage. Best of 3 rounds, 60s each.', STAGE.w / 2, 426);
  const back = button(ctx, 380, 452, 200, 46, 'BACK', hover === 'back');
  return [back];
}

export function drawPause(ctx, hover) {
  ctx.fillStyle = 'rgba(10,5,20,0.7)';
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('PAUSED', STAGE.w / 2, 190);
  const buttons = [];
  buttons.push(button(ctx, 330, 240, 300, 52, 'RESUME', hover === 'resume', '#7fd4ff'));
  buttons.push(button(ctx, 330, 304, 300, 52, 'QUIT TO TITLE', hover === 'quit', '#ff5a3c'));
  ctx.font = '14px sans-serif';
  ctx.fillStyle = 'rgba(255,243,224,0.8)';
  ctx.fillText('P / Esc resume · M mute', STAGE.w / 2, 400);
  return buttons;
}

export function drawResults(ctx, match, p1Name, p2Name, hover) {
  drawArena(ctx, 0);
  ctx.fillStyle = 'rgba(20,10,30,0.6)';
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  const winnerName = match.matchWinner === match.p1 ? p1Name : p2Name;
  const winner = match.matchWinner;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(`${winnerName.toUpperCase()} WINS!`, STAGE.w / 2, 160);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#fff3e0';
  ctx.fillText(`"${winner.def.quote}"`, STAGE.w / 2, 200);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`${match.p1.wins} — ${match.p2.wins}`, STAGE.w / 2, 250);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText(`${p1Name}  vs  ${p2Name}`, STAGE.w / 2, 282);
  const buttons = [];
  buttons.push(button(ctx, 250, 330, 200, 52, 'REMATCH', hover === 'rematch', '#ff8c42'));
  buttons.push(button(ctx, 510, 330, 200, 52, 'TITLE', hover === 'title', '#7fd4ff'));
  return buttons;
}

export { drawHud };
