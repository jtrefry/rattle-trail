// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Somebody who goes along with a creature is drawn in a place beside it, and
// steps back to their own way afterward. The server alone knows where they are.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { makeCompany, makeStroll, roomBeside, stepIn, stepOff } from "../src/client/company.ts";
import { makeTread, makeWalk } from "../src/client/worlds/tread.ts";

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

test("a creature walks evenly, and is where it is as soon as somebody hears of it again",()=>{
  const {step}=makeStroll(), object=new THREE.Group(), pace=1.3, to={x:0,z:0,up:0};
  let was=0;
  const walk=(seconds,every)=>{ for (let t=0,next=0,x=to.x;t<seconds;t+=DT) {
    if (t>=next) { next+=every; Object.assign(to,{x:x+pace*t}); }
    step(object,{...to},flat,DT);
    if (t>3) assert.ok(Math.abs(object.position.x-was-pace*DT)<.6*pace*DT,`${(object.position.x-was)/DT} m/s`);
    was=object.position.x;
  } };
  walk(12,.25);
  assert.ok(Math.abs(object.position.x-to.x)<1,`${to.x-object.position.x} m behind`);
  // The trail was silent for twenty seconds.
  to.x+=20*pace;
  step(object,{...to},flat,DT);
  assert.equal(object.position.x,to.x);
});

test("a creature that stops goes on looking where it went",()=>{
  for (const [every,slows] of [[.12,.01],[.25,.01],[.25,1],[.5,.01],[.5,3]]) {
    const {step}=makeStroll(), object=new THREE.Group(), to={x:0,z:0,up:0};
    for (let t=0,next=0,x=0;t<16;t+=DT) {
      x+=1.3*Math.max(0,Math.min(1,1-(t-8)/slows))*DT;
      if (t>=next) { next+=every; to.x=x; }
      step(object,{...to},flat,DT);
      if (t>4) assert.ok(Math.abs(object.rotation.y-Math.PI/2)<.01,`looks to ${object.rotation.y} at ${t} s`);
    }
    assert.ok(Math.abs(object.position.x-to.x)<.01);
  }
});

test("whoever loads the page behind a creature has a place there before it takes a step",()=>{
  const object=new THREE.Group(), feet=[[.6,1,0],[-.6,1,.5],[.6,-1,.5],[-.6,-1,0]], way=[[-60,0],[60,0],[60,40],[-60,40],[-60,0]];
  object.position.set(20,0,0);
  object.rotation.y=Math.PI/2;
  makeTread(object,{stride:2,stands:.6,lift:.3,feet}).follow(makeWalk(way,0),0);
  const {seat}=makeCompany([{which:0,follows:3,hangs:null,places:[[.5,-3.9],[-.5,-5.1]]}],[{object}],new THREE.Group());
  const {at,heading}=seat(0,0,1);
  assert.ok(Math.hypot(at.x-16.1,at.z+.5)<.01 && Math.abs(heading-Math.PI/2)<1e-6,`at ${at.x}, ${at.z}, and looks to ${heading}`);
});

test("whoever joins a Hauler from before it walks round it, and not through it",()=>{
  // It goes ahead along z, and its company comes after it, half a meter to its left. The server has kept them all out of its way so far.
  for (const [x,z] of [[0,5],[.9,4],[-.4,4.5],[-2.5,1],[2.2,-1],[.5,-6]]) {
    const actor=hiker(x,z), last=new THREE.Vector3(x,0,z), at=new THREE.Vector3(.5,0,-3.9), round={x:0,z:0,heading:0};
    frame(actor,{x,z});
    for (let t=0;t<3;t+=DT) {
      frame(actor,{x,z},{at,heading:0,pace:1.1,lean:null,round});
      const {position}=actor.group;
      assert.ok(position.distanceTo(last)<.25,`${position.distanceTo(last)} m in one frame, from ${x}, ${z}`);
      assert.ok(position.z<-2.4 || position.z>3.4 || Math.abs(position.x)>=Math.min(1.35,roomBeside(position.z))-1e-6,`in the wool at ${position.x.toFixed(2)}, ${position.z.toFixed(2)}, from ${x}, ${z}`);
      last.copy(position);
    }
    assert.ok(last.distanceTo(at)<.01,"in their place");
  }
});
