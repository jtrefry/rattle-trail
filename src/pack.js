// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { refuge } from "./layout.js";

export function tools(p) {
  const kit=p.kit;
  const list=[["staff","Walking stick"]];
  if (kit.tools) list.push(["axe","Hatchet"],["knife","Field knife"]);
  if (kit.rod) list.push(["rod","Willow rod"]);
  if (p.pick) list.push(["pick","Pickaxe"]);
  return list;
}

export const hatch={x:-1.11,z:-.66};
export const cabinName=i=>["West Bank","East Bank"][i] || "Cabin "+(i+1);
export function nearHatch(p) {
  const c=refuge(p);
  return c && Math.hypot(p.x-c.x-hatch.x,p.z-c.z-hatch.z)<1.38;
}
