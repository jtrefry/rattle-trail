// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

/** The way that a head goes as it winds the body into a coil, and how far it has got. */
export interface Winding { done: boolean; x: number; z: number }

/** The parts of an animated snake that the game steers. The package does not type them. */
export interface SnakeMotion {
  speed: number;
  velocity: { set(x: number, y: number, z: number): unknown };
  layer: { coiled: boolean; holdsStill(): boolean; postures: { target: number; w: number; script?: Winding | null }[] };
  /** The coil that it is winding just now. */
  script: Winding | null;
  /** The head's place on the ground, and the snake's length. */
  leader: { x: number; z: number };
  TL: number;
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
    actor.guideX=actor.crawlX=x;
    actor.guideZ=actor.crawlZ=z;
  } else {
    actor.guideX=approach(actor.guideX!,x,dt,.07);
    actor.guideZ=approach(actor.guideZ!,z,dt,.07);
    actor.crawlX=approach(actor.crawlX!,actor.guideX,dt,.07);
    actor.crawlZ=approach(actor.crawlZ!,actor.guideZ,dt,.07);
  }
}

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

/** Let time pass for a snake that nobody has seen yet, until it lies as it means to. */
export function rested(animal: {motion: SnakeMotion, update(dt: number): void}) {
  const soon=120, most=1200;
  for (let i=0; i<soon || i<most && animal.motion.script; i++) animal.update(.05);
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
export function advanceSnakeRig(animal: {motion: SnakeMotion, update(dt: number): void},dt: number,striking: boolean,coiled: boolean) {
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
  const elapsed=Math.min(dt,.1)*(striking ? 2.25 : 1);
  const steps=Math.max(1,Math.ceil(elapsed/.05));
  for (let i=0;i<steps;i++) animal.update(elapsed/steps);
}
