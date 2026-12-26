// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Taps on something that listens. The page measures the time between two of
// them, so that a slow connection never spoils anybody's rhythm, and whatever
// draws the world hears each at once.

/** After this many seconds, a tap is the first of a new try. */
const LAST=2.6;
let last=-Infinity, count=0;

/** Somebody taps now. How many seconds it is since the tap before, or 0 for the first. */
export function tap(now=performance.now()): number {
  const wait=(now-last)/1000;
  last=now;
  count++;
  return wait>LAST ? 0 : Math.max(.01,Math.round(wait*1000)/1000);
}
/** How many taps there have been on this page. */
export const taps=()=>count;

/** The waits between beats that the server's number stands for, in seconds. See `code` in `server/src/game/worlds/vesper/ice.rt`. */
export function waits(value: number): number[] {
  const code=value%1024, many=Math.floor(Math.log2(Math.max(1,code)));
  return Array.from({length:many},(_,i)=>(code>>i)&1 ? 1 : .4);
}
