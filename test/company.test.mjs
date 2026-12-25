// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Somebody who goes along with a creature is drawn in a place beside it, and
// steps back to their own way afterward. The server alone knows where they are.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { stepIn, stepOff } from "../src/client/company.ts";

const flat=()=>0, DT=1/60;
const hiker=(x,z)=>{ const group=new THREE.Group(); group.position.set(x,0,z); return {group}; };
/** One frame, as `syncActors` draws it: back to their own way, to where the server says, and then to their place. */
function frame(actor,at,seat=null) { stepOff(actor); actor.group.position.set(at.x,0,at.z); actor.up=0; return stepIn(actor,seat,flat,DT); }
const seat=(x,z,lean=null,y=0)=>({at:new THREE.Vector3(x,y,z),heading:0,pace:1,lean});
const off=(actor,{x,z})=>Math.hypot(actor.group.position.x-x,actor.group.position.z-z);

for (const [how,lean,y] of [["walks beside",null,0],["hangs behind",.6,7]]) {
  test(`whoever ${how} a creature and wakes up in the valley is drawn in the valley`,()=>{
    const actor=hiker(12050,-20), home={x:-114,z:49};
    for (let i=0;i<400;i++) frame(actor,{x:12050,z:-20},seat(12052,-18,lean,y));
    assert.ok(off(actor,{x:12052,z:-18})<.1,"never got to their place");
    frame(actor,home);
    assert.equal(off(actor,home),0);
    assert.equal(actor.group.position.y,0);
    assert.equal(actor.going,null,"still on the way");
  });
}

test("whoever goes from one creature to another in a different world is there at once too",()=>{
  const actor=hiker(12050,-20);
  for (let i=0;i<200;i++) frame(actor,{x:12050,z:-20},seat(12052,-18));
  for (let i=0;i<130;i++) frame(actor,{x:15070,z:-26},seat(15072,-24));
  assert.ok(off(actor,{x:15072,z:-24})<.1);
});

test("a step in or out is a walk, never a jump, and never takes longer than two seconds",()=>{
  for (const away of [1,3,12,38]) {
    const actor=hiker(0,0), at={x:0,z:0}, there=seat(away,0);
    for (const to of [there,null]) {
      let was=actor.group.position.x;
      for (let i=0;i<Math.ceil(2/DT)+2;i++) {
        frame(actor,at,to);
        assert.ok(Math.abs(actor.group.position.x-was)<Math.max(.07,away/2*DT*1.05),`jumps ${Math.abs(actor.group.position.x-was)} meters`);
        was=actor.group.position.x;
      }
      assert.ok(Math.abs(was-(to ? away : 0))<1e-6,`${was} after two seconds, from ${away} meters`);
    }
  }
});
