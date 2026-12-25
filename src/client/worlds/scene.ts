// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A scene is something that happens in a world while everybody there watches:
// the end of a story, or a secret. The server says which steps it has and when
// each one begins. A world's own folder draws them, with this.
import { rise } from "./painter.ts";
import type { Now } from "./painter.ts";
import type { Realm } from "../api.ts";

export interface Play {
  /** Where it happens. */
  x: number;
  z: number;
  /** Seconds since it began, and how many it takes. */
  age: number;
  lasts: number;
  /** This player began it, or could have. */
  mine: boolean;
  /** Seconds since a step began. Below zero until it has. */
  since(step: string): number;
  /** From 0 when a step begins to 1 this many seconds later, starting and stopping gently. */
  through(step: string,seconds: number): number;
  /** From 1 to 0 in the last seconds, so that nothing stops at once. */
  ending(seconds: number): number;
}

/** The scene called `id`, if it can be seen now. */
export function playing({there,realm}: Pick<Now,"there"> & { realm: Realm },id: string): Play | null {
  const scene=there.scenes.find(one=>one.id===id);
  if (!scene) return null;
  const steps=realm.scenes.find(one=>one.id===id)?.steps ?? [], {age,lasts}=scene;
  const since=(step: string)=>{
    const begins=steps.find(([name])=>name===step)?.[1];
    if (begins===undefined) throw new Error("No step "+step+" in "+id);
    return age-begins;
  };
  return {...scene,since,through:(step,seconds)=>rise(0,seconds,since(step)),ending:seconds=>1-rise(lasts-seconds,lasts,age)};
}
