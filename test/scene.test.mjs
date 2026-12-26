// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import test from "node:test";
import { evenly } from "../src/client/worlds/scene.ts";

const told=age=>[{id:"knitter",x:0,z:0,age,lasts:20,mine:true,by:""}];

test("a scene never goes back, however late the next view is",()=>{
  const even=evenly();
  let was=0;
  // Views come five times a second, then none comes for four seconds, then they come again.
  for (let frame=0;frame<600;frame++) {
    const now=frame/60, heard=now>3 && now<7 ? 3 : Math.floor(now*5)/5, [{age}]=even(told(heard),1/60);
    assert.ok(age>=was && age-was<.05,`${was} to ${age} at ${now}`);
    assert.ok(Math.abs(age-now)<.25,`${age} at ${now}`);
    was=age;
  }
});

test("a scene that begins again begins at its beginning",()=>{
  const even=evenly();
  for (let frame=0;frame<300;frame++) even(told(frame/60),1/60);
  assert.equal(even(told(.2),1/60)[0].age,.2);
});

test("a page that slept comes back to where the scene is",()=>{
  const even=evenly();
  even(told(1),1/60);
  assert.equal(even(told(12),1/60)[0].age,12);
});
