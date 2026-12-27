// SPDX-License-Identifier: MIT

// Where snakes have lain for a very long time: the giant between its warm
// rocks, and the two who are asleep back to back. Nothing grows there, and the
// ground is worn smooth. The places are the server's, in `vesper/snakes.rt`.
import * as THREE from "three";
import { stony } from "../clad.ts";
import { noise, rise, speck } from "../painter.ts";
import type { Model } from "../painter.ts";
import { put, rock } from "../props.ts";

/** The middle of Vesper on the map, and where the flat stones lie that a snake warms itself on. `visitor.rt` has the same places. */
const X=6000, STONES=[[-166,-1.5],[-104,-4],[-36,13],[44,-8],[112,-11],[176,6.5],[236,-9]] as const;
/** The lairs, and the stones: where, and how far it is bare all the way and not at all, in meters. */
const LAIRS=[{x:X-350,z:96,all:5.5,none:10.5},{x:X+8,z:93,all:1.1,none:2.3},...STONES.map(([x,z])=>({x:X+x,z,all:1.7,none:2.7}))];

/** How bare the ground is here, from 0 to 1. */
export function lain(x: number,z: number) {
  let most=0;
  for (const {x: atX,z: atZ,all,none} of LAIRS) {
    const out=Math.hypot(x-atX,z-atZ);
    if (out<none*1.2) most=Math.max(most,1-rise(all,none,out*(1+.16*noise(x*.7,z*.7))));
  }
  return most;
}
/** Darker where it is worn, with a pale ring where a heavy body has gone round and round. */
export function worn(x: number,z: number,color: THREE.Color) {
  const bare=lain(x,z);
  if (!bare) return;
  const out=Math.hypot(x-LAIRS[0]!.x,z-LAIRS[0]!.z);
  color.multiplyScalar(1-.34*bare+.3*bare*(1-rise(.25,.8,Math.abs(out-3.1))));
}

/** Flat, black, and level with the ground, so that nobody stumbles over it. The middle has been polished by a great many bellies. */
export const baskStone: Model=()=>{
  const near=new THREE.Group(), far=new THREE.Group();
  for (const [group,fine] of [[near,true],[far,false]] as const) {
    // As black as a stone can be where there is only starlight, and still not look like a hole.
    const look=stony("vesper-rock",{size:2.6,color:0xe8d0d0,deep:.9,black:.34});
    put(group,rock(1.75,71,{color:0x8a7674,top:0xb8a098,cut:.5,detail:fine ? 4 : 2}).scale(1.05,.055,.92),look,0,.012,0);
    if (fine) put(group,rock(.5,72,{color:0x8a7674,top:0xa89088,cut:.4,detail:2}).scale(1.3,.09,.8),look,1.75,.005,.85);
  }
  near.userData.far=far;
  return near;
};

/** Black and round, and polished to the height of a very large snake. */
export const warmRock=(seed: number): Model=>()=>{
  const near=new THREE.Group(), far=new THREE.Group();
  for (const [group,fine] of [[near,true],[far,false]] as const) {
    const look=stony("vesper-rock",{size:3.4,color:0x9a6a5c,deep:.9});
    const big=rock(1.2,seed*9+4,{color:0xa88074,top:0xe8b898,cut:.34,detail:fine ? 4 : 2}).scale(1.05,.7+.24*speck(seed,8),.95);
    put(group,big,look,0,.34,0);
    put(group,rock(.42,seed*9+5,{color:0x98746a,top:0xd8a88c,cut:.4,detail:fine ? 2 : 1}).scale(1.2,.6,1),look,1.1,.08,.55);
  }
  near.userData.far=far;
  return near;
};
