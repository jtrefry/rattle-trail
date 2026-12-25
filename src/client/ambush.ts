// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What a snake is told of the practice hiker.
import type { View, You } from "./api.ts";
import { hands } from "./keys.ts";
import { directionArrow } from "./navigation.ts";

/** How far off a hiker is worth lying still for, in meters. */
const NEAR=12;

/** The line about the practice hiker, with the way to them, because they may
    stand behind the view. Nothing if they are not near: a hiker somewhere else
    on the trail is nobody to wait for. */
export function hunted(you: Pick<You, "x" | "z">,view: Pick<View, "hikers" | "trainer">,yaw: number) {
  const hiker=view.trainer && view.hikers.find(one=>one.id==="practice-tracker");
  if (!hiker) return "";
  const dx=hiker.x-you.x, dz=hiker.z-you.z, away=Math.hypot(dx,dz);
  if (away>NEAR) return "";
  if (hiker.bites>=3) return "Hiker driven off";
  return "A hiker is near "+directionArrow(Math.atan2(-dx,-dz)-yaw)+" "+Math.round(away)+"\u00a0m · "+hands("Ambush with Space","Tap Bite to ambush")+" · "+hiker.bites+"/3 bites";
}
