// cameras.js — wall-mounted security cameras that sweep their cone.
// A camera is blind while the thief's EMP burst lasts, and blind while the
// thief hides in smoke. Otherwise a camera that sees the thief feeds the
// alarm meter steadily.

import { clamp, dist, angleTo, angleDiff, hasLineOfSight, inCone } from './util.js';
import { thiefHiddenInSmoke } from './thief.js';

export function makeCameras(defs) {
  return defs.map((d) => ({
    x: d.x,
    y: d.y,
    base: d.base,
    sweep: d.sweep,
    range: d.range,
    speed: d.speed,
    phase: Math.random() * Math.PI * 2,
    angle: d.base,
    frozen: 0, // seconds of EMP blindness left
    alert: false, // currently seeing the thief
  }));
}

export function updateCameras(cameras, dt, time, empActive) {
  for (const c of cameras) {
    if (empActive > 0) {
      c.frozen = Math.max(c.frozen, empActive);
    }
    if (c.frozen > 0) {
      c.frozen -= dt;
      c.alert = false;
      continue;
    }
    c.angle = c.base + Math.sin(time * c.speed + c.phase) * c.sweep;
  }
}

// 0..1: how clearly this camera sees the thief right now.
export function cameraSeesThief(c, thief, walls) {
  if (c.frozen > 0) return 0;
  if (thiefHiddenInSmoke(thief)) return 0;
  const range = thief.sneaking ? c.range * 0.62 : c.range;
  if (!inCone(thief.x, thief.y, c.x, c.y, c.angle, range, 0.42)) return 0;
  if (!hasLineOfSight(c.x, c.y, thief.x, thief.y, walls)) return 0;
  const d = dist(c.x, c.y, thief.x, thief.y);
  const centred = 1 - Math.abs(angleDiff(angleTo(c.x, c.y, thief.x, thief.y), c.angle)) / 0.42;
  return clamp(0.3 + 0.7 * (0.5 * centred + 0.5 * (1 - d / range)), 0, 1);
}
