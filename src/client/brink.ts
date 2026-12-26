// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The ends of a far world turn people round. The server bends their steps
// along the edge (`server/src/game/brink.rt`), and this turns their view the
// same way, so that nobody walks sideways or looks at where they cannot go.
import type { Mark, Realm } from "./api.ts";

/** How far from the edge it begins to be felt, in meters, and how fast it turns somebody, in radians each second. */
const FELT=8, TURNS=1.9;

const soft=(from: number,to: number,x: number)=>{ const share=Math.max(0,Math.min(1,(x-from)/(to-from))); return share*share*(3-2*share); };

/** Whether the end that somebody is close to lets them over, and how far it is to full tanks from there. */
export const over=(marks: readonly Mark[])=>{ const one=marks.find(mark=>mark.kind==="over"); return one && {open:one.which===1,home:one.value}; };

/** How far to turn the view of somebody who walks straight on, in this frame. `yaw` is 0 for north, and grows to the left. `open` says that they may walk on. */
export function turnAtEnd({ground,loops}: Pick<Realm, "ground" | "loops">,at: { x: number; z: number },yaw: number,dt: number,open=false): number {
  const [west,east,north,south]=ground as [number, number, number, number], x=-Math.sin(yaw), z=-Math.cos(yaw);
  const ends: [outX: number, outZ: number, left: number][]=[[0,-1,at.z-north],[0,1,south-at.z]];
  const round=loops || open;
  if (!round) ends.push([-1,0,at.x-west],[1,0,east-at.x]);
  // It lets go of them once they look a little inward. In a corner the end
  // that they walk against most is the one that counts, or two would cancel out.
  let near=0, hardest=0, outX=0, outZ=0;
  for (const [toX,toZ,left] of ends) {
    const felt=1-soft(0,FELT,left), hard=felt*(x*toX+z*toZ+.2);
    if (hard>hardest) { near=felt; hardest=hard; outX=toX; outZ=toZ; }
  }
  if (!near) return 0;
  // On the way they already lean, or else toward the middle of the world.
  const lean=-x*outZ+z*outX, middle=-((west+east)/2-at.x)*outZ+((north+south)/2-at.z)*outX, turned=(Math.abs(lean)>.2 ? lean : middle)<0 ? -1 : 1;
  // In a corner there is another end on that side, so it is the other way.
  const aheadX=at.x-turned*outZ*FELT/2, aheadZ=at.z+turned*outX*FELT/2, way=aheadZ<north || aheadZ>south || !round && (aheadX<west || aheadX>east) ? -turned : turned;
  const goalX=-way*outZ-.3*outX, goalZ=way*outX-.3*outZ, by=Math.atan2(goalX*z-goalZ*x,goalX*x+goalZ*z), most=TURNS*near*dt;
  return Math.max(-most,Math.min(most,by));
}
