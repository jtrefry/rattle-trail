// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

export const SPRINT_MS = 12000;
export const RECOVERY_MS = 8000;
export const STEP_MS = 65;
export const MAX_STEP_MS = 200;

// The trail clock owns both speed and stamina. A long silence counts as
// rest, never as permission to bank distance for a later move.
export function recover(ms: number, rest: number) {
  return Math.min(SPRINT_MS, ms + Math.max(0,rest)*SPRINT_MS/RECOVERY_MS);
}
