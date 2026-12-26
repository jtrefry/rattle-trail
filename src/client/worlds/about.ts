// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import type { Now } from "./painter.ts";

/** Whoever this scene is about: this player, or else whoever is nearest to it. */
export function about({you,view}: Pick<Now,"you" | "view">,scene: { mine: boolean },at: { x: number; z: number },reach: number) {
  const me={id:you.id,x:you.x,z:you.z,up:you.up ?? 0};
  if (scene.mine) return me;
  const all=(view.hikers ?? []).map(({id,x,z,up})=>({id,x,z,up:up ?? 0})), away=(one: typeof me)=>Math.hypot(one.x-at.x,one.z-at.z);
  return all.filter(one=>away(one)<reach).sort((a,b)=>away(a)-away(b))[0] ?? null;
}
