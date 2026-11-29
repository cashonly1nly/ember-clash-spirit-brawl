// CPU opponent for VS CPU mode. A simple readable brain: close the distance, poke
// when in range, block when the foe winds up, jump over sweeps sometimes, and spend
// meter on a spirit bolt when it has some. Difficulty only tunes reaction and aggression.
import { MOVES } from './config.js';

export function makeCpu(difficulty) {
  return {
    difficulty: difficulty || 'normal',
    thinkEvery: difficulty === 'easy' ? 14 : difficulty === 'hard' ? 6 : 9,
    frame: 0,
    plan: null,
    aggression: difficulty === 'easy' ? 0.45 : difficulty === 'hard' ? 0.85 : 0.65,
  };
}

function rand(cpu, p) {
  return Math.random() < p * cpu.aggression;
}

// Decide this frame's input for `me` against `foe`. Returns the same input shape
// the engine takes: { toward, away, down, jump, dashDir, attack }.
export function cpuInput(cpu, me, foe, match) {
  cpu.frame += 1;
  const out = { toward: false, away: false, down: false, jump: false, dashDir: 0, attack: null };
  if (match.phase !== 'fight') return out;
  if (me.state === 'hitstun' || me.state === 'blockstun' || me.state === 'knockdown' || me.state === 'attack' || me.state === 'ko') return out;
  const dist = Math.abs(foe.x - me.x);
  const foeAttacking = foe.state === 'attack' && foe.attack && foe.attack.phase !== 'recovery';
  const foeWindingUp = foeAttacking && foe.attack.phase === 'startup';

  if (cpu.frame % cpu.thinkEvery === 0) {
    cpu.plan = null;
    // Block a telegraphed attack, especially a sweep (crouch-block it).
    if (foeWindingUp && rand(cpu, 0.75)) {
      cpu.plan = foe.attack.key === 'sweep' ? 'crouchBlock' : 'block';
    } else if (dist > 240 && me.meter >= 25 && rand(cpu, 0.5)) {
      cpu.plan = 'bolt';
    } else if (dist > MOVES.kick.reach + 30) {
      cpu.plan = rand(cpu, 0.25) ? 'dash' : 'approach';
    } else if (dist <= MOVES.jab.reach + 10) {
      cpu.plan = rand(cpu, 0.6) ? 'jab' : 'kick';
    } else if (dist <= MOVES.kick.reach + 10) {
      cpu.plan = rand(cpu, 0.7) ? 'kick' : 'sweep';
    } else if (dist <= MOVES.sweep.reach + 10) {
      cpu.plan = 'sweep';
    } else if (rand(cpu, 0.2)) {
      cpu.plan = 'jumpIn';
    } else {
      cpu.plan = 'approach';
    }
  }

  const plan = cpu.plan;
  if (plan === 'block') { out.away = true; return out; }
  if (plan === 'crouchBlock') { out.away = true; out.down = true; return out; }
  if (plan === 'bolt') { out.attack = 'bolt'; cpu.plan = null; return out; }
  if (plan === 'jab') { out.attack = 'jab'; cpu.plan = null; return out; }
  if (plan === 'kick') { out.attack = 'kick'; cpu.plan = null; return out; }
  if (plan === 'sweep') { out.down = true; out.attack = 'sweep'; cpu.plan = null; return out; }
  if (plan === 'dash') { out.dashDir = foe.x > me.x ? 1 : -1; cpu.plan = null; return out; }
  if (plan === 'jumpIn') { out.jump = true; out.toward = true; cpu.plan = null; return out; }
  // approach: walk toward the foe, occasionally hop a sweep.
  out.toward = true;
  if (foe.attack && foe.attack.key === 'sweep' && foe.attack.phase === 'startup' && rand(cpu, 0.5)) out.jump = true;
  return out;
}
