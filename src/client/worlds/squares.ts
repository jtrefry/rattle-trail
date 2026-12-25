// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The ground is made of squares, and each is cut into small ones. From far
// away half as many each way look the same, so each square knows both ways
// to be drawn, and whoever looks far does not pay for it.

import type * as THREE from "three";

/** From here on the plain way is enough, in meters. */
export const PLAINLY=90;

/** Teach the shape of a square the plain way too. Its first points must be those of a fresh plane of `cells` by `cells`, an even number. */
export function bothWays(shape: THREE.BufferGeometry,cells: number) {
  const fine=[...shape.index!.array], many=fine.length, row=cells+1;
  for (let v=0;v<cells;v+=2) for (let u=0;u<cells;u+=2) {
    const a=u+row*v, b=a+2*row, c=b+2, d=a+2;
    fine.push(a,b,d,b,c,d);
  }
  shape.setIndex(fine);
  shape.setDrawRange(0,many);
  shape.userData.fine=many;
}
/** Draw it plainly, or not. */
export function drawPlainly(shape: THREE.BufferGeometry,plain: boolean) {
  // The plain way lies behind the fine one.
  const {fine}=shape.userData as {fine: number};
  shape.setDrawRange(plain ? fine : 0,plain ? shape.index!.count-fine : fine);
}
