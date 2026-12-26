// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The river of Vesper, as the page draws it: water in the light, and a road in
// the dark. What it draws must be what the server lets somebody walk on.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as river from "../src/client/worlds/vesper/river.ts";

const X=6000, read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const page=read("src/client/worlds/vesper/river.ts"), server=read("server/src/game/worlds/vesper/river.rt");

/** All numbers in a function, in their order. */
function numbers(text,name) {
  const from=text.search(new RegExp(`(fn|function) ${name}\\(`)), body=text.slice(text.indexOf("{",from),text.indexOf("\n}",from));
  return [...body.matchAll(/(?<![\w.])\d*\.?\d+/g)].map(([one])=>Number(one));
}

test("the page and the server know the same river",()=>{
  // The server squares and takes a sine in its own way, but all that is measured is the same.
  const own=name=>[...new Set(numbers(page,name))].sort(), theirs=name=>[...new Set(numbers(server,name))].sort();
  for (const name of ["middle","half"]) for (const one of theirs(name)) assert.ok(own(name).includes(one) || one===1 || one===0,`${one} in ${name}`);
  for (const [name,value] of [["SPRING",river.SPRING],["END",river.END],["TAKES",river.TAKES]]) assert.equal(Number(server.match(new RegExp(`const ${name}: f64 = (-?[\\d.]+)`))[1]),value);
  assert.ok(Math.abs(river.POOL.z-Number(server.match(/POOL_SOUTH: f64 = ([\d.]+)/)[1]))<1);
});

test("the ice carries half a minute after the dark, and no longer than half a minute into the light",()=>{
  for (const east of [-200,-100,-42,0,60,180,230]) {
    let roads=0, before=river.carries(east,0);
    for (let second=1;second<=river.SWING;second++) {
      const phase=second/river.SWING, {light,dark}=river.hours(east,phase), now=river.carries(east,phase), thick=river.frozen(east,phase);
      assert.ok(light>=0 && dark>=0 && !(light && dark));
      if (dark>river.TAKES+1) assert.ok(now && thick>=.5,`no road at ${east} after ${dark} seconds of dark`);
      if (light>river.TAKES+1) assert.ok(!now && thick<.01,`ice at ${east} after ${light} seconds of light`);
      if (now!==before) roads++;
      before=now;
    }
    assert.equal(roads,2,`it opens once and shuts once at ${east}`);
  }
  assert.ok(river.carries(300,.25) && river.frozen(300,.25)===1);
});

test("it lies in its bed all the way, gets thinner, and ends in a pool",()=>{
  for (let east=river.END+6;east<river.SPRING;east+=3) {
    const bed=river.carve(X+east,river.middle(east),0), top=river.level(east);
    assert.ok(bed<top-.15,`no water at ${east}`);
    assert.ok(river.carve(X+east,river.middle(east)+1.5*river.half(east)+2.5,0)>top,`over its bank at ${east}`);
    assert.ok(river.level(east-3)<=top+1e-9,`it runs uphill at ${east}`);
  }
  assert.ok(river.half(-200)<1.2 && river.half(380)>4);
  assert.ok(river.carve(river.POOL.x,river.POOL.z,0)<river.POOL.level-.4);
  // Away from the water, the ground is as it was.
  assert.equal(river.carve(X,0,1.25),1.25);
});
