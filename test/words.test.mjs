// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Words that a player must never read. This looks at every string of the
// server and of the page, wherever it is shown.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const root=new URL("../",import.meta.url);
function files(folder,ends) {
  return readdirSync(new URL(folder,root),{withFileTypes:true}).flatMap(one=>
    one.isDirectory() ? files(folder+one.name+"/",ends) : one.name.endsWith(ends) ? [folder+one.name] : []);
}
/** Every string in a file, with the line it is on. Comments and the server's own tests are left out. */
function strings(file) {
  const text=readFileSync(new URL(file,root),"utf8").split("#[cfg(test)]")[0].replace(/^\s*\/\/.*$/gm,"");
  return [...text.matchAll(/"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g)].map(found=>({at:file+":"+text.slice(0,found.index).split("\n").length,says:found[0].slice(1,-1)}));
}
const all=[...files("src/client/",".ts"),...files("server/src/",".rt")].flatMap(strings);

test("a pack is called a pack",()=>{
  assert.ok(all.length>3000,"found the strings");
  // Names that the page's own parts, messages and drawings go by. Nobody reads those.
  const names=new Set(["satchel","satchel-note","gear-satchel-plain"]);
  assert.deepEqual(all.filter(({says})=>/satchel/i.test(says) && !names.has(says)),[]);
  assert.doesNotMatch(readFileSync(new URL("docs/playing.md",root),"utf8"),/satchel/i);
});
