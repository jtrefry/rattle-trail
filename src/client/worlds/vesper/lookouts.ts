// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Three kites that tied themselves to the highest rock there is: the wall beside
// the Sunstair. All others hang lower than whoever stands on top of it, and too
// far away. These hang at eye level there, so nobody up there has to look down
// to see them fold, half a minute before the sun flashes. `kites.ts` has the animal.
import * as THREE from "three";
import { kite } from "./kites.ts";
import { MIDDLE, spot } from "./stair.ts";

/** How far along the stair each has its rock, and how far to the left. */
const PERCHES=[[-2,-3.3],[-13,-3.6],[-20.5,-3.8]] as const;
/** How far above its rock one hangs. */
const HANGS=6;

/** Where they hang, for whoever wants to look at one. */
export const LOOKOUTS=PERCHES.map(([up,left])=>new THREE.Vector3(spot(up,left).x,0,spot(up,left).z));

/** They sit on `walls`, which is drawn round the middle of the stair. */
export function lookouts(walls: THREE.Mesh): THREE.Group {
  const all=new THREE.Group(), down=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0)), one=(kite().userData as { far: THREE.Object3D }).far;
  for (const at of LOOKOUTS) {
    down.ray.origin.set(at.x-MIDDLE.x,90,at.z-MIDDLE.z);
    const high=down.intersectObject(walls)[0]?.point.y ?? 0, here=one.clone();
    here.position.set(at.x-MIDDLE.x,high-.1,at.z-MIDDLE.z);
    at.y=high+HANGS;
    all.add(here);
  }
  return all;
}
