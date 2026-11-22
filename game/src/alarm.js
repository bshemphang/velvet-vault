// alarm.js — the alarm meter: the room's shared tension.
// Seen by a guard or a camera, the meter climbs; unseen, it slowly falls.
// At 100 the room locks down and the thief is caught. Above 60 the guards
// move faster and the room's lights turn red.

export function makeAlarm() {
  return {
    value: 0,
    peak: 0,
    // Who is seeing the thief right now, for the HUD and the siren.
    seenByGuard: false,
    seenByCamera: false,
    seenByName: '',
  };
}

export function updateAlarm(alarm, dt, guardSeen, cameraSeen, seenByName) {
  alarm.seenByGuard = guardSeen > 0;
  alarm.seenByCamera = cameraSeen > 0;
  alarm.seenByName = seenByName;

  if (guardSeen > 0 || cameraSeen > 0) {
    // Guards raise it fast, cameras steadily; closer and more centred is worse.
    const rate = guardSeen * 26 + cameraSeen * 16;
    alarm.value += rate * dt;
  } else {
    alarm.value -= 4.5 * dt; // the room calms down, slowly
  }
  if (alarm.value < 0) alarm.value = 0;
  if (alarm.value > 100) alarm.value = 100;
  if (alarm.value > alarm.peak) alarm.peak = alarm.value;
}

export function alarmHigh(alarm) {
  return alarm.value >= 60;
}

export function alarmCaught(alarm) {
  return alarm.value >= 100;
}
