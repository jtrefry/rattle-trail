// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What somebody has found and still carries, in the trail bag. The journal
// shows the same list, with a drawing of each. And what stays on the ground,
// because there is no room for it.
import type { Standing } from "./api.ts";
import { make } from "./dom.ts";

export const RARITY=["Common","Uncommon","Rare","Epic","Legendary"];

/** A line for each kind, and then how all of it gets to be theirs for good. */
export function foundLines(mine: Pick<Standing,"carried" | "bank"> | null | undefined): HTMLElement[] {
  if (!mine?.carried?.length) return [];
  const rows=mine.carried.map(({name,rarity,many})=>
    make("div","found rarity-"+rarity,"",make("strong","",name+(many>1 ? " \u00d7"+many : "")),make("span","",RARITY[rarity] ?? "")));
  return [...rows,make("p","","Not yours for good yet: "+mine.bank+".")];
}

interface Spot { x: number; z: number }
/** This close to a find, in meters, somebody would have picked it up. */
const AT=1.7;
/** And this far away they have left it. */
const LEFT=5;

/** Says when to tell somebody why a find stays on the ground, which otherwise looks like a fault. Once for each visit. */
export function createRefused(): (full: boolean,you: Spot,lying: Spot[]) => boolean {
  let told: Spot | null=null;
  return (full,you,lying)=>{
    const near=(one: Spot,reach: number)=>Math.hypot(one.x-you.x,one.z-you.z)<reach;
    if (told && (!full || !near(told,LEFT))) told=null;
    if (told || !full) return false;
    told=lying.find(one=>near(one,AT)) ?? null;
    return told!==null;
  };
}
