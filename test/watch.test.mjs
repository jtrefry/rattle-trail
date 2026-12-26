// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The panel never shows a time that has stopped as if it went on, and the
// journal says why it has.
import assert from "node:assert/strict";
import test from "node:test";
import { advice, sayOut } from "../src/client/gauge.ts";

const gauge=more=>({air:200,most:300,home:60,out:71,waits:null,...more});

test("the watch is in the panel only while it runs",()=>{
  assert.equal(sayOut(gauge()),"1:11");
  assert.equal(sayOut(gauge({waits:"helped"})),"1:11");
  for (const waits of ["still","clear"]) assert.equal(sayOut(gauge({waits})),"",waits);
  assert.equal(sayOut(gauge({out:null})),"");
});

test("the journal says why it does not run, or does not count",()=>{
  for (const [waits,why] of [["still",/Waits until you get somewhere, and your air does not/],["clear",/Waits in clear air/],["helped",/Not for the board/]]) assert.match(sayOut(gauge({waits}),true),why);
  assert.equal(sayOut(gauge(),true),"1:11");
});

test("what to do about air is short enough for its box",()=>{
  for (const air of [200,100,70,20]) for (const to of [undefined,"a vent"]) assert.ok(advice(gauge({air,to})).length<=28,advice(gauge({air,to})));
});
