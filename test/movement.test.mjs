// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import test from "node:test";
import { stridePose } from "../src/client/run.js";
import { cabinCamera, insideCabin } from "../src/client/cabin-view.js";
import { stride, staminaView } from "../src/stride.js";
import { advanceSnakeRig, dragPitch, approach, turnToward, followCrawl } from "../src/client/motion.js";

test("stopping at half charge lets the hiker resume during recovery", () => {
  let state = stride(null,0,false);
  for (let t=100; t<=6000; t+=100) state = stride(state,t,true);
  assert.equal(state.ms,6000);
  assert.equal(staminaView(state,8000).ms,9000);
  assert.equal(staminaView(state,10000).ms,12000);
  const walking = stride(state,6100,false);
  assert.equal(walking.ms,6150);
  const resumed = stride(walking,6200,true);
  assert.ok(resumed.running);
  assert.equal(resumed.ms,6050);
});

test("empty stamina forces eight seconds at walking speed even with Shift held", () => {
  let state = stride(null,0,false);
  const walk = stride(state,100,false).scale;
  for (let t=100; t<=12000; t+=100) {
    state = stride(state,t,true);
    assert.ok(state.scale > walk);
  }
  assert.deepEqual(staminaView(state,12000),{ms:0,locked:true,running:true});
  assert.equal(staminaView(state,19999).locked,true);
  assert.equal(staminaView(state,20000).locked,false);
  for (let t=12100; t<=20000; t+=100) {
    state = stride(state,t,true);
    assert.equal(state.scale,walk);
    assert.equal(state.locked,t<20000);
  }
  assert.equal(state.ms,12000);
  assert.ok(stride(state,20100,true).running);
});

test("frequent input cannot buy distance or extend stamina", () => {
  function simulate(interval) {
    let state = stride(null,0,false), steps = 0;
    for (let t=interval;t<=12500;t+=interval) {
      state = stride(state,t,true);
      steps += state.scale;
    }
    return steps;
  }
  assert.ok(Math.abs(simulate(25)-simulate(125))<1e-9);
  const initial = stride(null,100,true);
  assert.equal(stride(initial,100,true).scale,0);
  assert.equal(stride(initial,100000,true).scale,initial.scale);
});

test("turns cross the angle wrap by the short arc and settle equally at 30 and 120 Hz", () => {
  const from = Math.PI-.05, to = -Math.PI+.05;
  const next = turnToward(from,to,1/60);
  assert.ok(next > from && next < Math.PI);
  function simulate(fps) {
    let angle = 0;
    for (let i=0;i<fps/10;i++) angle = approach(angle,1,1/fps,.045);
    return angle;
  }
  assert.ok(Math.abs(simulate(30)-simulate(120)) < 1e-10);
  assert.ok(simulate(60) > .85 && simulate(60) < 1);
});

test("snake crawl stays in motion between packets while a strike reaches its target immediately", () => {
  const actor={targetX:0,targetZ:40};
  followCrawl(actor,1/60,false);
  for (let i=0;i<40;i++) {
    if (i%8===0) actor.targetX+=.42;
    const before=actor.crawlX;
    followCrawl(actor,1/60,false);
    assert.ok(actor.crawlX>before && actor.crawlX-before<.1);
    assert.equal(actor.crawlZ,40);
  }
  actor.targetZ=41;
  followCrawl(actor,1/60,true);
  assert.equal(actor.crawlZ,41);
  assert.equal(actor.crawlX,actor.targetX);
});

test("running lifts the heel behind the hip and drives the opposing arm forward", () => {
  const landing=stridePose(0);
  const recovery=stridePose(.5);
  assert.ok(landing[0]>25 && landing[3]<-30);
  assert.ok(recovery[1]<-90 && recovery[3]>20);
  assert.deepEqual(stridePose(1),landing);
  for (let i=0;i<100;i++) {
    const [thigh,shin]=stridePose(i/100);
    assert.ok(thigh>shin && thigh-shin<135);
  }
});

test("the cabin camera stays above the room and within all four walls", () => {
  const home={x:19,y:.21,z:16.5};
  assert.ok(insideCabin(home,19,18.7));
  assert.ok(!insideCabin(home,19,19.6));
  for(const high of [true,false]) for(const x of [-1.4,0,1.4]) for(const z of [-1.1,0,1.1]) {
    for(let i=0;i<24;i++) {
      const focus={x:home.x+x,y:1.4,z:home.z+z}, eye={};
      cabinCamera(home,focus,eye,i*Math.PI/12,high,1);
      assert.ok(Math.abs(eye.x-home.x)<1.95 && Math.abs(eye.z-home.z)<1.55);
      assert.ok(eye.y>home.y+2.2);
    }
  }
});

test("dragging up raises the gaze in both orbit and mine eye views",()=>{
  for(const dy of [-50,0,50]) {
    assert.equal(dragPitch("eyes",dy),-dragPitch("follow",dy));
    assert.equal(dragPitch("trail",dy),dragPitch("follow",dy));
  }
  assert.ok(dragPitch("eyes",-50)>0);
});

test("strike cancels momentum and plays through recovery within the 850 ms movement lock",()=>{
  for (const fps of [20,30,60,120]) {
    const motion={speed:4,velocity:{set(x,y,z){assert.deepEqual([x,y,z],[0,0,0]);}},
      layer:{holdsStill:()=>true,postures:[{w:1,target:0}]}};
    let elapsed=0;
    const rig={motion,update(dt){assert.ok(dt<=.05);elapsed+=dt;}};
    for (let i=0;i<Math.ceil(.85*fps);i++) advanceSnakeRig(rig,1/fps,true,false);
    assert.equal(motion.speed,0);
    assert.ok(elapsed>=1.9 && elapsed<=2);
    for (let i=0;i<Math.ceil(.2*fps);i++) advanceSnakeRig(rig,1/fps,false,false);
    assert.equal(motion.layer.postures[0].w,0);
  }
});
