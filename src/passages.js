// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { MINES, CELL, cavePoint } from "./mines.js";

// Pairs of solid walls between neighboring passages. The same surveyed
// coordinates drive the rock faces, the entry trigger and the exit point.
const routes=[
  [[9,14,9,11],[15,10,15,8],[11,4,15,4]],
  [[10,14,13,14],[12,10,12,8],[12,4,15,4]],
];
export const fissures=MINES.flatMap((mine,index)=>routes[index].flatMap(([i,j,k,l],n)=>{
  function side(i,j,k,l,end) {
    const dx=Math.sign(k-i),dz=Math.sign(l-j);
    const x=mine.origin+i*CELL,z=j*CELL;
    return {mine,i,j,dx,dz,id:index+"-"+n+"-"+end,
      ...cavePoint(mine,x+dx*2.35,z+dz*2.35)};
  }
  const a=side(i,j,k,l,0),b=side(k,l,i,j,1);
  return [{...a,to:b},{...b,to:a}];
}));
export const fissureAt=p=>fissures.find(f=>Math.hypot(f.x-p.x,f.z-p.z)<1.65);
