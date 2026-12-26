// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// No creature that takes company walks through anything that a page draws, and
// neither does its company. `server/tests/ways.mjs` does the walking. It needs
// the server's own replay, so without one there is nothing to test here.
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here=path=>fileURLToPath(new URL("../server/"+path,import.meta.url));
const binary=["trail_replay_unproved","trail_replay"].map(name=>here("bazel-bin/"+name)).find(existsSync);

for (const world of ["vesper","plume","thaw","umbra"]) test("nothing stands in the way of a creature on "+world,{skip:!binary && "the server is not built here",concurrency:true},()=>new Promise((done,fail)=>{
  const run=spawn(process.execPath,[here("tests/ways.mjs"),binary,world]);
  let said="";
  for (const stream of [run.stdout,run.stderr]) stream.on("data",some=>{ said+=some; });
  run.on("close",code=>{ try { assert.equal(code,0,said.slice(0,3000)); done(); } catch (error) { fail(error); } });
}));
