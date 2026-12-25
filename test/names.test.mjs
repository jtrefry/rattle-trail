// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { inOrOn, within } from "../src/client/names.ts";

const folder=new URL("../server/src/game/worlds/",import.meta.url);
const names=readdirSync(folder,{recursive:true}).filter(file=>file.endsWith(".rt"))
  .flatMap(file=>[...readFileSync(new URL(file,folder),"utf8").matchAll(/\bname: "([^"]+)"/g)].map(([,name])=>name));

test("no name on any world brings a capital The into a sentence",()=>{
  assert.ok(names.includes("The hallway") && names.includes("The robot"),names.length+" names");
  for (const name of names) {
    assert.doesNotMatch(within(name),/^The /);
    assert.doesNotMatch(inOrOn(name),/ The /);
  }
  assert.deepEqual([inOrOn("The hallway"),inOrOn("Vesper"),within("Echo cave")],["in the hallway","on Vesper","Echo cave"]);
});
