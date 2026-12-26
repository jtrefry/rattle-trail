// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// When Vesper's sun flashes white. `server/src/game/worlds/vesper/flare.rt` has
// the rules and the reasons, and this is the same number, for whatever must be
// drawn in the very moment. It is also the fourth of Vesper's dials.
// Anybody who wants to know, on Vesper or at home, asks `flare()`.
import { trailTime } from "../../clock.ts";
import { rise } from "../painter.ts";

/** One swing of the light, in milliseconds, and where in it the white begins. */
const SWING=25*60_000, FLASHES=[.09,.8];
/** Seconds of signs, of white, and of color. */
export const SIGNS=30, WHITE=6, COLOR=120;

/** Seconds since the white of the flare that is on. With none on, it is below zero, and says how long it is until the next. */
export function flare(now=trailTime()) {
  const since=FLASHES.map(flash=>{ const part=now/SWING-flash; return (part-Math.floor(part))*SWING/1000; }), last=Math.min(...since);
  return last<WHITE+COLOR ? last : Math.max(...since)-SWING/1000;
}

/** How restless the sun is, from 0 to 1: more and more so for as long as there are signs. */
export const temper=(since=flare())=>since<-SIGNS || since>WHITE ? 0 : rise(-SIGNS,-1,since)*(1-rise(WHITE-1,WHITE,since));
/** How white everything is, from 0 to 1. For whoever asked for less motion it comes and goes more slowly, and is less. */
export const white=(still=false,since=flare())=>since<0 || since>WHITE+1.5 ? 0 : still ? .62*rise(0,1.6,since)*(1-rise(WHITE-2,WHITE+1.5,since)) : rise(0,.4,since)*(1-.12*rise(.5,1.4,since)*(1+Math.sin(since*5))/2)*(1-rise(WHITE-1.4,WHITE+.9,since));
/** How much color there is in the sky, from 0 to 1. */
export const colors=(since=flare())=>since<WHITE-.8 || since>WHITE+COLOR ? 0 : rise(WHITE-.8,WHITE+3.5,since)*(1-rise(WHITE+COLOR-16,WHITE+COLOR,since));
/** The same for shaders, such as those of the bells and the desert flowers. `flash` in `flash.ts` writes it for each frame. */
export const bloom={value:0};
