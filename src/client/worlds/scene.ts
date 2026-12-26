// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A scene is something that happens in a world while everybody there watches:
// the end of a story, or a secret. The server says which steps it has and when
// each one begins. A world's own folder draws them, with this.
import { rise } from "./painter.ts";
import type { Realm, There } from "../api.ts";

export interface Play {
  /** Where it happens. */
  x: number;
  z: number;
  /** Seconds since it began, and how many it takes. */
  age: number;
  lasts: number;
  /** This player began it, or could have. */
  mine: boolean;
  /** The name of whoever began it. */
  by: string;
  /** Seconds since a step began. Below zero until it has. */
  since(step: string): number;
  /** From 0 when a step begins to 1 this many seconds later, starting and stopping gently. */
  through(step: string,seconds: number): number;
  /** From 1 to 0 in the last seconds, so that nothing stops at once. */
  ending(seconds: number): number;
}

/** Say what to do as a step begins, or so many seconds later, and it is done once. Whoever comes too late for it has missed it. */
export function cues() {
  const done=new Set<string>();
  return (scene: Play | null,step: string,then: () => void,late=0)=>{
    if (!scene) { done.clear(); return; }
    const since=scene.since(step)-late, name=step+late;
    if (since>=0 && since<1.2 && !done.has(name)) { done.add(name); then(); }
  };
}

/** What can be seen now, and how each scene goes. The far worlds and the valley have the same. */
export interface Stage {
  there: Pick<There, "scenes">;
  realm: Pick<Realm, "scenes">;
  /** Told of each scene that something here has a part in. */
  playedBy?(scene: There["scenes"][number]): void;
}

/** The scene called `id`, if it can be seen now. */
export function playing({there,realm,playedBy}: Stage,id: string): Play | null {
  const scene=there.scenes.find(one=>one.id===id);
  if (!scene) return null;
  playedBy?.(scene);
  const steps=realm.scenes.find(one=>one.id===id)?.steps ?? [], {age,lasts}=scene;
  const since=(step: string)=>{
    const begins=steps.find(([name])=>name===step)?.[1];
    if (begins===undefined) throw new Error("No step "+step+" in "+id);
    return age-begins;
  };
  return {...scene,since,through:(step,seconds)=>rise(0,seconds,since(step)),ending:seconds=>1-rise(lasts-seconds,lasts,age)};
}

/** The same for one of several places where it can happen: only if it is this one. */
export function playingHere(stage: Stage,id: string,at: { x: number; z: number },within=4) {
  const scene=playing(stage,id);
  return scene && Math.hypot(scene.x-at.x,scene.z-at.z)<within ? scene : null;
}

type Scenes=There["scenes"];

/** Views come a few times a second, and sometimes one is late. This makes the ages in them go on evenly, and never back. */
export function evenly() {
  const ages=new Map<string, { shown: number; told: number }>();
  return (scenes: Scenes,dt: number): Scenes=>{
    for (const id of ages.keys()) if (!scenes.some(one=>one.id===id)) ages.delete(id);
    return scenes.map(one=>{
      const was=ages.get(one.id);
      let age=one.age;
      // One that is told to be younger than it was has begun again.
      if (was && one.age>was.told-.5) {
        const late=one.age-was.shown;
        if (late<1) age=Math.min(one.lasts,was.shown+dt+Math.max(0,late-dt)*Math.min(1,dt*2));
      }
      ages.set(one.id,{shown:age,told:one.age});
      return {...one,age};
    });
  };
}
