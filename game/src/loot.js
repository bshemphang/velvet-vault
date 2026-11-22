// loot.js — the loot: the room's main target behind a lock, plus side loot.
// The main target takes a lockpick (hold E nearby); side loot is grab-and-go.

import { dist } from './util.js';
import { sfxLockpickTick, sfxUnlock, sfxPickup } from './audio.js';

export function makeLoot(def) {
  return {
    x: def.x,
    y: def.y,
    value: def.value,
    label: def.label,
    lockTime: def.lockTime,
    taken: false,
  };
}

export function makeSideLoot(defs) {
  return defs.map((d) => ({
    x: d.x,
    y: d.y,
    value: d.value,
    label: d.label,
    taken: false,
  }));
}

// The thief stands within reach of the main loot.
export function nearLoot(thief, loot) {
  return !loot.taken && dist(thief.x, thief.y, loot.x, loot.y) < 58;
}

// Advance the lockpick while the thief holds E near the loot. Returns true
// the moment the lock opens.
export function updateLockpick(thief, loot, dt, holdingInteract) {
  if (loot.taken || !nearLoot(thief, loot)) {
    thief.picking = false;
    return false;
  }
  if (!holdingInteract) {
    thief.picking = false;
    // Progress holds: a picked lock stays part-picked.
    return false;
  }
  thief.picking = true;
  const before = thief.pickProgress;
  thief.pickProgress += dt / loot.lockTime;
  if (Math.floor(thief.pickProgress * 8) !== Math.floor(before * 8)) {
    sfxLockpickTick();
  }
  if (thief.pickProgress >= 1) {
    loot.taken = true;
    thief.picking = false;
    sfxUnlock();
    return true;
  }
  return false;
}

// Grab any side loot the thief walks over. Returns the cash collected.
export function collectSideLoot(thief, sideLoot) {
  let gained = 0;
  for (const s of sideLoot) {
    if (!s.taken && dist(thief.x, thief.y, s.x, s.y) < 34) {
      s.taken = true;
      gained += s.value;
      sfxPickup();
    }
  }
  return gained;
}
