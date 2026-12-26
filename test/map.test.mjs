// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { CLIFF_ROCKS, FINISHES, SIGNS, blocked, forestLayout, nearTrail, resolveMove } from "../src/layout.ts";
import { CELL, MINES, cavePoint, mineBlocked, surveyPoint } from "../src/mines.ts";
import { recordSurvey, drawMap } from "../src/client/navigation.ts";
import { verifySpawn } from "../src/spawn-proof.ts";

test("cliff boulders stop a climb or jump without closing a marked crossing",()=>{
  assert.ok(CLIFF_ROCKS.length);
  for (const {x,z,radius} of CLIFF_ROCKS) {
    assert.equal(nearTrail(x,z,radius+.55),false);
    for (const role of ["snake","hiker"]) {
      assert.ok(blocked(x,z,role,{climb:true,jump:true}));
    }
  }
  const edge=CLIFF_ROCKS.find(r=>r.x>77);
  const start=edge.x+edge.radius+.75;
  assert.ok(!blocked(start,edge.z,"hiker"));
  const end=resolveMove(start,edge.z,edge.x-2,edge.z,"hiker");
  assert.ok(end.x>=edge.x+edge.radius+.38 && end.x<start);
});

test("every mine chamber and seam is reachable through the real collision boundaries", () => {
  for (const mine of MINES) {
    const seen = new Set([mine.exit]);
    for (const cell of seen) {
      for (const next of mine.cells) {
        if (seen.has(next) || Math.abs(next.i-cell.i)+Math.abs(next.j-cell.j)!==1) continue;
        for (let t=0; t<=CELL; t+=0.125) {
          const x = cell.x+t*(next.i-cell.i);
          const z = cell.z+t*(next.j-cell.j);
          const here = cavePoint(mine,x,z);
          const plan = surveyPoint(mine,here.x,here.z);
          assert.ok(Math.hypot(plan.x-x,plan.z-z)<1e-8);
          assert.equal(mineBlocked(mine,here.x,here.z,0.38),false);
        }
        seen.add(next);
      }
    }
    assert.equal(seen.size,mine.cells.length);
    assert.equal(mine.veins.length,3);
    assert.ok(mine.cells.some(cell=>cell.narrow));
  }
});

test("wooden signs stop both roles, while only hikers can enter the finish", () => {
  assert.ok(SIGNS.length);
  for (const role of ["snake","hiker"]) {
    for (const [x,z] of SIGNS) assert.ok(blocked(x,z,role));
    for (const {x,z} of FINISHES) {
      assert.ok(blocked(x,z+2.35,role));
      assert.equal(blocked(x,z,role),role==="snake");
    }
  }
});

test("a mine survey reveals only entered cells, keeps the other mine separate, and hides vein labels",()=>{
  const visited=new Set();
  const names=[];
  const ctx=new Proxy({fillText:name=>names.push(name)},{get:(obj,key)=>obj[key] || (()=>{})});
  const canvas={getContext:()=>ctx};
  for(const mine of MINES) {
    const you={...mine.exit,collected:[]};
    recordSurvey(visited,you);
    names.length=0;
    drawMap(canvas,you,0,visited);
    assert.deepEqual(names,["Shaft entrance"]);
    const seam=mine.cells.find(c=>c.name===mine.veins[0].name);
    recordSurvey(visited,seam.point);
    names.length=0;
    drawMap(canvas,you,0,visited);
    assert.deepEqual(names.sort(),[seam.name,"Shaft entrance"].sort());
  }
  assert.equal(visited.size,4);
});

// The server's own test checks this same draw.
test("a player can check a birth draw, and a changed one fails",()=>{
  const proof={"version":2,"id":"newborn-7",
    "seed":"a24e596d5bdb7314433539046c11c3e5f2adccf5f8f9e819b3f751cf1abe086b",
    "x":144.91436767578125,"z":14.824905395507812,"commitment":"88a8780a4466e5f3a8fae0d8f183d5511de681cfcd72874f402a5ccd5292967d"};
  assert.ok(verifySpawn(proof,proof.commitment));
  assert.ok(!verifySpawn({...proof,x:proof.x+1},proof.commitment));
  assert.ok(!verifySpawn({...proof,id:"newborn-8"},proof.commitment));
  assert.ok(!verifySpawn(proof,"0".repeat(64)));
  // Since version 3 a nest may be in a mine. An older proof could not say so.
  const mine={"version":3,"id":"newborn-7","seed":"484bc4072712eb480d40e75cb9d2a3b5698aeacce401b9a0bf11f25efa67f0db",
    "x":-455.7091064453125,"z":63.173431396484375,"commitment":"f640f1da7c7d6af693005de5bce1b914106e8c82e22ca3bafd3cbcc9be31a729"};
  assert.ok(verifySpawn(mine,mine.commitment));
  assert.ok(!verifySpawn({...mine,version:2},mine.commitment));
});

test("trees and rocks never make a long wall, so a hiker off the trail can walk around",()=>{
  const {pines,oaks,rocks}=forestLayout();
  const all=[...pines.map(s=>[s,.28*s.scale]),...oaks.map(s=>[s,.32*s.scale]),...rocks.map(s=>[s,.7*(.7+s.kind)])];
  assert.ok(all.length>1500,"still a forest");
  const left=new Set(all);
  for (const first of all) {
    if (!left.delete(first)) continue;
    // Everything with no hiker-wide gap between, from here.
    const wall=[first];
    for (const [a,r] of wall) for (const next of left) {
      if (Math.hypot(a.x-next[0].x,a.z-next[0].z)-r-next[1]<1.1) { wall.push(next); left.delete(next); }
    }
    const span=axis=>Math.max(...wall.map(([s,r])=>s[axis]+r))-Math.min(...wall.map(([s,r])=>s[axis]-r));
    assert.ok(Math.hypot(span("x"),span("z"))<=5+1e-9,`a wall at ${first[0].x}, ${first[0].z}`);
  }
});
