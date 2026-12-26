// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// It is ten minutes round, and three times round before anybody is handed
// anything. So there is something to find about every half minute, and it is
// something else each time: what one time round begins, the next one goes on
// with. The words are in `server/src/game/looks.rt`.
//
// Which time round it is follows from what the robot has said to this player.
// Two friends side by side may be on different rounds, and each has their own.
import * as THREE from "three";
import type { There, You } from "../../api.ts";
import type { Now, Stage } from "../painter.ts";
import { boots, coffeeMachine, folded, hopscotch, ladder, mugs, queue, trace, wetFloor, wool } from "./floor.ts";
import { smallWorld } from "./globes.ts";
import type { Shown } from "./globes.ts";
import { bestOfTheMonth, clock, door, drawers, fuse, hooks, map, mice, model, plates, portrait, poster, SINGS, singing, suggestions, visitors, warmPlace } from "./walls.ts";

type Side="north" | "south" | "floor";
interface Find {
  /** What the server calls it. */
  what: string;
  /** Meters east of the camp, and how far from the middle if it stands on the floor. */
  x: number;
  side: Side;
  z?: number;
  /** How long it is, if it is more than somebody sees at once. */
  long?: number;
  build(stage: Stage,you: You,there: There): Shown;
}
const wall=(what: string,x: number,side: Side,build: Find["build"]): Find=>({what,x,side,build});
const floor=(what: string,x: number,z: number,build: Find["build"],long=0): Find=>({what,x,side:"floor",z,long,build});

/** Where the snake sleeps the second time round, if somebody has seen it at home. */
export const WARMER=-1032;
/** How far away something is built, and how close somebody comes before they are told of it. */
const SEEN=96, TOLD=5.2;

const ROUNDS: readonly (readonly Find[])[]=[
  [
    wall("hall-vesper",152,"north",()=>smallWorld("vesper","VESPER\ndo not move the sun",1)),
    floor("hall-wet-1",332,-1.9,()=>wetFloor(0)),
    wall("hall-plume",504,"south",()=>smallWorld("plume","PLUME\nthis side up (probably)",2)),
    floor("hall-tracks",690,.7,()=>trace("tracks",56),56),
    wall("hall-drawers",856,"north",()=>drawers(false)),
    wall("hall-thaw",1016,"south",()=>smallWorld("thaw","THAW\nkeep cold",3)),
    floor("hall-mug-1",1400,2.5,()=>mugs(0)),
    wall("hall-umbra",1560,"north",()=>smallWorld("umbra","UMBRA\nbulb is fine. leave it",4)),
    wall("hall-hooks",-1560,"south",()=>hooks()),
    wall("hall-twins",-1400,"north",()=>smallWorld("hither","HITHER and YON\nsold as a pair",5)),
    wall("hall-fuse",WARMER,"south",({sound})=>fuse(sound)),
    wall("hall-earth",-864,"north",()=>smallWorld("earth","EARTH\nthe one that worked",6)),
    wall("hall-clock-1",-696,"south",()=>clock("")),
    wall("hall-poster",-512,"north",()=>poster()),
    wall("hall-ideas-1",-344,"south",()=>suggestions([])),
    floor("hall-queue-1",-176,1.7,()=>queue("PLEASE WAIT HERE",0,false)),
  ],
  [
    floor("hall-prints",152,.5,()=>trace("boots",44),44),
    floor("hall-wet-2",332,-1.6,()=>wetFloor(1)),
    wall("hall-flat",504,"north",()=>smallWorld("flat","FLAT\nthey keep to the middle",7)),
    floor("hall-wool",690,-2.7,({sound})=>wool(64,sound),64),
    wall("hall-drawers-2",856,"north",()=>drawers(true)),
    wall("hall-cube",1016,"south",()=>smallWorld("cube","CUBE\ncorners too sharp",8)),
    floor("hall-mug-2",1400,2.5,()=>mugs(1)),
    wall("hall-cheese",1560,"north",()=>smallWorld("cheese","CHEESE\nlasted a week",9)),
    floor("hall-ladder",-1560,1.9,()=>ladder()),
    floor("hall-squares",-1400,0,({sound})=>hopscotch(sound)),
    wall("hall-warm",WARMER,"north",(_,__,there)=>warmPlace(!there.known.includes("asleep"))),
    wall("hall-mice",-864,"north",({sound})=>mice(false,sound)),
    wall("hall-clock-2",-696,"south",()=>clock("fast")),
    wall("hall-best",-512,"north",()=>bestOfTheMonth(false,"")),
    wall("hall-ideas-2",-344,"south",()=>suggestions([["fewer mountains",-.14,1.52,.06],["more mice",.16,1.62,-.09,"#a8dcec"]])),
    floor("hall-queue-2",-176,1.5,()=>queue("PLEASE WAIT HERE",3,false)),
  ],
  [
    wall("hall-board",152,"north",()=>visitors()),
    floor("hall-wet-3",332,-1.7,()=>wetFloor(2)),
    wall("hall-plates",504,"south",(_,__,there)=>plates(there.plates ?? [])),
    floor("hall-scarf",690,-2.6,()=>folded()),
    wall("hall-tune",856,"north",({sound})=>singing(sound)),
    wall("hall-model",1016,"south",()=>model()),
    floor("hall-mug-3",1400,2.5,()=>mugs(2)),
    wall("hall-map",1560,"north",()=>map()),
    wall("hall-door",-1560,"south",({sound})=>door(sound)),
    floor("hall-boots",-1400,-2.6,()=>boots()),
    wall("hall-coffee",WARMER,"north",({sound})=>coffeeMachine(sound)),
    wall("hall-mice-2",-864,"north",({sound})=>mice(true,sound)),
    wall("hall-drawing",-696,"south",(_,you)=>portrait(you.name)),
    wall("hall-best-2",-512,"north",(_,you)=>bestOfTheMonth(true,you.name)),
    wall("hall-ideas-3",-344,"south",()=>suggestions([["fewer mountains",-.2,1.5,.06],["more mice",.18,1.56,-.09,"#a8dcec"],["fewer laps",-.13,1.88,-.05,"#f7e27a"],["more of this please",.16,1.95,.07]])),
    floor("hall-queue-3",-176,1.5,()=>queue("AFTER YOU",3,true)),
  ],
];
ROUNDS[2]!.find(one=>one.what==="hall-tune")!.long=SINGS;

/** Which time round this is, from 0: the robot has something new to say each time. */
export const roundOf=(known: readonly string[])=>known.includes("other-way") ? 2 : known.includes("hello-again") ? 1 : 0;

/** What stands near the player now, for whoever looks at it. */
export const STANDS: [what: string, x: number, z: number, tall: number, wide: number][]=[];

export function makeLaps(stage: Stage,wallAt: number) {
  const {realm,group}=stage, long=realm.loops ?? 1, middle=realm.camp.x, up=new Map<Find, Shown>(), told=new Set<string>();
  /** The way that is shorter from the player to something, along the hall. */
  const gap=(x: number,from: number)=>{ const by=middle+x-from; return by-long*Math.round(by/long); };
  function drop(shown: Shown) {
    group.remove(shown.object);
    shown.object.traverse(node=>{
      const {geometry,material}=node as THREE.Mesh<THREE.BufferGeometry, THREE.Material & { map?: THREE.Texture | null }>;
      geometry?.dispose();
      if (material?.map) { material.map.dispose(); material.dispose(); }
    });
  }
  /** `asleep` is whether the snake is in the place that it has found for itself. */
  return (now: Now,asleep: boolean)=>{
    const {there,you,focus}=now, finds=ROUNDS[roundOf(there.known)]!;
    for (const [find,shown] of up) if (!finds.includes(find) || Math.abs(gap(find.x,focus.x))>SEEN+20+(find.long ?? 0)/2) { drop(shown); up.delete(find); }
    STANDS.length=0;
    for (const find of finds) {
      const by=gap(find.x,focus.x), away=Math.max(0,Math.abs(by)-(find.long ?? 0)/2);
      if (away>SEEN) continue;
      let shown=up.get(find);
      if (!shown) {
        shown=find.build(stage,you,there);
        up.set(find,shown);
        group.add(shown.object);
      }
      const {object}=shown, z=find.side==="floor" ? find.z! : find.side==="north" ? -wallAt : wallAt;
      object.position.x=focus.x+by; object.position.z=z;
      if (find.side==="south") object.rotation.y=Math.PI;
      shown.tick?.(now,Math.hypot(away,you.z-z));
      if (away<14) STANDS.push([find.what==="hall-warm" && asleep ? "hall-asleep" : find.what,find.long ? focus.x+Math.max(-find.long/2,Math.min(find.long/2,-by))+by : focus.x+by,z,find.side==="floor" ? 1 : 2.2,find.long ? 2 : 1]);
      if (away<TOLD && !told.has(find.what)) { told.add(find.what); stage.name(find.what==="hall-warm" && asleep ? "hall-asleep" : find.what); }
    }
  };
}
