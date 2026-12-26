// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import test from "node:test";
import { patience } from "../src/client/patience.ts";

const sleep=ms=>new Promise(done=>setTimeout(done,ms));

test("a question is given up after its time",async()=>{
  const signal=patience(500);
  await sleep(300);
  assert.equal(signal.aborted,false);
  await sleep(500);
  assert.equal(signal.aborted,true);
  assert.equal(signal.reason.name,"TimeoutError");
});

test("the time in which the page stands still does not count",async()=>{
  const signal=patience(1000), until=Date.now()+1500;
  while (Date.now()<until);
  await sleep(50);
  assert.equal(signal.aborted,false);
});
