// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The fox and the pack rat. They trot beside their owner on their own four feet,
// and when everybody stands still they sit down, look around, and at last lie down.
import * as THREE from "three";
import type { Companion, Grounds } from "../worlds/painter.ts";
import { alive } from "./alive.ts";
import type { Kind } from "./bodies.ts";
import type { Manner } from "./heel.ts";

/** What one does once it has rested for so many seconds. */
type Rest=readonly [after: number, action: string];

function walker(kind: Kind,manner: Manner,rests: readonly Rest[]) {
  return (grounds: Grounds): Companion=>{
    const at=new THREE.Vector3(), going=new THREE.Vector3(), look=new THREE.Vector3();
    let doing="", way: number | null=null;
    return alive(kind,manner,grounds,(animal,{x,z,vx,vz,rest,jumped},{owner})=>{
      if (jumped) [doing,way]=["",null];
      if (Math.hypot(vx,vz)>.2) way=Math.atan2(vx,vz);
      // It turns to them before it sits down.
      else if (rest>0) way=Math.atan2(owner.x-x,owner.z-z);
      animal.follow(at.set(x,0,z),going.set(vx,0,vz),{heading:way ?? owner.heading});
      const next=grounds.water(x,z)===null ? rests.findLast(([after])=>rest>after)?.[1] ?? "" : "";
      if (next!==doing) {
        if (doing) animal.stopAction(doing);
        doing=next;
        if (doing) void animal.play(doing);
      }
      // It looks up at whoever it belongs to, until it is too tired.
      animal.lookAt(rest>0 && doing!=="lie" ? look.set(owner.x,animal.position.y+(owner.low ? .1 : 1),owner.z) : null);
    });
  };
}

/** Ember trots where one would lead a dog. */
export const fox=walker("fox",{side:.95,ahead:.3,leash:2.2,heavy:.24},[[1.2,"sit"],[14,"lie"]]);
/** Pockets runs close by, and has to run a good deal. */
export const packrat=walker("packrat",{side:.62,ahead:.25,leash:1.6,heavy:.14},[[.8,"sit"],[7,"eat"],[11,"sit"],[20,"lie"]]);
