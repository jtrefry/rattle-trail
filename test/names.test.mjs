// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { anyOf, inOrOn, within } from "../src/client/names.ts";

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

// ---- No sentence that holds a name as it is ----

/** Every file below a folder with one of these endings. */
const below=(folder,...ends)=>readdirSync(new URL(folder,import.meta.url),{recursive:true}).filter(file=>ends.some(end=>file.endsWith(end)))
  .map(file=>[file,readFileSync(new URL(folder+file,import.meta.url),"utf8")]);
/** People choose their own names, and they stay as they are. */
const PEOPLE=/^&?(self\.)?(other|player|parcel|owed|friend|hiker|person|you|one|mate|who|by|climber)\.name$/;

/** What stands in each gap of the sentences of a server file: [the words before it, what goes in]. */
function gaps(code) {
  const found=[];
  for (const {index} of code.matchAll(/format!\(\s*"/g)) {
    let at=code.indexOf('"',index)+1, words="";
    for (;code[at]!=='"';at++) words+=code[at]==="\\" ? code[at++]+code[at] : code[at];
    const into=[];
    for (let deep=0, part="", quoted=false;;) {
      const one=code[++at];
      if (one==='"' && code[at-1]!=="\\") quoted=!quoted;
      if (!quoted && one===")" && !deep) { into.push(part.trim()); break; }
      if (!quoted && "([{".includes(one)) deep++;
      if (!quoted && ")]}".includes(one)) deep--;
      if (!quoted && one==="," && !deep) { into.push(part.trim()); part=""; } else part+=one;
    }
    let next=0;
    if (into[0]==="") into.shift();
    for (const gap of words.matchAll(/\{(\w*)(:[^}]*)?\}/g)) found.push([words.slice(0,gap.index),gap[1] || into[next++] || ""]);
  }
  return found;
}

test("several players without a name are said once",()=>{
  assert.equal(anyOf(["hiker"]),"the hiker beside you");
  assert.equal(anyOf(["hiker","Ann"]),"Ann or the hiker beside you");
  assert.equal(anyOf(["hiker","Ann","hiker"]),"Ann or one of the hikers beside you");
});

test("no sentence holds the name of a place or a creature as it stands on a sign",()=>{
  const bad=[], sentence=/[a-z,;] $/;
  let seen=0;
  for (const [file,code] of below("../server/src/",".rt")) {
    for (const [before,name] of gaps(code.split("#[cfg(test)]")[0])) {
      seen++;
      if (sentence.test(before) && /\.name$/.test(name) && !PEOPLE.test(name)) bad.push(`${file}: ${before}{${name}}`);
    }
  }
  for (const [file,code] of below("../src/client/",".ts")) {
    for (const [,before,name] of code.matchAll(/([^`$}]*)\$\{([\w.!?]+)\}/g)) {
      if (sentence.test(before) && /\.name$/.test(name.replace("!","")) && !PEOPLE.test(name)) bad.push(`${file}: ${before}{${name}}`);
    }
  }
  assert.ok(seen>300,`only ${seen} gaps`);
  assert.deepEqual(bad,[]);
});
