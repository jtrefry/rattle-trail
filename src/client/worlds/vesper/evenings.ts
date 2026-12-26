// SPDX-License-Identifier: MIT

// What this evening brings. It is always evening here, but no two swings of
// the light are quite alike. Each has one thing of its own that goes on for
// all of it, so whoever walks the same way twice finds something else there.
// It follows from the trail's clock, so everybody sees the same.
import { trailTime } from "../../clock.ts";
import { speck } from "../painter.ts";

/** One swing of the light, in milliseconds. */
const SWING=25*60_000;

/**
 * - `sails`: leaf cutters bring in a fallen sail, piece by piece, across the trail.
 * - `straw`: the wind has got hold of the straw, and rolls it home.
 * - `stars`: stars fall over the dark side.
 * - `sparks`: whatever lives in the snow jumps, all of it, one row after the next.
 */
const EVENINGS=["sails","stars","straw","sparks"] as const;
export type Evening=typeof EVENINGS[number];

/** Which swing this is, counted from long ago. The middle of one is where the light has gone farthest west, so nobody sees the change from the Band. */
export const swing=(now=trailTime())=>Math.floor(now/SWING+.25);
/** What this one brings. They take turns, so nobody ever gets the same twice running. */
export const evening=(now=trailTime()): Evening=>EVENINGS[((swing(now)%4)+4)%4]!;
/** A number from 0 to 1 that is the same for all of this evening. */
export const lot=(use: number,now=trailTime())=>speck(swing(now)%9973,use);
/** The trail's own seconds, for what everybody must see in the same place. They start again with each evening. */
export const seconds=(now=trailTime())=>((now/SWING+.25)%1)*SWING/1000;
