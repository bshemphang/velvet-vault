// input.js — keyboard and mouse state for Velvet Vault.
// The game reads this each frame; nothing here draws or updates the world.

export const keys = {
  up: false,
  down: false,
  left: false,
  right: false,
  sneak: false,
  interact: false,
};

export const mouse = {
  x: 0,
  y: 0,
  clicked: false, // rising edge: set on mousedown, cleared by the game loop
  clickX: 0,
  clickY: 0,
  down: false,
};

// Keys the game treats as "pressed this frame" (edge-triggered actions).
const pressed = new Set();

export function wasPressed(code) {
  return pressed.has(code);
}

export function clearPressed() {
  pressed.clear();
}

const KEYMAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'sneak',
  ShiftRight: 'sneak',
  KeyE: 'interact',
};

export function bindInput(canvas, toWorld) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    const name = KEYMAP[e.code];
    if (name) keys[name] = true;
    if (!e.repeat) pressed.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    const name = KEYMAP[e.code];
    if (name) keys[name] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    const p = toWorld(e.clientX - r.left, e.clientY - r.top);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    const p = toWorld(e.clientX - r.left, e.clientY - r.top);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    if (!mouse.clicked) {
      mouse.clicked = true;
      mouse.clickX = p.x;
      mouse.clickY = p.y;
    }
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function clearClick() {
  mouse.clicked = false;
}
