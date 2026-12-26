// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The shape of the Sunstair, and nothing else, so that the ground and whatever
// grows on it can keep out of the way. `server/src/game/worlds/vesper/stair.rt`
// has the same numbers, and says what they are for. `stair-rock.ts` draws it.
import * as THREE from "three";
import { rise } from "../painter.ts";

/** The middle of Vesper. Its own file on the server has the same. */
const X=6000;
export const MIDDLE={x:X-420,z:-66};
/** The way up. The sun stands a little to the left of it, over the open side. */
export const WAY={x:-.98,z:-.199};
export const FOOT=-23, SMALL=10, RISE=.3, TREAD=.32, FLIGHT=TREAD*(SMALL-1);
/** How deep each of the nine great steps is. */
export const DEEP=[1.2,1.3,1.5,1.7,2,2.3,2.7,3.1,7.5];
/** Half as wide as the steps and the top are, and how far the rock goes to each side and behind the top. */
export const HALF=2.7, BROAD=4.5, ROCK=12.1, BACK=30.2;
const WALL: readonly (readonly [up: number, high: number])[]=[[-24,15],[-20,21.5],[-12,24],[-3,26.5],[6,30],[16,33],[24,35.5],[31,34]];
/** Where the flight of each great step begins, and where the top does. */
export const STARTS=DEEP.map((_,i)=>DEEP.slice(0,i).reduce((sum,deep)=>sum+deep+FLIGHT,FOOT));
export const SUMMIT=STARTS[8]!+FLIGHT, END=SUMMIT+DEEP[8]!, TOP=9*SMALL*RISE;

/** How far along the way up a point is, and how far to the left of it. */
export const along=(x: number,z: number): [up: number, left: number]=>[(x-MIDDLE.x)*WAY.x+(z-MIDDLE.z)*WAY.z,(x-MIDDLE.x)*WAY.z-(z-MIDDLE.z)*WAY.x];
/** The point that is that far along, and that far to the left. */
export const spot=(up: number,left: number)=>({x:MIDDLE.x+up*WAY.x+left*WAY.z,z:MIDDLE.z+up*WAY.z-left*WAY.x});

/** How high the steps are there. */
export function climb(up: number): number {
  const at=STARTS.findLastIndex(from=>up>=from);
  return at<0 || up>=END ? 0 : RISE*SMALL*at+RISE*Math.min(SMALL,Math.floor((up-STARTS[at]!)/TREAD+1));
}
export const holds=(up: number,left: number)=>up>=FOOT && up<END && Math.abs(left)<=(up<SUMMIT ? HALF : BROAD);

/** How far somebody is from the rock, along the ground. In it, or on its steps, it is 0. */
export function toRock(x: number,z: number): number {
  const [up,left]=along(x,z);
  return Math.hypot(Math.max(0,FOOT-up,up-BACK),Math.max(0,Math.abs(left)-ROCK));
}

/**
 * What somebody walks on: the steps, over the ground there would be. A foot
 * comes up a little before the edge of the next one, and nobody goes up in
 * jerks.
 */
export function stairs(x: number,z: number): number {
  const [up,left]=along(x,z);
  // Whoever leans on a wall stands on the step beside it.
  if (up<FOOT-TREAD || up>=BACK || Math.abs(left)>(up<SUMMIT ? HALF : BROAD)+.5) return 0;
  const at=STARTS.findLastIndex(from=>up>=from), into=up-(STARTS[at] ?? FOOT);
  const edge=at<0 ? -into : into<FLIGHT ? TREAD-into%TREAD : (STARTS[at+1] ?? Infinity)-up;
  return climb(Math.min(up,END-.01))+RISE*(1-rise(0,.55*TREAD,edge));
}

/** How high the wall on the closed side is. */
export function wallTop(up: number): number {
  const i=THREE.MathUtils.clamp(WALL.findIndex(([to])=>to>up),1,WALL.length-1), [from,low]=WALL[i-1]!, [to,high]=WALL[i]!;
  return low+(high-low)*THREE.MathUtils.clamp((up-from)/(to-from),0,1);
}
/** How high the rock is there, with the steps in it. */
export function rock(up: number,left: number): number {
  if (holds(up,left)) return climb(up);
  if (up<FOOT || up>BACK || Math.abs(left)>ROCK) return 0;
  if (left<0) return wallTop(up);
  return (up>18 ? TOP : climb(up+.6))+.9-.3*Math.max(0,left-HALF);
}

/** How steeply the sun must stand to come over the rock, for something at this point and this high: how far it rises in one meter. */
export function hidden(up: number,left: number,high: number,ahead: number,aside: number): number {
  const first=Math.max(0,(FOOT-up)/Math.max(.1,ahead));
  let most=-1;
  for (let half=1;half<=110;half++) {
    const far=first+.5*half, above=rock(up+ahead*far,left+aside*far)-high;
    if (above>most*far) most=above/far;
  }
  return most;
}
