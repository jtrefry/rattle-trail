// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { MINES, CELL, cavePoint } from "./mines.js";
import { blocked, logMouth, waterMode } from "./layout.js";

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
export const TRANSIT_MS=1800;
export function takeCover(p,now) {
  if (p.role!=="snake" || p.passage || p.latched || now<p.jumpUntil || now<p.cooldownUntil) return;
  if (p.hollow) return emerge(p,Math.sign(p.x-p.hollow.x) || 1);
  const slit=fissureAt(p);
  if (slit) {
    if (p.snake.stage==="newborn" || now<p.nextPassage) return;
    p.passage={slit,until:now+TRANSIT_MS};
    p.hidden=true;
    return;
  }
  const log=logMouth(p);
  if (!log || p.snake.stage==="newborn") return;
  p.hollow=log;
  p.x=log.x+Math.sign(p.x-log.x)*1.13;
  p.z=log.z;
  p.stance="crawl";
  p.hidden=true;
}

export function emerge(p,side) {
  const x=p.hollow.x+side*1.87,z=p.hollow.z;
  if (blocked(x,z,"snake")) return false;
  Object.assign(p,{x,z,hollow:null,hidden:false,stance:"crawl",facingX:side,facingZ:0,water:waterMode(x,z)});
  return true;
}

export function crawlInside(p,dx,now) {
  const dt=Math.min(165,Math.max(0,now-(p.lastCrawl ?? now-120)));
  p.lastCrawl=now;
  if (Math.abs(dx)<.035) return;
  p.x=p.hollow.x+Math.max(-1.13,Math.min(1.13,p.x-p.hollow.x+Math.sign(dx)*dt*.0025));
  p.facingX=Math.sign(dx);
  p.facingZ=0;
}

export function exitPassage(p,now) {
  if (!p.passage || p.passage.until>now) return;
  const {x,z,dx,dz}=p.passage.slit.to;
  Object.assign(p,{x,z,facingX:-dx,facingZ:-dz,hidden:false,passage:null,stance:"crawl",nextPassage:now+3000});
}
