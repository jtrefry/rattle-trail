// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";
import { imbalance } from "../balance.js";

const axis=new THREE.Vector3();
const parent=new THREE.Quaternion();
const turn=new THREE.Quaternion();

export function balanceBones(model) {
  return ["Spine1","Neck","L_UpperArm","R_UpperArm"].map(name=>{
    const bone=model.getObjectByName("Bip01_"+name);
    return {bone,rest:bone.quaternion.clone()};
  });
}

// Remove only our last adjustment before the mixer blends the next step.
// Three can skip writing a bone when the underlying animation is unchanged.
export function restoreBalance(actor) {
  if (!actor.leaning) return;
  for (const {bone,rest} of actor.balanceBones) bone.quaternion.copy(rest);
  actor.leaning=false;
}

export function showStagger(actor,person,now,reduceMotion) {
  if (!person.bites || !actor.balanceBones) return;
  actor.leaning=true;
  const severity=Math.min(2,person.bites);
  const wave=imbalance(person.stagger,now)*(reduceMotion ? .35 : 1);
  const lean=severity===1 ? .105 : .24;
  const roll=wave*lean;
  const forward=.04*severity+Math.abs(roll)*.65;
  for (const {bone,rest} of actor.balanceBones) rest.copy(bone.quaternion);
  const [spine,neck,left,right]=actor.balanceBones;
  // Rotate around the hiker's axes regardless of the imported bone axes.
  // Both feet retain the gait from the walk or sprint animation.
  function tilt({bone},pitch,side) {
    bone.parent.getWorldQuaternion(parent).invert();
    const angle=Math.hypot(pitch,side);
    if (!angle) return;
    axis.set(pitch,0,side).normalize().applyQuaternion(actor.group.quaternion).applyQuaternion(parent);
    bone.quaternion.premultiply(turn.setFromAxisAngle(axis,angle));
  }
  tilt(spine,forward,roll);
  tilt(neck,forward*.4,-roll*.55);
  if (!person.pick) {
    const brace=Math.abs(roll)*1.45;
    tilt(left,0,brace+roll*.65);
    tilt(right,0,-brace+roll*.65);
  }
}
