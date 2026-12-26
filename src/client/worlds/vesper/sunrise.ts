// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The only morning that Vesper has ever had, and its first evening. The sun
// has stood where it stands for as long as anybody knows. Once, for whoever is
// on top of the Sunstair when the light is at its farthest, it goes on. First
// the light draws back over the whole land, to the foot of the stair, as a wave
// does before it breaks. Then the day runs east, and the sun climbs. And then,
// because nobody has ever shown it how, it sets, and has to find the way back.
//
// Everything here is a sum of the seconds since the scene began, so everybody
// sees the same, wherever they stand and whenever they came.
import { rise } from "../painter.ts";
import type { Now } from "../painter.ts";
import { playing } from "../scene.ts";

/** The day comes from here, in meters east of the middle, and runs this fast. */
const FROM=-520;
export const RUNS=88;
/** Where whoever began it stands. */
const STAIR=-420;
/** How far the light draws back before that: just short of the stair, which stands in the last of it. */
const DRAWN=-405;
/** What it is like at noon and at midnight: how many meters into the sunny side that would be, if the world were that large. */
const NOON=1000, NIGHT=-205;
/** Nobody is left in more darkness than this, for those few seconds: the stars still show the way. */
const DARK=-165;

export interface Weather {
  /** How many meters on the sunny side of the line somebody is, or seems to be. Below 0 it is dark. All the colors follow this. */
  meters: number;
  /** The same for how high the sun stands. It is slower than its light. */
  sun: number;
  /** How much of that is a real day, blue and gold, from 0 to 1. Only the sunrise has one. */
  day: number;
}

type Seen=Pick<Now,"there" | "realm">;
/** How far the day has come, in meters east of the middle, or null when nobody is awake to see it. */
export function dayAt(now: Seen): number | null {
  const play=playing(now,"sunrise");
  return play && play.since("light")>=0 ? FROM+RUNS*play.since("light") : null;
}
/** How many seconds ago the day came by a place, or will. */
export const litFor=(now: Seen,east: number)=>{ const day=dayAt(now); return day===null ? -Infinity : (day-east)/RUNS; };

/** Whether the sun stands where it always does: 1, and 0 for as long as it has its one day. */
export function asEver(now: Seen) {
  const play=playing(now,"sunrise");
  return play ? 1-play.through("hush",4)*(1-play.through("back",11)) : 1;
}

/** An evening, by the second: quickly down from noon, and then slowly through all the colors there are. */
const evening=(seconds: number)=>330+670*Math.exp(-Math.max(0,seconds)/1.6)-22*Math.max(0,seconds);

/** The light at a place, `east` of the middle in meters. */
export function weather(now: Seen,east: number): Weather {
  const line=now.there.dials[0] ?? 0, play=playing(now,"sunrise"), kept=line-east;
  if (!play) return {meters:kept,sun:kept,day:0};
  const usual=kept+Math.min(0,Math.max(DARK,line+(DRAWN-line)*play.through("hush",4.4)-east)-Math.max(DARK,kept)), lit=litFor(now,east), home=play.since("home"), back=play.through("back",11);
  const comes=(meters: number)=>{
    if (home>0) meters=Math.max(NIGHT,Math.min(meters,evening(home)));
    return meters+(kept-meters)*back;
  };
  // The edge of the day runs over the ground like any other edge of the light, only faster.
  const meters=comes(Math.max(usual,Math.min(NOON,RUNS*lit)));
  // There is one sun for all of them, so it climbs at the same time everywhere where it is up.
  const sun=comes(usual+Math.max(0,NOON-usual)*rise(8,30,litFor(now,STAIR))*rise(0,6,lit));
  return {meters,sun:Math.max(sun,Math.min(meters,60)),day:play.since("back")>0 ? 0 : rise(0,5,lit)*rise(330,640,meters)};
}
