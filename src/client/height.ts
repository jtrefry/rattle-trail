// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How high above the ground somebody is drawn. The rules are in
// `server/src/game/height.rt`: every jump begins at the same speed, so where
// gravity is half as strong it lasts twice as long and goes twice as high.
import { trailTime } from "./clock.ts";
import { underfoot } from "./worlds/painter.ts";

/** A jump where gravity is 1, in milliseconds and meters. */
export const JUMP_MS=700;
const JUMP_HIGH=.6;

export interface Risen { jumping?: boolean; jumpUntil?: number; up?: number | null }

/** How much of a jump is over, from 0 to 1. More than 1 is on the ground again. */
export const leapt=({jumpUntil=0}: Risen,gravity=underfoot.gravity,now=trailTime())=>1-(jumpUntil-now)*gravity/JUMP_MS;

/** Meters above the ground now, for a jump. */
export function hopping({jumping,jumpUntil=0}: Risen,gravity=underfoot.gravity,now=trailTime()): number {
  if (!jumping) return 0;
  const part=Math.min(1,Math.max(0,leapt({jumpUntil},gravity,now)));
  return 4*JUMP_HIGH/gravity*part*(1-part);
}

/** Follows the height that the server gives, a few times a second, without steps. */
export function climber() {
  let up=0;
  return (body: Risen,dt: number): number => {
    const to=body.up ?? 0;
    up=Math.abs(to-up)>12 ? to : up+(to-up)*(1-Math.exp(-dt/.12));
    if (Math.abs(up)<.004 && !to) up=0;
    return up+hopping(body);
  };
}
