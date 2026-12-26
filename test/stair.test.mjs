// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Sunstair is on both sides: the server says how high somebody stands on
// it, and the page draws the steps. If they disagreed, a hiker would walk in
// the air, or wade through rock.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { climb, END, FOOT, holds, spot, stairs, STARTS, TOP, toRock } from "../src/client/worlds/vesper/stair.ts";

const binary=["trail_replay_unproved","trail_replay"].map(name=>fileURLToPath(new URL("../server/bazel-bin/"+name,import.meta.url))).find(existsSync);

test("the page and the server have the same steps",{skip:!binary && "the server is not built here"},()=>{
  // A little past each edge, so that rounding never decides.
  const spots=[];
  for (let up=FOOT-3.013;up<END+4;up+=.0371) for (const left of [-7,-2.6,0,2.6,4.4,7]) spots.push([up,left]);
  const {stdout}=spawnSync(binary,["ground"],{input:spots.map(([up,left])=>{ const {x,z}=spot(up,left); return x+" "+z; }).join("\n"),maxBuffer:2**28});
  const told=stdout.toString().trim().split("\n").map(Number);
  assert.equal(told.length,spots.length);
  let steps=0;
  spots.forEach(([up,left],i)=>{
    const here=holds(up,left) ? climb(up) : 0, near=climb(up-.002)!==climb(up+.002);
    if (!near) assert.ok(Math.abs(here-told[i])<1e-6,`at ${up.toFixed(2)}, ${left} the server says ${told[i]}, and the page ${here}`);
    steps+=Number(here>0);
  });
  assert.ok(steps>1500,"nobody looked at the steps");
});

test("whoever walks up goes up all the way, and never more than a step at once",()=>{
  let was=0;
  for (let up=FOOT-2;up<END-.1;up+=.02) {
    const {x,z}=spot(up,.4), now=stairs(x,z);
    assert.ok(now>=was-1e-9 && now-was<.09,`from ${was} to ${now} at ${up.toFixed(2)}`);
    assert.ok(now>=climb(up)-1e-9 && now<=climb(up)+.3+1e-9,`${now} on a step of ${climb(up)}`);
    was=now;
  }
  assert.equal(was,TOP);
  assert.equal(STARTS.length,9);
});

test("the ground round it is where it was",()=>{
  for (const [x,z] of [[6000,0],[5700,-4],[5530,110],[5410,0]]) { assert.equal(stairs(x,z),0); assert.ok(toRock(x,z)>20); }
});
