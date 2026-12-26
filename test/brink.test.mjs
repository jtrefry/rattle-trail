// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import test from "node:test";
import { turnAtEnd } from "../src/client/brink.ts";

const ground=[-600,600,-200,200], EDGE=7;
/** Walk on for this long with the view as it comes. Answers where that leads. */
function walk(at,yaw,seconds,world={ground}) {
  const dt=1/60, start=yaw;
  let most=0;
  for (let i=0;i<seconds*60;i++) {
    const turn=turnAtEnd(world,at,yaw,dt);
    most=Math.max(most,Math.abs(turn)/dt);
    yaw+=turn;
    at={x:at.x-Math.sin(yaw)*3.4*dt,z:at.z-Math.cos(yaw)*3.4*dt};
  }
  return {at,turned:yaw-start,most};
}

test("the view of somebody who walks straight against an end turns round before they are over it",()=>{
  for (let k=0;k<16;k++) for (const from of [{x:585,z:40},{x:-585,z:-40},{x:30,z:185},{x:-30,z:-185},{x:588,z:188},{x:-588,z:188},{x:588,z:-188}]) {
    const {at,most}=walk({...from},k*Math.PI/8,20);
    assert.ok(Math.abs(at.x)<600 && Math.abs(at.z)<200,`from ${from.x}, ${from.z}, way ${k}: ${at.x}, ${at.z}`);
    assert.ok(most<4,"never a jerk");
  }
});

test("away from the ends nothing turns anybody",()=>{
  assert.equal(walk({x:0,z:0},1,20).turned,0);
  assert.equal(turnAtEnd({ground},{x:600-EDGE,z:0},Math.PI/2,.1),0,"and nobody who walks inward");
});

test("a world that comes round to itself has no end that way",()=>{
  assert.equal(turnAtEnd({ground,loops:1200},{x:599,z:0},-Math.PI/2,.1),0);
  assert.notEqual(turnAtEnd({ground},{x:599,z:0},-Math.PI/2,.1),0);
});
