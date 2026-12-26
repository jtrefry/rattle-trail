// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where to look from, for whoever stands on the Sunstair and lets it happen:
// the view goes from one place to the next, and whoever takes a step or looks
// somewhere else has their own eyes back at once.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Now } from "../painter.ts";
import { spot, TOP } from "./stair.ts";

/** Where the view is at one time, which way it looks from north by way of east, and how far up, in degrees. */
export interface Key { t: number; from: THREE.Vector3; turn: number; up: number }

/** Beside the first turn of the stair's open side, where the view can go down and up without going through the rock. */
export const over=(up: number,left: number,y: number)=>{ const {x,z}=spot(up,left); return new THREE.Vector3(x,TOP+y,z); };
/** Which way something is from somewhere. */
export const toward=(t: number,here: THREE.Vector3,there: THREE.Vector3): Key=>{
  const way=there.clone().sub(here), turn=THREE.MathUtils.radToDeg(Math.atan2(way.x,-way.z));
  return {t,from:here,turn:(turn+360)%360,up:THREE.MathUtils.radToDeg(Math.atan2(way.y,Math.hypot(way.x,way.z)))};
};

export function viewing() {
  const at=new THREE.Vector3(), from=new THREE.Vector3(), way=new THREE.Vector3();
  let stood: { x: number; z: number; turn: number } | null=null, free=1, turning=2;
  return {
    /** What `path` has found: look at this, from here. */
    at,from,
    /** Whoever walks, or looks somewhere else, has their own eyes back, until they have stood still for a while. */
    own({you,camera,dt}: Now): number {
      camera.getWorldDirection(way);
      const turn=Math.atan2(way.x,way.z);
      const moved=!stood || Math.hypot(you.x-stood.x,you.z-stood.z)>.5 || Math.abs(Math.atan2(Math.sin(turn-stood.turn),Math.cos(turn-stood.turn)))>.12 && !turning;
      if (moved && stood) free=0;
      if (moved || turning) stood={x:you.x,z:you.z,turn};
      turning=Math.max(0,turning-dt);
      free=Math.min(1,free+dt/2.5);
      return free;
    },
    /** The scene turns the view itself for this many seconds, so that is not the player. */
    turns(seconds: number) { turning=seconds; },
    /** It is over. */
    rest() { stood=null; turning=2; free=1; },
    /** Where the view is at a time, from one key to the next. `turn` counts from north by way of east, and may go round the long way. */
    path(keys: readonly Key[],age: number,still: boolean) {
      const next=keys.findIndex(({t})=>t>age), to=keys[next<0 ? keys.length-1 : next]!, was=keys[Math.max(0,(next<0 ? keys.length : next)-1)]!;
      const gone=to===was ? 1 : rise(was.t,to.t,age), share=still ? Number(gone>.5) : gone;
      from.lerpVectors(was.from,to.from,share);
      // Beside a rock as high as this one, the view goes out first and then down, and up before it comes in.
      const falls=was.from.y-to.from.y, part=(age-was.t)/(to.t-was.t);
      if (Math.abs(falls)>8 && !still) {
        const [aside,up]=falls>0 ? [rise(0,.62,part),rise(.14,1,part)] : [rise(.38,1,part),rise(0,.86,part)];
        from.lerpVectors(was.from,to.from,aside).setY(was.from.y-falls*up);
      }
      const turn=THREE.MathUtils.degToRad(was.turn+(to.turn-was.turn)*share), up=THREE.MathUtils.degToRad(was.up+(to.up-was.up)*share);
      at.set(Math.sin(turn)*Math.cos(up),Math.sin(up),-Math.cos(turn)*Math.cos(up)).multiplyScalar(30).add(from);
    },
  };
}
