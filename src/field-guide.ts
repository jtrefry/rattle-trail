// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { MINES } from "./mines.ts";

import type { Guide } from "./client/api.ts";

// A stone reveals a habitat, never a spawn coordinate. Actual nests stay
// server-side. The guide tracks familiar coat patterns, not transferable items.
export const AMETHYST = "gem-2";

// The hearing perk is useful even if its coat pattern was found first.
export function needsStone(guide: Guide | undefined,id: string) {
  return Boolean(guide && !guide.clues.includes(id) &&
    (id===AMETHYST || (!guide.owned.includes(id) && !guide.earned?.includes(id))));
}

const leads = [
  ["gem-1","slate","banded"],
  [AMETHYST,"ash","speckled"],
  ["gem-3","honey","blotched"],
  ["gem-4","moss","striped"],
  ["gem-5","copper","diamond"],
  ["gem-6","clay","hex"],
];

export const GUIDE = leads.map(([id,palette,pattern]) => {
  const mine = MINES.find(m=>m.veins.some(v=>v.id===id))!;
  const stone = mine.veins.find(v=>v.id===id)!.name;
  const name = palette[0].toUpperCase()+palette.slice(1)+" "+pattern;
  return {id,name,stone,mine:mine.name,palette,pattern};
});
export function leadFor(id: string | null | undefined) {
  return GUIDE.find(entry=>entry.id===id);
}
export function knownForms(collection: {lineage?: string | null}[]) {
  return [...new Set(collection.map(snake=>snake.lineage).filter((id): id is string=>Boolean(leadFor(id))))];
}
export function tracking(you: {guide?: Guide, collected: string[]} | null) {
  if (!you?.guide) return [];
  return GUIDE.filter(entry=>!you.guide!.owned.includes(entry.id) &&
    (you.collected.includes(entry.id) || you.guide!.clues.includes(entry.id) || you.guide!.earned?.includes(entry.id)));
}
