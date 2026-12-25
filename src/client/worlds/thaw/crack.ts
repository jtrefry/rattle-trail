// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The shape of the crack that the Blue Stair goes down into, and nothing else,
// so that the ground, the snow, and the grass can all keep out of it.
// `stair.rt` on the server has the same walls. Its steps end a little sooner,
// because its pieces of broken ice are as wide as they are.
import * as THREE from "three";
import { noise, rise } from "../painter.ts";

/** The middle of Thaw. Its own file on the server has the same. */
export const X=12000;

/** Where the steps begin and end, half as wide as they are, and how many. */
export const MOUTH=-27, FOOT=-47, HALF=2.5, STEPS=24, DOWN=8;
/** The room at the bottom. */
export const ROOM={x:X-290,z:-53.5,wide:8};
/** The oldest ice of all stands at the far end of it. */
export const OLDEST={x:X-290,z:-60.1};
/** The middle of the way down. No crack is straight. */
export const middle=(z: number)=>X-290+1.1*Math.sin((MOUTH-z)*.21);

/** How far a point is from the edge of the crack. Below zero is in it. */
export function stairward(x: number,z: number): number {
  if (x<X-312 || x>X-268 || z>-10 || z<-76) return 20;
  const room=Math.hypot(x-ROOM.x,z-ROOM.z)-ROOM.wide-.35*noise(x/3,z/3), side=Math.abs(x-middle(z))-HALF;
  if (z<FOOT-2) return room;
  return Math.min(room,z>MOUTH ? Math.hypot(Math.max(0,side),z-MOUTH) : side);
}
/** How deep the steps are. Each is flat, and worn round at its edge. In front of the first there is room to change one's mind. */
export const FIRST=MOUTH-1.5;
/** How bare the ice is. Snow lies on the ground in front of it, and as far in as that ground can still be seen, but not on the steps. */
export const swept=(x: number,z: number)=>z>FIRST-1.7 ? 0 : 1-rise(.7,1.5,stairward(x,z));
function step(z: number) {
  const along=THREE.MathUtils.clamp((FIRST-z)/(FIRST-FOOT),0,1)*STEPS, at=Math.floor(along);
  return -DOWN/STEPS*Math.min(STEPS,at+rise(.74,1,along-at));
}
/** The ice that was pushed up at its edge, on top of the ground. */
const crest=(x: number,z: number,away: number)=>Math.max(.35,1.35+1.3*noise(x/2.3,z/2.3)+.4*noise(x,z))*(1-rise(.9,4.4,away))*(1-rise(MOUTH-6,MOUTH-1,z));
/** The ground here, on the steps and round them, over the ground there would be. */
export function stairGround(x: number,z: number,ground: number): number {
  const away=stairward(x,z);
  if (away>4.4) return ground;
  if (away>0) return ground+crest(x,z,away);
  // Water has gone over the same places for a long time.
  const pool=.34*(1-rise(1.6,2.5,Math.hypot(x-POOL.x,z-POOL.z)));
  return step(z)-pool-(z>FOOT ? .05*(1-((x-middle(z))/HALF)**2)*(1-rise(FIRST-1,FIRST,z)) : 0);
}
/** The loose ground has to be out of the way of it. It is one of a wide net, and a corner that goes down takes everything up to
 * the next corner with it: so this begins one mesh behind the mouth, where the steps still lie level with the ground. */
export function stairUnder(x: number,z: number): number {
  const away=stairward(x,z);
  return away>1.6 || z>FIRST-.1 ? 0 : away>0 ? crest(x,z,away)+DOWN+3 : 3;
}
export const POOL={x:ROOM.x-5.4,z:ROOM.z-1.2};
