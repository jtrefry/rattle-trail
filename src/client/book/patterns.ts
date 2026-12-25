// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The snake field guide: six patterns of the valley, and the stones that lead
// to them. It is a leaf of the journal, and lies beside the trail map.
import { AMETHYST, GUIDE } from "../../field-guide.ts";
import type { Guide, Role } from "../api.ts";
import { button, make } from "../dom.ts";

interface Known {
  guide: Guide;
  /** Stones in the pack, not yet safe. */
  collected: string[];
  practice: boolean;
  role: Role;
  /** Beside the map, where the newest signs are. */
  charted: boolean;
  /** How to look at a snake of this pattern, if there is one. */
  view?(lineage: string): (() => void) | undefined;
}

export function patterns({guide,collected,practice,role,charted,view}: Known) {
  return make("ol","patterns","",...GUIDE.map(({id,name,stone,mine})=>{
    const owned=guide.owned.includes(id), active=collected.includes(id), saved=guide.clues.includes(id), earned=guide.earned?.includes(id);
    const lead=active || saved || earned, report=guide.hints?.[id];
    const row=make("li",owned ? "owned" : lead ? "lead" : "","",make("strong","",(owned ? "✓ " : "")+(practice ? name : stone)));
    const signs=report ? report.habitat+" · "+report.hint+(!practice && report.pattern ? " Look for a "+report.pattern+" pattern." : "")
      : charted ? "No recent signs" : "Clue saved · Check on your next hike";
    row.append(owned ? "Found on the trail" : lead ? signs+(earned ? " · Points clue" : "")+(active && !saved ? " · Finish to save stone" : "") : stone+" · "+mine);
    const show=view?.(id);
    if (show) {
      const look=button("View →",show);
      look.className="plain inspect";
      look.setAttribute("aria-label","View "+name);
      row.prepend(look);
    }
    if (id===AMETHYST && role==="hiker") row.append(make("div","",active || saved
      ? "Amethyst · Distant hearing active"+(active && !saved && owned ? " · Finish to save" : "")
      : "Hear distant rattles"+(owned ? " · Mine amethyst in the Old mine" : "")));
    return row;
  }));
}
