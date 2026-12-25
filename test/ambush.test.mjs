// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The line that tells a snake about the practice hiker, for keys and for a finger.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";

let finger=false;
globalThis.matchMedia=()=>({get matches() { return finger; }});
const {hunted}=await import("../src/client/ambush.ts");
const {called}=await import("../src/client/names.ts");

const you={x:0,z:0};
const view=(x,z,bites=0,more=[])=>({trainer:{mode:"hold",bites},hikers:[{id:"practice-tracker",x,z,bites},...more]});

test("a snake hears of a hiker only while one is near",()=>{
  assert.match(hunted(you,view(0,-5),0),/^A hiker is near ↑ 5\u00a0m · /);
  assert.match(hunted(you,view(0,5),0),/^A hiker is near ↓ 5\u00a0m · /,"also of one behind the view");
  assert.equal(hunted(you,view(0,-20),0),"");
  assert.equal(hunted(you,{trainer:{mode:"hold",bites:0},hikers:[]},0),"","who is out of sight");
  assert.equal(hunted(you,{hikers:[{id:"friend",x:1,z:1,bites:0}]},0),"");
  assert.equal(hunted(you,view(0,-5,3),0),"Hiker driven off");
  assert.equal(hunted(you,view(0,-20,3),0),"");
});

test("a line names a key only where there are keys",()=>{
  assert.match(hunted(you,view(0,-5,1),0),/Ambush with Space · 1\/3 bites$/);
  finger=true;
  assert.match(hunted(you,view(0,-5,1),0),/Tap Bite to ambush · 1\/3 bites$/);
});

test("somebody without a name yet is called by who they are here",()=>{
  const nobody=readFileSync(new URL("../server/src/game/names.rt",import.meta.url),"utf8").match(/NOBODY: &str = "(.*)"/)[1];
  assert.equal(called(nobody),"the hiker beside you");
  assert.equal(called(nobody,"your friend"),"your friend");
  assert.equal(called("Juniper"),"Juniper");
});
