// SPDX-License-Identifier: MIT

// Whoever walks over Vesper a second time finds something else there, and
// whoever walks beside them finds the same.
import assert from "node:assert/strict";
import test from "node:test";
import { evening, lot, seconds, swing } from "../src/client/worlds/vesper/evenings.ts";

const SWING=25*60_000, year=1_800_000_000_000;

test("no two swings of the light in a row bring the same, and all four come round",()=>{
  const all=Array.from({length:12},(_,k)=>evening(year+k*SWING));
  all.forEach((one,k)=>assert.notEqual(one,all[k+1]));
  assert.equal(new Set(all.slice(0,4)).size,4);
});

test("an evening changes only when the light is farthest west, and it is dark over the Band",()=>{
  const first=Math.ceil(year/SWING)*SWING;
  for (let at=-.24;at<.74;at+=.01) assert.equal(swing(first+at*SWING),swing(first));
  assert.equal(swing(first+.76*SWING),swing(first)+1);
  assert.ok(seconds(first+.7501*SWING)<1 && seconds(first+.7499*SWING)>1499);
});

test("the same lot falls for everybody all evening, and another on the next",()=>{
  const lots=Array.from({length:8},(_,k)=>lot(3,year+k*SWING));
  assert.equal(lot(3,year),lot(3,year+1000));
  assert.ok(new Set(lots).size===8 && lots.every(one=>one>=0 && one<1));
});
