// render.js — everything Velvet Vault draws, on one 1280x720 canvas.
// The palette is velvet: deep burgundy and midnight blue, brass gold for the
// loot, amber cones for guards, cyan cones for cameras, red for the alarm.

import { WORLD_W, WORLD_H, HUD_H, PLAY_TOP } from './levels.js';
import { clamp, lerp } from './util.js';

const GOLD = '#d4af37';
const GOLD_BRIGHT = '#f5d76e';
const INK = '#0b0714';
const FLOOR_A = '#1b1230';
const FLOOR_B = '#17102a';
const WALL_TOP = '#3a2a5e';
const WALL_SIDE = '#241a3d';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCone(ctx, x, y, facing, range, halfAngle, color, alpha) {
  const grad = ctx.createRadialGradient(x, y, 10, x, y, range);
  grad.addColorStop(0, color + 'cc');
  grad.addColorStop(0.7, color + '55');
  grad.addColorStop(1, color + '00');
  ctx.fillStyle = grad;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, range, facing - halfAngle, facing + halfAngle);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawFloor(ctx, time) {
  ctx.fillStyle = FLOOR_A;
  ctx.fillRect(0, PLAY_TOP, WORLD_W, WORLD_H - PLAY_TOP);
  // Checker carpet tiles, subtle.
  const tile = 64;
  ctx.fillStyle = FLOOR_B;
  for (let y = PLAY_TOP; y < WORLD_H; y += tile) {
    for (let x = 0; x < WORLD_W; x += tile) {
      if (((x / tile) + (y / tile)) % 2 === 0) ctx.fillRect(x, y, tile, tile);
    }
  }
  // A long burgundy runner down the middle of each room.
  ctx.fillStyle = 'rgba(122, 28, 62, 0.16)';
  ctx.fillRect(0, 330, WORLD_W, 60);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 330);
  ctx.lineTo(WORLD_W, 330);
  ctx.moveTo(0, 390);
  ctx.lineTo(WORLD_W, 390);
  ctx.stroke();
  void time;
}

function drawWalls(ctx, walls) {
  for (const w of walls) {
    ctx.fillStyle = WALL_SIDE;
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = WALL_TOP;
    ctx.fillRect(w.x, w.y, w.w, 4);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);
  }
}

function drawCover(ctx, cover) {
  for (const c of cover) {
    const colors = {
      pedestal: ['#2c2145', '#4a3568'],
      bench: ['#33203a', '#5b3247'],
      desk: ['#22303a', '#37505e'],
      crate: ['#3a2f1e', '#5e4a2c'],
      sofa: ['#3a1e2e', '#5e2f45'],
      table: ['#2e2a1e', '#4d4226'],
    };
    const [base, top] = colors[c.kind] || colors.pedestal;
    ctx.fillStyle = base;
    roundRect(ctx, c.x, c.y, c.w, c.h, 6);
    ctx.fill();
    ctx.fillStyle = top;
    roundRect(ctx, c.x + 4, c.y + 4, c.w - 8, c.h - 8, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(212, 175, 55, 0.5)';
    ctx.font = '10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.kind.toUpperCase(), c.x + c.w / 2, c.y + c.h / 2 + 3);
  }
}

function drawExit(ctx, exit, lootTaken, time) {
  const open = lootTaken;
  const pulse = open ? 0.6 + 0.4 * Math.sin(time * 5) : 0;
  ctx.fillStyle = open ? `rgba(80, 200, 120, ${0.25 + pulse * 0.2})` : 'rgba(90, 90, 110, 0.3)';
  roundRect(ctx, exit.x, exit.y, exit.w, exit.h, 6);
  ctx.fill();
  ctx.strokeStyle = open ? '#50c878' : '#8a8a9a';
  ctx.lineWidth = 2;
  roundRect(ctx, exit.x, exit.y, exit.w, exit.h, 6);
  ctx.stroke();
  ctx.fillStyle = open ? '#b8ffd0' : '#c9c9d6';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', exit.x + exit.w / 2, exit.y + exit.h / 2 - 4);
  ctx.font = '9px Georgia, serif';
  ctx.fillText(exit.label, exit.x + exit.w / 2, exit.y + exit.h / 2 + 10);
  if (!open) {
    ctx.fillStyle = 'rgba(200, 200, 210, 0.75)';
    ctx.font = '10px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('locked until the loot is taken', exit.x - 10, exit.y + exit.h / 2 + 3);
    ctx.textAlign = 'center';
  }
}

function drawLoot(ctx, loot, time) {
  if (loot.taken) {
    ctx.fillStyle = 'rgba(212, 175, 55, 0.25)';
    ctx.beginPath();
    ctx.arc(loot.x, loot.y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a8a9a';
    ctx.font = '10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMPTY CASE', loot.x, loot.y + 34);
    return;
  }
  const glow = 0.5 + 0.3 * Math.sin(time * 3);
  const grad = ctx.createRadialGradient(loot.x, loot.y, 4, loot.x, loot.y, 70);
  grad.addColorStop(0, `rgba(245, 215, 110, ${0.5 * glow})`);
  grad.addColorStop(1, 'rgba(245, 215, 110, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(loot.x, loot.y, 70, 0, Math.PI * 2);
  ctx.fill();
  // Glass case.
  ctx.strokeStyle = 'rgba(180, 220, 255, 0.7)';
  ctx.lineWidth = 2;
  roundRect(ctx, loot.x - 26, loot.y - 26, 52, 52, 6);
  ctx.stroke();
  ctx.fillStyle = 'rgba(180, 220, 255, 0.08)';
  roundRect(ctx, loot.x - 26, loot.y - 26, 52, 52, 6);
  ctx.fill();
  // The jewel: a faceted diamond.
  ctx.fillStyle = GOLD_BRIGHT;
  ctx.beginPath();
  ctx.moveTo(loot.x, loot.y - 14);
  ctx.lineTo(loot.x + 13, loot.y);
  ctx.lineTo(loot.x, loot.y + 14);
  ctx.lineTo(loot.x - 13, loot.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff6c9';
  ctx.beginPath();
  ctx.moveTo(loot.x, loot.y - 14);
  ctx.lineTo(loot.x + 6, loot.y - 2);
  ctx.lineTo(loot.x - 6, loot.y - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = GOLD_BRIGHT;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(loot.label, loot.x, loot.y - 40);
  ctx.fillStyle = '#e8d9a0';
  ctx.font = '11px Georgia, serif';
  ctx.fillText('$' + loot.value.toLocaleString('en-US'), loot.x, loot.y + 42);
}

function drawSideLoot(ctx, sideLoot, time) {
  for (const s of sideLoot) {
    if (s.taken) continue;
    const bob = Math.sin(time * 2 + s.x) * 2;
    ctx.fillStyle = 'rgba(245, 215, 110, 0.18)';
    ctx.beginPath();
    ctx.arc(s.x, s.y + bob, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(s.x, s.y + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2a10';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', s.x, s.y + bob + 4);
    ctx.fillStyle = '#d8c690';
    ctx.font = '10px Georgia, serif';
    ctx.fillText(s.label + ' $' + s.value, s.x, s.y + bob + 26);
  }
}

function drawGuard(ctx, g, time) {
  const alert = g.state === 'investigate';
  const coneColor = alert ? '#ff4444' : '#ffb347';
  drawCone(ctx, g.x, g.y, g.facing, g.range, g.halfAngle, coneColor, alert ? 0.5 : 0.34);
  // Body: uniformed guard, facing direction shown by the visor.
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.facing);
  ctx.fillStyle = '#2c3e55';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = g.color;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-6, -9);
  ctx.lineTo(-6, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2e6c9';
  ctx.beginPath();
  ctx.arc(4, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Suspicion ring above the guard.
  if (g.suspicion > 0.15) {
    ctx.strokeStyle = g.suspicion > 0.55 ? '#ff4444' : '#ffb347';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(g.x, g.y - 24, 8, -Math.PI / 2, -Math.PI / 2 + g.suspicion * Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#cdd7e4';
  ctx.font = '10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(g.name, g.x, g.y + 28);
  void time;
}

function drawCamera(ctx, c, time) {
  const frozen = c.frozen > 0;
  const color = frozen ? '#7a7a8a' : c.alert ? '#ff4444' : '#4dd7ff';
  if (!frozen) drawCone(ctx, c.x, c.y, c.angle, c.range, 0.42, color, c.alert ? 0.5 : 0.3);
  // Wall mount and dome.
  ctx.fillStyle = '#3a3a4a';
  ctx.beginPath();
  ctx.arc(c.x, c.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.angle);
  ctx.fillStyle = frozen ? '#55555f' : '#22222e';
  roundRect(ctx, 0, -5, 16, 10, 3);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(14, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (frozen) {
    ctx.fillStyle = '#9a9ab0';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMP ' + Math.ceil(c.frozen) + 's', c.x, c.y + 24);
  }
  void time;
}

function drawThief(ctx, thief, time) {
  // Smoke cloud first, under the thief.
  if (thief.smokeActive > 0) {
    const grad = ctx.createRadialGradient(thief.smokeX, thief.smokeY, 10, thief.smokeX, thief.smokeY, 95);
    grad.addColorStop(0, 'rgba(180, 180, 200, 0.55)');
    grad.addColorStop(1, 'rgba(180, 180, 200, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(thief.smokeX, thief.smokeY, 95, 0, Math.PI * 2);
    ctx.fill();
  }
  // Click-to-move marker.
  if (thief.target) {
    ctx.strokeStyle = 'rgba(245, 215, 110, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(thief.target.x, thief.target.y, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(thief.target.x - 12, thief.target.y);
    ctx.lineTo(thief.target.x + 12, thief.target.y);
    ctx.moveTo(thief.target.x, thief.target.y - 12);
    ctx.lineTo(thief.target.x, thief.target.y + 12);
    ctx.stroke();
  }
  const bob = thief.moving ? Math.sin(time * 12) * 1.5 : 0;
  ctx.save();
  ctx.translate(thief.x, thief.y + bob);
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = thief.disguiseActive > 0 ? '#3d5a3a' : '#5b21b6';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(12, 10);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  // Hood and mask.
  ctx.fillStyle = thief.disguiseActive > 0 ? '#2f4a2c' : '#2e1065';
  ctx.beginPath();
  ctx.arc(0, -4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5d76e';
  ctx.fillRect(-6, -6, 12, 3);
  ctx.restore();
  // Sneak / disguise / picking labels.
  ctx.textAlign = 'center';
  if (thief.picking) {
    const w = 60;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(ctx, thief.x - w / 2, thief.y - 40, w, 10, 5);
    ctx.fill();
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.fillRect(thief.x - w / 2 + 2, thief.y - 38, (w - 4) * clamp(thief.pickProgress, 0, 1), 6);
    ctx.fillStyle = '#fff';
    ctx.font = '10px Georgia, serif';
    ctx.fillText('PICKING THE LOCK… hold E', thief.x, thief.y - 46);
  } else if (thief.disguiseActive > 0) {
    ctx.fillStyle = '#b8e6b0';
    ctx.font = '10px Georgia, serif';
    ctx.fillText('DISGUISED ' + Math.ceil(thief.disguiseActive) + 's', thief.x, thief.y - 26);
  } else if (thief.sneaking) {
    ctx.fillStyle = '#cdd7e4';
    ctx.font = '10px Georgia, serif';
    ctx.fillText('SNEAKING', thief.x, thief.y - 26);
  }
}

// --- HUD --------------------------------------------------------------------

function drawHud(ctx, s) {
  ctx.fillStyle = '#120a20';
  ctx.fillRect(0, 0, WORLD_W, HUD_H);
  ctx.fillStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.fillRect(0, HUD_H - 2, WORLD_W, 2);

  // Room name.
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD_BRIGHT;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('VELVET VAULT', 18, 26);
  ctx.fillStyle = '#c9b8e8';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Room ' + s.level.id + ' · ' + s.level.name, 18, 48);

  // Alarm meter, centre.
  const ax = 420;
  const aw = 440;
  ctx.textAlign = 'left';
  ctx.fillStyle = s.alarm.value >= 60 ? '#ff6b6b' : '#e8d9a0';
  ctx.font = 'bold 13px Georgia, serif';
  const alarmLabel = s.alarm.seenByGuard || s.alarm.seenByCamera
    ? 'SPOTTED — ' + (s.alarm.seenByName || 'seen')
    : 'ALARM';
  ctx.fillText(alarmLabel, ax, 24);
  ctx.fillStyle = '#241a3d';
  roundRect(ctx, ax, 30, aw, 18, 9);
  ctx.fill();
  const frac = clamp(s.alarm.value / 100, 0, 1);
  const grad = ctx.createLinearGradient(ax, 0, ax + aw, 0);
  grad.addColorStop(0, '#d4af37');
  grad.addColorStop(0.6, '#e07b39');
  grad.addColorStop(1, '#e53232');
  ctx.fillStyle = grad;
  if (frac > 0) {
    roundRect(ctx, ax, 30, Math.max(18, aw * frac), 18, 9);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(s.alarm.value) + '%', ax + aw / 2, 43);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9a8cc0';
  ctx.font = '11px Georgia, serif';
  ctx.fillText('100% and the room locks down', ax, 60);

  // Loot and time, right.
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD_BRIGHT;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('$' + s.cash.toLocaleString('en-US'), WORLD_W - 18, 26);
  ctx.fillStyle = '#c9b8e8';
  ctx.font = '13px Georgia, serif';
  const t = Math.floor(s.roomTime);
  ctx.fillText('Time ' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') +
    '  ·  Par ' + s.level.par + 's', WORLD_W - 18, 48);

  // Tool bar, bottom.
  const tools = [
    { key: '1', name: 'EMP burst', n: s.thief.tools.emp, active: s.thief.empActive > 0 },
    { key: '2', name: 'Smoke pellet', n: s.thief.tools.smoke, active: s.thief.smokeActive > 0 },
    { key: '3', name: 'Disguise', n: s.thief.tools.disguise, active: s.thief.disguiseActive > 0 },
    { key: 'E', name: 'Pick lock (hold)', n: null, active: s.thief.picking },
  ];
  let bx = 18;
  ctx.textAlign = 'left';
  for (const tool of tools) {
    const w = 168;
    ctx.fillStyle = tool.active ? 'rgba(212, 175, 55, 0.3)' : 'rgba(18, 10, 32, 0.85)';
    roundRect(ctx, bx, WORLD_H - 40, w, 30, 6);
    ctx.fill();
    ctx.strokeStyle = tool.active ? GOLD : 'rgba(212, 175, 55, 0.35)';
    ctx.lineWidth = 1;
    roundRect(ctx, bx, WORLD_H - 40, w, 30, 6);
    ctx.stroke();
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText('[' + tool.key + ']', bx + 8, WORLD_H - 20);
    ctx.fillStyle = '#e8e0f5';
    ctx.font = '12px Georgia, serif';
    ctx.fillText(tool.name, bx + 34, WORLD_H - 20);
    if (tool.n !== null) {
      ctx.fillStyle = tool.n > 0 ? '#fff' : '#8a7aa8';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText('x' + tool.n, bx + w - 8, WORLD_H - 20);
      ctx.textAlign = 'left';
    }
    bx += w + 10;
  }
  ctx.fillStyle = '#9a8cc0';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('WASD / arrows move · Shift sneak · click to walk · M mute', bx + 6, WORLD_H - 20);

  // Toast message.
  if (s.toast && s.toastLeft > 0) {
    ctx.globalAlpha = clamp(s.toastLeft, 0, 1);
    ctx.fillStyle = '#f5d76e';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.toast, WORLD_W / 2, HUD_H + 30);
    ctx.globalAlpha = 1;
  }
}

// --- Screens ----------------------------------------------------------------

function panel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(11, 7, 20, 0.82)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  roundRect(ctx, 290, 130, 700, 460, 14);
  ctx.stroke();
  ctx.fillStyle = 'rgba(24, 16, 42, 0.95)';
  roundRect(ctx, 290, 130, 700, 460, 14);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(title, WORLD_W / 2, 210);
  ctx.fillStyle = '#e8e0f5';
  ctx.font = '17px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(line, WORLD_W / 2, 262 + i * 32));
}

function drawTitle(ctx, s, time) {
  drawFloor(ctx, time);
  ctx.fillStyle = 'rgba(11, 7, 20, 0.72)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.textAlign = 'center';
  const glow = 0.6 + 0.3 * Math.sin(time * 2);
  ctx.fillStyle = `rgba(245, 215, 110, ${glow})`;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('VELVET VAULT', WORLD_W / 2, 220);
  ctx.fillStyle = '#c9b8e8';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('Three rooms. Three fortunes. One quiet thief.', WORLD_W / 2, 268);
  ctx.fillStyle = '#e8e0f5';
  ctx.font = '18px Georgia, serif';
  const lines = [
    'Sneak past guards and their vision cones, freeze cameras with EMP,',
    'hide in smoke, pick the lock on the loot, and slip out the exit',
    'before the alarm meter hits 100%.',
    '',
    'WASD / arrows — move      Shift — sneak      Click — walk there',
    '1 — EMP burst      2 — smoke pellet      3 — disguise      E — pick lock',
    '',
    'Rooms: The Gallery · The Vault · The Penthouse',
  ];
  lines.forEach((line, i) => ctx.fillText(line, WORLD_W / 2, 330 + i * 30));
  ctx.fillStyle = GOLD_BRIGHT;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Click or press Enter to begin the first heist', WORLD_W / 2, 600);
  void s;
}

function drawBrief(ctx, s) {
  panel(ctx, 'ROOM ' + s.level.id + ' — ' + s.level.name.toUpperCase(), [
    s.level.sub,
    '',
    'Objective: take the ' + s.level.loot.label + ' ($' + s.level.loot.value.toLocaleString('en-US') + ')',
    'and reach the exit. Side loot is yours if you can carry it.',
    '',
    'Tools this room: EMP x' + s.level.tools.emp +
      ' · Smoke x' + s.level.tools.smoke +
      ' · Disguise x' + s.level.tools.disguise,
    '',
    'Press Enter or click to start. Good luck, and stay out of the cones.',
  ], GOLD);
}

function drawCaught(ctx, s) {
  panel(ctx, 'CAUGHT!', [
    s.caughtReason || 'A guard closed in on you.',
    '',
    'Room ' + s.level.id + ' · attempts: ' + s.attempts,
    '',
    'Press R to try the room again, or Esc for the title screen.',
  ], '#ff4444');
}

function drawClear(ctx, s) {
  const r = s.lastResult;
  panel(ctx, 'CLEAN GETAWAY', [
    s.level.name + ' — the ' + s.level.loot.label + ' is yours.',
    '',
    'Room take: $' + r.take.toLocaleString('en-US') +
      '   ·   Time: ' + r.timeText + ' (par ' + s.level.par + 's)',
    'Peak alarm: ' + Math.round(r.peakAlarm) + '%   ·   Rating: ' + r.rating,
    '',
    'Total take so far: $' + s.cash.toLocaleString('en-US'),
    '',
    'Press Enter for the next room.',
  ], GOLD);
}

function drawWin(ctx, s) {
  panel(ctx, 'THE VELVET VAULT IS EMPTY', [
    'All three rooms, cleaned out. The crew retires rich.',
    '',
    'Final take: $' + s.cash.toLocaleString('en-US'),
    'Rooms cleared: 3 / 3   ·   Total time: ' + s.totalTimeText,
    '',
    'Press Enter to play again.',
  ], GOLD_BRIGHT);
}

// --- Main entry ---------------------------------------------------------------

export function render(ctx, s, time) {
  ctx.clearRect(0, 0, WORLD_W, WORLD_H);
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  if (s.screen === 'title') {
    drawTitle(ctx, s, time);
    return;
  }
  drawFloor(ctx, time);
  drawExit(ctx, s.level.exit, s.loot.taken, time);
  drawSideLoot(ctx, s.sideLoot, time);
  drawLoot(ctx, s.loot, time);
  drawCover(ctx, s.level.cover);
  drawWalls(ctx, [...s.level.walls, ...s.level.cover]);
  for (const g of s.guards) drawGuard(ctx, g, time);
  for (const c of s.cameras) drawCamera(ctx, c, time);
  drawThief(ctx, s.thief, time);

  // Alarm-high red vignette.
  if (s.alarm.value >= 60 && s.screen === 'play') {
    const pulse = 0.10 + 0.06 * Math.sin(time * 6);
    const grad = ctx.createRadialGradient(640, 360, 200, 640, 360, 720);
    grad.addColorStop(0, 'rgba(255, 0, 0, 0)');
    grad.addColorStop(1, `rgba(255, 30, 30, ${pulse})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  drawHud(ctx, s);

  if (s.screen === 'brief') drawBrief(ctx, s);
  if (s.screen === 'caught') drawCaught(ctx, s);
  if (s.screen === 'clear') drawClear(ctx, s);
  if (s.screen === 'win') drawWin(ctx, s);
}
