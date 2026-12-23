// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { refuge } from "./layout.ts";
import type { Point } from "./layout.ts";
import type { Kit } from "./client/api.ts";

export function tools(p: {kit: Kit, pick?: boolean}) {
  const kit=p.kit;
  const list: [hand: string, name: string][]=[["staff","Walking stick"]];
  if (kit.tools) list.push(["axe","Hatchet"],["knife","Field knife"]);
  if (kit.rod) list.push(["rod","Willow rod"]);
  if (p.pick) list.push(["pick","Pickaxe"]);
  return list;
}

export const hatch={x:-1.11,z:-.66};
export const cabinName=(i: number)=>["West Bank","East Bank"][i] || "Cabin "+(i+1);
export function nearHatch(p: Point) {
  const c=refuge(p);
  return c && Math.hypot(p.x-c.x-hatch.x,p.z-c.z-hatch.z)<1.38;
}
