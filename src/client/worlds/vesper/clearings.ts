// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where many feet have been: level ground, with hardly anything on it, round
// something that somebody may want to see all of.
import { noise, rise } from "../painter.ts";
import { trodden } from "./mittens.ts";

/** Where each is, how far it is level, and how far bare, in meters. */
const CLEARINGS=[
  // The nine old bells.
  {x:6070,z:-110,level:5,bare:4.3},
  // Before the blank stone, and over the room that is there.
  {x:5905,z:52,level:7.4,bare:2.4},
  // The five caches.
  {x:6088,z:6,level:2.6,bare:2.2},
  {x:6160,z:-8.6,level:2.6,bare:2.2},
  {x:6262,z:11,level:2.6,bare:2.2},
  {x:6362,z:17.5,level:2.6,bare:2.2},
  {x:6533,z:52,level:2.6,bare:2.2},
  // The nest in the dark.
  {x:6366,z:-52,level:4,bare:2.6},
] as const;

/** From 0 in the middle of one, where the ground is level, to 1 outside. */
export const rolls=(x: number,z: number)=>CLEARINGS.reduce((least,one)=>{
  const out=Math.hypot(x-one.x,z-one.z);
  return out>one.level+7 ? least : Math.min(least,rise(one.level,one.level+6,out));
},1);

/** From 0 outside of them to 1 where nothing grows. */
export const cleared=(x: number,z: number)=>CLEARINGS.reduce((most,one)=>{
  const out=Math.hypot(x-one.x,z-one.z);
  return out>one.bare+1.8 ? most : Math.max(most,1-rise(one.bare-.5,one.bare+.7,out+.7*noise(x*.8,z*.8)+.3*noise(x*2.3,z*2.3)));
},trodden(x,z));
