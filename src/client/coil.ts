// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where a coil lies. A snake winds itself up beside the place where it stopped,
// by a seventh of its length. Nobody sees that of a usual snake, but a giant
// would lie two meters outside its own red ring: you could walk through it, and
// be bitten by nothing next to it. So it drifts to its real place as it winds.
import * as THREE from "three";
import type { SnakeMotion, Winding } from "./motion.ts";

const {lerp,smoothstep}=THREE.MathUtils;
interface Point { x: number; z: number }

/** Where the middle of each coil will be when it is done. */
const middles=new WeakMap<Winding, Point>();

/** Go the way that the head will go, and find the middle of the part where the body comes to lie. */
function foretell(winding: Winding,{TL,bodyLen}: SnakeMotion): Point {
  const {total,k0,kappa}=winding, step=total/600;
  let {x,z,u,psi}=winding, west=Infinity, east=-Infinity, north=Infinity, south=-Infinity;
  while (u<total) {
    psi+=lerp(k0,kappa(u+step/2),smoothstep(u,0,.07*TL))*step;
    x+=Math.sin(psi)*step;
    z+=Math.cos(psi)*step;
    u+=step;
    if (u<total-bodyLen) continue;
    west=Math.min(west,x); east=Math.max(east,x);
    north=Math.min(north,z); south=Math.max(south,z);
  }
  return {x:(west+east)/2,z:(north+south)/2};
}

/** Move the snake over the ground as it lies, with the line that it follows. */
function shift({trail,leader,C,pos}: SnakeMotion,winding: Winding,middle: Point,x: number,z: number) {
  for (let i=trail.o; i<trail.o+trail.n; i++) { trail.x[i]!+=x; trail.z[i]!+=z; }
  trail.ver++;
  for (const one of new Set<Point>([leader,C,pos,winding,middle])) { one.x+=x; one.z+=z; }
}

/** Turn the snake over the ground as it lies, around the middle of its coil. */
function spin({trail,leader,C,pos}: SnakeMotion,x: number,z: number,by: number) {
  const s=Math.sin(by), c=Math.cos(by);
  const turned=(px: number,pz: number) => [x+(px-x)*c+(pz-z)*s,z+(pz-z)*c-(px-x)*s] as const;
  for (let i=trail.o; i<trail.o+trail.n; i++) [trail.x[i],trail.z[i]]=turned(trail.x[i]!,trail.z[i]!);
  trail.ver++;
  for (const one of new Set<Point>([leader,C,pos])) [one.x,one.z]=turned(one.x,one.z);
}

const around=(turn: number) => Math.atan2(Math.sin(turn),Math.cos(turn));
/** How far a giant's neck leans in over its coil, in radians. */
const ACROSS=.9;
/** Where a giant's neck leaves its coil, in lengths of the snake from its nose. */
const NECK=.2;
/** The same for a usual snake that sits up and rattles. The library raises 2.6 times .13 of it, and what lies behind that is still coil. */
const FOOT=.338;
/** How fast a coil turns to face somebody, in radians a second: a usual one, a giant, and either as it strikes. */
const TURNS={usual:2.4,giant:.8,strike:9};

/**
 * Turn a coil until the neck comes out of it toward `ahead`, as a rattlesnake
 * does that keeps its eye on somebody. So it never has to strike backward.
 */
export function turnCoil(motion: SnakeMotion,x: number,z: number,heading: number,dt: number,striking: boolean) {
  const {gx,gz,byaw,sig,TL}=motion, reach=Math.max(2,TL*.2), usual=TL<6;
  let neck=0;
  while (neck<byaw.length-1 && sig[neck]!<(usual ? FOOT : NECK)*TL) neck++;
  const from=(px: number,pz: number) => around(Math.atan2(px-gx[neck]!,pz-gz[neck]!)-byaw[neck]!);
  // A giant's neck is longer than the way to somebody at its side. So it comes from the far side, across its own coil.
  const across=usual ? 0 : ACROSS*Math.sign(from(x,z));
  const left=around(from(x+Math.sin(heading)*reach,z+Math.cos(heading)*reach)-across), most=dt*(striking ? TURNS.strike : usual ? TURNS.usual : TURNS.giant);
  // Not for a trifle, or it would never lie still.
  if (Math.abs(left)<.02) return;
  spin(motion,x,z,Math.max(-most,Math.min(most,left)));
}

/** Let time `pass` for a snake whose place is `x`, `z`. By the end of its coil it lies there. */
export function windUp(motion: SnakeMotion,x: number,z: number,pass: () => void) {
  const winding=motion.script, before=winding?.u ?? 0;
  if (winding && !middles.has(winding)) middles.set(winding,foretell(winding,motion));
  pass();
  if (!winding) return;
  const middle=middles.get(winding)!, share=winding.done ? 1 : (winding.u-before)/(winding.total-before);
  if (share>0) shift(motion,winding,middle,(x-middle.x)*share,(z-middle.z)*share);
}
