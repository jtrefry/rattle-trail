// SPDX-License-Identifier: MIT

// Everything small that goes on between the places of Vesper, and that minds
// who goes by. This is only where it all comes together: each of them has a
// file of its own.
import { rise } from "../painter.ts";
import type { Now, Stage, Stand } from "../painter.ts";
import { tread } from "./between.ts";
import { carriedHere } from "./carried.ts";
import { hotfoots, standing } from "./hotfoots.ts";
import { falling } from "./falling.ts";
import { starry } from "./light.ts";
import { lookouts, watching } from "./burrows.ts";
import { makePassers } from "./passers.ts";
import { clear, pillars } from "./pillars.ts";
import { regatta } from "./regatta.ts";
import { skips } from "./skips.ts";
import { slate } from "./slate.ts";
import { tumbling } from "./tumbling.ts";
import { creaking } from "./wrecks.ts";

type Share=(x: number,z: number)=>number;

/** Where the leaf cutters are, once they have been drawn. */
let sailing: () => Stand[]=()=>[];
/** All that can be looked at now, and moves. */
export const goingOn=(): Stand[]=>[...watching(),...standing(),...sailing()];

/** `dry` is from 0 in the water or on the ice to 1 on dry land. */
export function goingsOn(stage: Stage,middle: number,dry: Share) {
  const {realm: {trails}}=stage;
  /** How far south the long trail runs at so many meters east of the middle. */
  const south=(east: number)=>{
    const x=middle+east, [a,b,c,d]=trails.find(one=>one[0]<=x && one[2]>=x) ?? [x,0,x+1,0];
    return b+(d-b)*(x-a)/(c-a);
  };
  const passing=makePassers(), watch=lookouts(stage), sparks=skips(stage,middle), shine=pillars(stage), rolls=tumbling(stage,middle,dry), falls=falling(stage), lying=carriedHere(stage), writes=slate(stage), creaks=creaking(stage);
  const stands=hotfoots(stage,(x,z)=>(1-rise(-245,-205,x-middle))*dry(x,z)), line=regatta(stage,middle,south,dry);
  sailing=()=>{ const at=line.where(); return at ? [["cutter",...at,.3,3]] : []; };
  /** `meters` is how far the player is on the sunny side of the line. */
  return (now: Now,meters: number)=>{
    // How dark it is so far east, for all who only come out then.
    const edge=meters+now.focus.x, night=(x: number)=>1-rise(-120,-15,edge-x), passers=passing(now);
    watch(now,passers,night);
    sparks(now,tread(passers),night,(x,z)=>1-dry(x,z));
    shine(now,edge,clear(meters));
    stands(now,passers);
    rolls(now,passers);
    line.move(now,passers);
    falls(now,starry(meters));
    // As `air` in `vesper.rt` has it, but without a step.
    const [,hot=-220,cold=220]=now.there.dials;
    lying(now,passers,x=>rise(0,14,hot+middle-x)-rise(0,14,x-cold-middle),night);
    writes(now);
    creaks(now);
  };
}
