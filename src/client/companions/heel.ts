// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How a companion keeps beside somebody. It goes where they go, a little to one
// side and never through their legs. When they stand still it comes to rest near
// them, and does not get up again for a step or two.

/** Somebody who has a companion. */
export interface Owner { x: number; z: number; heading: number }
/** Where it is, and how fast it goes. */
export interface Walker { x: number; z: number; vx: number; vz: number }

export interface Manner {
  /** Where it likes to be: so far to their left, and so far ahead of them, in meters. */
  side: number;
  ahead: number;
  /** While they stand, it stays where it is until they are farther away than this. */
  leash: number;
  /** How quickly it changes its speed: the seconds that it takes for most of it. */
  heavy: number;
}

/** Slower than this somebody stands, in meters a second. */
const STANDS=.35;
/** Farther than this it did not walk: somebody was carried, or came out of a mine. */
const LOST=9;
/** It keeps this far from their feet. */
const FEET=.42;

export interface Heel {
  /** Seconds since it came to rest. 0 while it walks. */
  rest: number;
  /** How fast they go, in meters a second. */
  pace: number;
  /** It could not have walked here. */
  jumped: boolean;
}

/** `free` says whether somebody could stand at a place. Whoever does not know leaves it out. */
export function keepHeel({side,ahead,leash,heavy}: Manner,free: (x: number,z: number) => boolean=()=>true) {
  const heel: Heel={rest:0,pace:0,jumped:false};
  let was: Owner | null=null, vx=0, vz=0, settled=false;
  /** Beside them; on their other side, if a tree stands there; or else behind them, where they have just been. */
  function place({x,z,heading}: Owner) {
    const s=Math.sin(heading), c=Math.cos(heading);
    for (const [left,on] of [[side,ahead],[-side,ahead],[side*.55,-.5]] as const) {
      const at={x:x+c*left+s*on,z:z-s*left+c*on};
      if (free(at.x,at.z)) return at;
    }
    return {x:x-s*.95,z:z-c*.95};
  }
  return (owner: Owner,me: Walker,dt: number): Heel=>{
    const far=Math.hypot(owner.x-me.x,owner.z-me.z);
    heel.jumped=!was || !(far<LOST);
    if (heel.jumped) {
      Object.assign(me,place(owner),{vx:0,vz:0});
      [vx,vz,settled]=[0,0,true];
    } else if (dt>0) {
      const near=1-Math.exp(-dt/.12);
      vx+=((owner.x-was!.x)/dt-vx)*near;
      vz+=((owner.z-was!.z)/dt-vz)*near;
    }
    was={...owner};
    heel.pace=Math.hypot(vx,vz);
    const walks=heel.pace>STANDS, goal=place(owner), dx=goal.x-me.x, dz=goal.z-me.z;
    if (walks || far>leash) settled=false;
    else if (Math.hypot(dx,dz)<.22) settled=true;
    let wantX=0, wantZ=0;
    if (!settled) {
      [wantX,wantZ]=[(walks ? vx : 0)+2.4*dx,(walks ? vz : 0)+2.4*dz];
      // Around their feet, not between them.
      const close=FEET-far;
      if (close>-.2 && far>.01) {
        const push=4*(close+.2);
        wantX+=(me.x-owner.x)/far*push;
        wantZ+=(me.z-owner.z)/far*push;
      }
    }
    const share=1-Math.exp(-dt/heavy);
    me.vx+=(wantX-me.vx)*share;
    me.vz+=(wantZ-me.vz)*share;
    heel.rest=settled && Math.hypot(me.vx,me.vz)<.12 ? heel.rest+dt : 0;
    return heel;
  };
}
