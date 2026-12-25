// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What players planted, built, and left. The server says what stands where,
// and since when. Each world's folder says how its own kinds look, and how
// they grow. `server/src/game/lasting.rt` has the rule.
import * as THREE from "three";
import type { There, ToPlayer, View, You } from "./api.ts";
import { trailTime } from "./clock.ts";
import { $ } from "./dom.ts";

type Told=Extract<ToPlayer, { type: "lasting" }>;
type Kind=Told["kinds"][number];

/** One thing that somebody left. */
export type Left=Kind["things"][number] & {
  kind: Kind["kind"];
  /** Milliseconds until it is full grown, or 0. */
  grows: number;
};

/** One moment beside it. */
export interface Hour {
  /** From 0, just planted, to 1, full grown. */
  grown: number;
  /** Milliseconds since it was left. */
  age: number;
  /** Seconds for things that sway. It stands still for anyone who asked for less motion. */
  time: number;
  dt: number;
  still: boolean;
  /** Where the camera looks: beside the player. */
  focus: THREE.Vector3;
  /** The far world it is in, or nothing in the valley. */
  there?: There;
  view: View;
}

export interface Kept {
  object: THREE.Object3D;
  /** It runs for each frame while the thing is near. */
  follow?(hour: Hour): void;
}

/** How a kind looks. It stands on the ground at y = 0. */
export type Keeper=(left: Left) => Kept;

/** What stands in this player's world, and what they can see from there of another. Any world's painter may read it. */
export const lasting: { world: string; all: Left[] }={world:"",all:[]};
let told: Told["kinds"]=[];

/** The trail says what stands here now. */
export function hearLasting(news: Told) {
  told=news.kinds;
  lasting.world=news.world;
  lasting.all=news.kinds.flatMap(({kind,grows,things})=>things.map(one=>({...one,kind,grows})));
}

export const ageOf=(left: Left)=>Math.max(0,trailTime()-left.since);
export const grownBy=(left: Left)=>left.grows ? Math.min(1,ageOf(left)/left.grows) : 1;

/** How far away something is still drawn, in meters. */
const SIGHT=110;

/** Draw all of it. `height` is the ground that this player stands on. */
export function drawLasting(scene: THREE.Scene,keepers: (world: string) => Record<string, Keeper>,height: (x: number, z: number) => number,still: boolean) {
  const standing=new Map<string, Kept & { left: Left; world: string }>();
  let seen: Left[] | null=null;

  /** Build what is new, and take away what is gone. */
  function settle(world: string) {
    if (seen===lasting.all && [...standing.values()].every(one=>one.world===world)) return;
    seen=lasting.all;
    const here=lasting.world===world ? lasting.all : [], how=keepers(world), wanted=new Set<string>();
    for (const left of here) {
      const make=how[left.kind], key=[left.kind,left.spot,left.since,left.what].join();
      if (!make) continue;
      wanted.add(key);
      if (standing.has(key)) continue;
      const kept=make(left);
      kept.object.position.set(left.x,height(left.x,left.z),left.z);
      scene.add(kept.object);
      standing.set(key,{...kept,left,world});
    }
    for (const [key,{object}] of standing) if (!wanted.has(key)) {
      scene.remove(object);
      object.traverse(one=>(one as THREE.Mesh).geometry?.dispose());
      standing.delete(key);
    }
  }

  return (you: You,view: View,focus: THREE.Vector3,time: number,dt: number)=>{
    settle(you.there?.id ?? "valley");
    for (const {object,follow,left} of standing.values()) {
      object.visible=!you.cellar && Math.hypot(left.x-focus.x,left.z-focus.z)<SIGHT;
      if (object.visible) follow?.({grown:grownBy(left),age:ageOf(left),time:still ? 0 : time,dt,still,focus,there:you.there ?? undefined,view});
    }
  };
}

// ---- Who left it ----

const MINUTE=60_000, HOUR=60*MINUTE, DAY=24*HOUR;
/** Such as `3 hours ago`. */
export function ago(ms: number): string {
  if (ms<MINUTE) return "just now";
  const [many,what]=ms<HOUR ? [ms/MINUTE,"minute"] : ms<DAY ? [ms/HOUR,"hour"] : [ms/DAY,"day"];
  return Math.floor(many)+" "+what+(many<2 ? "" : "s")+" ago";
}

/** Say whose the nearest thing is, for somebody who stands beside it. */
export function nameLeft(you: You) {
  const here=lasting.world===(you.there?.id ?? "valley") && !you.cellar ? lasting.all : [];
  const away=(one: Left)=>Math.hypot(one.x-you.x,one.z-you.z);
  const near=here.filter(one=>away(one)<2.6).sort((a,b)=>away(a)-away(b))[0];
  const text=near ? sayLeft(here.filter(one=>one.kind===near.kind && one.x===near.x && one.z===near.z)) : "";
  const line=$("left-by");
  line.hidden=!text;
  if (line.textContent!==text) line.textContent=text;
}

/** One name and a time, or the last few names if many share a place. */
function sayLeft(all: Left[]): string {
  const [last,...rest]=[...all].sort((a,b)=>b.since-a.since), name=(one: Left)=>one.mine ? "you" : one.name;
  const start=told.find(one=>one.kind===last!.kind)!.told+" ";
  if (!rest.length) return start+name(last!)+", "+ago(ageOf(last!));
  const more=rest.length-1;
  return start+name(last!)+(more ? ", " : " and ")+name(rest[0]!)+(more ? ", and "+more+" more" : "");
}
