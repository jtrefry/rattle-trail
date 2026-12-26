// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The tonics on a belt: round, bright, and one for each world that is open to
// whoever wears them. Their row says how far somebody has come.
import * as THREE from "three";
import { at, BRAID, LEATHER, LINE, METAL, PAINT } from "./stuff.ts";
import type { Piece } from "./stuff.ts";
import type { Body } from "./coat.ts";
import { bent, few } from "./things.ts";
import type { Point, Thing } from "./things.ts";

/** The two colors in each vial. */
export const VIALS: Record<string, [number, number]>={dusk:[0xff8a2a,0x8a5cff],feather:[0x8dffb4,0xd8ffe4],frost:[0xe8f6ff,0x7fc4ff],eclipse:[0xffe9b8,0xffb347],twin:[0xff5fa2,0x35e0e8]};
/** The last one is as clear as water, and just as exciting. */
export const CLEAR: [number, number]=[0xf2f6f4,0xdfe9e6];
/** Where each hangs, from straight ahead, and to the left in degrees. The middle is for the buckle. */
const ROUND=[62,41,21,-21,-41,-62];
const SIZE=.03;
/** The middle of the belt, in meters from the feet. */
export const BELT={y:.985,z:-.02};

/** A line drawn tightly round a body, as far from its middle as that is in each direction. */
type Waist=(turn: number) => number;
const waists=new WeakMap<Body, Waist>(), STEPS=36;
/** The waist of this body, over whatever it wears. It is measured once. */
export function waist(body: Body): Waist {
  let round=waists.get(body);
  if (round) return round;
  const arm=body.names.map(name=>/Arm|Hand|Finger/.test(name));
  const near=body.corners.filter(({at: spot,bones,shares})=>Math.abs(spot.y-BELT.y)<.035 && !bones.some((bone,k)=>arm[bone] && shares[k]!>.2));
  // How far it goes each way, and from that, how far a tight strap is from the middle.
  const far=Array.from({length:STEPS},(_,i)=>{ const a=2*Math.PI*i/STEPS; return Math.max(...near.map(({at: spot})=>spot.x*Math.sin(a)+(spot.z-BELT.z)*Math.cos(a))); });
  round=turn=>Math.min(...far.map((reach,i)=>{ const slant=Math.cos(2*Math.PI*i/STEPS-turn); return slant>.2 ? reach/slant : Infinity; }));
  waists.set(body,round);
  return round;
}

/** Vials on a belt round this waist, and `more` meters farther out. */
export function belted(ids: readonly string[],round: Waist,more: number): Thing {
  const on=(a: number,out: number,y=0): Point=>{ const r=round(a)+more+out; return [r*Math.sin(a),y,r*Math.cos(a)]; };
  const band=bent(Array.from({length:STEPS},(_,i)=>on(2*Math.PI*i/STEPS,.003)),.0055,{steps:STEPS*2,round:6,closed:true}).scale(1,2.6,1);
  const pieces: Piece[]=[{shape:band,of:LEATHER,color:0x4d3322,size:.09},{shape:at(new THREE.TorusGeometry(.017,.0034,6,4),0,0,on(0,.010)[2],[0,0,Math.PI/4]),of:METAL,color:0xd9ae63,size:.08}], glass: Piece[]=[];
  ids.slice(0,ROUND.length).forEach((id,i)=>{
    const a=ROUND[i]!*Math.PI/180, [x,y,z]=on(a,.033,-.055-.004*(i%2)), tones=VIALS[id] ?? CLEAR, shine=VIALS[id] ? .6 : .15;
    // One color lies on the other, and never quite level.
    const half=(from: number)=>at(new THREE.SphereGeometry(SIZE*.9,few(12,6),few(5,2),0,2*Math.PI,from,Math.PI/2),x,y,z,[.14*Math.sin(i*2),0,.16*Math.cos(i*3)]);
    pieces.push({shape:half(0),of:PAINT,color:tones[1],size:9,shine},{shape:half(Math.PI/2),of:PAINT,color:tones[0],size:9,shine});
    glass.push({shape:at(new THREE.SphereGeometry(SIZE,few(14,7),few(10,5)),x,y,z),of:0,color:0xffffff,...VIALS[id] ? {shine:LINE,wrap:[1,1] as [number, number]} : {shine:.05}});
    pieces.push({shape:at(new THREE.CylinderGeometry(.0075,.009,.012,10),x,y+SIZE+.003,z),of:METAL,color:0xd0a660,size:.08});
    pieces.push({shape:bent([[x,y+SIZE+.007,z],on(a,.02,-.012),on(a,.011,.008),on(a,.001,.017),on(a,-.004,.008)],.0021,{steps:10,round:4}),of:BRAID,color:0xc9ae7c});
  });
  return {pieces,glass};
}
