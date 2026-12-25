// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Some moments are about a thing that simply stands there: a stone with notes
// on it, or a stump full of letters. The server calls it `shown`. Whoever
// looks at one stands right in front of it, with a pack on. So the view steps
// to one side, once, as the words arrive.
import type { Now, Stage } from "./painter.ts";

/** What each moment is about, by the moment's id: the kind of a thing in this world. */
export type Shown=Readonly<Record<string, string>>;
/** How far to one side the view goes, and how far down, in radians. */
const ASIDE=.5, DOWN=-.1;

export function lookPast({glance}: Pick<Stage, "glance">,shown: Shown) {
  let known: readonly string[] | null=null;
  return ({there,you,realm}: Now)=>{
    if (there.known===known) return;
    const id=known && there.known.find(one=>one in shown && !known!.includes(one));
    known=there.known;
    if (!id) return;
    const all=realm.things.find(one=>one.kind===shown[id])?.at ?? [], far=([x,z]: readonly number[])=>Math.hypot(x!-you.x,z!-you.z);
    const one=[...all].sort((a,b)=>far(a)-far(b))[0];
    // The way to look at something is from there to here, as for the player's own turn.
    if (one) glance(Math.atan2(you.x-one[0],you.z-one[1]),DOWN,ASIDE);
  };
}
