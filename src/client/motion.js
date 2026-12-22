// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A time constant gives the same response at different refresh rates.
export function approach(current, target, dt, seconds) {
  return current + (target-current)*-Math.expm1(-dt/seconds);
}

export function turnToward(yaw, target, dt) {
  const gap = target-yaw;
  const arc = Math.atan2(Math.sin(gap),Math.cos(gap));
  return yaw + approach(0,arc,dt,.085);
}

// Velocity sent to the snake rig must describe one rendered frame, not
// the distance of an entire network step followed by seven empty frames.
export function followCrawl(actor, dt, instant) {
  const {targetX:x,targetZ:z} = actor;
  const first = actor.crawlX == null;
  if (instant || first || Math.hypot(x-actor.crawlX,z-actor.crawlZ)>8) {
    actor.guideX=actor.crawlX=x;
    actor.guideZ=actor.crawlZ=z;
  } else {
    actor.guideX=approach(actor.guideX,x,dt,.07);
    actor.guideZ=approach(actor.guideZ,z,dt,.07);
    actor.crawlX=approach(actor.crawlX,actor.guideX,dt,.07);
    actor.crawlZ=approach(actor.crawlZ,actor.guideZ,dt,.07);
  }
}

// Orbit pitch raises the camera above its subject. Eye pitch raises the gaze.
export function dragPitch(mode,deltaY) {
  return deltaY * (mode === "eyes" ? -.004 : .004);
}

// The rig normally coasts after stop() and holds the body still for a
// 1.9-second strike. Stop the residual velocity and fit the animation
// into the game's 850 ms lock. The motion solver caps steps at 50 ms.
export function advanceSnakeRig(animal,dt,striking,coiled) {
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
