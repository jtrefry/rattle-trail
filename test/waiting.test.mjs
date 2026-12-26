// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import test from "node:test";
import {waitingWords} from "../src/client/waiting.ts";

const run=(more={})=>({role:"hiker",where:"on Vesper",finds:0,...more});

test("the camp says who waits, where, with what, and for how long",()=>{
  assert.equal(waitingWords(run({finds:9}),8.2*60000),"Your hiker waits on Vesper with 9 finds, just as you left them. The trail keeps them there for 8 more minutes.");
  assert.match(waitingWords(run({finds:1}),50000),/ with 1 find, .* for less than a minute\.$/);
  assert.match(waitingWords(run(),599000),/for 10 more minutes\.$/);
  assert.match(waitingWords(run({role:"snake",where:"in the valley"}),120000),/^Your snake waits in the valley, .* 2 more minutes\.$/);
});

test("whoever was stopped by the server has all the time there is",()=>{
  assert.match(waitingWords(run(),null),/There is no hurry\.$/);
});
