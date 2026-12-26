// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How finely each snake is drawn, picture by picture, on a phone that is slow.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { setWorkerFactory } from "procedural-animals";

globalThis.window ??= {};
globalThis.matchMedia=()=>({matches:true});
const { createTrailSnake, poseTrailSnake }=await import("../src/client/snake.ts");
const { skinOf }=await import("../src/client/snake-skin.ts");
setWorkerFactory(()=>null);

const renderer={getRenderTarget:()=>null,getPixelRatio:()=>1,getSize:size=>size.set(390,844)};
const camera=new THREE.PerspectiveCamera(68,390/844,.1,200);

test("on a slow phone, snakes that lie still keep the version that they have",async()=>{
  // Three of the same size, almost as near as each other. A phone draws only two of them finely, and here it comes to the farthest first.
  const snakes=await Promise.all([-1,0,1].map(async x=>{
    const animal=await createTrailSnake({stage:"adult",markSeed:7+x,rattleCount:9,stance:"coil"},{quality:"light",onTrail:true,ground:()=>0,water:()=>null,position:new THREE.Vector3(x,0,.3*x),heading:0});
    return {animal,actor:{animal,targetX:x,targetZ:.3*x},skin:skinOf(animal)};
  }));
  camera.position.set(0,1.6,2.8); camera.lookAt(0,0,0); camera.updateMatrixWorld();
  // In a slow page a snake moves in several small steps for each picture.
  const changes=snakes.map(()=>0), last=[];
  for (let picture=0;picture<120;picture++) {
    const dt=[.04,.04,.04,.07,.12][picture%5];
    for (const {animal,actor} of snakes) {
      poseTrailSnake(actor,{facingX:0,facingZ:1,jumping:false,jumpUntil:0,stance:"coil"},dt);
      animal.object.updateMatrixWorld(true);
    }
    snakes.forEach(({skin},i)=>{
      skin.onBeforeRender(renderer,null,camera);
      const now=skin.geometry.drawRange.start;
      if (picture>40 && (now!==last[i] || skin.material.uniforms.uFade.value)) changes[i]++;
      last[i]=now;
    });
  }
  assert.deepEqual(changes,[0,0,0]);
  assert.ok(new Set(last).size>1,"two are drawn finely, and one is not");
});
