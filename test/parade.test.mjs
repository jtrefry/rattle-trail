// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { climb, join, overland, parade, stranger } from "../src/client/worlds/parade.ts";

const flat=()=>0, gaps=({steps})=>steps.slice(1).map((step,i)=>Math.hypot(...[0,1,2].map(k=>step[k]-steps[i][k])));

test("a line has even steps, also round a coil and up a tree",()=>{
  const way=join(overland(flat,[[0,0],[6,2],[9,2,"coil"],[14,5]]),climb(16,6,{wide:.4,from:0,to:5,turns:3}));
  for (const gap of gaps(way)) assert.ok(gap>.06 && gap<.1001,"a step of "+gap);
  assert.equal(way.rests.length,1);
  // Its head lies in the middle of the coil, a little above the ground.
  const [x,y,z]=way.steps[Math.round(way.rests[0]/.1)];
  assert.ok(Math.hypot(x-9,z-2)<.12 && y>.05 && y<.6,[x,y,z].join(" "));
});

test("only those that are put are drawn, and a coiled one can hold up its head",()=>{
  const group=new THREE.Group(), looks=[stranger(1),stranger(2),stranger(3)], all=parade({group,phone:false},looks,{middle:{x:0,z:0}});
  const camera=new THREE.PerspectiveCamera(50,1,.1,100);
  camera.position.set(4,3,12); camera.lookAt(4,0,0); camera.updateMatrixWorld();
  const way=overland(flat,[[0,0],[4,0,"coil"],[10,0]]), drawn=()=>group.children[0].children.reduce((sum,mesh)=>sum+mesh.geometry.instanceCount,0);
  all.put(0,{way,at:way.rests[0],neck:.6,tail:.3,rattles:1});
  all.put(2,{way,at:5});
  all.draw({camera,time:0});
  assert.equal(drawn(),2);
  const head=all.head(0,new THREE.Vector3());
  assert.ok(head.y>.6 && Math.hypot(head.x-4,head.z)<.8,"its head is over its coil: "+head.toArray());
  all.draw({camera,time:0});
  assert.equal(group.children[0].visible,false);
});

test("a stranger is always the same one, and always has a rattle",()=>{
  for (let i=0;i<200;i++) { assert.deepEqual(stranger(i,"thaw"),stranger(i,"thaw")); assert.ok(stranger(i).rattleCount>=3); }
});
