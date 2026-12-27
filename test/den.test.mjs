// SPDX-License-Identifier: MIT

// What the list of one's snakes says to whoever wants to become one.
import assert from "node:assert/strict";
import test from "node:test";

globalThis.window ??= {};
const { denSays }=await import("../src/client/den.ts");
const says=(owned,now)=>denSays(owned,now).join(" ");

test("whoever has no snake is told how to be one, wherever they ask",()=>{
  assert.match(says(0,null),/Find a newborn/);
  assert.match(says(0,{there:null}),/Find a newborn/);
  assert.match(denSays(0,{there:null},true).join(" "),/the wild snake again/);
  assert.match(says(0,{there:{haven:true}}),/borrow a wild one.*newborn in the valley/);
  assert.doesNotMatch(says(0,{there:{haven:true}}),/at camp/);
  assert.match(says(0,{there:{haven:false}}),/borrow a wild one.*at camp, or by a ring/);
});

test("an owner on another world is told where to change",()=>{
  assert.match(says(2,{there:null}),/own 2 snakes.*where you stand/);
  assert.match(says(1,{there:{haven:true}}),/own 1 snake\..*where you stand/);
  assert.match(says(1,{there:{haven:false}}),/at camp, or by a ring/);
});
