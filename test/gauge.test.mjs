// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import test from "node:test";
import { runOn } from "../src/client/gauge.ts";

const gauge=(more={})=>({air:100,most:240,home:30,tank:0,ails:[],harsh:"",clear:false,...more});

test("the air goes on down between two words from the server, and never too fast",()=>{
  assert.equal(runOn(gauge(),3).air,97);
  assert.equal(runOn(gauge({harsh:"hot"}),3).air,94);
  assert.equal(runOn(gauge({harsh:"hot",relief:"own"}),3).air,97);
  assert.equal(runOn(gauge(),60).air,94);
  assert.equal(runOn(gauge({air:2}),5).air,0);
});

test("nobody uses a tank in good air or at camp",()=>{
  for (const more of [{clear:true},{waits:"clear"},{home:0}]) assert.equal(runOn(gauge(more),5).air,100);
});
