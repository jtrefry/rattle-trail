// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// When Vesper's sun flashes white. `server/src/game/worlds/vesper/flare.rt` has
// the rules and the reasons, and this is the same number, for whatever must be
// drawn in the very moment. It is also the fourth of Vesper's dials.
// Anybody who wants to know, on Vesper or at home, asks `flare()`.
import { trailTime } from "../../clock.ts";

/** One swing of the light, in milliseconds, and where in it the white begins. */
const SWING=25*60_000, FLASHES=[.09,.8];
/** Seconds of signs, of white, and of color. */
export const SIGNS=30, WHITE=6, COLOR=120;

/** Seconds since the white of the flare that is on. With none on, it is below zero, and says how long it is until the next. */
export function flare(now=trailTime()) {
  const since=FLASHES.map(flash=>{ const part=now/SWING-flash; return (part-Math.floor(part))*SWING/1000; }), last=Math.min(...since);
  return last<WHITE+COLOR ? last : Math.max(...since)-SWING/1000;
}
