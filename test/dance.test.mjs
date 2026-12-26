// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The page draws the shadows of the kites, and the server says whom they
// touched. `the_page_draws_them_where_they_are` in
// `server/src/game/worlds/vesper/kites.rt` has the same six places.
import test from "node:test";
import assert from "node:assert/strict";
import { shadowAt } from "../src/client/worlds/vesper/dance.ts";

test("the page and the server agree about where every shadow is",()=>{
  for (const [row,place,age,x,z] of [[0,0,0,-489.5,130],[0,5,5.5,-456,130],[2,3,9,-463.9,136.8],[3,1,17.75,-473.45,137],[1,4,33,-467.1,115.8],[3,5,70,-461.5,106.6]]) {
    const at=shadowAt(row,place,age);
    assert.ok(Math.abs(at[0]-x)<.01 && Math.abs(at[1]-z)<.01,`${row},${place} after ${age}: ${at}, and not ${x},${z}`);
  }
});
