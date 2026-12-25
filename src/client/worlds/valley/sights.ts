// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What there is to look at in the valley and its mines, and where. The names are
// in `server/src/game/looks.rt`, and in the journal's pages.
import { CABINS, CAVES, FINISHES, HOLLOW_LOGS, LOGS, RIVER_LOGS, RIVER_ROCKS, SIGNS, STALL, STARTS, STUMPS, forestLayout, inRiver } from "../../../layout.ts";
import type { Point } from "../../../layout.ts";
import { MINES, VEINS, mineAt, mineBlocked } from "../../../mines.ts";
import type { Mine } from "../../../mines.ts";
import type { Home, View, You } from "../../api.ts";
import { trailTime } from "../../clock.ts";
import type { Sight } from "../../sights.ts";
import { deerAt } from "./deer.ts";

/** What only the page knows of: where the frogs sit, the flowers grow, and the birds are now. */
interface Wild {
  frogs: Point[];
  flowers: Point[];
  birds: readonly { x: number; y: number; z: number }[];
}
/** A landmark, from the map. */
export interface Marked extends Point {
  id: string;
}

/** How far from the player anything has a name: outdoors, and by the light of a torch. */
const REACH=45, UNDERGROUND=9;
/** How tall and how wide what stands here for a story is, where it is not just something small. */
const SIZES: Record<string, [tall: number, wide: number]>={
  notice:[1.6,1], ring:[2,5], stage:[.6,5], mailbox:[1.3,.5], bush:[1.3,1.3], hive:[1,1.8], "finish-sign":[1.9,1.6], shingle:[.2,2.4], bullfrog:[.3,.5],
};

/** Whether a mine has rock between two points. The last meter does not count: what hangs on a wall is in it. */
function hidden(mine: Mine,from: Point,to: Point) {
  const dx=to.x-from.x, dz=to.z-from.z, long=Math.hypot(dx,dz);
  for (let far=.5;far<long-1;far+=.5) if (mineBlocked(mine,from.x+dx*far/long,from.z+dz*far/long,0)) return true;
  return false;
}

export function valleySights(ground: (x: number,z: number)=>number,{frogs,flowers,birds}: Wild,things: Home["things"]) {
  const at=(what: string,tall: number,wide: number,rank=0)=>({x,z,scale=1}: Point & { scale?: number }): Sight=>({what,x,y:ground(x,z),z,tall:tall*scale,wide:wide*scale,rank});
  const {pines,oaks,rocks,brush,grass}=forestLayout();
  const told=things.filter(({kind})=>kind!=="deer").flatMap(({kind,at: all})=>all.map(([x,z])=>at(kind,...SIZES[kind] ?? [.6,1])({x,z})));
  const still: Sight[]=[
    ...told, ...VEINS.map(at("vein",2,1.4)),
    ...pines.map(at("pine",9,3.6)), ...oaks.map(at("oak",6.4,3.4)), ...rocks.map(at("rock",1,1.7)),
    ...brush.map(one=>at(one.kind<.56 ? "fern" : "brush",.8,1.2,1)(one)), ...grass.map(at("grass",.35,.4,1)), ...flowers.map(at("flower",.5,.5,1)),
    ...[...LOGS,...RIVER_LOGS].map(log=>at(HOLLOW_LOGS.includes(log) ? "hollow-log" : "log",.8,2.6)(log)),
    ...STUMPS.map(at("stump",.7,.9)), ...RIVER_ROCKS.map(at("river-rock",.5,2)), ...frogs.map(at("frog",.3,.5)),
    ...[...STARTS.map(({x,z})=>({x:x+6,z})),...FINISHES].map(at("gate",3.2,5)), ...SIGNS.map(([x,z])=>at("sign",1.9,.9)({x,z})),
    ...CABINS.map(at("cabin",3.4,4.6)), ...CAVES.map(at("cave",2.4,3.4)), ...MINES.map(({x,z})=>at("mine",2.6,3)({x,z})),
    at("stall",2.6,3)(STALL),
    ...[[20,58,5.4],[50,18,3.5],[28,30,3]].map(([x,z,wide])=>at("pond",.2,1.8*wide!,1)({x:x!,z:z!})),
  ];

  return (you: You,{food,fish,omen}: View,places: Marked[]): Sight[]=>{
    const {x,z}=you, mine=mineAt(x), near=(one: Point)=>Math.hypot(one.x-x,one.z-z)<(mine ? UNDERGROUND : REACH);
    // The arrows on the wall only show in the dark.
    if (mine) return still.filter(one=>near(one) && !(one.what==="arrow" && you.lit) && !hidden(mine,you,one));
    const moving=[
      ...(food ?? []).map(one=>at(one.kind,.3,.4)(one)), ...(fish ?? []).map(at("trout",.3,.7)),
      ...birds.map(({x,y,z})=>({what:"bluebird",x,y:y-.2,z,tall:.4,wide:.9,rank:0})),
      at("deer",1.7,1.6)(deerAt(trailTime()/1000)),
      ...(omen && ["thunder","stag"].includes(omen.kind) ? [at(omen.kind,2,3)(omen)] : []),
      // The bank that somebody stands on goes with them.
      ...(Math.abs(x-40)<16 ? [at("river",.2,9,1)({x:40,z:z+(inRiver(x,z) ? 5 : 0)})] : []),
      ...places.map(one=>at("place/"+one.id,3,8,2)(one)),
    ];
    return [...still,...moving].filter(near);
  };
}
