// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// One shape, in dots: the bright salt on Yon's Mirror, the stones of one bed
// on Hither's Slate, and once in a while, a field of lights on another planet.
import * as THREE from "three";

/** A dot, from -1 to 1 across. */
export type Dot=readonly [x: number, y: number];

/** From the rattle to the head, so that it can be drawn a dot at a time. */
export const SERPENT: readonly Dot[]=[
  [-1,-.02],[-.92,0],[-.84,.02],
  ...Array.from({length:40},(_,i): Dot=>{ const along=i/39; return [-.72+1.42*along,.27*Math.sin(along*3*Math.PI)]; }),
  // The head, a little wider than the neck.
  [.78,.1],[.78,-.1],[.87,.09],[.87,-.09],[.95,0],
];

/** The other two beds, for anybody who has not looked. */
export const HOOP: readonly Dot[]=Array.from({length:34},(_,i): Dot=>[.6*Math.sin(i*Math.PI/17),.6*Math.cos(i*Math.PI/17)]);
export const ZIGZAG: readonly Dot[]=Array.from({length:41},(_,i): Dot=>[-.9+i*.045,.3*(1-Math.abs((i/5)%4-2))]);

/** Half of a picture of two snakes, nose to nose: this one, from its nose to its rattle. The other is its mirror image. */
const FRIEND: readonly Dot[]=[[.05,.4],[.17,.45],[.27,.38],[.24,.2],[.12,.04],[.17,-.14],[.36,-.17],[.52,-.08],[.6,-.24],[.5,-.42],[.29,-.44],[.17,-.36]];

/** The same line, in dots at even distances. */
export function evenly(line: readonly Dot[],count: number): Dot[] {
  const curve=new THREE.CatmullRomCurve3(line.map(([x,y])=>new THREE.Vector3(x,y,0)));
  return curve.getSpacedPoints(count-1).map(({x,y})=>[x,y] as const);
}
export const FRIENDS: readonly (readonly Dot[])[]=[evenly(FRIEND,34),evenly(FRIEND.map(([x,y])=>[-x,y]),34)];
