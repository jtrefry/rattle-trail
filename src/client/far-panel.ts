// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The panel on a far world. It has the place, the bites, and the pack, and
// nothing else: the journal has the rest.
import type { Realm, You } from "./api.ts";
import { $, make, setText } from "./dom.ts";

const SLOTS=8;
/** How many finds go in one slot. The server decides it, and says how many still fit. */
const EACH=3;

/** Where this is: the world, and the place in it. */
export function placeName(you: You,world: Realm | null): string {
  // It is still on its way to this page.
  if (!world) return "Almost there";
  const place=world.loops ? undefined : world.places.find(one=>Math.hypot(you.x-one.at.x,you.z-one.at.z)<one.range);
  return place ? world.name+" · "+place.name : world.name;
}

/** What is in each slot: something packed, up to three finds by their rarity, or nothing. */
export function slotsOf(finds: number[],room: number): ("packed" | number[])[] {
  const packed=Math.max(0,SLOTS-Math.ceil(room/EACH));
  return Array.from({length:SLOTS},(_,i)=>i<packed ? "packed" as const : finds.slice((i-packed)*EACH,(i-packed+1)*EACH));
}

/** What is in the pack. `bank` is how to make it safe here, and `seeds` are the worlds that its seeds are from. */
export function packNote(finds: number,room: number,bank: string,seeds: string[]=[]): string {
  if (!room && !finds) return "All kit · No room for finds";
  // What is left to do with it comes first.
  if (finds>=room) return "Pack full · "+bank;
  if (seeds.length) return "Seeds from "+seeds.join(" and ");
  return (finds ? finds+(finds===1 ? " find" : " finds") : "No finds yet")+" · Room for "+(room-finds)+(finds ? " more" : "")+" · "+EACH+" go in a slot";
}

export function drawFarPanel(you: You,world: Realm | null) {
  setText($("objective"),placeName(you,world));
  const mine=you.legend;
  $("slots").hidden=!mine || you.role!=="hiker" && !mine.satchel.length;
  if (you.role==="hiker") {
    const words=you.bites+" of 3 bites";
    // In a place where nothing bites, nobody has to count.
    if (world?.loops && !you.bites) $("stats-row").replaceChildren();
    else if (!$("stats-row").textContent.endsWith(words)) {
      const marks=make("span","bites","●".repeat(you.bites)+"○".repeat(Math.max(0,3-you.bites))+" ");
      marks.setAttribute("aria-hidden","true");
      $("stats-row").replaceChildren(marks,document.createTextNode(words));
    }
  }
  if (!mine) return;
  const key=[mine.room,mine.bank,...mine.satchel,...mine.seeds ?? []].join();
  if ($("slot-row").dataset.key===key) return;
  $("slot-row").dataset.key=key;
  $("slot-row").replaceChildren(...slotsOf(mine.satchel,mine.room).map(slot=>
    slot==="packed" ? make("i","packed") : make("i","","",...Array.from({length:EACH},(_,i)=>make("b",slot[i]===undefined ? "free" : "rarity-"+slot[i])))));
  setText($("slot-note"),packNote(mine.satchel.length,mine.room,mine.bank,mine.seeds ?? []));
  // It is only on the screen while there is something to do about it.
  $("slot-note").className=mine.satchel.length>=mine.room ? "full" : mine.seeds?.length ? "" : "aloud";
}
