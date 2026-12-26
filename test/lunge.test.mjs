// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A bite as everybody else sees it, with real snakes, frame by frame.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { setWorkerFactory } from "procedural-animals";

globalThis.window ??= {};
const { createTrailSnake, poseTrailSnake }=await import("../src/client/snake.ts");
const { leapHeight }=await import("../src/client/lunge.ts");
setWorkerFactory(()=>null);

/** How fast it comes at a leg, and how long everybody sees it hold on, in milliseconds. */
const ARRIVES=160, HOLDS=440;

test("a bite comes out of a coil that stays on the ground, and gets to the leg from every side",async()=>{
  for (const size of [.7,1,1.5]) {
    const animal=await createTrailSnake({stage:"adult",markSeed:7,rattleCount:9,size,stance:"coil"},{quality:"light",onTrail:true,ground:()=>0,water:()=>null,position:new THREE.Vector3(),heading:0});
    const actor={animal,targetX:0,targetZ:0}, {px,py,pz,r}=animal.motion, last=px.length-1;
    for (const [bite,[way,away]] of [[0,.5],[1.6,1],[-2.6,1.6],[3,2.2]].entries()) {
      const what=`size ${size}, ${away} m away`, prey=new THREE.Vector3(away*Math.sin(way),.5,away*Math.cos(way)), facing={stance:"coil",facingX:Math.sin(way),facingZ:Math.cos(way),jumping:false,jumpUntil:0};
      for (let i=0;i<240;i++) poseTrailSnake(actor,facing,1/60);
      for (let i=0;i<60;i++) {
        const age=i*1000/60, share=leapHeight(age,false) ?? 0, jumping=age<820;
        poseTrailSnake(actor,{...facing,prey,jumping,jumpUntil:jumping ? 1e15+bite : 0},1/60);
        // Its rattle stands up behind the last part of the coil, and its neck comes out of the first.
        for (let k=Math.ceil(last*.45);k<last*.8;k++) assert.ok(py[k]-r[k]<.12*size,`${what}: its coil is ${(py[k]-r[k]).toFixed(2)} m up in the air`);
        if (age<ARRIVES || age>HOLDS) continue;
        const gap=Math.hypot(px[0]+actor.short.x*share-prey.x,pz[0]+actor.short.z*share-prey.z);
        assert.ok(gap<.3,`${what}: after ${Math.round(age)} ms its mouth is ${gap.toFixed(2)} m from the leg`);
        assert.ok(py[0]>.2 && py[0]<.75,`${what}: its mouth is ${py[0].toFixed(2)} m up`);
      }
    }
  }
});
