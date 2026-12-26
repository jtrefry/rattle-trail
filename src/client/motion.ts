// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { windUp } from "./coil.ts";

/** The way that a head goes as it winds the body into a coil: how far it has got, of how much, and how it bends. */
export interface Winding { done: boolean; x: number; z: number; psi: number; u: number; total: number; k0: number; kappa(u: number): number }

/** A strike that is going on: how it fades in and out, and when each part of it is over, in its own seconds. */
export interface Strike {
  name: string; fade: number; dur: number;
  T: { cock: number; hold: number; hit: number; stay: number; back: number; end: number };
  /** The joint where the neck leaves the coil, how long the neck is from there, how far it bends to the side, and how high it goes. */
  ia: number; Ls: number; aimYaw: number; aimLift: number;
}

/** The parts of an animated snake that the game steers. The package does not type them. */
export interface SnakeMotion {
  speed: number;
  velocity: { set(x: number, y: number, z: number): unknown };
  layer: { coiled: boolean; holdsStill(): boolean; update(dt: number): void; postures: { name: string; target: number; w: number; script?: Winding | null }[]; oneshots: Strike[] };
  /** The coil that it is winding just now. */
  script: Winding | null;
  /** The head's place on the ground, and the snake's length. */
  leader: { x: number; z: number };
  C: { x: number; z: number };
  pos: { x: number; z: number };
  /** The line on the ground that the body lies on. Its newest points are at the head. */
  trail: { x: Float64Array; z: Float64Array; o: number; n: number; ver: number };
  TL: number;
  /** Where the body lies on the ground, joint by joint from the head back, and which way each part goes. */
  gx: ArrayLike<number>;
  gz: ArrayLike<number>;
  byaw: ArrayLike<number>;
  /** The same without a jump where a turn is whole, how long each part is, and where each joint is over the ground. */
  byawU: ArrayLike<number>;
  len: ArrayLike<number>;
  hx: ArrayLike<number>;
  hz: ArrayLike<number>;
  /** Its joints, from the head back: how far along each one is, how high it is lifted, and how much that moves it. */
  sig: ArrayLike<number>;
  bodyLen: number;
  P: { lift: Float32Array | Float64Array; /** How far each part bends to the side, in radians. */ dyaw: Float32Array | Float64Array };
  affect: Float32Array | Float64Array;
  /** Where its joints are, and half as thick as the body is there. */
  px: Float32Array | Float64Array;
  py: ArrayLike<number>;
  pz: ArrayLike<number>;
  r: ArrayLike<number>;
  /** Which way is up from the ground under each, and how high it lies on other parts of its own body. */
  nx: ArrayLike<number>;
  ny: ArrayLike<number>;
  nz: ArrayLike<number>;
  stack: ArrayLike<number>;
  /** Lay each part of the body on top of whatever it lies across. */
  selfContact(): void;
  /** What it looks at, if anything. */
  input: { look: { set(x: number, y: number, z: number): unknown } | null };
  /** One step of the crawl, without posing the body. */
  locomote(dt: number): void;
}

/** A snake crawling toward `target`, through a guide point that rounds its corners. */
export interface Crawler {
  targetX: number;
  targetZ: number;
  crawlX?: number;
  crawlZ?: number;
  guideX?: number;
  guideZ?: number;
}

// A time constant gives the same response at different refresh rates.
export function approach(current: number, target: number, dt: number, seconds: number) {
  return current + (target-current)*-Math.expm1(-dt/seconds);
}

export function turnToward(yaw: number, target: number, dt: number) {
  const gap = target-yaw;
  const arc = Math.atan2(Math.sin(gap),Math.cos(gap));
  return yaw + approach(0,arc,dt,.085);
}

// Velocity sent to the snake rig must describe one rendered frame, not
// the distance of an entire network step followed by seven empty frames.
export function followCrawl(actor: Crawler, dt: number, instant: boolean) {
  const {targetX:x,targetZ:z} = actor;
  const first = actor.crawlX == null;
  if (instant || first || Math.hypot(x-actor.crawlX!,z-actor.crawlZ!)>8) {
    crawlFrom(actor,x,z);
  } else {
    actor.guideX=approach(actor.guideX!,x,dt,.07);
    actor.guideZ=approach(actor.guideZ!,z,dt,.07);
    actor.crawlX=approach(actor.crawlX!,actor.guideX,dt,.07);
    actor.crawlZ=approach(actor.crawlZ!,actor.guideZ,dt,.07);
  }
}

/** Be here at once. All four numbers go together: with only half of them, the next step leads nowhere. */
export const crawlFrom=(actor: Partial<Crawler>,x: number,z: number) => { actor.guideX=actor.crawlX=x; actor.guideZ=actor.crawlZ=z; };

interface Coiler { motion: SnakeMotion; play(posture: string): unknown }

/** The coil that a snake has not finished yet. */
export const windingOf = ({motion}: Coiler) => motion.layer.postures.find(({script}) => script && !script.done)?.script ?? null;

/**
 * Lie in a coil, or sit up and rattle in one. A giant needs ten seconds to wind
 * itself up, and whoever comes by in that time makes it rattle, or strike. It
 * finishes its coil all the same: each posture takes over what is `left` of it.
 */
export function settle(animal: Coiler,posture: "coil" | "sit",left: Winding | null = windingOf(animal)) {
  const {motion}=animal, {layer}=motion;
  const goesOn=left && !left.done && Math.hypot(left.x-motion.leader.x,left.z-motion.leader.z)<.02*motion.TL ? left : null;
  for (const before of layer.postures) if (before.script===goesOn) before.script=null;
  layer.coiled=Boolean(goesOn);
  animal.play(posture);
  const now=layer.postures.at(-1);
  if (goesOn && now) now.script=motion.script=goesOn;
}

/** Let time pass for a snake at `x`, `z` that nobody has seen yet, until it lies in its coil, and has had time to `settle` there. */
export function rested(animal: {motion: SnakeMotion, update(dt: number): void},x: number,z: number,settle: () => void) {
  for (let i=0; i<1200 && animal.motion.script; i++) windUp(animal.motion,x,z,()=>animal.update(.05));
  settle();
  for (let i=0; i<60; i++) animal.update(.05);
}

/**
 * Bring a crawling head back to its real place. The rig closes a gap by a
 * centimeter a step, so after a coil or a slow frame it would trail for good,
 * out of the picture. Returns the gap that is left, in snake lengths.
 */
export function catchUp(motion: SnakeMotion,x: number,z: number) {
  const gap=() => Math.hypot(motion.leader.x-x,motion.leader.z-z)/motion.TL;
  for (let i=0; i<60 && gap()>.2; i++) motion.locomote(1e-4);
  return gap();
}

// Orbit pitch raises the camera above its subject. Eye pitch raises the gaze.
export function dragPitch(mode: string,deltaY: number) {
  return deltaY * (mode === "eyes" ? -.004 : .004);
}

// The rig normally coasts after stop() and holds the body still for a
// 1.9-second strike. Stop the residual velocity and fit the animation
// into the game's 850 ms lock. The motion solver caps steps at 50 ms.
// `hurry` is how much faster than usual it lies down.
export function advanceSnakeRig(animal: {motion: SnakeMotion, update(dt: number): void},dt: number,striking: boolean,coiled: boolean,hurry=1) {
  const motion=animal.motion;
  const unfolding=!coiled && !striking && motion.layer.holdsStill();
  if (striking || coiled || unfolding) {
    motion.speed=0;
    motion.velocity.set(0,0,0);
  }
  if (unfolding) {
    // End the old coil before feeding the next movement sample. Keeping
    // the previous pose locked for 700 ms makes the first step jump.
    for (const pose of motion.layer.postures) {
      if (!pose.target) pose.w=Math.max(0,pose.w-dt*6);
    }
  }
  const elapsed=Math.min(dt,.1)*(striking ? 2.25 : hurry);
  const steps=Math.max(1,Math.ceil(elapsed/.05));
  for (let i=0;i<steps;i++) animal.update(elapsed/steps);
}
