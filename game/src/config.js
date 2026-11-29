// Ember Clash — Spirit Brawl: stage, round rules and the move list.
// All numbers are in game units; the canvas is STAGE.w x STAGE.h pixels.
export const STAGE = {
  w: 960,
  h: 540,
  floor: 452,
  leftWall: 60,
  rightWall: 900,
  gravity: 0.9,
  walkSpeed: 3.4,
  jumpSpeed: 13.5,
  dashSpeed: 8.5,
};

export const ROUND = {
  maxHp: 100,
  maxMeter: 100,
  timeLimit: 60,
  roundsToWin: 2,
  roundIntroFrames: 90,
  koSlowFrames: 70,
  roundEndFrames: 150,
  meterOnDeal: 0.9,
  meterOnTake: 0.55,
  boltCost: 25,
  chipJab: 1,
  chipKick: 2,
  chipSweep: 1,
  chipBolt: 2,
};

// One entry per move. reach is px from the fighter's front edge; startup/active/recovery
// are frames at 60fps; knockdown only on sweep; low beats a standing block.
export const MOVES = {
  jab:   { name: 'Spirit Jab',   damage: 5,  reach: 58,  startup: 5,  active: 4,  recovery: 9,  hitstop: 4,  blockstun: 8,  hitstun: 11, low: false, knockdown: false, meter: 6 },
  kick:  { name: 'Spirit Kick',  damage: 9,  reach: 88,  startup: 9,  active: 5,  recovery: 15, hitstop: 6,  blockstun: 12, hitstun: 16, low: false, knockdown: false, meter: 9 },
  sweep: { name: 'Tail Sweep',   damage: 8,  reach: 78,  startup: 12, active: 5,  recovery: 20, hitstop: 6,  blockstun: 12, hitstun: 14, low: true,  knockdown: true,  meter: 8 },
  bolt:  { name: 'Spirit Bolt',  damage: 10, reach: 0,   startup: 14, active: 2,  recovery: 22, hitstop: 5,  blockstun: 14, hitstun: 18, low: false, knockdown: false, meter: 0 },
};

export const PROJECTILE = { speed: 7.5, radius: 13, width: 34, height: 22 };

// Colours for the shrine-at-sunset stage.
export const ARENA = {
  skyTop: '#2b1a4e',
  skyMid: '#c94b6d',
  skyLow: '#ff9a5c',
  sun: '#ffd9a0',
  mountainFar: '#4a2a63',
  mountainNear: '#33204a',
  ground: '#3d2b3f',
  groundTop: '#6b4a52',
  torii: '#c0392b',
  toriiDark: '#8e2a20',
  lantern: '#ffb347',
};
