// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import test from "node:test";

const root=new URL("../src/client/",import.meta.url);

test("nothing with words on it is seen the wrong way round from behind",()=>{
  const files=readdirSync(root,{recursive:true}).filter(file=>file.endsWith(".ts"));
  assert.ok(files.length>50);
  for (const file of files) {
    const code=readFileSync(new URL(file,root),"utf8");
    if (!code.includes("fillText(") && !code.includes("write(pen")) continue;
    // `oneSided` in `worlds/ink.ts` leaves the back of a sheet blank, and `signFace` gives a board a back of its own.
    for (const line of code.split("\n")) if (/\bmap\b[^)]*DoubleSide|DoubleSide[^)]*\bmap\b/.test(line) && !/oakLeaf|function/.test(line)) assert.fail(file+": "+line.trim().slice(0,160));
  }
});
