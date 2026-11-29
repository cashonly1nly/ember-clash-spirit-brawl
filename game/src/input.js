// Keyboard + mouse input for Ember Clash.
// P1: A/D move, W jump, S crouch, F jab, G kick, H bolt, S+G sweep.
// P2: Arrows move/jump/crouch, J jab, K kick, L bolt, Down+K sweep.
// Block = hold away from the foe. Dash = tap toward twice, quickly.
const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'],
  jab: ['KeyF'], kick: ['KeyG'], bolt: ['KeyH'],
};
const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
  jab: ['KeyJ'], kick: ['KeyK'], bolt: ['KeyL'],
};

export function createInput() {
  const input = {
    keys: new Set(),
    pressed: new Set(), // keys pressed since last consume
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    paused: false,
    muted: false,
    confirm: false,
    tapP1: { dir: 0, frame: 0 },
    tapP2: { dir: 0, frame: 0 },
    frame: 0,
  };
  return input;
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    input.keys.add(e.code);
    input.pressed.add(e.code);
    if (e.code === 'KeyP' || e.code === 'Escape') input.paused = !input.paused;
    if (e.code === 'KeyM') input.muted = !input.muted;
    if (e.code === 'Enter' || e.code === 'Space') input.confirm = true;
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.clickX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.clickY = (e.clientY - r.top) * (canvas.height / r.height);
    input.mouse.clicked = true;
  });
}

function held(input, codes) {
  return codes.some((c) => input.keys.has(c));
}

function justPressed(input, codes) {
  return codes.some((c) => input.pressed.has(c));
}

// Double-tap detection: returns 1 / -1 on the second tap toward, else 0.
function dashCheck(input, tap, dir, pressedDir) {
  if (!pressedDir) return 0;
  if (tap.dir === dir && input.frame - tap.frame < 18) {
    tap.dir = 0;
    return dir;
  }
  tap.dir = dir;
  tap.frame = input.frame;
  return 0;
}

// Build one frame of engine input for a player. `facing` is 1 (foe to the right) or -1.
export function playerInput(input, keys, tap, facing) {
  input.frame += 1;
  const left = held(input, keys.left);
  const right = held(input, keys.right);
  const toward = facing === 1 ? right : left;
  const away = facing === 1 ? left : right;
  const towardPressed = facing === 1 ? justPressed(input, keys.right) : justPressed(input, keys.left);
  const dashDir = dashCheck(input, tap, facing, towardPressed);
  let attack = null;
  if (justPressed(input, keys.jab)) attack = 'jab';
  else if (justPressed(input, keys.kick)) attack = held(input, keys.down) ? 'sweep' : 'kick';
  else if (justPressed(input, keys.bolt)) attack = 'bolt';
  return {
    toward,
    away,
    down: held(input, keys.down),
    jump: justPressed(input, keys.up),
    dashDir,
    attack,
  };
}

export function p1Input(input, facing) {
  return playerInput(input, P1_KEYS, input.tapP1, facing);
}

export function p2Input(input, facing) {
  return playerInput(input, P2_KEYS, input.tapP2, facing);
}

// Consume edge-triggered state at the end of a frame.
export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
  input.confirm = false;
}

// True when the mouse just clicked inside the given rectangle (canvas coords).
export function clickedIn(input, x, y, w, h) {
  return input.mouse.clicked && input.mouse.clickX >= x && input.mouse.clickX <= x + w && input.mouse.clickY >= y && input.mouse.clickY <= y + h;
}

export function hoverIn(input, x, y, w, h) {
  return input.mouse.x >= x && input.mouse.x <= x + w && input.mouse.y >= y && input.mouse.y <= y + h;
}
