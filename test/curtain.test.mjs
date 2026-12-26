// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import test from "node:test";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const page=read("src/client/book/curtain.ts"), server=read("server/src/game/curtain.rt");

test("the page for readers sends them to files that are there",()=>{
  const files=[...page.matchAll(/\["([\w/.-]+)",/g)].map(([,file])=>file);
  assert.ok(files.length>=4);
  for (const file of files) assert.ok(existsSync(new URL("../"+file,import.meta.url)),file);
});

test("a secret that begins in the code begins in a file that is there, and the game never speaks of it",()=>{
  const begins=[...server.matchAll(/file: "([^"]+)",\s*source: include_str!\("([^"]+)"\),\s*first: "([^"]+)"/g)];
  assert.ok(begins.length>=1);
  for (const [,file,source,first] of begins) {
    assert.equal(file,"server/src/game/"+source);
    assert.match(read(file),new RegExp("^ *"+first,"m"));
  }
  for (const guide of ["README.md","docs/playing.md"]) assert.doesNotMatch(read(guide),/polite|stump.{0,60}hat|hat.{0,60}stump/i,guide+" gives one away");
});
