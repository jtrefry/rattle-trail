// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The leap of a snake that bites. The bitten player sees it come at the
// camera, face and fangs first, in every view. Everyone else sees it hit the
// hiker's body. The server has already decided the bite: this only shows it.
import * as THREE from "three";
import type { TrailAnimal } from "./animal.ts";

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

/** How far in front of the camera the head fills most of the view. */
export function closeUp(camera: THREE.PerspectiveCamera, headLength: number, calm: boolean) {
  const tall = 2*Math.tan(THREE.MathUtils.degToRad(camera.fov)/2);
  const span = Math.min(tall,tall*camera.aspect*1.1);
  return Math.max(camera.near*3,headLength*1.5/(1.05*span))*(calm ? 2.2 : 1);
}
