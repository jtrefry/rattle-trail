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
