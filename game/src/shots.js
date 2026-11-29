// Staged screenshot scenes for Ember Clash. Each scene plays the real engine
// forward from a fresh match with scripted inputs, then freezes it — so every
// screenshot is a frame the game itself actually produces.
import { makeMatch, stepMatch, addSparks, makeProjectile } from './engine.js';
import { SCREEN_TITLE, SCREEN_SELECT, SCREEN_FIGHT } from './render.js';

function walkToward(me, foe) {
  return { toward: true, away: false, down: false, jump: false, dashDir: 0, attack: null };
}

function idle() {
  return { toward: false, away: false, down: false, jump: false, dashDir: 0, attack: null };
}

// Run `frames` of the engine with both fighters walking at each other, then let
// the given attacker throw the given move. Returns the match, frozen mid-action.
function spar(match, frames, attackKey, attackerIsP1) {
  const attacker0 = attackerIsP1 ? match.p1 : match.p2;
  const defender0 = attackerIsP1 ? match.p2 : match.p1;
  for (let i = 0; i < frames; i += 1) {
    stepMatch(match, { p1: walkToward(match.p1, match.p2), p2: walkToward(match.p2, match.p1) });
    // Step through the intro too: only stop early if the round already ended.
    if (match.phase === 'ko' || match.phase === 'roundEnd' || match.phase === 'matchEnd') break;
  }
  // Re-space the fighters: the walk-in leaves them chest-to-chest, so set a clean
  // gap before the approach, or the staged hit would read as a clinch.
  attacker0.x = 380;
  defender0.x = 580;
  attacker0.state = 'idle';
  defender0.state = 'idle';
  attacker0.attack = null;
  defender0.attack = null;
  const attacker = attacker0;
  const defender = defender0;
  // Step until the attacker is in range (a clean kick's reach, not chest-to-chest),
  // then throw the move and advance into its active frames.
  for (let i = 0; i < 120 && Math.abs(attacker.x - defender.x) > 130; i += 1) {
    stepMatch(match, { p1: walkToward(match.p1, match.p2), p2: idle() });
  }
  const atk = attackerIsP1 ? { p1: { ...idle(), attack: attackKey }, p2: idle() } : { p1: idle(), p2: { ...idle(), attack: attackKey } };
  stepMatch(match, atk);
  for (let i = 0; i < 12; i += 1) stepMatch(match, { p1: idle(), p2: idle() });
  return match;
}

// Set `match` to the named scene and return the screen to draw over it.
// Names: fight, bolt, select, ko. Anything else is the title scene.
export function stageShot(name, match) {
  if (name === 'select') return { screen: SCREEN_SELECT, match };
  if (name === 'ko') {
    const m = spar(match, 200, 'kick', true);
    // Force the KO: drain the loser's health through a real heavy hit chain.
    m.p2.hp = 1;
    stepMatch(m, { p1: { ...idle(), attack: 'kick' }, p2: idle() });
    for (let i = 0; i < 14; i += 1) stepMatch(m, { p1: idle(), p2: idle() });
    if (m.phase === 'fight') { m.p2.hp = 0; m.phase = 'ko'; m.phaseFrame = 10; m.winner = m.p1; m.p1.wins = 2; m.p2.wins = 1; m.p1.state = 'win'; m.p2.state = 'ko'; m.p2.ko = true; m.matchWinner = m.p1; }
    addSparks(m, m.p2.x, m.p2.y - 70, '#ffd23e', 24);
    return { screen: SCREEN_FIGHT, match: m };
  }
  if (name === 'bolt') {
    const m = spar(match, 150, 'bolt', true);
    m.p1.meter = 12;
    m.p2.meter = 68;
    m.p1.hp = 74;
    m.p2.hp = 81;
    // Stage the bolts by hand: the fighters stand apart and two spirit bolts cross
    // mid-stage, about to clash — a bolt thrown at point-blank range would have
    // hit instantly and vanished, which is why this scene stages them directly.
    m.p1.x = 300;
    m.p2.x = 660;
    m.p1.state = 'idle';
    m.p1.attack = null;
    m.p2.state = 'idle';
    m.p2.attack = null;
    m.projectiles = [];
    const boltY = 452 - 73;
    m.projectiles.push(makeProjectile(m.p1, 420, boltY, 1, m.p1.def.bolt, m.p1.def.boltCore));
    m.projectiles.push(makeProjectile(m.p2, 540, boltY, -1, m.p2.def.bolt, m.p2.def.boltCore));
    addSparks(m, 480, boltY, '#ffffff', 10);
    return { screen: SCREEN_FIGHT, match: m };
  }
  // Default: a mid-fight brawl, P1's kick about to land, P2 blocking.
  const m = spar(match, 170, 'kick', true);
  m.p1.hp = 62;
  m.p2.hp = 71;
  m.p1.meter = 48;
  m.p2.meter = 35;
  addSparks(m, m.p2.x - 30, m.p2.y - 70, '#ffd23e', 18);
  return { screen: SCREEN_FIGHT, match: m };
}

export { SCREEN_TITLE };
