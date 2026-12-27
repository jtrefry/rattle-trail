// SPDX-License-Identifier: MIT

// Puddle the frog. A frog does not walk: it sits, and then it is somewhere else.
// So it lets you go ahead a little, and is beside you again in one leap.
import * as THREE from "three";
import type { Animal } from "procedural-animals";
import type { Companion, Grounds } from "../worlds/painter.ts";
import { alive } from "./alive.ts";

/** It leaps when it is this far from its place, and at most so far, in meters. */
const FAR=.6, LONGEST=5.6;
/** How high a leap goes: so much, and more for each meter. */
const HIGH=.09, MORE=.075;
/** A frog in a hurry is quicker than the package thinks, as it leaps and as it turns, and quicker still for each meter that it is farther behind than `BEHIND`. */
const QUICK=1.8, TURNS=4.5, HURRY=.2, BEHIND=2;
/** It leaps once it faces the right way, as nearly as this, in radians. */
const FACES=.3;
/** Seconds from the moment it decides until it lands, and how large ours is beside the package's. */
const LANDS=.42, SIZE=1.7;

/** What the package knows about somebody who leaps, but does not tell. */
type Leaper=Animal & { motion: { actionsLayer: { oneshots: { name: string }[] } } };

export function frog(grounds: Grounds): Companion {
  const look=new THREE.Vector3();
  let croaks=6;
  return alive("frog",{side:.75,ahead:.5,leash:1.8,heavy:.1},grounds,(animal,{x,z,vx,vz,rest,jumped},{owner,dt,still})=>{
    let leaping=!jumped && (animal as Leaper).motion.actionsLayer.oneshots.some(one=>one.name==="jump");
    const dx=x+vx*LANDS-animal.position.x, dz=z+vz*LANDS-animal.position.z, far=Math.hypot(dx,dz);
    const off=Math.atan2(dx,dz)-animal.heading, turns=far>FAR && !leaping && Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))>FACES;
    if (far>FAR) animal.move({speed:0,heading:Math.atan2(dx,dz)});
    if (!leaping && far>FAR && !turns) {
      leaping=true;
      const long=Math.min(far,LONGEST);
      void animal.play("jump",{distance:long/SIZE,height:(HIGH+MORE*long)/SIZE});
    }
    if (rest>0) {
      croaks-=dt;
      if (croaks<0 && !still) {
        croaks=14;
        void animal.play("croak",{notes:2});
      }
    }
    animal.lookAt(rest>0 ? look.set(owner.x,animal.position.y+(owner.low ? .1 : 1.2),owner.z) : null);
    return (turns ? TURNS : leaping ? QUICK : 1)*(1+HURRY*Math.max(0,far-BEHIND));
  });
}
