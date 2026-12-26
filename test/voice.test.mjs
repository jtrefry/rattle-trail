// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import test from "node:test";

test("no button names a key in its own words, because a phone has none",()=>{
  for (const folder of ["../src/client/","../server/src/page/"]) {
    const root=new URL(folder,import.meta.url);
    for (const file of readdirSync(root,{recursive:true}).filter(name=>/\.(ts|rt)$/.test(name) && !/^(api|page)\.ts$/.test(name)))
      for (const line of readFileSync(new URL(file,root),"utf8").split("\n").filter(line=>/ · [A-Z]"/.test(line))) assert.match(line,/hands\(/,file+": put the key in a kbd, as keyed() does: "+line.trim());
  }
});

test("only the server says how to make a find safe, so that the page never says something else",()=>{
  const root=new URL("../src/client/",import.meta.url);
  for (const file of readdirSync(root,{recursive:true}).filter(name=>name.endsWith(".ts") && name!=="api.ts")) {
    const said=[...readFileSync(new URL(file,root),"utf8").matchAll(/"[^"\n]*"/g)].map(([words])=>words);
    for (const words of said) assert.ok(!/\bbank (it )?at\b|carry it home|to bank\b(?! points)/i.test(words),file+" says "+words);
  }
});
