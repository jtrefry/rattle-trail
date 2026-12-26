// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A snake that hides. Every snake has a rattle that can always be seen and
// heard, and one that hides is no exception. It holds the tip of its rattle and
// its crown up at the edge of its cover, the leaves part a little there, and
// now and then a ring of the rattle ticks. Whoever looks and listens finds it,
// and whoever runs past does not.
import * as THREE from "three";
import { clearing, PEEKS } from "./part.ts";
import { HOLLOW_LOGS } from "../layout.ts";
import type { TrailAnimal } from "./animal.ts";
import type { SnakeSeen, You } from "./api.ts";

/** How far away the leaves still part for somebody who looks, in meters. */
const LOOKS=18;
/** How wide a hole they leave, in lengths of the snake. */
const WIDE=.062;
/** How far away a tick can be heard, in meters. */
export const TICKS=8;
/** A snake that hides ticks after this many seconds, and at most this many later. */
const EVERY=[4.5,3.5] as const;

const at=new THREE.Vector3(), seen=new THREE.Vector3();

/** Where the middle of its rattle is, and its crown. */
function* tips({motion:{px,py,pz,TL}}: TrailAnimal) {
  const last=px.length-1, along=Math.hypot(px[last]!-px[last-1]!,py[last]!-py[last-1]!,pz[last]!-pz[last-1]!) || 1, on=.02*TL/along;
  yield at.set(px[last]!+(px[last]!-px[last-1]!)*on,py[last]!+(py[last]!-py[last-1]!)*on,pz[last]!+(pz[last]!-pz[last-1]!)*on);
  yield at.set(px[0]!,py[0]!,pz[0]!);
}

/** Part the leaves before the nearest snakes, just round the rattle and the crown. */
export function letShow(animals: Iterable<TrailAnimal>,camera: THREE.PerspectiveCamera) {
  const holes=clearing.peeks.value, tall=2*Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV())/2);
  const near=Array.from(animals,animal=>({animal,away:camera.position.distanceTo(seen.set(animal.motion.px[0]!,animal.motion.py[0]!,animal.motion.pz[0]!))}))
    .filter(({away}) => away<LOOKS).sort((a,b) => a.away-b.away).slice(0,PEEKS/2);
  let next=0;
  for (const {animal} of near) for (const tip of tips(animal)) {
    seen.copy(tip).applyMatrix4(camera.matrixWorldInverse);
    const deep=-seen.z, wide=WIDE*animal.motion.TL;
    // What is behind the camera leaves no hole, and what is right before it no large one.
    if (deep>.3) holes[next++]!.set(seen.x/(deep*tall),seen.y/(deep*tall),deep-wide*.4,Math.min(.2,wide/(deep*tall)));
  }
  while (next<PEEKS) holes[next++]!.set(0,0,0,0);
}

/** Whether it lies in a hollow log, and the middle of that. */
export const logOf=({x,z,hidden,stance}: Pick<SnakeSeen, "x" | "z"> & Partial<Pick<SnakeSeen, "hidden" | "stance">>) =>
  hidden && stance==="crawl" ? HOLLOW_LOGS.find(log => Math.abs(log.z-z)<.3 && Math.abs(log.x-x)<1.3) ?? null : null;

/** How far out of the end of a log a crown reaches. The rest of the snake is a little longer than the log. */
const OUT=1.47;

/** Lay a snake through its log, so that it looks out of the end it faces, and its rattle lies in the other. Says where its head is. */
export function lieThrough(actor: {animal: TrailAnimal; through?: number | null},log: {x: number; z: number},facingX: number) {
  const way=facingX<0 ? -1 : 1, head={x:log.x+way*OUT,z:log.z};
  if (actor.through!==way) {
    actor.through=way;
    actor.animal.motion.reset(new THREE.Vector3(head.x,0,head.z),way*Math.PI/2);
  }
  return head;
}

/** The snakes near a hiker that hide, and when each of them ticks next. */
export function makeTicks(rand=Math.random) {
  const next=new Map<string, number>();
  return {
    /** What ticks now: which side it is on, from -1 at the left to 1, and how near, from 0 to 1. `now` is in seconds. */
    hear(you: Pick<You, "x" | "z" | "role">,snakes: readonly Pick<SnakeSeen, "id" | "x" | "z" | "hidden" | "rattled">[],yaw: number,now: number) {
      let heard: {side: number; near: number; words: string} | null=null;
      const about=new Set<string>();
      for (const {id,x,z,hidden,rattled} of you.role==="hiker" ? snakes : []) {
        const dx=x-you.x, dz=z-you.z, away=Math.hypot(dx,dz);
        if (!hidden || away>TICKS) continue;
        about.add(id);
        const due=next.get(id) ?? now+.6;
        if (now<due) { next.set(id,due); continue; }
        next.set(id,now+EVERY[0]+EVERY[1]*rand());
        // It rattles already, and that is louder.
        if (rattled || (heard && heard.near>1-away/TICKS)) continue;
        const turn=Math.atan2(-dx,-dz)-yaw, side=-Math.sin(turn);
        heard={side,near:1-away/TICKS,words:"A faint tick "+(Math.abs(side)>.6 ? (side<0 ? "on your left" : "on your right") : Math.cos(turn)>0 ? "ahead of you" : "behind you")};
      }
      for (const id of next.keys()) if (!about.has(id)) next.delete(id);
      return heard;
    },
  };
}
