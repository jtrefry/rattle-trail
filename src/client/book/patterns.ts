// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The snake field guide: six patterns of the valley, and the stones that lead
// to them. It is a leaf of the journal. Beside the trail map lie only the clues
// that somebody is following now.
import { AMETHYST, GUIDE } from "../../field-guide.ts";
import type { Guide, Role } from "../api.ts";
import { button, make } from "../dom.ts";
import { drawing } from "./drawings.ts";
import { outline } from "./marks.ts";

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

/** The left side of the leaf: the six of them, with an outline for each that is still out there. */
export const six=({guide,practice}: Pick<Known, "guide" | "practice">)=>[
  make("p","","Hikers claim newborns, and snakes bond with them. Clues come from points, and from stones that somebody mined."),
  make("ul","outlines six","",...GUIDE.map(({id,name,stone})=>{
    const owned=guide.owned.includes(id);
    return make("li",owned ? "owned" : "","",owned || practice ? drawing("form-"+id,132,112) : outline("snake"),make("span","",owned || practice ? name : stone));
  }))];

export function patterns({guide,collected,practice,role,charted,view}: Known) {
  const followed=charted ? GUIDE.filter(({id})=>!guide.owned.includes(id) && (collected.includes(id) || guide.clues.includes(id) || guide.earned?.includes(id))) : GUIDE;
  return make("ol","patterns","",...followed.map(({id,name,stone,mine})=>{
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
