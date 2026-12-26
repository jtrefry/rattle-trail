// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { hang, lean, learn, reach, relax, whereIs } from "../src/client/limbs.ts";
import { noiseSamples } from "../src/client/body-audio.ts";
import { biteSpot } from "../src/client/marks.ts";

/** A body with one arm on each side, and a leg. */
function body() {
  const group=new THREE.Group(), model=new THREE.Group();
  group.add(model);
  const bone=(name,parent,x,y,z)=>{ const made=new THREE.Object3D(); made.name="Bip01_"+name; made.position.set(x,y,z); made.rotation.set(.3,-.2,.5); parent.add(made); return made; };
  const spine=bone("Spine2",model,0,1.3,0), head=bone("Head",spine,0,.3,0);
  for (const [side,x] of [["L",1],["R",-1]]) {
    const hand=bone(side+"_Hand",bone(side+"_Forearm",bone(side+"_UpperArm",spine,.18*x,.12,0),.05*x,-.26,.02),.04*x,-.24,.03);
    for (const n of [1,2,3,4]) bone(side+"_Finger"+n,hand,.01*n,-.08,0);
    bone(side+"_Foot",bone(side+"_Calf",model,.1*x,.5,0),0,-.4,0);
  }
  const limbs={group};
  learn(limbs,model);
  model.scale.setScalar(1.08);
  group.position.set(12,3,-7);
  group.rotation.y=1.1;
  return {group,model,head,limbs};
}

test("a hand comes to where it is wanted, or as near as the arm is long",()=>{
  const {limbs}=body();
  for (const side of ["L","R"]) {
    const wanted=new THREE.Vector3(side==="L" ? -.12 : .12,1.32,.24);
    reach(limbs,side,wanted,{along:[side==="L" ? -1 : 1,.2,0],palm:[0,0,-1]});
    assert.ok(whereIs(limbs,side+"_Hand").distanceTo(wanted)<1e-6,side);
  }
  relax(limbs);
  reach(limbs,"R",new THREE.Vector3(-3,1,3),{along:[0,0,1],palm:[0,-1,0]});
  const shoulder=whereIs(limbs,"R_UpperArm"), wrist=whereIs(limbs,"R_Hand");
  assert.ok(wrist.distanceTo(shoulder)<.6 && wrist.x<shoulder.x && wrist.z>shoulder.z);
});

test("nothing of a shiver is left when the animation goes on",()=>{
  const {limbs,group}=body(), before=[];
  group.traverse(one=>before.push([one,one.quaternion.clone()]));
  for (let i=0;i<4;i++) {
    lean(limbs,"Spine2",.2,.1*i,.05);
    lean(limbs,"Head",.1);
    reach(limbs,"L",new THREE.Vector3(0,1.2,.3),{along:[-1,0,0],palm:[0,0,-1],curl:.6},.4+.2*i);
    lean(limbs,"Spine2",-.1);
    relax(limbs);
  }
  for (const [one,turn] of before) assert.ok(one.quaternion.angleTo(turn)<1e-7,one.name);
});

test("what hangs from a bone goes with it, and starts where it was put",()=>{
  const {limbs,group,head}=body(), hat=new THREE.Object3D();
  hat.position.set(.02,1.9,.05);
  assert.ok(hang(limbs,"Head",hat));
  const at=group.worldToLocal(hat.getWorldPosition(new THREE.Vector3()));
  assert.ok(at.distanceTo(new THREE.Vector3(.02,1.9,.05).multiplyScalar(1.08))<1e-6);
  head.rotateZ(.5);
  assert.ok(group.worldToLocal(hat.getWorldPosition(new THREE.Vector3())).distanceTo(at)>.05);
  // A plain shape that stands in for an avatar has no bones, and nothing breaks.
  const plain={group:new THREE.Group()};
  assert.equal(hang(plain,"Head",hat),false);
  lean(plain,"Neck",.3);
  reach(plain,"L",new THREE.Vector3(),{along:[1,0,0],palm:[0,1,0]});
  relax(plain);
  assert.ok(biteSpot(limbs).y>.1 && biteSpot(limbs).y<.5);
});

test("every noise of a body can be heard, and none is too loud",()=>{
  for (const what of ["cough","teeth","rattle","knee","wrap","better","gulp"]) for (const female of [true,false]) {
    const samples=noiseSamples(what,female);
    let most=0, all=0;
    for (const value of samples) { assert.ok(Number.isFinite(value)); most=Math.max(most,Math.abs(value)); all+=value*value; }
    assert.ok(most>.02 && most<.95,what+" peaks at "+most);
    assert.ok(Math.sqrt(all/samples.length)>.003,what);
  }
});
