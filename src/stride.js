// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

export const SPRINT_MS = 12000;
export const RECOVERY_MS = 8000;
export const STEP_MS = 65;
export const MAX_STEP_MS = 200;
export const SPRINT_SPEED = 1.65;

// The trail clock owns both speed and stamina. A long silence counts as
// rest, never as permission to bank distance for a later move.
export function recover(ms, rest) {
  return Math.min(SPRINT_MS, ms + Math.max(0,rest)*SPRINT_MS/RECOVERY_MS);
}

export function stride(previous, now, sprint, fed=false) {
  const elapsed = previous ? Math.max(0,now-previous.at) : STEP_MS;
  const moving = elapsed > MAX_STEP_MS ? STEP_MS : elapsed;
  const ready = recover(previous?.ms ?? SPRINT_MS, elapsed-moving);
  const locked = previous?.locked && ready < SPRINT_MS;
  const cost=fed ? .5 : 1;
  const run = sprint && !locked ? Math.min(moving,ready/cost) : 0;
  const ms = run ? Math.max(0,ready-run*cost) : recover(ready,moving);
  return {
    at:now, ms, locked:ms === 0 || Boolean(locked && ms < SPRINT_MS),
    running:run > 0,
    // Existing terrain limits describe one 130 ms walking step.
    scale:(moving + run*(SPRINT_SPEED-1))/130,
  };
}

export function staminaView(previous, now) {
  const idle = previous ? Math.max(0,now-previous.at) : 0;
  const ms = recover(previous?.ms ?? SPRINT_MS,idle);
  return {ms, locked:Boolean(previous?.locked && ms < SPRINT_MS),
    running:Boolean(previous?.running && idle < MAX_STEP_MS)};
}
