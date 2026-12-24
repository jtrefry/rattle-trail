// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { heading, pairs } from "../src/client/pad.ts";

test("a press on the round control points anywhere, at one speed, and its center is still",()=>{
  assert.equal(heading(3,-4),null);
  for (let degrees=0; degrees<360; degrees+=15) {
    const angle=degrees*Math.PI/180;
    for (const reach of [20,60,200]) {
      const way=heading(reach*Math.cos(angle),reach*Math.sin(angle));
      assert.ok(Math.hypot(way.x-Math.cos(angle),way.y-Math.sin(angle))<1e-9);
    }
  }
});

test("only two quick taps in one place are a double tap",()=>{
  const lifted={x:50,y:50,at:1000};
  assert.ok(pairs(lifted,{x:58,y:44,at:1200}));
  assert.ok(!pairs(null,{x:50,y:50,at:1200}));
  assert.ok(!pairs(lifted,{x:50,y:50,at:1400}),"too late");
  assert.ok(!pairs(lifted,{x:120,y:50,at:1100}),"a new direction");
});
