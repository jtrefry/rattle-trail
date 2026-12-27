// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const goods=read("server/src/game/goods.rt"), omens=read("server/src/game/omens.rt");
const marvels=read("src/client/marvels.ts"), pals=read("src/client/companions/index.ts");
/** The names of the entries in one of the page's tables. */
const entries=(source,start)=>{
  const table=source.slice(source.indexOf(start)).split("\n};")[0];
  return new Set([...table.matchAll(/^  (\w+)[:(,]/gm)].map(match=>match[1]));
};
const sets=goods.slice(goods.indexOf("pub const SETS"),goods.indexOf("pub fn finds()"));

test("every companion has a model",()=>{
  const pets=[...sets.matchAll(/ pet: "(\w+)"/g)].map(match=>match[1]);
  assert.equal(pets.length,10);
  assert.deepEqual(pets.filter(pet=>!entries(pals,"const companions").has(pet)),[]);
});

test("every trail of light is drawn",()=>{
  const trails=[...goods.matchAll(/ware\("(\w+)".*Kind::Trail/g)].map(match=>match[1]);
  assert.equal(trails.length,8);
  assert.deepEqual(trails.filter(trail=>!entries(marvels,"const steps").has(trail)),[]);
});

test("the page knows every great event",()=>{
  const kinds=[...omens.matchAll(/Kind::\w+ => "([a-z]+)",/g)].map(match=>match[1]);
  assert.deepEqual(kinds,["starfall","stag","thunder","rush"]);
  for (const kind of kinds) assert.ok(marvels.includes('"'+kind+'"'),kind);
});
