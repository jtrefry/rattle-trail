// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Someone who is drawn: a hiker, a snake, or a thing that moves.
import type * as THREE from "three";
import type { Line } from "./api.ts";
import type { SnakeActor } from "./snake.ts";
import type { Leaner } from "./stagger.ts";
import type { Croucher } from "./crouch.ts";
import type { Levels } from "./hiker-levels.ts";
import type { Limbs } from "./limbs.ts";
import type { Marks } from "./marks.ts";
import type { Sipped } from "./sips.ts";
import type { Feels } from "./troubles.ts";
import type { Worn } from "./gear/wear.ts";

/** Height of the ground, or of a floor, at a place. */
export type Ground = (x: number, z: number) => number;

export type Tool = "staff" | "axe" | "knife" | "rod";

/** A bone, and how the animation left it. */
export type Rest = [bone: THREE.Object3D, rest: THREE.Quaternion];

export interface Actor extends Omit<SnakeActor, "group" | "targetX" | "targetZ">, Leaner, Croucher, Limbs {
  targetX?: number;
  targetZ?: number;
  mixer?: THREE.AnimationMixer | null;
  fallen?: boolean;
  /** How fast they walk and run, and where the arms are in the step. */
  stride?: number;
  sprint?: number;
  armDrive?: number;
  /** Meters above the ground. */
  up?: number;
  /** Where they stand, while a pose has moved them from there. */
  planted?: THREE.Vector3 | null;
  /** How high above the ground they stand, on the shelf of a ledge. */
  shelf?: number;
  /** What they carry, as it is drawn on them. */
  worn?: Worn | null;
  /** What is in their hands. */
  tool?: THREE.Object3D | null;
  heldPick?: THREE.Object3D;
  grip?: Rest[] | null;
  /** The torch of a mine, once they have had one. */
  torch?: THREE.Object3D;
  flax?: THREE.InstancedMesh;
  /** Where the staff stands on the trail. */
  plant?: { last: THREE.Vector3; tip: THREE.Vector3; phase: number } | null;
  /** Where a hose joins their tank. `hose.ts` fits it. */
  valve?: THREE.Object3D | null;
  crouch?: number;
  /** The cast line, and when it last changed. */
  tackle?: { group: THREE.Group; wire: THREE.Line; float: THREE.Object3D; wave: THREE.Object3D } | null;
  lastLine?: Line | null;
  lineAt?: number;
  /** How finely they are drawn, and whether they are the player. */
  levels?: Levels | null;
  self?: boolean;
  /** What their skin shows, and how they feel. */
  marks?: Marks;
  feels?: Feels;
  /** How far a cough throws them, from 0 to 1. */
  hacking?: number;
  /** The tonic that is doing something to them. */
  sipped?: Sipped | null;
  /** Where a carried snake was before it was lifted to the fork. */
  restPose?: { root: THREE.Object3D; pos: THREE.Vector3; rotation: THREE.Quaternion } | null;
  /** How far its coil has slid after its neck, in a strike. */
  slid?: THREE.Vector3 | null;
}
