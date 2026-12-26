// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Poses laid over an animation, and things that hang from a body. Every bone
// goes back to where the animation left it before the next step, so a shiver
// never adds up.
import * as THREE from "three";
import type { Rest } from "./actor.ts";

const V=THREE.Vector3, Q=THREE.Quaternion;

/** Where each bone was before anybody moved, as seen from the model. */
export type Pins=Map<string, THREE.Matrix4>;

/** A body that can be posed by hand. Its bones are looked up once. */
export interface Limbs {
  group: THREE.Object3D;
  /** The bones, by the end of their name. */
  bones?: Map<string, THREE.Object3D>;
  pins?: Pins;
  /** How each finger lies in an open hand. */
  open?: Map<string, THREE.Quaternion>;
  posed?: Rest[] | null;
}

/** Learn a new body. Call it before its first animation. */
export function learn(body: Limbs,model: THREE.Object3D) {
  model.updateMatrixWorld(true);
  const home=model.matrixWorld.clone().invert();
  body.bones=new Map();
  body.pins=new Map();
  body.open=new Map();
  model.traverse(one=>{
    const name=/^Bip01[ _](.+)$/.exec(one.name)?.[1]?.replace(/ /g,"_");
    if (!name) return;
    body.bones!.set(name,one);
    if (name.includes("Finger")) body.open!.set(name,one.quaternion.clone());
    body.pins!.set(name,home.clone().multiply(one.matrixWorld));
  });
}

/** Put the bones back. The last one that was moved goes first. */
export function relax(body: Limbs) {
  for (const [bone,rest] of (body.posed ?? []).reverse()) bone.quaternion.copy(rest);
  body.posed=null;
}

function keep(body: Limbs,bone: THREE.Object3D) {
  (body.posed ||= []).push([bone,bone.quaternion.clone()]);
}

const parent=new Q(), turn=new Q(), axis=new V();

/** Bend a bone about the hiker's own axes, in radians: ahead, round to the left, and over to the right. */
export function lean(body: Limbs,name: string,ahead: number,round=0,over=0) {
  const bone=body.bones?.get(name), angle=Math.hypot(ahead,round,over);
  if (!bone || angle<1e-4) return;
  keep(body,bone);
  bone.parent!.getWorldQuaternion(parent).invert();
  axis.set(ahead,round,over).normalize().applyQuaternion(body.group.getWorldQuaternion(turn)).applyQuaternion(parent);
  bone.quaternion.premultiply(turn.setFromAxisAngle(axis,angle));
}

/** Where a bone is now, as seen from the hiker: left is +x, and ahead is +z. */
export function whereIs(body: Limbs,name: string) {
  const bone=body.bones?.get(name);
  return bone ? body.group.worldToLocal(bone.getWorldPosition(new V())) : null;
}

/** What a hand does when it gets there. */
interface Hand {
  /** Where the fingers point. */
  along: [number, number, number];
  /** Where the palm looks. */
  palm: [number, number, number];
  /** How far the fingers are closed, from 0 to 1. */
  curl?: number;
  /** Where the elbow would rather be. */
  elbow?: [number, number, number];
}

/** Bring a wrist to a place, as seen from the hiker. `share` is how much of the way, from 0 to 1. */
export function reach(body: Limbs,side: "L" | "R",target: THREE.Vector3,hand: Hand,share=1) {
  const get=(name: string)=>body.bones?.get(side+"_"+name);
  const arm=get("UpperArm"), fore=get("Forearm"), wrist=get("Hand");
  if (!arm || !fore || !wrist || share<.002) return;
  const {group}=body, out=side==="R" ? -1 : 1;
  const a=group.worldToLocal(arm.getWorldPosition(new V())), b=group.worldToLocal(fore.getWorldPosition(new V())), c=group.worldToLocal(wrist.getWorldPosition(new V()));
  const upper=a.distanceTo(b), lower=b.distanceTo(c), way=target.clone().sub(a);
  const far=THREE.MathUtils.clamp(way.length(),Math.abs(upper-lower)+.001,upper+lower-.001);
  way.normalize();
  const pole=new V(...hand.elbow ?? [.8*out,-1,-.35]);
  pole.addScaledVector(way,-pole.dot(way)).normalize();
  const along=(upper*upper+far*far-lower*lower)/(2*far);
  const rests: [THREE.Object3D, THREE.Quaternion][]=[];
  const move=(bone: THREE.Object3D,change: ()=>void)=>{ keep(body,bone); rests.push([bone,bone.quaternion.clone()]); change(); };
  const aim=(joint: THREE.Object3D,child: THREE.Object3D,to: THREE.Vector3)=>move(joint,()=>{
    joint.parent!.updateWorldMatrix(true,false);
    const wanted=joint.parent!.worldToLocal(group.localToWorld(to.clone())).sub(joint.position).normalize();
    joint.quaternion.premultiply(new Q().setFromUnitVectors(child.position.clone().normalize().applyQuaternion(joint.quaternion),wanted));
  });
  aim(arm,fore,a.clone().addScaledVector(way,along).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along))));
  aim(fore,wrist,a.clone().addScaledVector(way,far));
  move(wrist,()=>{
    // A hand's own x runs along its fingers, and its y out of the palm.
    const x=new V(...hand.along).normalize(), y=new V(...hand.palm);
    y.addScaledVector(x,-y.dot(x)).normalize();
    const facing=new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,new V().crossVectors(x,y)));
    wrist.quaternion.copy(wrist.parent!.getWorldQuaternion(new Q()).invert().multiply(group.getWorldQuaternion(new Q())).multiply(facing));
  });
  for (let n=1;n<=4;n++) for (const joint of ["","1","2"]) {
    const finger=get("Finger"+n+joint), open=body.open?.get(side+"_Finger"+n+joint);
    if (finger && open) move(finger,()=>finger.quaternion.copy(open).multiply(turn.setFromAxisAngle(axis.set(0,0,1),(hand.curl ?? .15)*1.3)));
  }
  if (share<1) for (const [bone,rest] of rests) bone.quaternion.copy(rest.slerp(bone.quaternion,share));
}

/** Hang something from a bone. `object` is placed as on a body that stands still, in meters from its feet. */
export function hang(body: Limbs,name: string,object: THREE.Object3D) {
  const bone=body.bones?.get(name), pin=body.pins?.get(name);
  if (!bone || !pin) return false;
  object.updateMatrix();
  object.applyMatrix4(pin.clone().invert());
  bone.add(object);
  return true;
}

/** Where a bone was before anybody moved, in meters from the feet of the model. */
export const pinned=(body: Limbs,name: string)=>new V().setFromMatrixPosition(body.pins?.get(name) ?? new THREE.Matrix4());
