// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import test from "node:test";
import {tap,taps,waits} from "../src/client/beat.ts";

test("a tap says how long it is since the one before, and a late one begins again",()=>{
  assert.equal(tap(10_000),0);
  assert.equal(tap(10_400),.4);
  assert.equal(tap(11_400),1);
  assert.equal(tap(15_000),0);
  assert.equal(taps(),4);
});

test("the server's number is the waits between the beats, the first one lowest",()=>{
  // Three beats: long, short. Then the same after two tries that went wrong.
  assert.deepEqual(waits(0b101),[1,.4]);
  assert.deepEqual(waits(0b101+2048),[1,.4]);
  assert.deepEqual(waits(0b11001001),[1,.4,.4,1,.4,.4,1]);
});
