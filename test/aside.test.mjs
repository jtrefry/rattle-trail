// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import test from "node:test";
import { swingPast } from "../src/client/aside.ts";

const me={x:10,z:-4}, FAR=4.25;
/** Somebody this many meters from the player, `aside` radians beside the camera. */
const at=(away,aside,orbit=0)=>({x:me.x+away*Math.sin(orbit+aside),z:me.z+away*Math.cos(orbit+aside)});
/** How near somebody comes to the camera, or to the line from there to the player. */
function gap(one,swing,orbit=0) {
  const x=one.x-me.x, z=one.z-me.z, along=Math.max(0,Math.min(FAR,x*Math.sin(orbit+swing)+z*Math.cos(orbit+swing)));
  return Math.hypot(x-along*Math.sin(orbit+swing),z-along*Math.cos(orbit+swing));
}

test("the camera is never inside whoever stands behind a player",()=>{
  for (const orbit of [0,1.2,3.1,-2.8]) for (let away=1.2;away<=FAR;away+=.05) for (const aside of [-.3,-.05,0,.02,.2]) {
    const one=at(away,aside,orbit), swing=swingPast(me,orbit,FAR,[one]);
    assert.ok(gap(one,swing,orbit)>.68,`${away} m: ${gap(one,swing,orbit)}`);
    assert.ok(Math.abs(swing)<.65);
  }
});

test("nothing moves for somebody in front, beside, or far behind",()=>{
  for (const one of [at(2,Math.PI),at(2,1.5),at(5.2,0),at(.4,0)]) assert.equal(swingPast(me,0,FAR,[one]),0);
});

test("it shows past two, and gives up on a crowd",()=>{
  const two=[at(3,-.1),at(3.4,.2)], swing=swingPast(me,0,FAR,two);
  assert.ok(swing!==0 && two.every(one=>gap(one,swing)>.68));
  assert.equal(swingPast(me,0,FAR,Array.from({length:40},(_,i)=>at(3,i*Math.PI/20))),0);
});

test("the picture does not jump while somebody walks up from behind",()=>{
  let last=swingPast(me,0,FAR,[at(5.2,.01)]);
  for (let away=5.2;away>.4;away-=.02) {
    const now=swingPast(me,0,FAR,[at(away,.01)]);
    assert.ok(Math.abs(now-last)<.08,`${away} m: ${last} to ${now}`);
    last=now;
  }
});
