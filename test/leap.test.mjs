// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A jump is a jump on every world. Where little pulls, it is only longer.
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { lightness, poseLeap } from "../src/client/glide.ts";

/** A standing body, with the bones and lengths of the real one, and no arms. */
function body() {
  const group=new THREE.Group();
  const bone=(name,parent,x,y,z)=>{
    const made=new THREE.Object3D();
    made.name="Bip01_"+name;
    made.position.set(x,y,z);
    parent.add(made);
    return made;
  };
  const hips=bone("Pelvis",group,0,.92,0), spine=bone("Spine1",bone("Spine",hips,0,.12,0),0,.15,0);
  bone("Neck",spine,0,.35,0);
  for (const [side,x] of [["L",.09],["R",-.09]]) bone(side+"_Foot",bone(side+"_Calf",bone(side+"_Thigh",hips,x,0,0),0,-.42,.01),0,-.4,-.01);
  return group;
}
const JOINTS=["Pelvis","Neck","L_Thigh","L_Calf","L_Foot","R_Thigh","R_Calf","R_Foot"];
/** Where every joint is at this part of a jump, counted from the ground they left. */
function joints(part,gravity) {
  const group=body();
  poseLeap({group},part,lightness(gravity));
  group.updateMatrixWorld(true);
  return new Map(JOINTS.map(name=>[name,group.getObjectByName("Bip01_"+name).getWorldPosition(new THREE.Vector3())]));
}
/** How far a knee is bent, in radians. */
const bent=(at,side)=>at.get(side+"_Calf").clone().sub(at.get(side+"_Thigh")).angleTo(at.get(side+"_Foot").clone().sub(at.get(side+"_Calf")));

for (const [world,gravity] of Object.entries({"the valley":1,Plume:.51,Umbra:.85,Thaw:.92,Hither:.96,Vesper:1.04})) {
  test(`whoever jumps on ${world} pushes off, folds both knees, and stands again`,()=>{
    const stands=joints(0,gravity), off=joints(.12,gravity), top=joints(.52,gravity), end=joints(.999,gravity);
    assert.ok(off.get("L_Foot").distanceTo(off.get("R_Foot"))>.25,"both legs do the same when they push off");
    for (const side of ["L","R"]) {
      assert.ok(bent(top,side)>.5,`${side} knee is bent ${bent(top,side).toFixed(2)}`);
      assert.ok(top.get(side+"_Foot").y>stands.get(side+"_Foot").y+.03,side+" foot is not pulled up");
    }
    for (const name of JOINTS) assert.ok(end.get(name).distanceTo(stands.get(name))<.03,name+" is not back when they land");
  });
  test(`nothing of a jump on ${world} happens all at once`,()=>{
    const frames=Math.round(.7*60/gravity);
    let was=joints(0,gravity);
    for (let i=1;i<=frames;i++) {
      const now=joints(i/frames,gravity);
      for (const name of JOINTS) assert.ok(now.get(name).distanceTo(was.get(name))<.17,`${name} goes ${now.get(name).distanceTo(was.get(name)).toFixed(2)} m in picture ${i} of ${frames}`);
      was=now;
    }
  });
}
