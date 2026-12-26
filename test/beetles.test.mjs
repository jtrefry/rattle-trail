// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// When a column of mirror beetles stands still, a flash runs down the line, for
// everybody at the same time. `the_page_flashes_while_they_stand` in
// `server/src/game/worlds/vesper/beetles.rt` has the same eight times.
import test from "node:test";
import assert from "node:assert/strict";
import { rise } from "../src/client/worlds/painter.ts";
import { stood } from "../src/client/worlds/vesper/beetles.ts";

test("the page and the server agree about when a column stands",()=>{
  for (const [column,phase,seconds] of [[0,0.5512,-3.78],[0,0.6032,2.22],[0,0.6549,-1.23],[0,0.6622,0.72],[1,0.1031,-0.93],[1,0.1579,0.27],[1,0.2215,-3.33],[1,0.3466,-4.68]]) {
    const is=stood(column,phase);
    assert.ok(Math.abs(is-seconds)<.02,`${column} at ${phase}: ${is}, and not ${seconds}`);
  }
});

test("a rise goes both ways",()=>{
  assert.deepEqual([rise(2,4,1),rise(2,4,3),rise(2,4,5)],[0,.5,1]);
  // How far off something can still be seen, for example.
  assert.deepEqual([rise(150,90,20),rise(150,90,120),rise(150,90,200)],[1,.5,0]);
});
