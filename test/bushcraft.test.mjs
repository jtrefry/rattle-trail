// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as THREE from "three";
import { poseWork } from "../src/client/bushcraft.ts";
import { restoreGrip,riverGear } from "../src/client/angler.ts";
import { ACTION_MS, BANKS, IMPACT } from "../src/fishing.ts";

for(const sex of ["male","female"]) test(sex+" rig lands the hatchet, twists flax and releases both wrists",async()=>{
  const file=readFileSync("public/animations/rocketbox-anims-"+sex+".glb");
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const {scene,animations}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),"");
  const mixer=new THREE.AnimationMixer(scene);
  mixer.clipAction(animations.find(a=>a.name==="idle")).play();
  mixer.update(0);
  const group=new THREE.Group(),tool=new THREE.Group(),torch=new THREE.Group(),actor={group,tool};
  group.add(scene,tool);
  group.rotation.y=1.3;
  const target=group.localToWorld(new THREE.Vector3(0,.646,.91));
  const tip=()=>tool.localToWorld(new THREE.Vector3(0,.57,.19));
  const pose=(job,t)=>poseWork(actor,{job,target},()=>0,t);
  const wrist=group.getObjectByName("Bip01_R_Hand"),rest=wrist.quaternion.clone();
  pose("chop",.34);
  assert.ok(tip().y>1.6);
  restoreGrip(actor);
  pose("chop",IMPACT);
  assert.ok(tip().distanceTo(target)<.115,tip().toArray().join(","));
  restoreGrip(actor);
  pose("twist",.25);
  const before=actor.flax.instanceMatrix.array.slice();
  restoreGrip(actor);
  pose("twist",.77);
  assert.notDeepEqual(before,actor.flax.instanceMatrix.array);
  assert.ok(actor.flax.instanceMatrix.array.every(Number.isFinite));
  restoreGrip(actor);
  pose("craft",.45);
  assert.ok(tool.position.z>.2);
  restoreGrip(actor);
  assert.ok(rest.angleTo(wrist.quaternion)<.00001);
});

test("the third impact only fells the selected willow and leaves the other banks intact",test=>{
  // The end of the chopping block is painted, and there is nothing to paint on here.
  const pen=new Proxy(()=>pen,{get:()=>pen,set:()=>true});
  globalThis.document={createElement:()=>({getContext:()=>pen})};
  test.after(()=>{ delete globalThis.document; });
  const scene=new THREE.Group(),maps={wood:{map:null},bark:{map:null}},gear=riverGear(scene,()=>0,maps);
  const willow=BANKS[0].willow;
  const kit={job:"chop",target:willow,willow,cuts:3,busy:ACTION_MS.chop};
  const visibleTrees=()=>scene.children.filter(c=>c.visible && c.position.x===willow.x &&
    c.geometry?.attributes.position.count>10000);
  gear.update(kit,0);
  assert.equal(visibleTrees().length,3);
  gear.update(kit,kit.busy*IMPACT);
  assert.equal(visibleTrees().length,3);
  gear.update(kit,kit.busy);
  assert.equal(visibleTrees().length,2);
});

test("both high routes climb continuously, stay above the river and have solid rails",async()=>{
  const {MINES,mineBlocked,mineFloor,CELL}=await import("../src/mines.ts");
  const {buildMine}=await import("../src/client/underground.ts");
  for(const mine of MINES) {
    const steps=mine.cells.filter(c=>c.stairs);
    assert.ok(steps.length>=8);
    assert.equal(mineFloor(mine,mine.exit.x,-11*CELL),11.2);
    for(const s of steps) {
      assert.ok(mineFloor(mine,s.x,s.z-3)>mineFloor(mine,s.x,s.z+3)+2);
      assert.ok(mineBlocked(mine,s.x+1.89,s.z,.38));
    }
    const deck=mine.cells.filter(c=>c.bridge);
    assert.equal(deck.length,5);
    for(const b of deck) {
      assert.ok(mineFloor(mine,b.x,b.z)>=4.2);
      assert.ok(mineBlocked(mine,b.x,b.z+1.49,.22));
      assert.ok(!mineBlocked(mine,b.x,b.z,.38));
    }
    const maps={rock:{map:null},bark:{map:null},dirt:{map:null}};
    const rendered=buildMine(mine,maps,()=>new THREE.Group());
    rendered.animate(1);
    rendered.animate(1.2);
    const ray=new THREE.Raycaster();
    rendered.group.updateMatrixWorld(true);
    for(const c of [...steps,...deck]) {
      const y=mineFloor(mine,c.x,c.z);
      ray.set(new THREE.Vector3(c.x+.06,y+.8,c.z+.05),new THREE.Vector3(0,-1,0));
      const hits=ray.intersectObjects(rendered.group.children.filter(m=>m.isMesh));
      assert.ok(hits.length && Math.abs(hits[0].point.y-y)<.13,mine.name+" "+c.i+" "+c.j);
    }
  }
});

for(const sex of ["male","female"]) test(sex+" tool arm tracks the stride while the torch moves less",async()=>{
  const {carryMotion,carryTool,carryTorch}=await import("../src/client/bushcraft.ts");
  const {runClip}=await import("../src/client/run.ts");
  const file=readFileSync("public/animations/rocketbox-anims-"+sex+".glb");
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const {scene,animations}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),"");
  const mixer=new THREE.AnimationMixer(scene);
  mixer.clipAction(animations.find(a=>a.name==="idle")).play();
  mixer.update(0);
  const clip=runClip(scene);
  mixer.stopAllAction();
  mixer.clipAction(clip).play();
  const group=new THREE.Group(),tool=new THREE.Group(),torch=new THREE.Group(),actor={group,mixer,stride:1,sprint:1};
  group.add(scene,tool,torch);
  group.rotation.y=1.78;
  const right=[],left=[];
  for(let i=0;i<32;i++) {
    mixer.setTime(i*clip.duration/32);
    actor.armDrive=carryMotion(actor);
    carryTool(actor,tool);
    carryTorch(actor,torch,true);
    right.push(tool.position.z);
    left.push(torch.position.z);
    assert.ok(tool.position.x<-.2 && torch.position.x>.23);
    const palm=group.worldToLocal(group.getObjectByName("Bip01_R_Hand").localToWorld(new THREE.Vector3(.084,.028,0)));
    assert.ok(palm.distanceTo(tool.position)<.001);
    restoreGrip(actor);
  }
  const span=track=>Math.max(...track)-Math.min(...track);
  assert.ok(span(right)>.32);
  assert.ok(span(left)>.065 && span(left)<span(right)*.5);
  assert.ok(left[right.indexOf(Math.max(...right))]<left[right.indexOf(Math.min(...right))]);
  actor.stride=0;
  actor.armDrive=carryMotion(actor);
  assert.equal(actor.armDrive,0);
  carryTool(actor,tool,true,1);
  assert.ok(tool.position.y>1.18);
  restoreGrip(actor);
});

test("each stalagmite has a clear running loop and breaks a straight chase and strike",async()=>{
  const {MINES}=await import("../src/mines.ts");
  const {resolveMove,blocked,clearPath}=await import("../src/layout.ts");
  for(const m of MINES) {
    assert.ok(m.stalagmites.length>0);
    for(const p of m.stalagmites) {
      const at=(theta,r=p.radius+1.24)=>({x:p.x+r*Math.cos(theta),z:p.z+r*Math.sin(theta)});
      const tag=m.name+" "+p.x+","+p.z;
      for(const role of ["snake","hiker"]) {
        const a=at(0),b=at(Math.PI);
        assert.equal(clearPath(a,b),false,tag);
        assert.ok(resolveMove(a.x,a.z,b.x,b.z,role,{jump:true}).x>p.x,tag);
        let here=a;
        for(let k=1;k<=72;k++) {
          const next=at(k*Math.PI/36);
          assert.ok(!blocked(next.x,next.z,role),tag);
          here=resolveMove(here.x,here.z,next.x,next.z,role);
          assert.ok(Math.hypot(next.x-here.x,next.z-here.z)<.001,tag);
        }
      }
    }
  }
});

test("walking stick plants the ferrule on a slope, advances and replants",async()=>{
  const {plantStick}=await import("../src/client/bushcraft.ts");
  const group=new THREE.Group(),tool=new THREE.Group(),torch=new THREE.Group(),actor={group,stride:1};
  group.add(tool);
  const floor=(x,z)=>.11*z+.02*x;
  const track=[];
  for (let i=0;i<39;i++) {
    group.position.set(0,floor(0,i*.04),i*.04);
    plantStick(actor,tool,floor);
    track.push(tool.localToWorld(new THREE.Vector3(0,-1.04,0)));
  }
  assert.ok(track[0].distanceTo(track[10])<.00001);
  assert.ok(track[25].y-floor(track[25].x,track[25].z)>.08);
  assert.ok(track[38].z-track[0].z>1.1);
  assert.ok(Math.abs(track[38].y-floor(track[38].x,track[38].z))<.00001);
});

test("a turning fork seats both the loading mesh and procedural head on every frame",async()=>{
  const {seatSnake,releasePose}=await import("../src/client/bushcraft.ts");
  for (const loaded of [false,true]) {
    const fork=new THREE.Group(),hiker=new THREE.Group(),root=new THREE.Group();
    hiker.add(fork);
    fork.rotation.x=1.23;
    const head=new THREE.Group(),back=new THREE.Group();
    head.name="snake-head";
    root.add(head,back);
    if(loaded) {
      head.matrixAutoUpdate=back.matrixAutoUpdate=false;
      head.matrix.makeTranslation(51,2,52);
      back.matrix.makeTranslation(51,2,53);
    } else head.position.set(0,.16,1.18);
    const actor=loaded ? {animal:{object:root,attachments:{head,back}}} : {group:root};
    for (let i=0;i<240;i++) {
      hiker.position.set(51,2,52+i*.02);
      hiker.rotation.y=i*.04;
      seatSnake(actor,fork,i/60);
      const aim=fork.localToWorld(new THREE.Vector3(0,.82,.016));
      assert.ok(head.getWorldPosition(new THREE.Vector3()).distanceTo(aim)<1e-6);
      releasePose(actor);
      assert.equal(root.position.length(),0);
    }
  }
});
