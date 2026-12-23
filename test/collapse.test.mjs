// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as THREE from "three";
import {collapseClip} from "../src/client/collapse.ts";

async function setup(sex) {
  const file=readFileSync("public/animations/rocketbox-anims-"+sex+".glb");
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const {scene,animations}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),"");
  const mixer=new THREE.AnimationMixer(scene);
  const idle=mixer.clipAction(animations.find(a=>a.name==="idle")).play();
  mixer.update(0);
  const clip=collapseClip(scene);
  idle.stop();
  const fall=mixer.clipAction(clip).setLoop(THREE.LoopOnce,1).play();
  fall.clampWhenFinished=true;
  const pos=name=>scene.getObjectByName("Bip01_"+name).getWorldPosition(new THREE.Vector3());
  return {mixer,fall,pos};
}

for (const sex of ["male","female"]) {
  test(sex+" hiker buckles, braces, turns the head and stays down",async()=>{
    const {mixer,fall,pos}=await setup(sex);
    const y=name=>pos(name).y;
    assert.ok(y("Head")>1.45);
    mixer.update(.49);
    assert.ok(y("L_Calf")<.12 && y("R_Calf")>.18);
    assert.ok(y("Head")>1 && y("Pelvis")<.52);
    const knee=pos("L_Calf");
    mixer.update(.63);
    assert.ok(y("Head")>.5);
    assert.ok(y("L_Hand")<.2 && y("R_Hand")<.2);
    assert.ok(y("L_Finger12")>0 && y("R_Finger12")>0);
    mixer.update(.9);
    assert.ok(fall.paused);
    assert.ok(Math.abs(pos("L_Calf").z-knee.z)<.015);
    for (const bone of ["L_Calf","R_Calf","L_Foot","R_Foot","L_Hand","R_Hand","Head","Pelvis","Spine2"]) {
      assert.ok(y(bone)>.025 && y(bone)<.23,bone+" at "+y(bone));
    }
    assert.ok(pos("MNose").x-pos("Head").x>.08);
    const end=pos("Head");
    mixer.update(5);
    assert.ok(end.distanceTo(pos("Head"))<.001);
  });
}
