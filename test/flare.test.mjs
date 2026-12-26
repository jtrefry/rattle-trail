// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The page and the server each work out when Vesper's sun flashes. If they
// disagreed, somebody would be burned by a light that they never saw.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { COLOR, flare, SIGNS, WHITE } from "../src/client/worlds/vesper/flare.ts";

const binary=["trail_replay_unproved","trail_replay"].map(name=>fileURLToPath(new URL("../server/bazel-bin/"+name,import.meta.url))).find(existsSync);
const SWING=25*60_000;

test("the page and the server agree about every moment of a flare",{skip:!binary && "the server is not built here"},()=>{
  const {stdout}=spawnSync(binary,["worlds"],{input:"vesper",maxBuffer:2**28});
  const [realm,dials]=stdout.toString().trim().split("\n").map(line=>JSON.parse(line));
  assert.equal(realm.year,SWING);
  assert.equal(dials.length,200);
  dials.forEach(([,,,told],i)=>assert.ok(Math.abs(flare(i/200*SWING)-told)<.01,`at ${i/200} the server says ${told}, and the page ${flare(i/200*SWING)}`));
  // These two hundred moments have seen all four parts of it.
  for (const [from,to] of [[-Infinity,-SIGNS],[-SIGNS,0],[0,WHITE],[WHITE,WHITE+COLOR]]) assert.ok(dials.some(([,,,told])=>told>=from && told<to),`nobody looked between ${from} and ${to}`);
});

test("a flare is the same in every swing, and whatever the year",()=>{
  for (const at of [.02,.0901,.3,.8001,.99]) {
    const first=flare(at*SWING), later=flare((1_200_000+at)*SWING);
    assert.ok(Math.abs(first-later)<.01,`${first} and ${later}`);
  }
});
