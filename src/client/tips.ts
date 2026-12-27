// SPDX-License-Identifier: MIT

// When each tip is true. The server sends one when it first matters, and it
// may have to wait for a calm moment. By then it can be about a rattle that
// nobody hears any more, or about finds that are already safe.
import { cabinZone } from "../layout.ts";
import type { View, You } from "./api.ts";

/** What is known at the moment that a tip would be shown. */
export interface Moment {
  you: You; view: View;
  /** Milliseconds since the server sent it, and how far they have gone since, in meters. */
  waited: number; gone: number;
  /** Craft points that are not spent. */
  points: number;
  /** Whether something on the ground there is in the picture, with nothing in front of it. */
  sees(x: number,z: number): boolean;
}
type True = (now: Moment) => boolean;

const hiker: True=({you})=>you.role==="hiker", away: True=({you})=>Boolean(you.there), carries: True=({you})=>Boolean(you.legend?.satchel.length);
/** Where nothing can bite: at a far camp, or under a cabin. */
const safe: True=({you})=>Boolean(you.there?.haven || you.cellar);
/** As far as anybody hears a rattle, and as near as a quiet snake matters, in meters. How long a rattle is news, in milliseconds. */
const HEARD=16, NEAR=8, NEWS=6000;
const rattles: True=({you,view,waited})=>waited<NEWS || view.snakes.some(one=>!one.carriedBy && Math.hypot(one.x-you.x,one.z-you.z)<(one.rattled ? HEARD : NEAR));
/** As far as somebody sees one, in meters. The server speaks of it from a little closer. */
const SEEN=20;
const glints: True=({you})=>Boolean(you.legend?.glints.some(([,x,z])=>Math.hypot(x-you.x,z-you.z)<SEEN));
/** They still stand where the world ends. */
const there: True=({gone})=>gone<30;
const always: True=()=>true;

/** A tip about a world is dropped as soon as they leave it (`guide.ts`), so those are true wherever they are shown. */
export const TRUE: Record<string, True>={
  hiker:now=>hiker(now) && glints(now),
  snake:now=>!hiker(now),
  // A step or two from the ring it is about nothing.
  "snake-ring":now=>!hiker(now) && now.gone<8,
  "vesper-heat":now=>!hiker(now),"vesper-shadow":now=>!hiker(now),
  "find-hiker":now=>hiker(now) && carries(now),
  "find-snake":now=>!hiker(now) && carries(now),
  "find-far":now=>hiker(now) && carries(now),
  bank:({waited})=>waited<60000,
  stove:now=>hiker(now) && Boolean(cabinZone(now.you)),
  nerve:now=>carries(now) && now.you.legend!.nerve>1,
  warning:now=>hiker(now) && !safe(now) && rattles(now),
  bite:now=>hiker(now) && now.you.bites>0,
  "bite-far":now=>hiker(now) && away(now) && now.you.bites>0,
  omen:({view:{omen}})=>Boolean(omen && !omen.quiet),
  rank:({points})=>points>0,
  air:now=>hiker(now) && away(now),
  vesper:always,plume:always,thaw:always,umbra:always,hither:always,yon:always,hall:always,gray:always,
  "vesper-end":there,"plume-end":there,"thaw-end":there,"umbra-end":there,"hither-end":there,"yon-end":there,"gray-end":there,
};

/** Some of them are only not true yet, and wait for it. */
const LATER: Record<string, True>={
  // "Something glints." So they have to see it.
  hiker:({you,sees})=>Boolean(you.legend?.glints.some(([,x,z])=>Math.hypot(x-you.x,z-you.z)<SEEN && sees(x,z))),
  // It is about the bar, and at camp there is none.
  air:({you})=>Boolean(you.there?.gauge && !you.there.haven && !you.there.gauge.clear),
  // "Soon it will be dark."
  umbra:({you})=>(you.there?.dials[0] ?? 0)<.05,
};

/** Whether somebody is in the middle of a great event. They have enough to read. */
const busy: True=({you,view:{omen}})=>Boolean(omen && !omen.quiet && (omen.got || omen.held || Math.hypot(omen.x-you.x,omen.z-you.z)<12));

/** Whether it is still true. */
export const holds=(id: string,now: Moment)=>TRUE[id]?.(now) ?? true;
/** Whether this is the time for it. */
export const timely=(id: string,now: Moment)=>(LATER[id]?.(now) ?? true) && (id==="omen" || helps(id) || !busy(now));
/** These are about the snake in front of them, so they do not wait until that is gone. */
export const helps=(id: string)=>id==="warning" || id==="bite" || id==="bite-far";
