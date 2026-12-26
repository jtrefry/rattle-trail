// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Somebody leaves a tank for others: down on their knees, the tank comes off
// the back, one hand stands it on the ground, and then a cane with a pennant
// goes in beside it. Everybody near sees it. The rule is in
// `server/src/game/setdown.rt`, and what then stands there is in `left.ts`.
import * as THREE from "three";
import type { Actor } from "./actor.ts";
import { giveHand } from "./angler.ts";
import type { Parcel } from "./api.ts";

/** Somebody who might have put it there. */
export interface Setter { id: string; name: string; self: boolean; actor: Actor | undefined }

/** In seconds: when the hand has it, when it stands, when the cane is in, and when they get up again. */
const TAKES=.35, STANDS=1.05, DONE=1.7;
/** Whoever has only just come into sight put nothing down here. */
const KNOWN=1;
/** How far from somebody it can be that they have just put down, in meters. */
const ARM=2.1;

interface Settling { whom: Setter; since: number; /** Where the middle of it belongs. */ at: THREE.Vector3 }
const settling=new Map<number, Settling>(), met=new Map<string, number>();
let now=0;

/** Everybody who is here, once for each frame. */
export function meet(setters: readonly Setter[],dt: number) {
  now+=dt;
  for (const {id} of setters) if (!met.has(id)) met.set(id,now);
  for (const id of met.keys()) if (!setters.some(one=>one.id===id)) met.delete(id);
  for (const [id,{whom,since}] of settling) if (now-since>DONE+.4 || !met.has(whom.id)) settling.delete(id);
}

/** Something new stands here, with its middle at `at`. Whoever has just put it down is seen doing it. */
export function setDown(parcel: Parcel,setters: readonly Setter[],at: THREE.Vector3): boolean {
  const whom=setters.find(one=>one.actor && (parcel.own ? one.self : one.name===parcel.name) && now-met.get(one.id)!>KNOWN && Math.hypot(one.actor.group.position.x-at.x,one.actor.group.position.z-at.z)<ARM);
  if (whom) settling.set(parcel.id,{whom,since:now,at:at.clone()});
  return Boolean(whom);
}

const smooth=THREE.MathUtils.smoothstep, back=new THREE.Vector3(), shoulder=new THREE.Vector3();
/** Where its middle is now: from their back, past the left side, to its place. */
function carried({whom,since,at}: Settling,out: THREE.Vector3) {
  const age=now-since, down=smooth(age,TAKES,STANDS), body=whom.actor!.group;
  body.localToWorld(back.set(.15,.78,-.3));
  body.localToWorld(shoulder.set(.42,.72,.12));
  // A curve through the side, because nobody passes a tank through themselves.
  return out.copy(back).multiplyScalar((1-down)**2).addScaledVector(shoulder,2*down*(1-down)).addScaledVector(at,down**2);
}

/** How far it still is from its place, or null once it stands there, and how far the cane beside it is in, from 0 to 1. */
export function onItsWay(id: number,out: THREE.Vector3): readonly [away: THREE.Vector3 | null, cane: number] {
  const one=settling.get(id), age=one ? now-one.since : Infinity;
  if (!one || age>=STANDS) return [null,smooth(age,STANDS,DONE)];
  return [carried(one,out).sub(one.at),0];
}

/** Whether somebody is down on their knees for that. */
export const settles=(id: string)=>[...settling.values()].some(one=>one.whom.id===id && now-one.since<DONE-.25);

const hand=new THREE.Vector3();
/** Their free hand is on it for as long as they put it down, and then on the cane. */
export function poseSettle(actor: Actor,id: string) {
  for (const one of settling.values()) {
    if (one.whom.id!==id) continue;
    const age=now-one.since, share=smooth(age,0,TAKES)*(1-smooth(age,DONE-.3,DONE));
    if (share<=0) continue;
    carried(one,hand);
    hand.y+=.26+.35*smooth(age,STANDS,DONE-.3);
    giveHand(actor,actor.group.worldToLocal(hand),share);
  }
}
