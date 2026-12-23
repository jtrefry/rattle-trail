// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The parts of Procedural Animals that our snake is built with. The package
// types only its front door; build.mjs finds these files inside it.

type Vec = [number, number, number];

declare module "animal:core/sdf/sdf.js" {
  /** One solid of a model. `measure` is ours: its distance, in place of the package's. */
  export interface Shape {
    measure?: (x: number, y: number, z: number) => number;
  }

  /** What every solid takes: its bone and group, and how softly it joins. */
  export interface Part {
    bone?: string;
    group?: string;
    part?: string;
    tag?: string;
    k?: number;
    carve?: boolean;
    thin?: boolean;
  }

  export class SDFModel {
    static dist(shape: Shape, x: number, y: number, z: number): number;
    ell(o: Part & { c: Vec; r: Vec; axis?: Vec; up?: Vec }): Shape;
    cone(o: Part & { a: Vec; b: Vec; ra: number; rb: number }): Shape;
    sphere(o: Part & { c: Vec; rad: number }): Shape;
  }

  export function polySD(corners: Float64Array, x: number, y: number): number;
}

declare module "animal:core/sdf/eyeSocket.js" {
  import type { SDFModel } from "animal:core/sdf/sdf.js";
  export function sculptEyeSocket(model: SDFModel, eye: object, at: Vec, side: number, o: object): void;
}

declare module "animal:core/math/vec.js" {
  export function add(a: Vec, b: Vec): Vec;
  export function sub(a: Vec, b: Vec): Vec;
  export function mul(a: Vec, by: number): Vec;
  export function norm(a: Vec): Vec;
  export function lerp(a: Vec, b: Vec, t: number): Vec;
}

declare module "animal:species/snake/rig.js" {
  export interface Eye {
    r: number;
    at: Vec;
    yaw: number;
    pitch: number;
  }

  export interface Profile {
    eye: Eye;
    headW: number;
    headH: number;
    rattle?: { segs: number };
  }

  /** The measures of one snake. */
  export interface BodyPlan {
    P: Profile;
    kH: number;
    headLen: number;
    tailFrac: number;
    /** Half the body's width, from 0 at the neck to 1 at the end of the tail. */
    hw(along: number): number;
  }

  export interface Rig {
    /** Where each joint is, by name. */
    J: Record<string, Vec>;
    plan: BodyPlan;
  }

  export interface SnakeParams {
    variant?: string;
    /** From 0 for an adult to 1 for a newborn. */
    youth?: number;
    fangs?: string;
    rattleSegs?: number;
    rattleSplit?: boolean;
  }

  export const SPINE: number;
  export const PROFILES: Record<string, Profile>;
  export function bodyPlan(params: SnakeParams): BodyPlan;
}

declare module "animal:species/snake/regions.js?own" {
  import type { Rig, SnakeParams } from "animal:species/snake/rig.js";
  export function snakeRegions(rig: Rig, params: SnakeParams, quality: unknown): { jobs: { name: string }[][] };
}
