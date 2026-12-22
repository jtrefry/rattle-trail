// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { showStagger, balanceBones, restoreBalance } from "../src/client/stagger.js";

test("balancing the torso and arms leaves the feet planted and never accumulates tilt",()=>{
  const group=new THREE.Group();
  const model=new THREE.Group();
  group.add(model);
  const parts=["Spine1","Neck","L_UpperArm","R_UpperArm","L_Foot"].map(name=>{
    const bone=new THREE.Bone();
    bone.name="Bip01_"+name;
    model.add(bone);
    return bone;
  });
  const actor={group,balanceBones:balanceBones(model)};
  const person={bites:1,stagger:{at:0,duration:1000,side:1,force:1}};
  const rest=parts.map(b=>b.quaternion.clone());
  showStagger(actor,person,500,false);
  const first=parts[0].quaternion.angleTo(rest[0]);
  restoreBalance(actor);
  person.bites=2;
  for (let n=0;n<90;n++) {
    showStagger(actor,person,500,false);
    assert.ok(parts[0].quaternion.angleTo(rest[0])>first);
    assert.ok(parts[2].quaternion.angleTo(rest[2])>0);
    assert.ok(parts[4].quaternion.equals(rest[4]));
    restoreBalance(actor);
    assert.ok(parts.every((bone,i)=>bone.quaternion.equals(rest[i])));
  }
});
