// main.js — Velvet Vault: the game loop, the screens, and the room state.
// It wires thief, guards, cameras, loot and alarm together and owns the
// ?shot= staging the screenshots are taken from.

import { LEVELS, WORLD_W, WORLD_H } from './levels.js';
import { makeThief, giveTools, updateThief, useEmp, useSmoke, useDisguise } from './thief.js';
import { makeGuards, updateGuards, guardSeesThief } from './guards.js';
import { makeCameras, updateCameras, cameraSeesThief } from './cameras.js';
import { makeLoot, makeSideLoot, updateLockpick, collectSideLoot, nearLoot } from './loot.js';
import { makeAlarm, updateAlarm, alarmHigh, alarmCaught } from './alarm.js';
import { render } from './render.js';
import { keys, mouse, wasPressed, clearPressed, clearClick, bindInput } from './input.js';
import {
  ensureAudio, startMusic, toggleMute, sfxClick, sfxPickup, sfxSpotted,
  sfxCaught, sfxWin, sfxAlarmLoop,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / WORLD_W, window.innerHeight / WORLD_H);
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  canvas.style.width = Math.floor(WORLD_W * scale) + 'px';
  canvas.style.height = Math.floor(WORLD_H * scale) + 'px';
  canvas.style.left = Math.floor((window.innerWidth - WORLD_W * scale) / 2) + 'px';
  canvas.style.top = Math.floor((window.innerHeight - WORLD_H * scale) / 2) + 'px';
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toWorld(sx, sy) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((sx - r.left) / r.width) * WORLD_W,
    y: ((sy - r.top) / r.height) * WORLD_H,
  };
}
bindInput(canvas, toWorld);

function fmtTime(sec) {
  const t = Math.floor(sec);
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
}

function ratingFor(time, par, peakAlarm) {
  if (time <= par && peakAlarm < 40) return 'S — ghost';
  if (time <= par * 1.5 && peakAlarm < 70) return 'A — clean';
  if (peakAlarm < 95) return 'B — loud';
  return 'C — by the skin of your teeth';
}

// --- Game state ---------------------------------------------------------------

const state = {
  screen: 'title', // title | brief | play | caught | clear | win
  levelIndex: 0,
  level: LEVELS[0],
  thief: null,
  guards: [],
  cameras: [],
  loot: null,
  sideLoot: [],
  alarm: makeAlarm(),
  cash: 0,
  roomTime: 0,
  totalTime: 0,
  attempts: 0,
  toast: '',
  toastLeft: 0,
  caughtReason: '',
  lastResult: null,
  seenSting: false,
  alarmWasHigh: false,
};

function solids() {
  return [...state.level.walls, ...state.level.cover];
}

function loadRoom(index) {
  const level = LEVELS[index];
  state.levelIndex = index;
  state.level = level;
  state.thief = makeThief(level.spawn);
  giveTools(state.thief, level.tools);
  state.guards = makeGuards(level.guards);
  state.cameras = makeCameras(level.cameras);
  state.loot = makeLoot(level.loot);
  state.sideLoot = makeSideLoot(level.sideLoot);
  state.alarm = makeAlarm();
  state.roomTime = 0;
  state.attempts += 1;
  state.toast = '';
  state.toastLeft = 0;
  state.seenSting = false;
  state.alarmWasHigh = false;
  state.screen = 'brief';
}

function showToast(text, seconds = 3) {
  state.toast = text;
  state.toastLeft = seconds;
}

function startHeist() {
  state.cash = 0;
  state.totalTime = 0;
  state.attempts = 0;
  loadRoom(0);
}

function roomCleared() {
  const take = state.loot.value + state.sideLoot
    .filter((s) => s.taken)
    .reduce((sum, s) => sum + s.value, 0);
  state.cash += take;
  state.totalTime += state.roomTime;
  state.lastResult = {
    take,
    timeText: fmtTime(state.roomTime),
    peakAlarm: state.alarm.peak,
    rating: ratingFor(state.roomTime, state.level.par, state.alarm.peak),
  };
  sfxWin();
  if (state.levelIndex >= LEVELS.length - 1) {
    state.screen = 'win';
    state.totalTimeText = fmtTime(state.totalTime);
  } else {
    state.screen = 'clear';
  }
}

function caught(reason) {
  state.caughtReason = reason;
  state.screen = 'caught';
  sfxCaught();
}

// --- Update -----------------------------------------------------------------

function update(dt, time) {
  if (state.screen !== 'play') return;
  state.roomTime += dt;
  state.toastLeft = Math.max(0, state.toastLeft - dt);

  // Tools.
  if (wasPressed('Digit1') && useEmp(state.thief)) {
    showToast('EMP burst — cameras blind for 6 seconds');
  }
  if (wasPressed('Digit2') && useSmoke(state.thief)) {
    showToast('Smoke down — you are hidden while you stay in the cloud');
  }
  if (wasPressed('Digit3') && useDisguise(state.thief)) {
    showToast('Disguise on — guards read you as staff for 8 seconds');
  }
  if (wasPressed('KeyM')) {
    showToast(toggleMute() ? 'Sound muted' : 'Sound on', 1.5);
  }

  // Click-to-move.
  if (mouse.clicked) {
    const p = { x: mouse.clickX, y: mouse.clickY };
    if (p.y > 72) state.thief.target = p;
    clearClick();
  }

  updateThief(state.thief, dt, { keys }, solids());
  updateGuards(state.guards, dt, state.thief, solids(), alarmHigh(state.alarm));
  updateCameras(state.cameras, dt, time, state.thief.empActive);

  // Detection: the strongest guard sight and the strongest camera sight.
  let guardSeen = 0;
  let cameraSeen = 0;
  let seenByName = '';
  for (const g of state.guards) {
    const v = guardSeesThief(g, state.thief, solids());
    if (v > guardSeen) {
      guardSeen = v;
      seenByName = g.name;
    }
  }
  for (const c of state.cameras) {
    const v = cameraSeesThief(c, state.thief, solids());
    if (v > cameraSeen) {
      cameraSeen = v;
      if (guardSeen === 0) seenByName = 'Camera';
    }
  }
  for (const c of state.cameras) c.alert = cameraSeesThief(c, state.thief, solids()) > 0.45;

  if ((guardSeen > 0.45 || cameraSeen > 0.45) && !state.seenSting) {
    state.seenSting = true;
    sfxSpotted();
  }
  if (guardSeen <= 0.2 && cameraSeen <= 0.2) state.seenSting = false;

  updateAlarm(state.alarm, dt, guardSeen, cameraSeen, seenByName);
  if (alarmHigh(state.alarm) && !state.alarmWasHigh) {
    state.alarmWasHigh = true;
    sfxAlarmLoop(true);
    showToast('ALARM HIGH — guards are hunting you', 2.5);
  }
  if (!alarmHigh(state.alarm)) state.alarmWasHigh = false;

  // Caught: a guard touches the thief, or the meter fills.
  for (const g of state.guards) {
    if (Math.hypot(g.x - state.thief.x, g.y - state.thief.y) < 26) {
      caught(g.name + ' grabbed you in the open.');
      return;
    }
  }
  if (alarmCaught(state.alarm)) {
    caught('The alarm hit 100% and the room locked down.');
    return;
  }

  // Lockpick and loot.
  if (nearLoot(state.thief, state.loot) && !state.loot.taken) {
    showToast('Hold E to pick the lock on the ' + state.loot.label, 0.2);
  }
  if (updateLockpick(state.thief, state.loot, dt, keys.interact)) {
    showToast('The ' + state.loot.label + ' is yours — reach the exit!', 4);
  }
  const side = collectSideLoot(state.thief, state.sideLoot);
  if (side > 0) showToast('Side loot pocketed: $' + side, 2);

  // Exit: only once the main loot is taken.
  const e = state.level.exit;
  if (state.loot.taken &&
      state.thief.x > e.x && state.thief.x < e.x + e.w &&
      state.thief.y > e.y && state.thief.y < e.y + e.h) {
    roomCleared();
  }
}

// --- Screens ------------------------------------------------------------------

function onAdvance() {
  ensureAudio();
  startMusic();
  sfxClick();
  if (state.screen === 'title') {
    startHeist();
  } else if (state.screen === 'brief') {
    state.screen = 'play';
  } else if (state.screen === 'clear') {
    loadRoom(state.levelIndex + 1);
  } else if (state.screen === 'win') {
    startHeist();
  }
}

// --- Screenshot staging -------------------------------------------------------
// ?shot=cover stages room 2 mid-heist with every required element in frame:
// thief crossing, guards with cones, cameras sweeping, the loot, the meter.
// ?shot=title, ?shot=caught and ?shot=win stage the other three frames.

function stageShot(shot) {
  if (shot === 'title') {
    state.screen = 'title';
    window.__shotReady = true;
    return;
  }
  if (shot === 'cover') {
    loadRoom(1);
    state.screen = 'play';
    state.thief.x = 690;
    state.thief.y = 390;
    state.thief.facing = Math.atan2(300 - 390, 810 - 690);
    state.alarm.value = 34;
    state.cash = 600;
    state.roomTime = 47;
    // Freeze the patrols mid-sweep so the cones read clearly.
    state.guards[1].x = 780;
    state.guards[1].y = 300;
    state.guards[1].facing = Math.PI * 0.75;
    state.guards[0].x = 190;
    state.guards[0].y = 300;
    state.guards[0].facing = 0.2;
    window.__shotReady = true;
    return;
  }
  if (shot === 'caught') {
    loadRoom(0);
    state.screen = 'play';
    state.thief.x = 700;
    state.thief.y = 300;
    state.alarm.value = 100;
    state.alarm.peak = 100;
    state.alarm.seenByName = 'Guard Mara';
    state.alarm.seenByGuard = true;
    state.guards[0].x = 640;
    state.guards[0].y = 260;
    state.guards[0].facing = Math.atan2(300 - 260, 700 - 640);
    state.guards[0].suspicion = 0.9;
    state.guards[0].state = 'investigate';
    state.guards[0].investigateX = 700;
    state.guards[0].investigateY = 300;
    window.__shotReady = true;
    return;
  }
  if (shot === 'win') {
    loadRoom(2);
    state.screen = 'play';
    state.thief.x = 700;
    state.thief.y = 420;
    state.thief.facing = -0.5;
    state.loot.taken = true;
    state.thief.tools.emp = 1;
    state.thief.tools.smoke = 2;
    state.thief.tools.disguise = 1;
    state.cash = 37200;
    state.roomTime = 96;
    state.guards[1].x = 640;
    state.guards[1].y = 300;
    state.guards[1].facing = Math.PI;
    state.guards[2].x = 1080;
    state.guards[2].y = 480;
    state.guards[2].facing = -Math.PI / 2;
    state.sideLoot[0].taken = true;
    window.__shotReady = true;
    return;
  }
  window.__shotReady = true;
}

// --- Main loop ----------------------------------------------------------------

let last = performance.now();
let time = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;

  if (state.screen === 'title' && (wasPressed('Enter') || mouse.clicked)) {
    clearClick();
    onAdvance();
  } else if (state.screen === 'brief' && (wasPressed('Enter') || mouse.clicked)) {
    clearClick();
    onAdvance();
  } else if (state.screen === 'clear' && wasPressed('Enter')) {
    onAdvance();
  } else if (state.screen === 'win' && wasPressed('Enter')) {
    onAdvance();
  } else if (state.screen === 'caught' && wasPressed('KeyR')) {
    loadRoom(state.levelIndex);
  } else if (state.screen === 'caught' && wasPressed('Escape')) {
    state.screen = 'title';
  }
  if (state.screen === 'play' && wasPressed('Escape')) {
    state.screen = 'title';
  }
  // Clicking the title screen should not also set a walk target.
  if (state.screen !== 'play') clearClick();

  update(dt, time);
  render(ctx, state, time);
  clearPressed();
  requestAnimationFrame(frame);
}

// Debug and test hooks: the playtest reads these, the game never needs them.
window.__velvet = {
  get screen() { return state.screen; },
  get alarm() { return state.alarm.value; },
  get cash() { return state.cash; },
  get thief() { return { x: state.thief ? state.thief.x : 0, y: state.thief ? state.thief.y : 0 }; },
  get lootTaken() { return state.loot ? state.loot.taken : false; },
  get room() { return state.levelIndex + 1; },
  get attempts() { return state.attempts; },
  state,
};
window.__shotReady = false;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(shot);
} else {
  state.screen = 'title';
  window.__shotReady = true;
}
requestAnimationFrame(frame);
