// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the legs of a hiker can do at this moment is what the page offers.
import assert from "node:assert/strict";
import test from "node:test";
import { footKeys, legs } from "../src/client/legs.ts";

const hiker=more=>({role:"hiker",stance:"stand",climbed:null,...more});

test("on the ground a hiker can crouch and jump",()=>{
  assert.deepEqual(legs(hiker()),{crouch:"Crouch",jump:true});
  assert.deepEqual(legs(hiker({water:"wade",up:.4})),{crouch:"Crouch",jump:true});
  assert.deepEqual(legs(hiker({stance:"crouch"})),{crouch:"Stand",jump:true});
  assert.deepEqual(legs({role:"snake"}),{crouch:"",jump:false});
});

test("in the air, in deep water, and with both hands full there is nothing to press",()=>{
  for (const more of [{aloft:true,up:40},{water:"swim"},{flight:{wing:"leaf"}},{climbed:.4},{climbed:1},{line:{}},{carrying:"a snake"},{cellar:{}},{hollow:{x:0,z:0}},{finished:true}])
    assert.deepEqual(legs(hiker(more)),{crouch:"",jump:false},JSON.stringify(more));
});

test("whoever was down when they were lifted can get up again",()=>{
  assert.deepEqual(legs(hiker({aloft:true,stance:"crouch"})),{crouch:"Stand",jump:false});
});

test("the line of keys names a key only while it does something",()=>{
  const line=(more,climb=false)=>footKeys("WASD walk.","Drag to look.",hiker(more),climb);
  assert.equal(line({}),"WASD walk. Shift sprint. C crouch. Space jump. Drag to look.");
  assert.equal(line({stance:"crouch"},true),"WASD walk. Shift sprint. C stand. Space jump. E climb. Drag to look.");
  assert.equal(line({aloft:true,up:40}),"WASD walk. Shift sprint. Drag to look.");
});
