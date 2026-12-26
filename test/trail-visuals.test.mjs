// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import {stagModel} from "../src/client/marvels.ts";

test("the stag takes four distinct steps with planted hooves and attached shoulders",()=>{
  const stag=stagModel(), body=stag.group.children[0];
  const step=1.72/80;
  const lifted=new Set(), last=new Map();
  for(let i=0;i<240;i++) {
    stag.group.position.z+=step;
    stag.walk(step,step/3.1,()=>0);
    if(i<160) continue;
    let grounded=0;
    for(const {leg,pos,rest} of stag.legs) {
      assert.ok(Math.abs(pos.getY(0)-rest[1]-body.position.y)<1e-5);
      assert.equal(pos.getZ(0),rest[2]);
      let toe=0;
      for(let j=1;j<pos.count;j++) if(pos.getY(j)<pos.getY(toe)) toe=j;
      const height=pos.getY(toe);
      assert.ok(height>-.005);
      if(height>.155) lifted.add(leg);
      if(height<.001) {
        grounded++;
        const z=stag.group.position.z+pos.getZ(toe);
        if(last.has(leg)) assert.ok(Math.abs(z-last.get(leg))<.003);
        last.set(leg,z);
      } else last.delete(leg);
    }
    assert.ok(grounded>=2);
  }
  assert.equal(lifted.size,4);
  stag.walk(0,1,()=>0,true);
  for(const {pos,rest} of stag.legs) assert.deepEqual(pos.array,rest);
});

test("every foliage sheet centers the tree and crops the photographed stem",async()=>{
  globalThis.window={matchMedia:()=>({matches:false})};
  const {foliageLayers}=await import("../src/client/forest.ts");
  delete globalThis.window;
  for(const [column,center] of [.178,.503,.84].entries()) {
    const {position,uv}=foliageLayers(column,1,1,0,true).attributes;
    let stems=0;
    for(let i=0;i<position.count;i++) {
      if(Math.hypot(position.getX(i),position.getZ(i))>.001) continue;
      stems++;
      assert.ok(Math.abs(uv.getX(i)-center)<.001);
      assert.ok(uv.getY(i)>[.24,.43,.39][column]);
    }
    assert.ok(stems>0);
  }
});
