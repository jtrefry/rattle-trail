// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RING } from "../src/layout.ts";

test("the browser draws the valley's ring where the server has it",()=>{
  const valley=readFileSync(new URL("../server/src/game/worlds/valley.rt",import.meta.url),"utf8");
  const [,x,z]=valley.match(/const RING: Pt = Pt \{ x: (-?[\d.]+), z: (-?[\d.]+) \}/);
  assert.deepEqual({x:Number(x),z:Number(z)},{x:RING.x,z:RING.z});
});
