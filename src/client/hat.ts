// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A hiker who tips a hat. It lives in the pack, comes out for the occasion,
// and goes back.
import * as THREE from "three";
import type { Actor } from "./actor.ts";
import type { Said } from "./api.ts";
import { trailTime } from "./clock.ts";
import { lean, pinned, reach } from "./limbs.ts";
import { felt } from "./sips.ts";

const V=THREE.Vector3, {smoothstep}=THREE.MathUtils;
/** Seconds until the hat is back in the pack. */
const LASTS=2.7;

/** How far the hat is out of the pack, and how far it is tipped, both from 0 to 1. Null when nobody is tipping one. */
export function tipped(says: Said | null | undefined) {
  const age=says?.does==="hat" ? (trailTime()-says.at)/1000 : Infinity;
  if (age<0 || age>LASTS) return null;
  return {on:smoothstep(age,.1,.55)*(1-smoothstep(age,2.1,2.6)),tip:smoothstep(age,.85,1.2)*(1-smoothstep(age,1.55,1.95))};
}

const hats=new WeakMap<Actor, THREE.Object3D>();
const seat=new THREE.Matrix4(), turn=new THREE.Quaternion(), size=new V(1,1,1);

/** Lay it over how somebody stands. The right hand has the staff, so this one is for the left, if it is `free`. */
export function tipHat(actor: Actor,says: Said | null | undefined,free: boolean) {
  const now=tipped(says);
  let hat=hats.get(actor);
  if (hat) hat.visible=Boolean(now) && free;
  const head=actor.bones?.get("Head"), pin=actor.pins?.get("Head");
  if (!now || !head || !pin || actor.fallen) return;
  const {on,tip}=now, brow=pinned(actor,"LEye"), neck=pinned(actor,"Neck");
  lean(actor,"Neck",.24*tip);
  // Whoever wears one already needs no other.
  if (!free || actor.sipped?.hat) return;
  if (!hat) { hat=felt(); hats.set(actor,hat); head.add(hat); }
  const at=new V(.16,neck.y-.06,-.3).lerp(new V(0,brow.y+.052+.05*tip,brow.z-.075+.05*tip),on);
  at.y+=.2*Math.sin(Math.PI*on);
  seat.compose(at,turn.setFromEuler(new THREE.Euler(.62*tip-.7*(1-on),0,0)),size).premultiply(pin.clone().invert()).decompose(hat.position,hat.quaternion,hat.scale);
  // Two fingers and a thumb, at the front of the brim.
  head.updateWorldMatrix(true,false);
  hat.updateMatrixWorld(true);
  const brim=actor.group.worldToLocal(hat.localToWorld(new V(.13,.02,.15)));
  reach(actor,"L",brim.add(new V(.075,-.085,.03)),{along:[-.62,.72,.1],palm:[-.2,-.1,-.95],curl:.55,elbow:[1,-.5,.2]},Math.min(1,on*5));
}
