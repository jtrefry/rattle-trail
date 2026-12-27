// SPDX-License-Identifier: MIT

// The soft dark patches under a snake lie on the ground, also on a dune.
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { slope } from "../src/client/shadow.ts";

/** A snake that lies along `way` on a plane that rises by `east` and `south` meters for each meter. Every fifth part of it is up in the air. */
const lying=(way,east,south)=>Array.from({length:40},(_,i)=>{
  const [x,z]=way(i/39), contact=i%5>0;
  return {contact,position:new THREE.Vector3(6000+x,2+east*x+south*z+(contact ? 0 : .4),z)};
});
const coil=t=>[.3*Math.sin(9*t),.3*Math.cos(9*t)];
/** How far the patches are from lying on that plane, in degrees. */
const off=(contacts,east,south)=>new THREE.Vector3(0,1,0).applyQuaternion(slope(contacts,new THREE.Quaternion())).angleTo(new THREE.Vector3(-east,1,-south))*180/Math.PI;

test("the dark under a coil lies on the slope that the coil lies on",()=>{
  for (const [east,south] of [[0,0],[.3,0],[-.2,.35],[.1,-.45]]) assert.ok(off(lying(coil,east,south),east,south)<2,`${east} ${south}: ${off(lying(coil,east,south),east,south)}`);
});

test("one that is stretched out lies along its slope, and says nothing of what is beside it",()=>{
  assert.ok(off(lying(t=>[1.2*t,0],.3,0),.3,0)<2);
  assert.ok(off(lying(t=>[1.2*t,0],0,.3),0,0)<.01);
  // One in the air lies on nothing.
  assert.ok(slope([{contact:false,position:new THREE.Vector3(1,2,3)}],new THREE.Quaternion()).equals(new THREE.Quaternion()));
});
