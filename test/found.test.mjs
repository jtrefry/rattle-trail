// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A find that stays on the ground says why, and does not say it again and again.
import assert from "node:assert/strict";
import test from "node:test";
import { createRefused } from "../src/client/found.ts";

test("a full pack is mentioned once for each visit to a find",()=>{
  const refused=createRefused(), here={x:10,z:0}, lying=[{x:10,z:1},{x:12,z:0},{x:40,z:0}];
  assert.equal(refused(false,here,lying),false);
  assert.equal(refused(true,{x:0,z:0},lying),false);
  assert.equal(refused(true,here,lying),true);
  // They stand there, and look about.
  for (let i=0;i<1000;i++) assert.equal(refused(true,{x:10+i%3,z:0},lying),false);
  // The next one says it, and so does this one when they come back to it.
  assert.equal(refused(true,{x:39,z:0},lying),true);
  assert.equal(refused(true,here,lying),true);
  // There was room for a moment, and now there is none again.
  assert.equal(refused(false,here,lying),false);
  assert.equal(refused(true,here,lying),true);
});
