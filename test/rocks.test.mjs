// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import test from "node:test";
import { blocked, CAVES, forestLayout } from "../src/layout.ts";
import { inHollow } from "../src/client/rocks.ts";

test("whoever is in a cave stands in its hollow, and not in its rock",()=>{
  for (const cave of CAVES) {
    let stood=0;
    for (let x=-1.6;x<=1.6;x+=.05) for (let z=-2;z<=.7;z+=.05) {
      if (blocked(cave.x+x,cave.z+z,"hiker")) continue;
      stood++;
      // Their eyes are half a head ahead of the middle of their feet, whichever way they face.
      for (const y of [.1,.9,1.6]) for (const [ahead,aside] of [[.12,0],[-.12,0],[0,.12],[0,-.12]]) {
        assert.ok(inHollow(x+aside,y,z+ahead),`rock at ${x.toFixed(2)}, ${y}, ${z.toFixed(2)} of the cave at ${cave.x}, ${cave.z}`);
      }
    }
    assert.ok(stood>500,"nobody can stand in a cave");
  }
});

test("no tree stands in the way in a cave",()=>{
  const {pines,oaks,rocks}=forestLayout();
  for (const cave of CAVES) for (const one of [...pines,...oaks,...rocks]) assert.ok(Math.hypot(one.x-cave.x,one.z-cave.z)>=2,`something grows in the cave at ${cave.x}, ${cave.z}`);
});
