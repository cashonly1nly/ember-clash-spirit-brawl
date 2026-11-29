// Ember Clash — Spirit Brawl: screens, game loop and wiring.
// Title -> character select -> fight (best of 3, 60s rounds) -> results.
// ?shot=fight|bolt|select|ko renders one frozen staged scene for screenshots.
import { STAGE } from './config.js';
import { makeMatch, stepMatch, resetRound, addSparks, addDust } from './engine.js';
import { makeCpu, cpuInput } from './ai.js';
import { createInput, attachInput, p1Input, p2Input, clickedIn, hoverIn, endFrame } from './input.js';
import { drawArena, drawFighter, drawProjectiles, drawParticles, drawHud, drawCenterBanner, SCREEN_TITLE, SCREEN_SELECT, SCREEN_HOWTO, SCREEN_FIGHT, SCREEN_PAUSE, SCREEN_RESULTS } from './render.js';
import { drawTitle, drawSelect, drawHowto, drawPause, drawResults } from './screens.js';
import { stageShot } from './shots.js';
import { sfx, startMusic, stopMusic, setMuted, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = STAGE.w;
canvas.height = STAGE.h;

const input = createInput();
attachInput(input, canvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotMode = !!shotName;

let screen = SCREEN_TITLE;
let mode = '2p'; // '2p' | 'cpu'
let selP1 = null;
let selP2 = null;
let selCursor = 1;
let cpu = makeCpu('normal');
let match = makeMatch('ember', 'frost');
let time = 0;
let lastPhase = null;
let paused = false;
let shotStaged = null;

function p1Name() { return match.p1.def.name; }
function p2Name() { return match.p2.def.name; }
function mirror() { return match.p1.defId === match.p2.defId; }

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startFight() {
  match = makeMatch(selP1, selP2);
  cpu = makeCpu('normal');
  screen = SCREEN_FIGHT;
  lastPhase = null;
  startMusic();
  announce(`Round 1. ${p1Name()} versus ${p2Name()}. Fight!`);
}

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'hit') {
      addSparks(match, ev.x, ev.y, '#ffd23e', ev.key === 'kick' ? 16 : 10);
      if (ev.key === 'kick') sfx.kick();
      else if (ev.key === 'sweep') sfx.sweep();
      else if (ev.key === 'bolt') sfx.bolt();
      else sfx.jab();
    } else if (ev.type === 'block') {
      addSparks(match, ev.x, ev.y, '#9fd8ff', 8);
      sfx.block();
    } else if (ev.type === 'clash') {
      addSparks(match, ev.x, ev.y, '#ffffff', 22);
      sfx.clash();
    } else if (ev.type === 'bolt') {
      sfx.bolt();
    } else if (ev.type === 'jump') {
      addDust(match, ev.x, ev.y, 5);
      sfx.jump();
    } else if (ev.type === 'dash') {
      addDust(match, ev.x, ev.y, 6);
      sfx.dash();
    } else if (ev.type === 'ko') {
      addSparks(match, ev.x, ev.y, '#ffd23e', 30);
      sfx.ko();
      announce(`${match.winner === match.p1 ? p1Name() : p2Name()} takes the round!`);
    }
  }
}

function stepGame() {
  if (screen !== SCREEN_FIGHT || paused) return;
  if (match.phase === 'matchEnd') {
    screen = SCREEN_RESULTS;
    sfx.win();
    announce(`${match.matchWinner === match.p1 ? p1Name() : p2Name()} wins the match!`);
    return;
  }
  const i1 = p1Input(input, match.p1.facing);
  const i2 = mode === 'cpu' ? cpuInput(cpu, match.p2, match.p1, match) : p2Input(input, match.p2.facing);
  const events = stepMatch(match, { p1: i1, p2: i2 });
  handleEvents(events);
  if (match.phase === 'intro' && lastPhase !== 'intro') sfx.round();
  lastPhase = match.phase;
}

function hoverLabel(buttons) {
  for (const b of buttons) {
    if (hoverIn(input, b.x, b.y, b.w, b.h)) return b.label === '2 PLAYERS' ? '2p' : b.label === 'VS CPU' ? 'cpu' : b.label === 'HOW TO PLAY' ? 'howto' : b.label === 'FIGHT!' ? 'fight' : b.label === 'BACK' ? 'back' : b.label === 'RESUME' ? 'resume' : b.label === 'QUIT TO TITLE' ? 'quit' : b.label === 'REMATCH' ? 'rematch' : b.label === 'TITLE' ? 'title' : null;
  }
  return null;
}

function clickButtons(buttons, action) {
  for (const b of buttons) {
    if (clickedIn(input, b.x, b.y, b.w, b.h)) { action(b); return true; }
  }
  return false;
}

function updateScreens() {
  if (input.paused && screen === SCREEN_FIGHT) {
    paused = !paused;
    input.paused = false;
    if (paused) { screen = SCREEN_PAUSE; stopMusic(); }
    return;
  }
  if (input.paused && screen === SCREEN_PAUSE) {
    paused = false;
    screen = SCREEN_FIGHT;
    input.paused = false;
    startMusic();
    return;
  }
  if (input.muted) setMuted(true);
  if (screen === SCREEN_TITLE) {
    const hover = hoverLabel(lastButtons);
    if (input.confirm) { mode = '2p'; selP1 = null; selP2 = null; selCursor = 1; screen = SCREEN_SELECT; sfx.select(); }
    clickButtons(lastButtons, (b) => {
      unlockAudio();
      sfx.select();
      if (b.label === '2 PLAYERS') { mode = '2p'; selP1 = null; selP2 = null; selCursor = 1; screen = SCREEN_SELECT; }
      else if (b.label === 'VS CPU') { mode = 'cpu'; selP1 = null; selP2 = null; selCursor = 1; screen = SCREEN_SELECT; }
      else if (b.label === 'HOW TO PLAY') screen = SCREEN_HOWTO;
    });
  } else if (screen === SCREEN_SELECT) {
    clickButtons(lastCards, (c) => {
      unlockAudio();
      sfx.select();
      if (selCursor === 1) {
        selP1 = c.id;
        if (mode === 'cpu') { selP2 = c.id === 'ember' ? 'frost' : 'ember'; selCursor = 2; }
        else selCursor = 2;
      } else {
        selP2 = c.id;
      }
    });
    if (lastConfirm && clickedIn(input, lastConfirm.x, lastConfirm.y, lastConfirm.w, lastConfirm.h)) {
      unlockAudio();
      sfx.select();
      startFight();
    }
    if (input.confirm && selP1 && selP2) startFight();
  } else if (screen === SCREEN_HOWTO) {
    clickButtons(lastButtons, () => { sfx.select(); screen = SCREEN_TITLE; });
    if (input.confirm) screen = SCREEN_TITLE;
  } else if (screen === SCREEN_PAUSE) {
    clickButtons(lastButtons, (b) => {
      sfx.select();
      if (b.label === 'RESUME') { paused = false; screen = SCREEN_FIGHT; startMusic(); }
      else if (b.label === 'QUIT TO TITLE') { paused = false; screen = SCREEN_TITLE; }
    });
  } else if (screen === SCREEN_RESULTS) {
    clickButtons(lastButtons, (b) => {
      sfx.select();
      if (b.label === 'REMATCH') startFight();
      else if (b.label === 'TITLE') screen = SCREEN_TITLE;
    });
    if (input.confirm) startFight();
  }
}

let lastButtons = [];
let lastCards = [];
let lastConfirm = null;

function draw() {
  ctx.save();
  const shakeX = match.shake > 0.5 ? (Math.random() - 0.5) * match.shake : 0;
  const shakeY = match.shake > 0.5 ? (Math.random() - 0.5) * match.shake : 0;
  if (screen === SCREEN_FIGHT || screen === SCREEN_PAUSE) {
    ctx.translate(shakeX, shakeY);
    drawArena(ctx, time);
    const tint = mirror();
    drawFighter(ctx, match.p1, tint && match.p1.defId === match.p2.defId, time);
    drawFighter(ctx, match.p2, tint && match.p1.defId === match.p2.defId, time);
    drawProjectiles(ctx, match);
    drawParticles(ctx, match);
    ctx.restore();
    ctx.save();
    drawHud(ctx, match, p1Name(), p2Name());
    if (match.phase === 'intro') {
      drawCenterBanner(ctx, `ROUND ${match.round}`, 'FIGHT!', '#ffd23e');
    } else if (match.phase === 'ko' || (match.phase === 'roundEnd' && match.winner)) {
      drawCenterBanner(ctx, 'K.O.!', `${match.winner === match.p1 ? p1Name() : p2Name()} takes the round`, '#ff5a3c');
    } else if (match.phase === 'roundEnd' && !match.winner) {
      drawCenterBanner(ctx, 'DRAW', 'Nobody takes the round', '#fff3e0');
    }
    if (screen === SCREEN_PAUSE) {
      lastButtons = drawPause(ctx, hoverLabel([]) || null);
    }
    ctx.restore();
    return;
  }
  ctx.restore();
  if (screen === SCREEN_TITLE) {
    lastButtons = drawTitle(ctx, time, hoverLabel(lastButtons));
  } else if (screen === SCREEN_SELECT) {
    const res = drawSelect(ctx, time, selP1, selP2, selCursor, mode, hoverLabel(lastButtons));
    lastCards = res.cards;
    lastConfirm = res.confirm;
    lastButtons = [];
  } else if (screen === SCREEN_HOWTO) {
    lastButtons = drawHowto(ctx, hoverLabel(lastButtons));
  } else if (screen === SCREEN_RESULTS) {
    lastButtons = drawResults(ctx, match, p1Name(), p2Name(), hoverLabel(lastButtons));
  }
}

function frame() {
  time += 1;
  if (shotMode) {
    // Frozen staged scene: draw once per frame, never advance the engine.
    draw();
    endFrame(input);
    requestAnimationFrame(frame);
    return;
  }
  updateScreens();
  stepGame();
  draw();
  endFrame(input);
  requestAnimationFrame(frame);
}

// Screenshot mode: stage the scene once, then freeze on it.
if (shotMode) {
  const staged = stageShot(shotName, makeMatch('ember', 'frost'));
  match = staged.match;
  if (shotName === 'select') {
    screen = SCREEN_SELECT;
    selP1 = 'ember';
    selP2 = 'frost';
    selCursor = 2;
  } else {
    screen = SCREEN_FIGHT;
    if (shotName === 'ko') match.phase = 'ko';
  }
  // Pre-seed select hover state so the scene reads well.
  requestAnimationFrame(frame);
} else {
  requestAnimationFrame(frame);
}
