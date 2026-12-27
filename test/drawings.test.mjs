// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { BREWS, COVERS, FLESH, FORMS, GEAR, LIVES, PIECES, TRAYS } from "../tools/drawings/names.mjs";
import { SMALL, stillTrue } from "../tools/drawings/still.mjs";

test("the journal has a drawing of everybody and everything, and of nobody else",()=>{
  const files=new Set(readdirSync(new URL("../public/drawings/",import.meta.url)));
  const wanted=[...LIVES.flatMap(name=>[1,2,3].flatMap(hand=>[`${name}-${hand}.webp`,`${name}-${hand}-small.webp`])),...[...SMALL,...TRAYS.values(),...GEAR,...BREWS,...COVERS,...FORMS,...PIECES].map(name=>name+".webp")];
  assert.deepEqual([...files].filter(file=>!wanted.includes(file)),[],"nobody uses these drawings");
  assert.deepEqual(wanted.filter(file=>!files.has(file)),[],"run node tools/drawings/draw.mjs, and look at what it made");
});

// Those of flesh take longer to grow, and have a file each, so that they can do it at the same time.
test("everything still looks like its drawing",()=>stillTrue([...LIVES,...SMALL,...GEAR,...BREWS,...COVERS,...FORMS,...PIECES].filter(name=>!FLESH.includes(name))));
