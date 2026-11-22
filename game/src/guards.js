// guards.js — patrol guards and their vision cones.
// A guard walks a loop of waypoints, pauses at each one, and looks along
// its facing. When it sees the thief it raises the alarm and investigates;
// when the alarm is high it moves to the thief's last seen position.

import { clamp, dist, angleTo, angleDiff, hasLineOfSight, inCone } from './util.js';
import { thiefHiddenInSmoke } from './thief.js';

export function makeGuards(defs) {
  return defs.map((d) => ({
    name: d.name,
    path: d.path.map(([x, y]) => ({ x, y })),
    wp: 0,
    x: d.path[0][0],
    y: d.path[0][1],
    speed: d.speed,
    range: d.range,
    halfAngle: d.halfAngle,
    pause: d.pause,
    pauseLeft: 0,
    facing: 0,
    color: d.color,
    state: 'patrol', // patrol | suspicious | investigate
    investigateX: 0,
    investigateY: 0,
    investigateTimer: 0,
    // How sure this guard is that it saw the thief, 0..1.
    suspicion: 0,
  }));
}

function nextWaypoint(g) {
  g.wp = (g.wp + 1) % g.path.length;
  g.pauseLeft = g.pause;
}

// Can this guard see the thief right now? Returns 0..1: 0 unseen, 1 fully
// seen (close and centred in the cone). Sneaking, smoke and disguise all
// shrink what the guard can make out.
export function guardSeesThief(g, thief, walls) {
  if (thiefHiddenInSmoke(thief)) return 0;
  const range = thief.sneaking ? g.range * 0.62 : g.range;
  if (thief.disguiseActive > 0) {
    // A disguise reads as staff unless the guard is nearly on top of you.
    if (dist(g.x, g.y, thief.x, thief.y) > 70) return 0;
    return 0.5;
  }
  if (!inCone(thief.x, thief.y, g.x, g.y, g.facing, range, g.halfAngle)) return 0;
  if (!hasLineOfSight(g.x, g.y, thief.x, thief.y, walls)) return 0;
  const d = dist(g.x, g.y, thief.x, thief.y);
  const centred = 1 - Math.abs(angleDiff(angleTo(g.x, g.y, thief.x, thief.y), g.facing)) / g.halfAngle;
  const closeness = 1 - clamp(d / range, 0, 1);
  return clamp(0.25 + 0.75 * (0.5 * centred + 0.5 * closeness), 0, 1);
}

export function updateGuards(guards, dt, thief, walls, alarmHigh) {
  for (const g of guards) {
    const seen = guardSeesThief(g, thief, walls);
    if (seen > 0.45) {
      g.suspicion = clamp(g.suspicion + dt * (0.6 + seen), 0, 1);
      if (g.suspicion > 0.55 && g.state !== 'investigate') {
        g.state = 'investigate';
        g.investigateX = thief.x;
        g.investigateY = thief.y;
        g.investigateTimer = 4;
      }
    } else {
      g.suspicion = Math.max(0, g.suspicion - dt * 0.4);
    }

    if (g.state === 'investigate') {
      // Move toward the last seen spot, then look around and give up.
      const d = dist(g.x, g.y, g.investigateX, g.investigateY);
      const speed = alarmHigh ? g.speed * 1.5 : g.speed * 1.25;
      if (d > 10) {
        const a = angleTo(g.x, g.y, g.investigateX, g.investigateY);
        g.facing = a;
        g.x += Math.cos(a) * speed * dt;
        g.y += Math.sin(a) * speed * dt;
      } else {
        g.investigateTimer -= dt;
        g.facing += dt * 1.6; // scan the area
        if (g.investigateTimer <= 0) {
          g.state = 'patrol';
          g.suspicion = 0;
        }
      }
      continue;
    }

    // Patrol: walk to the next waypoint, pausing and looking around at each.
    if (g.pauseLeft > 0) {
      g.pauseLeft -= dt;
      g.facing += Math.sin(performance.now() / 900 + g.x) * dt * 0.35;
      continue;
    }
    const target = g.path[g.wp];
    const d = dist(g.x, g.y, target.x, target.y);
    if (d < 8) {
      nextWaypoint(g);
      continue;
    }
    const a = angleTo(g.x, g.y, target.x, target.y);
    g.facing = a;
    g.x += Math.cos(a) * g.speed * dt;
    g.y += Math.sin(a) * g.speed * dt;
  }
}
