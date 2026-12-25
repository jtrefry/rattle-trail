// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How a giant lies in its coil. A hiker looks down on a usual snake, and sees
// all of it. A giant's body is as high as a hiker's hip, and its head and its
// rattle would both be lost behind it, so it holds them over its own coil.
import * as THREE from "three";
import type { SnakeMotion } from "./motion.ts";

/** Whoever is longer than this is a giant, in meters. */
const GIANT=6;

interface Giant { motion: SnakeMotion; position: THREE.Vector3 }

export const isGiant=({motion}: Pick<Giant, "motion">) => motion.TL>=GIANT;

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

/**
 * Time a strike for a neck of two meters. A usual snake draws back first, and
 * then leaps at somebody with its whole body. A giant has its head up already,
 * so it is there as soon as the server says that it bit, and holds on. Its coil
 * never moves. A second here is less than half of one, as `advanceSnakeRig`
 * plays a strike faster.
 */
export function strikeOut({layer}: SnakeMotion) {
  const strike=layer.oneshots.findLast(({name}) => name==="strike");
  if (!strike) return;
  strike.fade=.12;
  strike.T={cock:.01,hold:.02,hit:.32,stay:1.05,back:1.6,end:2};
  strike.dur=2;
  // Two poses for one neck would add up, and send its head straight up.
  layer.postures.length=0;
}

/** Let go, and draw the neck back over the coil without dropping it. */
export function drawBack({layer}: SnakeMotion) {
  for (const strike of layer.oneshots) strike.fade=.5;
  for (const pose of layer.postures) pose.w=Math.max(pose.w,.6);
}
