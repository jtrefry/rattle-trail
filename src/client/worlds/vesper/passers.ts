// SPDX-License-Identifier: MIT

// Who goes by. Everything small on Vesper keeps an eye on whoever is large, so
// they all ask here: where somebody is, how fast they go, and since when they
// have kept still.
import type { Now } from "../painter.ts";

export interface Passer {
  x: number; z: number;
  /** Meters each second, and which way. */
  pace: number; east: number; south: number;
  /** For how many seconds they have not moved. */
  still: number;
  /** Down on their heels, which frightens nobody. */
  low: boolean;
  snake: boolean;
  /** What is in both their arms, by the server's word for it. */
  load?: string | null;
  /** The player who looks at this page. */
  me: boolean;
}

/** Slower than this is not a step, in meters each second. */
const STEP=.35;
/** Faster than this is no walk, but somebody who has just been put somewhere else. */
const LEAP=30;

export function makePassers() {
  const known=new Map<string, Passer & { seen: number }>();
  let round=0;
  const follow=(id: string,x: number,z: number,dt: number,more: Pick<Passer, "low" | "snake" | "load" | "me">)=>{
    const old=known.get(id), one=old ?? {x,z,pace:0,east:0,south:0,still:0,seen:0,...more}, share=Math.min(1,dt*6);
    if (old && dt>0) {
      const east=(x-one.x)/dt, south=(z-one.z)/dt, leapt=Math.hypot(east,south)>LEAP;
      one.east+=((leapt ? 0 : east)-one.east)*share;
      one.south+=((leapt ? 0 : south)-one.south)*share;
      one.pace=Math.hypot(one.east,one.south);
    }
    one.still=one.pace<STEP ? one.still+dt : 0;
    Object.assign(one,more,{x,z,seen:round});
    if (!old) known.set(id,one);
  };
  /** Everybody near, the player first. */
  return ({you,view,focus,dt}: Now): Passer[]=>{
    round++;
    follow("me",focus.x,focus.z,dt,{low:you.stance==="crouch",snake:you.role==="snake",load:you.load,me:true});
    for (const {id,x,z,stance,load} of view.hikers) follow(id,x,z,dt,{low:stance==="crouch",snake:false,load,me:false});
    for (const {id,x,z} of view.snakes) follow(id,x,z,dt,{low:true,snake:true,me:false});
    for (const [id,{seen}] of known) if (seen!==round) known.delete(id);
    return [...known.values()];
  };
}
