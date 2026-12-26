// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What we use of a built snake beyond the types that Procedural Animals ships.
import type * as THREE from "three";
import type { Animal } from "procedural-animals";
import type { SnakeMotion } from "./motion.ts";

export type SkinnedPart = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

/** The rig: where its parts start, and how its tongue moves. */
export interface SnakeRig extends SnakeMotion {
  v0b: THREE.Vector3;
  noseB: THREE.Vector3;
  fangBaseB: THREE.Vector3;
  tongueBaseB: THREE.Vector3;
  tongueForkB: THREE.Vector3;
  hingeB: THREE.Vector3;
  tongueDirB: THREE.Vector3;
  /** The bones from the neck to the tail, how far along the body each begins, and how long they are together. */
  spine: THREE.Bone[];
  sig: ArrayLike<number>;
  bodyLen: number;
  /** How much it bends to and fro where it is put down. */
  restCurl: number;
  /** Half its width where it is widest. */
  hwMax: number;
  bHead: THREE.Bone;
  bJaw: THREE.Bone;
  bFang: THREE.Bone;
  bTongue: THREE.Bone;
  bTip: THREE.Bone;
  bindHead: THREE.Matrix4;
  bindJaw: THREE.Matrix4;
  bindFang: THREE.Matrix4;
  headLen: number;
  cfg: { tongue: { length: number } };
  tongue: { extD: number; pitch: number; tip: number };
  bindTongue: THREE.Matrix4;
  bindTip: THREE.Matrix4;
  solveTongue(...now: unknown[]): void;
  /** The posed spine, and the length of the snake. */
  px: Float32Array | Float64Array;
  py: ArrayLike<number>;
  pz: ArrayLike<number>;
  TL: number;
  state: { contacts: { contact: boolean; position: THREE.Vector3 }[] };
  input: { look: THREE.Vector3 | null };
  reset(at: THREE.Vector3, heading: number): void;
}

/** An eye: how it turns and looks. `r` is half its width. */
export type Eye = THREE.Mesh<THREE.SphereGeometry, THREE.Material> & { userData: { r: number } };

export type TrailAnimal = Omit<Animal, "motion" | "render"> & {
  motion: SnakeRig;
  render: {
    skeleton: THREE.Skeleton;
    shells: THREE.Mesh;
    fins: THREE.Mesh;
    eyes: Eye[];
    update(step?: { dt?: number; time?: number; motion?: { state: { eyelid: number }; input: { look: THREE.Vector3 | null } } }): unknown;
    setEyeLook(look: object): void;
    eyeUniforms: { uPupil: { value: number } };
  };
};
