// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How finely somebody is drawn, for `hiker-levels.ts`, which chooses it, and
// for everything that hangs on them.
import { phone } from "./worlds/painter.ts";

/** 0 is near, 1 is from some meters away, and 2 is from far. */
export type Level=0 | 1 | 2;
export interface Change {
  shown: Level;
  /** The version that is just going, if any is. */
  before: Level | null;
  /** How far the one that is there has taken over, from 0 to 1. */
  share: number;
}
/** Whether a version of a body is one shape. On a phone even the near one is. */
export const whole=(level: Level)=>phone || level>0;
/** The part of the dots that a version has now, for `dither.ts`. */
export const dotsOf=({shown,before,share}: Change,level: Level | null)=>before===null || level===null ? 0 : level===shown ? Math.max(.001,share) : -Math.max(.001,share);
