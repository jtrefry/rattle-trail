// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How a giant lies in its coil. A hiker looks down on a usual snake, and sees
// all of it. A giant's body is as high as a hiker's hip, and its head and its
// rattle would both be lost behind it, so it holds them over its own coil.
import * as THREE from "three";
import type { SnakeMotion, Winding } from "./motion.ts";

const {smoothstep}=THREE.MathUtils;
/** Whoever is longer than this is a giant, in meters. */
const GIANT=6;
/** How much of its length stands up at the end, and how high the last of it is, in lengths of the snake. */
const TAIL=.14, HIGH=.075;

interface Giant { motion: SnakeMotion; position: THREE.Vector3 }

/**
 * Keep watch, even at rest: a giant looks out from its place, the way that it
 * faces. While it winds itself up it goes round and round, and only looks where
 * it goes, or its head would whip about.
 */
export function keepWatch({motion,position}: Giant,x: number,z: number,heading: number) {
  const {TL,input}=motion;
  if (TL<GIANT) return;
  if (motion.script) { input.look=null; return; }
  input.look??=new THREE.Vector3();
  input.look.set(x+Math.sin(heading)*TL/2,position.y,z+Math.cos(heading)*TL/2);
}

/** How far it has got with its coil, from 0 to 1. The rattle goes up last. */
const settled=(winding?: Winding | null) => winding && !winding.done ? smoothstep(winding.u/winding.total,.7,1) : 1;

/** Hold the rattle up for as long as it lies there. This is done once, when it is built. */
export function raiseRattle({motion}: Giant) {
  const {layer,TL,P,affect,sig,bodyLen}=motion;
  if (TL<GIANT) return;
  const pose=layer.update.bind(layer);
  layer.update=dt => {
    pose(dt);
    const up=Math.max(0,...layer.postures.map(({w,script}) => smoothstep(w,0,1)*settled(script)));
    for (let i=sig.length-1; i>=0; i--) {
      const end=1-(bodyLen-sig[i]!)/(TAIL*TL);
      if (end<=0) break;
      P.lift[i]=Math.max(P.lift[i]!,up*HIGH*TL*end*end);
      affect[i]=Math.max(affect[i]!,up*end);
    }
  };
}
