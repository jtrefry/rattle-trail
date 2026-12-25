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

/** Let time `pass` for a snake whose place is `x`, `z`. By the end of its coil it lies there. */
export function windUp(motion: SnakeMotion,x: number,z: number,pass: () => void) {
  const winding=motion.script, before=winding?.u ?? 0;
  if (winding && !middles.has(winding)) middles.set(winding,foretell(winding,motion));
  pass();
  if (!winding) return;
  const middle=middles.get(winding)!, share=winding.done ? 1 : (winding.u-before)/(winding.total-before);
  if (share>0) shift(motion,winding,middle,(x-middle.x)*share,(z-middle.z)*share);
}
