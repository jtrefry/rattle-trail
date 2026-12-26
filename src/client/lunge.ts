// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The leap of a snake that bites. The bitten player sees it come at the
// camera, face and fangs first, in every view. Everyone else sees its neck
// shoot out at the hiker's leg, and its coil slide after it over the ground.
// The server has already decided the bite: this only shows it.
import * as THREE from "three";
import type { TrailAnimal } from "./animal.ts";
import type { SnakeMotion, Strike } from "./motion.ts";

/** Milliseconds to arrive, to hold on, and to fall away. */
const LAUNCH = 130, HOLD = 330, DROP = 360;
/** How far the jaw opens and the fangs swing out, in radians. */
const OPEN = .95, FANGS = 1.5;

export interface Leap {
  /** The bite this shows, so that one bite is shown once. */
  bite: number;
  start: number;
  /** Who is bitten. A miss has no one. */
  hiker: string | null;
}

/** From 0 on the ground to 1 at its target, or null when it is over. */
export function leapHeight(age: number, calm: boolean): number | null {
  const launch = calm ? LAUNCH*2 : LAUNCH;
  if (age<0 || age>=launch+HOLD+DROP) return null;
  if (age<launch) return 1-(1-age/launch)**2;
  if (age<launch+HOLD) return 1;
  const fall = (age-launch-HOLD)/DROP;
  return 1-fall*fall*(3-2*fall);
}

/** Whether the snake is latched on. Its body then keeps the pose it leapt in,
 * where the rig would already be drawing it back. */
export function latched(leap: Leap | null | undefined, now: number, calm: boolean) {
  const launch = calm ? LAUNCH*2 : LAUNCH;
  return Boolean(leap && now-leap.start>=launch && now-leap.start<launch+HOLD);
}

/** A small jolt of the view as the bite lands, in radians. */
export function jolt(age: number, calm: boolean) {
  const since = age-LAUNCH;
  if (calm || since<0 || since>260) return 0;
  return .035*Math.sin(since/260*Math.PI*3)*(1-since/260);
}

interface Jaw { step(target: number, ...rest: number[]): number }
interface Springs { gape: Jaw; fang: Jaw }
const held = new WeakMap<TrailAnimal, { gape: Jaw["step"]; fang: Jaw["step"] }>();

/** Hold the mouth open with the fangs out, or hand it back to the rig. */
export function openMouth(animal: TrailAnimal, open: boolean) {
  const { gape, fang } = animal.motion as unknown as Springs;
  const own = held.get(animal);
  if (open && !own) {
    const steps = { gape:gape.step, fang:fang.step };
    held.set(animal,steps);
    gape.step = (_, ...rest) => steps.gape.call(gape,OPEN,...rest);
    fang.step = (_, ...rest) => steps.fang.call(fang,FANGS,...rest);
  } else if (!open && own) {
    gape.step = own.gape;
    fang.step = own.fang;
    held.delete(animal);
  }
}

const V = THREE.Vector3;
const up = new V(0,1,0);
const headAt = new V(), forward = new V(), side = new V(), lift = new V(), basis = new THREE.Matrix4();
const turned = new THREE.Quaternion(), headTurn = new THREE.Quaternion(), scale = new V();

/** A rotation that looks along `ahead` with its top up. */
function facing(ahead: THREE.Vector3) {
  side.crossVectors(up,ahead);
  if (side.lengthSq()<1e-6) side.set(1,0,0);
  side.normalize();
  lift.crossVectors(ahead,side).normalize();
  return turned.setFromRotationMatrix(basis.makeBasis(side,lift,ahead));
}

/** Carry the whole posed snake so its head is at `goal`, looking along
 * `ahead`. `amount` blends from where the rig left it. */
export function carryHead(animal: TrailAnimal, goal: THREE.Vector3, ahead: THREE.Vector3, amount: number) {
  const root = animal.object, head = animal.attachments.head;
  if (!head) return;
  // The rig writes this matrix itself, relative to the root.
  head.matrix.decompose(headAt,headTurn,scale);
  const from = headAt.clone().applyMatrix4(root.matrix.compose(root.position,root.quaternion,root.scale));
  forward.copy(ahead).normalize();
  const want = facing(forward).clone().multiply(headTurn.clone().invert());
  root.quaternion.slerp(want,amount);
  const spot = from.lerp(goal,amount);
  root.position.copy(spot).sub(headAt.clone().multiply(root.scale).applyQuaternion(root.quaternion));
  root.updateMatrixWorld(true);
}

/** How far a snake that hits nobody slides, in meters. */
export const MISSES = .35;
/** How much of its length a snake can shoot out of its coil, at the least and at the most. */
const NECK = [.14,.33] as const;
/** How far from the middle of a leg the mouth stops, in meters. */
const SKIN = .1;

const eased = (from: number, to: number, x: number) => THREE.MathUtils.smoothstep(x,from,to);

/** Where the mouth gets to when the neck leaves the coil at joint `from` and bends this far. The library shapes a strike in the same way. */
function mouthAt({ sig, len, byawU, hx, hz }: SnakeMotion, from: number, bend: number, rise: number) {
  let x = hx[from]!, z = hz[from]!;
  const neck = sig[from]!, flat = Math.sqrt(Math.max(0,1-(rise/neck)**2));
  for (let i = from-1; i>=0; i--) {
    const q = (sig[i]!+len[i]!/2)/neck, own = byawU[i]!;
    const way = own+(byawU[from]!+bend*(1-eased(.55,1,q))-own)*(1-eased(.5,1,q));
    x += Math.sin(way)*len[i]!*flat;
    z += Math.cos(way)*len[i]!*flat;
  }
  return { x, z };
}

/**
 * Aim a strike. The library bends a neck by no more than 70 degrees, so out of
 * a coil it often goes past a leg. This tries every bend, and gives back how
 * far the coil must slide after the neck when it is too short.
 */
function aim(motion: SnakeMotion, strike: Strike, target: THREE.Vector3, from: THREE.Vector3, high: number) {
  const { sig, TL } = motion, [dx,dz] = [target.x-from.x,target.z-from.z], away = Math.hypot(dx,dz) || 1;
  const goal = { x:target.x-dx/away*SKIN, z:target.z-dz/away*SKIN };
  let least = Infinity, slid = new THREE.Vector3();
  for (let joint = 1; joint<motion.byawU.length && sig[joint]!<=NECK[1]*TL; joint++) {
    if (sig[joint]!<NECK[0]*TL) continue;
    const rise = Math.min(high,.6*sig[joint]!);
    for (let bend = -3; bend<=3; bend += .1) {
      const mouth = mouthAt(motion,joint,bend,rise), x = goal.x-mouth.x, z = goal.z-mouth.z, gap = Math.hypot(x,z);
      if (gap>=least) continue;
      least = gap;
      slid = new THREE.Vector3(x,0,z);
      [strike.ia,strike.Ls,strike.aimYaw,strike.aimLift] = [joint,sig[joint]!,bend,rise];
    }
  }
  return slid;
}

/** How far in front of the camera the head fills most of the view. */
export function closeUp(camera: THREE.PerspectiveCamera, headLength: number, calm: boolean) {
  const tall = 2*Math.tan(THREE.MathUtils.degToRad(camera.fov)/2);
  const span = Math.min(tall,tall*camera.aspect*1.1);
  return Math.max(camera.near*3,headLength*1.5/(1.05*span))*(calm ? 2.2 : 1);
}

/**
 * Aim the strike that has just begun, and time it so that the neck is out as
 * soon as the server says that it bit, and holds on for as long as the leap
 * does. A second here is less than half of one, as `advanceSnakeRig` plays a
 * strike faster. Gives back how far the coil must slide after the neck.
 */
export function strikeOut(motion: SnakeMotion, target: THREE.Vector3, from: THREE.Vector3) {
  const { oneshots, postures } = motion.layer, high = target.y-from.y, strike = oneshots.findLast(({ name }) => name==="strike");
  if (!strike) return null;
  strike.fade = .12;
  strike.T = { cock:.01, hold:.02, hit:.32, stay:1.05, back:1.6, end:2 };
  strike.dur = 2;
  // Two poses for one neck would add up, and send its head straight up.
  postures.length = 0;
  return aim(motion,strike,target,from,high);
}

/** Let go, and draw the neck back over the coil without dropping it. */
export function drawBack({ layer }: SnakeMotion) {
  for (const strike of layer.oneshots) strike.fade = .5;
  for (const pose of layer.postures) pose.w = Math.max(pose.w,.6);
}
