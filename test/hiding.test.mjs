// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { setWorkerFactory } from "procedural-animals";
import { HOLLOW_LOGS } from "../src/layout.ts";
import { clearing } from "../src/client/part.ts";
import { bedOf, letShow, lieThrough, logFloor, logOf, makeTicks, TICKS } from "../src/client/hiding.ts";
import { crawlFrom } from "../src/client/motion.ts";

globalThis.window ??= {};
const { createTrailSnake, poseTrailSnake }=await import("../src/client/snake.ts");
// There are no workers here. It builds them itself.
setWorkerFactory(()=>null);

const hiker={x:0,z:0,role:"hiker"};
const snake=(x,z,more={})=>({id:"s"+x+","+z,x,z,hidden:true,rattled:false,...more});

test("a hidden snake ticks now and then for whoever is near, and words say on which side",()=>{
  const ticks=makeTicks(()=>.5), heard=[];
  for (let now=0; now<30; now+=.05) {
    const tick=ticks.hear(hiker,[snake(-4,0)],0,now);
    if (tick) heard.push({now,...tick});
  }
  assert.ok(heard.length>=4 && heard.length<=6,`${heard.length} ticks in half a minute`);
  assert.ok(heard[0].now<1,"the first one comes at once");
  // The page looks along -z when it is not turned, so -x is on the left.
  assert.deepEqual(new Set(heard.map(({words})=>words)),new Set(["A faint tick on your left"]));
  assert.ok(heard.every(({side,near})=>side<-.9 && near>0 && near<1));
});

test("each side has its words, however the hiker is turned",()=>{
  const words=(x,z,yaw)=>{ const ticks=makeTicks(()=>0); ticks.hear(hiker,[snake(x,z)],yaw,0); return ticks.hear(hiker,[snake(x,z)],yaw,1).words; };
  assert.equal(words(0,-4,0),"A faint tick ahead of you");
  assert.equal(words(0,4,0),"A faint tick behind you");
  assert.equal(words(4,0,0),"A faint tick on your right");
  assert.equal(words(4,0,Math.PI),"A faint tick on your left");
});

test("nobody hears a tick from far away, from a snake in the open, over a rattle, or as a snake",()=>{
  const silent=(you,snakes)=>{ const ticks=makeTicks(()=>0); for (let now=0; now<20; now+=.1) assert.equal(ticks.hear(you,snakes,0,now),null); };
  silent(hiker,[snake(TICKS+1,0)]);
  silent(hiker,[snake(2,0,{hidden:false})]);
  silent(hiker,[snake(2,0,{rattled:true})]);
  silent({...hiker,role:"snake"},[snake(2,0)]);
});

test("the leaves part before a rattle and a crown, and nowhere else",()=>{
  const camera=new THREE.PerspectiveCamera(60,1,.1,100);
  camera.position.set(0,1.6,0);
  camera.updateMatrixWorld();
  // It lies five meters ahead, with its head on the left and its rattle on the right.
  const lying=z=>({motion:{TL:3,px:[-.5,0,.5],py:[.3,.1,.4],pz:[z,z,z]}});
  letShow([lying(-5)],camera);
  const holes=clearing.peeks.value.map(hole=>hole.toArray());
  assert.ok(holes[0][0]>0 && holes[1][0]<0,"the rattle, and then the crown");
  assert.ok(holes[0][2]>4.5 && holes[0][2]<5,"only what is before the snake goes");
  assert.ok(holes[0][3]>.02 && holes[0][3]<.1,"it is a small hole");
  assert.deepEqual(holes.slice(2),[[0,0,0,0],[0,0,0,0]]);
  letShow([lying(5),lying(-40)],camera);
  assert.ok(clearing.peeks.value.every(({z})=>z===0),"behind the camera, or far away, nothing parts");
});

test("a snake in a hollow log looks out of the end that it bites from, and its rattle lies in the other",async()=>{
  const [log]=HOLLOW_LOGS, inside={x:log.x+1.1,z:log.z,hidden:true,stance:"crawl"};
  assert.equal(logOf(inside),log);
  assert.equal(logOf({...inside,hidden:false}),null);
  assert.equal(logOf({...inside,z:log.z+2}),null);
  // The ground is curved, and the log is straight.
  const height=(x,z)=>.12*Math.cos((x-log.x)*1.4)+.05*x+.01*z, {high,steep}=bedOf(log,height);
  for (const [stage,size] of [["adult"],["adult",.8],["adult",1.25],["juvenile"]]) for (const way of [1,-1]) {
    const what=`${stage} ${size}`;
    // Nobody has seen it before: it lies in there already.
    const animal=await createTrailSnake({stage,size,markSeed:7,rattleCount:9,stance:"crawl"},{quality:"light",onTrail:true,ground:(x,z)=>logFloor(x,z,height) ?? height(x,z),water:()=>null,position:new THREE.Vector3(log.x+1.1*way,0,log.z),heading:Math.PI});
    const actor={animal}, {motion}=animal, {px,py,pz}=motion, last=px.length-1;
    for (let i=0;i<40;i++) {
      const head=lieThrough(actor,log,log.x+1.1*way);
      [actor.targetX,actor.targetZ]=[head.x,head.z];
      crawlFrom(actor,head.x,head.z);
      poseTrailSnake(actor,{facingX:head.facingX,facingZ:head.facingZ,jumping:false,jumpUntil:0,stance:"crawl",hidden:true},.05);
      crawlFrom(actor,log.x+1.1*way,log.z);
    }
    // A log is 2.6 meters long. The head begins at the first of these points, and the rattle at the last.
    assert.ok((px[0]-log.x)*way>1.1,`${what}: its crown is in the mouth of the log, or outside`);
    assert.ok((px[last]-log.x)*way< -1.1,`${what}: and its rattle in the other`);
    assert.ok(pz.every(z=>Math.abs(z-log.z)<.1),`${what}: all of it is in the hole`);
    const over=px.map((x,i)=>py[i]-high-steep*(x-log.x));
    assert.ok(px.every((x,i)=>Math.abs(x-log.x)>1.3 || over[i]>-.215 && over[i]<.1),`${what}: it lies on the wood`);
    const crown=new THREE.Vector3(0,0,motion.headLen).applyQuaternion(motion.headPose.quaternion).add(motion.headPose.position);
    assert.ok((crown.x-px[0])*way>.05 && crown.y>height(crown.x,crown.z),`${what}: its crown looks out, over the ground`);
  }
});
