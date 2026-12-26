// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { jumpPose, poseCrouch, restoreCrouch } from "../src/client/crouch.ts";

/** A standing body, with the bones and lengths of the real one. */
function body() {
  const group=new THREE.Group();
  const bone=(name,parent,x,y,z)=>{
    const made=new THREE.Object3D();
    made.name="Bip01_"+name;
    made.position.set(x,y,z);
    parent.add(made);
    return made;
  };
  const hips=bone("Pelvis",group,0,.92,0), spine=bone("Spine",hips,0,.12,0);
  const neck=bone("Neck",bone("Spine1",spine,0,.15,0),0,.35,0);
  for (const [side,x] of [["L",.09],["R",-.09]]) bone(side+"_Foot",bone(side+"_Calf",bone(side+"_Thigh",spine,x,-.12,0),0,-.42,.01),0,-.4,-.01);
  group.position.set(12,3,-7);
  group.rotation.y=1.1;
  return {group,neck};
}
const at=(group,name)=>group.getObjectByName("Bip01_"+name).getWorldPosition(new THREE.Vector3());

test("jumps load both knees, tuck in the air and recover after landing",()=>{
  const {group}=body(), actor={group};
  const ankle=at(group,"L_Foot"), hip=at(group,"Pelvis");
  for (const remaining of [650,364,70,0]) {
    const {height,bend,tuck}=jumpPose(remaining);
    poseCrouch(actor,0,bend,tuck);
    const foot=at(group,"L_Foot");
    if (remaining===364) {
      assert.ok(height>.54 && foot.y>ankle.y+.15);
    } else {
      assert.equal(height,0);
      assert.ok(foot.distanceTo(ankle)<.001);
      const drop=hip.y-at(group,"Pelvis").y;
      assert.ok(remaining ? drop>.08 : drop===0);
    }
    restoreCrouch(actor);
  }
});

test("a crouch bends the knees forward and keeps a walking hiker's feet in place",()=>{
  const {group,neck}=body(), actor={group,crouch:1,stride:1};
  const feet=["L_Foot","R_Foot"].map(name=>at(group,name)), tall=at(group,"Neck").y;
  poseCrouch(actor);
  for (const [i,side] of ["L","R"].entries()) {
    assert.ok(at(group,side+"_Foot").distanceTo(feet[i])<1e-6,side+" foot");
    const hip=group.worldToLocal(at(group,side+"_Thigh")), knee=group.worldToLocal(at(group,side+"_Calf"));
    assert.ok(knee.z>hip.z+.2,side+" knee goes ahead of the hip");
  }
  assert.ok(tall-at(group,"Neck").y>.4 && tall-at(group,"Neck").y<.65);
  assert.equal(group.scale.y,1);
  assert.ok(neck.quaternion.angleTo(new THREE.Quaternion())>.1);
});

test("nothing of a crouch is left when the hiker stands",()=>{
  const {group}=body(), actor={group,crouch:.7,stride:0}, before=[];
  group.traverse(bone=>before.push([bone,bone.position.clone(),bone.quaternion.clone()]));
  for (let i=0;i<5;i++) {
    poseCrouch(actor);
    restoreCrouch(actor);
  }
  for (const [bone,position,turn] of before) assert.ok(bone.position.equals(position) && bone.quaternion.equals(turn),bone.name);
  poseCrouch({group,crouch:0});
  assert.ok(group.getObjectByName("Bip01_Pelvis").position.equals(before[1][1]));
});
