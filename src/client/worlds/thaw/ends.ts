// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where Thaw ends. The ice came this far, and then it stopped. In front of it
// lies all that it pushed along: a bank of stones, with snow between them that
// no summer has reached. Behind that stands the ice itself.
import { noise, rise } from "../painter.ts";
import { outside, ragged, SIDES } from "../ends.ts";
import type { Ends } from "../ends.ts";
import { icy } from "../front.ts";
import { X } from "./seasons.ts";

/** Its four sides, as the server has them. */
const GROUND=[X-600,X+600,-200,200] as const;
const seed={west:2,east:7,north:12,south:17};
export const ends: Ends={
  rise(side,out,along) {
    // The bank of stones, then a dip where the water runs, and then the ice.
    const bank=3.4*ragged(along,seed[side])*rise(0,8,out)*(1-.6*rise(9,14,out)), front=12.5*ragged(along/1.4,seed[side]+3)*rise(21.6,24.6,out);
    return bank+front;
  },
  rows:[
    {kind:"boulder",sides:SIDES,out:3.4,wander:2.2,apart:3.1,sizes:[.7,2],wide:1.1},
    {kind:"boulder",sides:SIDES,out:8,wander:2.4,apart:4,sizes:[1.2,3.1],wide:1.2},
  ],
  // Cracked all over, white where the snow lies, and blue wherever it broke.
  faces:SIDES.map(side=>({
    side,from:(side==="north" || side==="south" ? GROUND[0] : GROUND[2])-30,to:(side==="north" || side==="south" ? GROUND[1] : GROUND[3])+30,
    out:14,leans:3.6,high:along=>12.5*ragged(along/1.4,seed[side]+3),cracks:6.5,deep:4,beds:4,
    colors:[0x3d86bf,0x6fb4e0,0x9fd2f0,0xd2ecfa],inside:0x2a72a8,top:0xf4fafe,seed:seed[side],look:()=>icy(0x3f7484,.5,.35),
  })),
  grows:.12,
};
/** How much of the ground at a point is old snow, which stays. */
export const lasting=(x: number,z: number)=>rise(1.5,7,outside(GROUND,x,z)+2.6*noise(x/4,z/4)+1.3*noise(x/1.4,z/1.4));
