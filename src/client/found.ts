// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What somebody has found and still carries, by name: in the trail bag, and on
// the page of the journal about the pack.
import type { Standing } from "./api.ts";
import { make } from "./dom.ts";

export const RARITY=["Common","Uncommon","Rare","Epic","Legendary"];

export interface Found { name: string; rarity: number; many: number }

/** Each kind once, the rarest first. */
export function found(names: string[],rarities: number[]): Found[] {
  const all=new Map<string, Found>();
  names.forEach((name,i)=>{
    const one=all.get(name);
    if (one) one.many++;
    else all.set(name,{name,rarity:rarities[i] ?? 0,many:1});
  });
  return [...all.values()].sort((a,b)=>b.rarity-a.rarity || a.name.localeCompare(b.name));
}

/** A line for each, and then how all of it gets to be theirs for good. */
export function foundLines(mine: Pick<Standing,"carried" | "satchel" | "bank"> | null | undefined): HTMLElement[] {
  if (!mine?.carried?.length) return [];
  const rows=found(mine.carried,mine.satchel).map(({name,rarity,many})=>
    make("div","found rarity-"+rarity,"",make("strong","",name+(many>1 ? " \u00d7"+many : "")),make("span","",RARITY[rarity] ?? "")));
  return [...rows,make("p","","Not yours for good yet: "+mine.bank+".")];
}
