// SPDX-License-Identifier: MIT

// Somebody who lies on the ground: bitten three times, or out of air. Whoever
// is only out of air can still get up again, if somebody comes, and then the
// fall runs backward.
import type * as THREE from "three";

/** What a fall and its end need of whoever is drawn. */
export interface Faller {
  group: THREE.Object3D;
  mixer?: THREE.AnimationMixer | null;
  fall?: THREE.AnimationAction | null;
  idle?: THREE.AnimationAction | null;
  walk?: THREE.AnimationAction | null;
  run?: THREE.AnimationAction | null;
  contact?: THREE.Object3D | null;
  fallen?: boolean;
  /** Out of air, and not bitten. */
  dry?: boolean;
}
export interface Lying { bites: number; fallAge?: number | null; x: number; z: number }

/** How fast somebody gets up, as a share of how fast they fell. */
const SLOWLY=-.75;

export const lies=({bites,fallAge}: Lying)=>bites>=3 || fallAge!=null;

/** Whether a new body has to stand there instead: somebody begins again, or was carried home. */
export function startsOver(actor: Faller,person: Lying): boolean {
  if (!actor.fallen || person.bites>=3) return false;
  return !actor.dry || Math.hypot(actor.group.position.x-person.x,actor.group.position.z-person.z)>20;
}

/** Whether somebody is on the ground, or still on the way up from it. Call this for each frame. */
export function isDown(actor: Faller,person: Lying): boolean {
  const {fall}=actor;
  if (!fall) return false;
  if (lies(person)) {
    actor.dry=person.bites<3;
    if (fall.timeScale<0) { fall.timeScale=1; fall.paused=false; }
    return true;
  }
  if (!actor.fallen || !actor.dry) return false;
  if (fall.timeScale>0) { fall.timeScale=SLOWLY; fall.paused=false; }
  if (fall.time>.04) return true;
  // On their feet. They stand, walk, and run as before.
  fall.stop();
  fall.timeScale=1;
  for (const action of [actor.idle,actor.walk,actor.run]) action?.reset().play();
  actor.contact?.removeFromParent();
  actor.contact=null;
  actor.group.rotation.x=0;
  actor.fallen=actor.dry=false;
  return false;
}
