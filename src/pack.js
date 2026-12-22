// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { CABINS, refuge } from "./layout.js";

export function tools(p) {
  const kit=p.kit;
  const list=[["staff","Walking stick"]];
  if (kit.tools) list.push(["axe","Hatchet"],["knife","Field knife"]);
  if (kit.rod) list.push(["rod","Willow rod"]);
  if (p.pick) list.push(["pick","Pickaxe"]);
  return list;
}

export function equip(p,item,now) {
  if (p.role!=="hiker" || p.finished || p.carry || p.cellar || p.line || now<p.miningUntil ||
      now<p.kit.busy || now<p.sweepUntil-11420) return;
  if (item==="empty" || tools(p).some(([id])=>item===id)) p.kit.hand=item;
}

export const hatch={x:-1.11,z:-.66};
export const cabinName=i=>["West Bank","East Bank"][i] || "Cabin "+(i+1);
export function nearHatch(p) {
  const c=refuge(p);
  return c && Math.hypot(p.x-c.x-hatch.x,p.z-c.z-hatch.z)<1.38;
}

// Keep the surface coordinates at the protected hatch. Underground movement
// uses a private local frame and can never advance exploration or a crossing.
export function cellarAction(p,data,now) {
  if (p.role!=="hiker" || p.finished || p.line || p.carry || p.kit.cooking ||
      now<p.kit.busy || now<p.jumpUntil || now<p.miningUntil || now<p.stumbleUntil) return;
  if (!p.cellar) {
    if (data.type!=="descend" || !nearHatch(p)) return;
    p.cellar={home:CABINS.indexOf(refuge(p)),x:0,z:1.1};
    p.sweepChase=null;
    p.pursuers?.clear();
    p.stance="stand";
  } else if (data.type==="move") {
    const room=p.cellar;
    const dx=data.x-p.x,dz=data.z-p.z;
    const dist=Math.hypot(dx,dz);
    if (!Number.isFinite(dist) || dist===0) return;
    const step=Math.min(dist,.45,Math.max(0,now-p.cellarAt)*.003)/dist;
    const bound=(v,r)=>Math.min(r,Math.max(-r,v));
    room.x=bound(room.x+dx*step,2.35);
    room.z=bound(room.z+dz*step,1.65);
  } else if (data.type==="ascend" && Number.isInteger(data.exit) && CABINS[data.exit]) {
    const c=CABINS[data.exit];
    p.activeX=p.x=c.x+hatch.x;
    p.activeZ=p.z=c.z+hatch.z;
    p.cellar=null;
    p.movedAt=now;
  } else return;
  p.cellarAt=now;
}
