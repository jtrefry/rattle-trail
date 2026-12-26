// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The seats: round hollows in neat rows, worn into the ground by everybody who
// ever coiled up there to watch the sun. Each has its back to the dark. They
// are in the shape of the ground itself, so feet go down into them too.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { clearest } from "../inview.ts";
import { noise, phone, rise, speck, type Now, type Stage } from "../painter.ts";
import type { Fine } from "../ground.ts";
import { matte, put, rock } from "../props.ts";
import { playing } from "../scene.ts";
import { cleared } from "./clearings.ts";
import { fallen, faded } from "./litter.ts";

/** The middle of them, as the server has it, how many there are, and how far apart. */
const MIDDLE={x:5948,z:32}, ROWS=6, WIDE=11, DEEP=1.02, ASIDE=.94;
/** How wide one is, from its middle to the top of its rim. */
const RIM=.38;

/** A place in the rows: where its middle is, and how worn it is, from 0 for one that nobody ever chose to 1. */
function seat(row: number,k: number) {
  const outside=Math.max(Math.abs(row-(ROWS-1)/2)/(ROWS/2),Math.abs(k-(WIDE-1)/2)/(WIDE/2));
  return {
    x:MIDDLE.x+(row-(ROWS-1)/2)*DEEP+.09*(speck(row,k)-.5),
    z:MIDDLE.z+(k-(WIDE-1)/2)*ASIDE+.24*(row%2-.5)+.1*(speck(k,row+40)-.5),
    worn:1-rise(.62,1.02,outside+.5*(speck(row*3,k+9)-.5)),
    dusty:rise(.2,.75,speck(row+7,k*3)),
  };
}
const SEATS=Array.from({length:ROWS*WIDE},(_,i)=>seat(Math.floor(i/WIDE),i%WIDE)).filter(one=>one.worn>.08);
/** The place at the front that somebody has saved. */
const SAVED=SEATS.find((one,i)=>i>=4 && one.worn>.9)!;
/** Whoever saved it also keeps it tidy: nothing at all grows round it, or it would hide the pebble. */
export const tidy=(x: number,z: number)=>Math.hypot(x-SAVED.x,z-SAVED.z)<1.3;
const near=(x: number,z: number)=>Math.abs(x-MIDDLE.x)<ROWS*DEEP/2+.6 && Math.abs(z-MIDDLE.z)<WIDE*ASIDE/2+.6;

/** The hollow that a point is in, or beside: how far from its middle, where 1 is the top of the rim, and how far toward the back. */
function within(x: number,z: number) {
  let best={out:9,back:0,worn:0};
  if (near(x,z)) for (const one of SEATS) {
    const dx=x-one.x, dz=z-one.z, out=Math.hypot(dx,dz)*(1+.13*noise(x*3.1,z*3.1))/RIM;
    if (out<best.out) best={out,back:dx/Math.max(.01,Math.hypot(dx,dz)),worn:one.worn};
  }
  return best;
}
/** How much higher or lower the ground is at a point, in meters. The back of a seat is higher than its front. */
export function dent(x: number,z: number) {
  const {out,back,worn}=within(x,z);
  if (out>1.7) return 0;
  return worn*(-.2*(1-rise(.2,1,out))+(.05+.045*back)*rise(.5,1,out)*(1-rise(1,1.65,out)));
}
/** What all that sitting did to the color of the ground: smooth and pale on the rim, and dark at the bottom. */
export function polish(x: number,z: number,color: THREE.Color) {
  const {out,worn}=within(x,z);
  color.multiplyScalar(1-.2*seated(x,z));
  if (out<1.7) color.multiplyScalar(1+worn*(.42*rise(.6,1,out)*(1-rise(1,1.65,out))-.68*(1-rise(.3,.92,out))));
}
/** From 0 outside the rows to 1 among them, where little grows. The same in every other place that feet have cleared. */
export const seated=(x: number,z: number)=>Math.max(sat(x,z),cleared(x,z));
function sat(x: number,z: number) {
  const dx=(x-MIDDLE.x)/(ROWS*DEEP/2), dz=(z-MIDDLE.z)/(WIDE*ASIDE/2), out=(dx**4+dz**4)**.25;
  if (tidy(x,z)) return 1;
  return out>1.7 ? 0 : 1-rise(.72,1.25,out+.42*noise(x*.55,z*.55)+.16*noise(x*1.9,z*1.9));
}
export const FINE: Fine={west:MIDDLE.x-ROWS*DEEP/2-.3,east:MIDDLE.x+ROWS*DEEP/2+.3,north:MIDDLE.z-WIDE*ASIDE/2-.3,south:MIDDLE.z+WIDE*ASIDE/2+.3,apart:phone ? .2 : .1};

/** What has blown into them, and the pebble that keeps a place at the front. */
export function seats() {
  const all=new THREE.Group(), bits: THREE.BufferGeometry[]=[];
  SEATS.forEach(({x,z,dusty},i)=>{
    // More in those that nobody has used for long.
    for (let k=0;k<(tidy(x,z) ? 0 : Math.floor(dusty*(3+8*speck(i,4))));k++) {
      const turn=6.28*speck(i,k+5), out=.23*Math.sqrt(speck(i,k+9)), px=x-MIDDLE.x+out*Math.sin(turn), pz=z-MIDDLE.z+out*Math.cos(turn);
      bits.push(fallen(i*3+k,.08+.17*speck(i,k+13)**2,2).translate(px,dent(px+MIDDLE.x,pz+MIDDLE.z)+.012,pz));
    }
  });
  // What casts a shadow also darkens the ground all round it, and that would be all of the rows.
  put(all,mergeGeometries(bits),faded()).castShadow=false;
  put(all,rock(.075,7,{color:0xfff2dc,top:0xffffff,cut:.2,detail:2}),matte(0xfff4e2,{roughness:.6}),SAVED.x-MIDDLE.x,dent(SAVED.x,SAVED.z)+.04,SAVED.z-MIDDLE.z).scale.y=.7;
  return all;
}

/** Whoever looks at them sees the rows from the back, as somebody who comes late does, and then the one place that is taken. */
export function savedPlace({height,close}: Pick<Stage, "height" | "close">) {
  const ground=height(MIDDLE.x,MIDDLE.z), over=(x: number,up: number,z: number)=>new THREE.Vector3(x,ground+up,z);
  const rows=over(MIDDLE.x-1.6,.35,MIDDLE.z), pebble=over(SAVED.x,-.1,SAVED.z);
  const behind=[0,3,-3].map(aside=>over(MIDDLE.x+ROWS*DEEP/2+1.7,2.5,MIDDLE.z+aside));
  const beside=[[1.15,.35],[1.15,-.45],[.35,1.15],[.35,-1.15]].map(([x,z])=>over(SAVED.x+x!,1.15,SAVED.z+z!));
  const at=new THREE.Vector3(), from=new THREE.Vector3();
  let first: THREE.Vector3 | null=null, then: THREE.Vector3 | null=null;
  return (now: Now)=>{
    const play=playing(now,"seats");
    if (!play?.mine) { first=null; then=null; return; }
    first??=clearest(now,rows,behind);
    then??=clearest(now,pebble,beside);
    const down=now.still ? Number(play.since("pebble")>-.6) : rise(-1.8,0,play.since("pebble"));
    close(at.lerpVectors(rows,pebble,down),from.lerpVectors(first,then,down),rise(0,1.2,play.age)*play.ending(1.4));
  };
}
