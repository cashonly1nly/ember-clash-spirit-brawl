// Ember Clash engine: movement, hitboxes, blocking, projectiles, rounds.
// Pure logic, no drawing and no sound: render.js draws what this produces and
// main.js turns its events into sparks, shake and sound effects.
import { STAGE, ROUND, MOVES, PROJECTILE } from './config.js';
import { fighterDef } from './fighters.js';

export const FIGHTER_STATES = ['idle', 'walk', 'jump', 'crouch', 'attack', 'blockstun', 'hitstun', 'knockdown', 'ko', 'win'];

let nextId = 1;

export function makeFighter(defId, x, facing) {
  const def = fighterDef(defId);
  return {
    id: nextId++,
    defId,
    def,
    x,
    y: STAGE.floor,
    vx: 0,
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    hp: ROUND.maxHp,
    meter: 0,
    state: 'idle',
    stateFrame: 0,
    attack: null, // { key, move, phase }
    blocking: false,
    crouching: false,
    air: false,
    dash: 0, // frames of dash left
    dashDir: 0,
    lastTapDir: 0,
    lastTapFrame: -999,
    wins: 0,
    hitBy: new Set(), // attack ids already applied this swing
    flash: 0, // white hit flash frames
    ko: false,
  };
}

export function makeProjectile(owner, x, y, dir, color, core) {
  return { owner, x, y, dir, color, core, speed: PROJECTILE.speed, dead: false, trail: 0 };
}

export function makeMatch(p1Id, p2Id) {
  const match = {
    p1: makeFighter(p1Id, 300, 1),
    p2: makeFighter(p2Id, 660, -1),
    projectiles: [],
    particles: [],
    floaters: [],
    round: 1,
    phase: 'intro', // intro | fight | ko | roundEnd | matchEnd
    phaseFrame: 0,
    timer: ROUND.timeLimit * 60,
    hitstop: 0,
    shake: 0,
    winner: null,
    matchWinner: null,
    events: [],
    time: 0,
  };
  return match;
}

export function resetRound(match) {
  const p1Id = match.p1.defId;
  const p2Id = match.p2.defId;
  const w1 = match.p1.wins;
  const w2 = match.p2.wins;
  match.p1 = makeFighter(p1Id, 300, 1);
  match.p2 = makeFighter(p2Id, 660, -1);
  match.p1.wins = w1;
  match.p2.wins = w2;
  match.projectiles = [];
  match.particles = [];
  match.floaters = [];
  match.phase = 'intro';
  match.phaseFrame = 0;
  match.timer = ROUND.timeLimit * 60;
  match.hitstop = 0;
  match.shake = 0;
  match.winner = null;
  match.events = [];
}

function facingOf(a, b) {
  return b.x >= a.x ? 1 : -1;
}

function bodyBox(f) {
  const h = f.crouching || f.state === 'crouch' ? f.def.crouchHeight : f.def.height;
  return { x: f.x - f.def.width / 2, y: f.y - h, w: f.def.width, h };
}

function attackBox(f) {
  const m = f.attack.move;
  const front = f.x + f.facing * f.def.width / 2;
  const x0 = f.facing === 1 ? front : front - m.reach;
  const y = f.y - (f.attack.key === 'sweep' ? 30 : f.def.height * 0.62);
  return { x: x0, y: y - 16, w: m.reach, h: 32 };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function startAttack(f, key) {
  const move = MOVES[key];
  if (!move) return false;
  if (key === 'bolt' && f.meter < ROUND.boltCost) return false;
  f.attack = { key, move, phase: 'startup', frame: 0, id: nextId++ };
  f.state = 'attack';
  f.stateFrame = 0;
  f.hitBy = new Set();
  if (key === 'bolt') f.meter -= ROUND.boltCost;
  return true;
}

function applyHit(match, attacker, defender, move, key) {
  const atkId = attacker.attack ? attacker.attack.id : 0;
  if (defender.hitBy.has(atkId)) return;
  defender.hitBy.add(atkId);
  const dmg = Math.round(move.damage * attacker.def.damage);
  // Blocking: hold away from the foe. A sweep is low: only a crouch-block stops it.
  const holdingAway = defender.blocking;
  const crouchBlock = holdingAway && defender.crouching;
  const blocked = holdingAway && (!move.low || crouchBlock) && defender.state !== 'jump' && !defender.air;
  if (blocked) {
    const chip = key === 'jab' ? ROUND.chipJab : key === 'kick' ? ROUND.chipKick : key === 'sweep' ? ROUND.chipSweep : ROUND.chipBolt;
    defender.hp = Math.max(0, defender.hp - chip);
    defender.state = 'blockstun';
    defender.stateFrame = 0;
    defender.blockstun = move.blockstun;
    defender.x += attacker.facing * 14;
    defender.meter = Math.min(ROUND.maxMeter, defender.meter + 3);
    match.events.push({ type: 'block', x: defender.x - attacker.facing * defender.def.width / 2, y: defender.y - defender.def.height * 0.6, chip });
    addFloater(match, defender.x, defender.y - defender.def.height - 8, 'BLOCK', '#9fd8ff');
  } else {
    defender.hp = Math.max(0, defender.hp - dmg);
    defender.meter = Math.min(ROUND.maxMeter, defender.meter + move.damage * ROUND.meterOnTake);
    attacker.meter = Math.min(ROUND.maxMeter, attacker.meter + move.damage * ROUND.meterOnDeal);
    match.hitstop = Math.max(match.hitstop, move.hitstop);
    match.shake = Math.max(match.shake, key === 'kick' ? 7 : 5);
    addFloater(match, defender.x, defender.y - defender.def.height - 8, `-${dmg}`, '#ffd23e');
    match.events.push({ type: 'hit', x: defender.x, y: defender.y - defender.def.height * 0.6, dmg, key });
    if (move.knockdown) {
      defender.state = 'knockdown';
      defender.stateFrame = 0;
      defender.knockdown = 55;
      defender.vx = attacker.facing * 5;
    } else {
      defender.state = 'hitstun';
      defender.stateFrame = 0;
      defender.hitstun = move.hitstun;
      defender.vx = attacker.facing * 2.2;
    }
    defender.flash = 5;
    defender.attack = null;
  }
  if (defender.hp <= 0) endRound(match, attacker, defender);
}

function addFloater(match, x, y, text, color) {
  match.floaters.push({ x, y, text, color, life: 45 });
}

export function spawnBolt(match, f) {
  const y = f.y - f.def.height * 0.62;
  const x = f.x + f.facing * (f.def.width / 2 + 20);
  match.projectiles.push(makeProjectile(f, x, y, f.facing, f.def.bolt, f.def.boltCore));
  match.events.push({ type: 'bolt', x, y });
}

function stepFighter(match, f, foe, input) {
  f.stateFrame += 1;
  if (f.flash > 0) f.flash -= 1;
  f.facing = facingOf(f, foe);
  f.crouching = !!input.down && !f.air && f.state !== 'attack';
  f.blocking = !!input.away && !f.air && f.state !== 'attack' && f.state !== 'hitstun' && f.state !== 'blockstun' && f.state !== 'knockdown';

  if (f.state === 'ko' || f.state === 'win') return;
  if (f.state === 'knockdown') {
    if (f.stateFrame >= (f.knockdown || 55)) { f.state = 'idle'; f.stateFrame = 0; f.vx = 0; }
    f.x += f.vx;
    f.vx *= 0.85;
    return;
  }
  if (f.state === 'hitstun') {
    if (f.stateFrame >= (f.hitstun || 12)) { f.state = 'idle'; f.stateFrame = 0; }
    f.x += f.vx;
    f.vx *= 0.8;
    return;
  }
  if (f.state === 'blockstun') {
    if (f.stateFrame >= (f.blockstun || 10)) { f.state = 'idle'; f.stateFrame = 0; }
    f.x += f.vx;
    f.vx *= 0.8;
    return;
  }
  if (f.state === 'attack') {
    const a = f.attack;
    a.frame += 1;
    if (a.phase === 'startup' && a.frame >= a.move.startup) { a.phase = 'active'; a.frame = 0; }
    else if (a.phase === 'active') {
      if (a.key === 'bolt' && a.frame === 1) spawnBolt(match, f);
      if (a.frame >= a.move.active) { a.phase = 'recovery'; a.frame = 0; }
    } else if (a.phase === 'recovery' && a.frame >= a.move.recovery) {
      f.attack = null;
      f.state = f.crouching ? 'crouch' : 'idle';
      f.stateFrame = 0;
    }
    return;
  }

  // Grounded, actionable.
  if (f.air) {
    f.vy += STAGE.gravity;
    f.y += f.vy;
    f.x += f.vx;
    if (f.y >= STAGE.floor) { f.y = STAGE.floor; f.vy = 0; f.air = false; f.state = 'idle'; f.stateFrame = 0; }
    return;
  }
  if (f.dash > 0) {
    f.dash -= 1;
    f.x += f.dashDir * STAGE.dashSpeed;
  } else if (input.toward) {
    f.x += f.facing * STAGE.walkSpeed * f.def.speed;
    f.state = 'walk';
  } else if (input.away) {
    f.x -= f.facing * STAGE.walkSpeed * 0.85 * f.def.speed;
    f.state = 'walk';
  } else if (f.crouching) {
    f.state = 'crouch';
  } else {
    f.state = 'idle';
  }
  if (input.jump && !f.air) {
    f.air = true;
    f.vy = -STAGE.jumpSpeed;
    f.state = 'jump';
    f.vx = (input.toward ? f.facing : input.away ? -f.facing : 0) * 2.2;
    match.events.push({ type: 'jump', x: f.x, y: f.y });
  }
  if (input.dashDir) {
    f.dash = 10;
    f.dashDir = input.dashDir;
    match.events.push({ type: 'dash', x: f.x, y: f.y });
  }
  if (input.attack) startAttack(f, input.attack);
  f.x = Math.max(STAGE.leftWall, Math.min(STAGE.rightWall, f.x));
}

function stepProjectiles(match) {
  for (const p of match.projectiles) {
    if (p.dead) continue;
    p.x += p.dir * p.speed;
    p.trail += 1;
    if (p.x < 20 || p.x > STAGE.w - 20) p.dead = true;
  }
  // Bolts clash and cancel mid-air.
  for (let i = 0; i < match.projectiles.length; i += 1) {
    for (let j = i + 1; j < match.projectiles.length; j += 1) {
      const a = match.projectiles[i];
      const b = match.projectiles[j];
      if (a.dead || b.dead || a.owner === b.owner) continue;
      if (Math.abs(a.x - b.x) < 30 && Math.abs(a.y - b.y) < 30) {
        a.dead = true;
        b.dead = true;
        match.events.push({ type: 'clash', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        match.shake = Math.max(match.shake, 6);
      }
    }
  }
  // Bolt vs fighter.
  for (const p of match.projectiles) {
    if (p.dead) continue;
    const foe = p.owner === match.p1 ? match.p2 : match.p1;
    if (foe.state === 'ko') continue;
    const box = bodyBox(foe);
    if (p.x + 14 > box.x && p.x - 14 < box.x + box.w && p.y + 10 > box.y && p.y - 10 < box.y + box.h) {
      p.dead = true;
      const fake = { attack: { id: nextId++ }, facing: p.dir };
      const move = MOVES.bolt;
      const saved = foe.hitBy;
      foe.hitBy = new Set();
      const chipBlocked = foe.blocking && !foe.air;
      if (chipBlocked) {
        foe.hp = Math.max(0, foe.hp - ROUND.chipBolt);
        foe.state = 'blockstun';
        foe.stateFrame = 0;
        foe.blockstun = move.blockstun;
        foe.x += p.dir * 14;
        addFloater(match, foe.x, foe.y - foe.def.height - 8, 'BLOCK', '#9fd8ff');
        match.events.push({ type: 'block', x: foe.x, y: foe.y - foe.def.height * 0.6, chip: ROUND.chipBolt });
      } else {
        foe.hp = Math.max(0, foe.hp - Math.round(move.damage * p.owner.def.damage));
        foe.meter = Math.min(ROUND.maxMeter, foe.meter + move.damage * ROUND.meterOnTake);
        p.owner.meter = Math.min(ROUND.maxMeter, p.owner.meter + move.damage * ROUND.meterOnDeal);
        match.hitstop = Math.max(match.hitstop, move.hitstop);
        match.shake = Math.max(match.shake, 5);
        addFloater(match, foe.x, foe.y - foe.def.height - 8, `-${Math.round(move.damage * p.owner.def.damage)}`, '#ffd23e');
        foe.state = 'hitstun';
        foe.stateFrame = 0;
        foe.hitstun = move.hitstun;
        foe.vx = p.dir * 2.2;
        foe.flash = 5;
        foe.attack = null;
        match.events.push({ type: 'hit', x: foe.x, y: foe.y - foe.def.height * 0.6, dmg: move.damage, key: 'bolt' });
      }
      foe.hitBy = saved;
      if (foe.hp <= 0) endRound(match, p.owner, foe);
    }
  }
  match.projectiles = match.projectiles.filter((p) => !p.dead);
}

function resolveMelee(match) {
  for (const [attacker, defender] of [[match.p1, match.p2], [match.p2, match.p1]]) {
    if (!attacker.attack || attacker.attack.phase !== 'active') continue;
    if (attacker.attack.key === 'bolt') continue;
    const box = attackBox(attacker);
    if (boxesOverlap(box, bodyBox(defender))) applyHit(match, attacker, defender, attacker.attack.move, attacker.attack.key);
  }
}

function endRound(match, winner, loser) {
  if (match.phase === 'ko' || match.phase === 'roundEnd' || match.phase === 'matchEnd') return;
  match.phase = 'ko';
  match.phaseFrame = 0;
  match.winner = winner;
  winner.wins += 1;
  winner.state = 'win';
  winner.stateFrame = 0;
  winner.attack = null;
  loser.state = 'ko';
  loser.stateFrame = 0;
  loser.ko = true;
  loser.attack = null;
  match.slowmo = ROUND.koSlowFrames;
  match.events.push({ type: 'ko', x: loser.x, y: loser.y - 60 });
  match.shake = 12;
}

function endByTimeout(match) {
  if (match.phase !== 'fight') return;
  const { p1, p2 } = match;
  if (p1.hp === p2.hp) {
    // Draw round: nobody scores, replay the round.
    match.phase = 'roundEnd';
    match.phaseFrame = 0;
    match.winner = null;
    match.events.push({ type: 'draw' });
    return;
  }
  endRound(match, p1.hp > p2.hp ? p1 : p2, p1.hp > p2.hp ? p2 : p1);
}

// Advance one 60fps frame. inputs: { p1, p2 } each { toward, away, down, jump, dashDir, attack }.
export function stepMatch(match, inputs) {
  match.time += 1;
  match.events = [];
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    return match.events;
  }
  if (match.phase === 'intro') {
    match.phaseFrame += 1;
    if (match.phaseFrame >= ROUND.roundIntroFrames) { match.phase = 'fight'; match.phaseFrame = 0; }
    return match.events;
  }
  if (match.phase === 'ko') {
    match.phaseFrame += 1;
    if (match.slowmo > 0) match.slowmo -= 1;
    if (match.phaseFrame >= ROUND.koSlowFrames + 40) {
      match.phase = 'roundEnd';
      match.phaseFrame = 0;
    }
    return match.events;
  }
  if (match.phase === 'roundEnd') {
    match.phaseFrame += 1;
    if (match.phaseFrame >= ROUND.roundEndFrames) {
      if (match.winner && match.winner.wins >= ROUND.roundsToWin) {
        match.phase = 'matchEnd';
        match.matchWinner = match.winner;
        match.phaseFrame = 0;
      } else {
        match.round += 1;
        resetRound(match);
      }
    }
    return match.events;
  }
  if (match.phase === 'matchEnd') return match.events;

  // Fight phase.
  match.timer -= 1;
  if (match.timer <= 0) { endByTimeout(match); return match.events; }
  stepFighter(match, match.p1, match.p2, inputs.p1 || {});
  stepFighter(match, match.p2, match.p1, inputs.p2 || {});
  resolveMelee(match);
  stepProjectiles(match);
  // Body push: fighters cannot pass through each other.
  const minGap = (match.p1.def.width + match.p2.def.width) / 2 - 6;
  const gap = match.p2.x - match.p1.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    match.p1.x -= dir * push;
    match.p2.x += dir * push;
  }
  match.p1.x = Math.max(STAGE.leftWall, Math.min(STAGE.rightWall, match.p1.x));
  match.p2.x = Math.max(STAGE.leftWall, Math.min(STAGE.rightWall, match.p2.x));
  // Particles and floaters decay.
  for (const pt of match.particles) { pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.25; pt.life -= 1; }
  match.particles = match.particles.filter((p) => p.life > 0);
  for (const fl of match.floaters) { fl.y -= 0.9; fl.life -= 1; }
  match.floaters = match.floaters.filter((f) => f.life > 0);
  if (match.shake > 0) match.shake *= 0.88;
  return match.events;
}

export function addSparks(match, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1 + Math.random() * 4;
    match.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 14 + Math.random() * 12, color, size: 2 + Math.random() * 3 });
  }
}

export function addDust(match, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    match.particles.push({ x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 6, vx: (Math.random() - 0.5) * 1.5, vy: -0.4 - Math.random() * 0.6, life: 18 + Math.random() * 10, color: '#c9b8a3', size: 2 + Math.random() * 3 });
  }
}
