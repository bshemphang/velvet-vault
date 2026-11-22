// thief.js — the player: movement, sneaking, tools and the lockpick.
// The thief owns no rendering and no detection; those live in render.js,
// guards.js and cameras.js.

import { clamp, circleRectResolve, dist } from './util.js';
import { WORLD_W, WORLD_H, PLAY_TOP } from './levels.js';
import { sfxStep, sfxEmp, sfxSmoke, sfxDisguise } from './audio.js';

export const THIEF_RADIUS = 13;
const WALK_SPEED = 165;
const SNEAK_SPEED = 88;
const CLICK_SPEED = 150;

export function makeThief(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    radius: THIEF_RADIUS,
    facing: 0,
    sneaking: false,
    moving: false,
    // Click-to-move target; null when the player steers with keys.
    target: null,
    stepTimer: 0,
    // Tools: charges left this room.
    tools: { emp: 0, smoke: 0, disguise: 0 },
    // Active tool effects, in seconds remaining.
    empActive: 0,
    smokeActive: 0,
    smokeX: 0,
    smokeY: 0,
    disguiseActive: 0,
    // Lockpick state: 0..1 progress on the main loot.
    picking: false,
    pickProgress: 0,
  };
}

export function giveTools(thief, tools) {
  thief.tools.emp = tools.emp;
  thief.tools.smoke = tools.smoke;
  thief.tools.disguise = tools.disguise;
  thief.empActive = 0;
  thief.smokeActive = 0;
  thief.disguiseActive = 0;
  thief.picking = false;
  thief.pickProgress = 0;
}

// EMP burst: every camera in the room freezes blind for 6 seconds.
export function useEmp(thief) {
  if (thief.tools.emp <= 0 || thief.empActive > 0) return false;
  thief.tools.emp -= 1;
  thief.empActive = 6;
  sfxEmp();
  return true;
}

// Smoke pellet: a cloud at the thief's feet that hides them for 5 seconds.
export function useSmoke(thief) {
  if (thief.tools.smoke <= 0 || thief.smokeActive > 0) return false;
  thief.tools.smoke -= 1;
  thief.smokeActive = 5;
  thief.smokeX = thief.x;
  thief.smokeY = thief.y;
  sfxSmoke();
  return true;
}

// Disguise: guards read the thief as staff for 8 seconds, unless very close.
export function useDisguise(thief) {
  if (thief.tools.disguise <= 0 || thief.disguiseActive > 0) return false;
  thief.tools.disguise -= 1;
  thief.disguiseActive = 8;
  sfxDisguise();
  return true;
}

export function thiefHiddenInSmoke(thief) {
  return thief.smokeActive > 0 &&
    dist(thief.x, thief.y, thief.smokeX, thief.smokeY) < 95;
}

function collide(thief, solids) {
  for (const r of solids) {
    const fixed = circleRectResolve(thief.x, thief.y, thief.radius, r);
    if (fixed) {
      thief.x = fixed.x;
      thief.y = fixed.y;
    }
  }
  thief.x = clamp(thief.x, 12 + thief.radius, WORLD_W - 12 - thief.radius);
  thief.y = clamp(thief.y, PLAY_TOP + 12 + thief.radius, WORLD_H - 12 - thief.radius);
}

export function updateThief(thief, dt, input, solids) {
  thief.empActive = Math.max(0, thief.empActive - dt);
  thief.smokeActive = Math.max(0, thief.smokeActive - dt);
  thief.disguiseActive = Math.max(0, thief.disguiseActive - dt);

  thief.sneaking = input.keys.sneak;
  let dx = 0;
  let dy = 0;
  if (input.keys.left) dx -= 1;
  if (input.keys.right) dx += 1;
  if (input.keys.up) dy -= 1;
  if (input.keys.down) dy += 1;

  let vx = 0;
  let vy = 0;
  if (dx !== 0 || dy !== 0) {
    thief.target = null; // keys take over from click-to-move
    const len = Math.hypot(dx, dy);
    const speed = thief.sneaking ? SNEAK_SPEED : WALK_SPEED;
    vx = (dx / len) * speed * dt;
    vy = (dy / len) * speed * dt;
    thief.facing = Math.atan2(dy, dx);
    thief.moving = true;
  } else if (thief.target) {
    const d = dist(thief.x, thief.y, thief.target.x, thief.target.y);
    if (d < 6) {
      thief.target = null;
      thief.moving = false;
    } else {
      const speed = thief.sneaking ? SNEAK_SPEED : CLICK_SPEED;
      vx = ((thief.target.x - thief.x) / d) * speed * dt;
      vy = ((thief.target.y - thief.y) / d) * speed * dt;
      thief.facing = Math.atan2(thief.target.y - thief.y, thief.target.x - thief.x);
      thief.moving = true;
    }
  } else {
    thief.moving = false;
  }

  // Move one axis at a time and resolve collisions after each, so the thief
  // slides along walls and cover instead of sticking on a corner.
  thief.x += vx;
  collide(thief, solids);
  thief.y += vy;
  collide(thief, solids);

  if (thief.moving) {
    thief.stepTimer -= dt;
    if (thief.stepTimer <= 0) {
      sfxStep(thief.sneaking);
      thief.stepTimer = thief.sneaking ? 0.5 : 0.34;
    }
  }
}
