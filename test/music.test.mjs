// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LENGTHS, isNight, loopOf, nextBar } from "../src/client/music.ts";

test("a loop is exactly as long as its music, whether or not the browser takes off the padding",()=>{
  for (const [piece,length] of Object.entries(LENGTHS)) {
    for (const padding of [0,1105/44100+.01,2257/44100]) {
      const seconds=length+1+padding, {start,end}=loopOf(piece,seconds);
      assert.ok(Math.abs(end-start-length)<1e-9,piece);
      assert.ok(start>=.5 && end<seconds,piece+" loops inside the file");
    }
  }
});

test("every piece fits the same bars, so one can join another in time",()=>{
  for (const length of Object.values(LENGTHS)) assert.equal(length%24,0);
  assert.equal(nextBar(10,10),10);
  assert.equal(nextBar(10.1,10),13);
  assert.equal(nextBar(160,10),160);
});

test("the night music keeps inside the server's night",()=>{
  const [,from,to]=readFileSync(new URL("../server/src/game/legend.rt",import.meta.url),"utf8").match(/NIGHT: \(f64, f64\) = \(([\d.]+), ([\d.]+)\)/).map(Number);
  assert.ok(isNight((from+to)/2) && !isNight(from-.01) && !isNight(to));
  assert.ok(!isNight(null) && !isNight(undefined));
});

test("there is a file for every piece, and they stay small",()=>{
  // A player loads one at a time, and only what they hear.
  for (const piece of Object.keys(LENGTHS)) {
    const size=readFileSync(new URL("../public/music/"+piece+".mp3",import.meta.url)).length;
    assert.ok(size<2.2e6,piece+" is "+size+" bytes");
  }
});

test("the page offers every piece a player can choose",()=>{
  const page=readFileSync(new URL("../server/src/page/gate.rt",import.meta.url),"utf8");
  const offered=[...page.match(/SONGS[^;]*; 9\][^;]*;/)[0].matchAll(/\("(\w+)", /g)].map(found=>found[1]);
  assert.deepEqual(offered.toSorted(),["trail",...Object.keys(LENGTHS).filter(piece=>piece!=="danger")].toSorted());
});
