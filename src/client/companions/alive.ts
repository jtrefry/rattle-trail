// SPDX-License-Identifier: MIT

// What is the same for every companion with a body from `bodies.ts`. It is built
// when somebody sees it first, and comes when it can be drawn. A point keeps to
// heel beside its owner, and the animal goes with that in its own way.
import * as THREE from "three";
import type { Animal } from "procedural-animals";
import type { Companion, Company, Grounds } from "../worlds/painter.ts";
import { raise } from "./bodies.ts";
import type { Kind } from "./bodies.ts";
import { keepHeel } from "./heel.ts";
import type { Heel, Manner, Walker } from "./heel.ts";

/** The point that keeps to heel, and what is to know about it. */
export type Point=Walker & Heel;
/** One that is farther than this from its point has lost it, in meters. */
const LOST=9;
/** The package never moves a body on by more than a twentieth of a second at once, so a slow page and a quick animal need a few steps for one picture, and at most so many seconds of them. */
const STEP=1/20, MOST=.3;
/** Set an animal down somewhere, with nothing of what it did before. */
type Reset={ motion: { reset(at: THREE.Vector3,heading: number): void } };

/** `lives` says each time what the animal does. If it is quicker than the package thinks, it says how much. */
export function alive(kind: Kind,manner: Manner,{ground,water,free,ready}: Grounds,lives: (animal: Animal,point: Point,now: Company) => number | void): Companion {
  const group=new THREE.Group(), heel=keepHeel(manner,free), point: Point={x:0,z:0,vx:0,vz:0,rest:0,pace:0,jumped:true};
  let animal: Animal | null=null, asked=false, left=false, way=0;
  const here=()=>new THREE.Vector3(point.x,ground(point.x,point.z),point.z);
  async function come() {
    const one=await raise(kind,{ground,water,position:here(),heading:way});
    await ready(one.object);
    if (left) return one.dispose();
    // Its owner has walked on meanwhile.
    (one as unknown as Reset).motion.reset(here(),way);
    animal=one;
    group.add(one.object);
  }
  return {group,fly:0,side:0,tick() {},leave() { left=true; animal?.dispose(); },
    lives(now) {
      const {owner,dt}=now;
      Object.assign(point,heel(owner,point,dt));
      point.x+=point.vx*dt;
      point.z+=point.vz*dt;
      way=owner.heading;
      if (!asked) {
        asked=true;
        come().catch((error: unknown)=>{ asked=false; console.error(`Could not build a ${kind}`,error); });
      }
      if (!animal) return;
      if (Math.hypot(animal.position.x-point.x,animal.position.z-point.z)>LOST) point.jumped=true;
      if (point.jumped) {
        animal.stopAction();
        (animal as unknown as Reset).motion.reset(here(),way);
      }
      for (let left=Math.min(MOST,dt*(lives(animal,point,now) ?? 1));left>0;left-=STEP) animal.update(Math.min(left,STEP));
    }};
}
