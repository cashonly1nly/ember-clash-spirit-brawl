// Ember and Frost: palettes, proportions and stats.
// Both fighters share the same skeleton (drawn in render.js); what makes them read as
// different characters is silhouette, colour and a small stat trade-off.
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'Ember',
    title: 'Fox Spirit of the Hearth',
    height: 118,
    width: 46,
    crouchHeight: 78,
    // Fox: tall pointed ears, big bushy tail, warm palette.
    body: '#e8641f',
    bodyDark: '#b34a12',
    belly: '#ffe3c2',
    accent: '#ffd23e',
    ear: '#ff8c42',
    tail: '#f47b20',
    tailTip: '#fff3e0',
    hair: '#ffcf5c',
    eye: '#2b1608',
    bolt: '#ffb347',
    boltCore: '#fff3c4',
    speed: 1.0,
    damage: 1.0,
    hp: 100,
    desc: 'Quick paws, quick temper. Her jab is the fastest in the shrine.',
    quote: 'The hearth never goes out!',
  },
  frost: {
    id: 'frost',
    name: 'Frost',
    title: 'Wolf Spirit of the North Wind',
    height: 132,
    width: 52,
    crouchHeight: 84,
    // Wolf: taller, broader, shaggy mane, cold palette.
    body: '#7fa8d9',
    bodyDark: '#4a6ea8',
    belly: '#dfeefc',
    accent: '#9fd8ff',
    ear: '#5b84b8',
    tail: '#6d97c4',
    tailTip: '#eaf6ff',
    hair: '#cfe6ff',
    eye: '#0d2438',
    bolt: '#7fd4ff',
    boltCore: '#eafaff',
    speed: 0.94,
    damage: 1.08,
    hp: 100,
    desc: 'Slow paws, heavy paws. His kick hurts a lot.',
    quote: 'Winter always wins.',
  },
};

export const FIGHTER_IDS = ['ember', 'frost'];

// Mirror matches get a tint so the two fighters still read apart.
export const MIRROR_TINT = { body: '#c9a0dc', bodyDark: '#8e6bb0', accent: '#ff7ad9', bolt: '#ff9de2' };

export function fighterDef(id) {
  return FIGHTERS[id] ?? FIGHTERS.ember;
}

// Return a display palette for a fighter, tinted when both players picked the same one.
export function paletteFor(id, tinted) {
  const base = fighterDef(id);
  if (!tinted) return base;
  return { ...base, body: MIRROR_TINT.body, bodyDark: MIRROR_TINT.bodyDark, accent: MIRROR_TINT.accent, bolt: MIRROR_TINT.bolt };
}
