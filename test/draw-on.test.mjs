// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

test("every canvas is drawn on in a way that lasts when the graphics card starts again",()=>{
  const src=new URL("../src/client/",import.meta.url), bare=readdirSync(src,{recursive:true}).filter(name=>name.endsWith(".ts") && name!=="draw-on.ts")
    .filter(name=>/getContext\("2d"/.test(readFileSync(new URL(name,src),"utf8")));
  assert.deepEqual(bare,[],"use drawOn(canvas) from draw-on.ts there");
});
