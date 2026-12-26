// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { inWater, blocked, clearPath } from "./layout.ts";
import type { Point } from "./layout.ts";
import type { Kit } from "./client/api.ts";

/** Something to do at the river bank. */
export interface Chore {
  action: "tools" | "chop" | "cut" | "twist" | "craft";
  /** Where to do it, unless anywhere will do. */
  target?: Point;
  label: string;
}

export const ACTION_MS={tools:620,chop:950,cut:900,twist:2200,craft:1450};
export const IMPACT=.6;
export const BANKS=[19,40,62].map(z=>({
  tools:{x:26,z:z-1.05}, willow:{x:30,z:z+1.1}, flax:{x:33,z:z-.9},
}));
const distance=(a: Point,b: Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const ponds=[[20,58,5.6],[50,18,3.7],[28,30,3.2]];
export const species=(id: number)=>id%2 ? "salmon" : "trout";
export const FISH_SLOTS=["trout","salmon"] as const;

export function mealOptions(kit: Kit,bites: number,now: number) {
  return FISH_SLOTS.map(name=>{
    const state=kit[name];
    const job=name==="trout" ? "eatTrout" : "eatSalmon";
    const hint=!state ? "Empty" : state==="raw" ? "Cook at a cabin" :
      name==="salmon" ? (kit.fedUntil>now ? "Refresh · 45 s" : "Eat · Double sprint") :
      kit.troutUsed ? "Discard · Heal used" : bites ? "Eat · Heal one bite" : "Discard · No bites";
    return {name,state,job,hint};
  });
}

// Six fish in each pond and in each of the river's eight schools.
export const FISH_COUNT=(ponds.length+8)*6;
export const REEL_MS=1050;
export const CAST_MS=650;

export const nearFishing=(p: Point)=>Math.abs(p.x-40)<19 || ponds.some(([x,z,r])=>Math.hypot(p.x-x,p.z-z)<r+14);

export function gathering(p: Point & {kit?: Kit | null}): Chore | undefined {
  const kit=p.kit;
  if (!kit || kit.rod) return;
  for (const site of BANKS) {
    if (!kit.tools && distance(p,site.tools)<2) return {action:"tools",target:site.tools,label:"Take axe & knife"};
    if (kit.tools && kit.cuts<3 && distance(p,site.willow)<1.31)
      return {action:"chop",target:site.willow,label:"Chop willow · "+(kit.willow?.z===site.willow.z ? kit.cuts+1 : 1)+"/3"};
    if (kit.tools && !kit.flax && distance(p,site.flax)<1.22)
      return {action:"cut",target:site.flax,label:"Cut flax with knife"};
  }
  if (kit.cuts===3 && kit.flax) return kit.twine
    ? {action:"craft",label:"Bind fishing rod"} : {action:"twist",label:"Twist flax into line"};
}

export function castPoint(p: Point,dx: number,dz: number): Point | undefined {
  const len=Math.hypot(dx,dz);
  if (!Number.isFinite(len) || !len || inWater(p.x,p.z)) return;
  for (let d=4.8;d>=2;d-=.25) {
    const at={x:p.x+d*dx/len,z:p.z+d*dz/len};
    if (at.z<1 || at.z>79 || !inWater(at.x,at.z) || blocked(at.x,at.z,"snake")) continue;
    if (clearPath(p,at)) return at;
  }
}
