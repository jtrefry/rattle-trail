// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The API packs a snake's traits as places in these lists, and the contract
// turns the places back into names. A different order would change every
// minted snake.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const api=read("api/src/traits.rt"), art=read("contracts/SnakeArt.sol");
const drawn=name=>[...api.match(new RegExp(`const ${name}: .*?= \\[([^;]*)\\];`,"s"))[1].matchAll(/"(\w+)"/g)].map(match=>match[1]);
const named=name=>art.match(new RegExp(`constant ${name} =\\s*"([^"]*)"`))[1].split(",");

test("the contract names every trait as the API draws it",()=>{
  for (const list of ["PALETTES","PATTERNS","CONTRASTS","BUILDS","HEAD_MARKS","BELLIES","EYES","TAIL_BANDS","TEMPERS","HOMAGES"])
    assert.deepEqual(named(list),drawn(list),list);
  assert.deepEqual(named("RARES"),["none",...drawn("RARES")]);
});

test("the picture has a color or a mark for every trait",()=>{
  const picture=read("contracts/SnakePicture.sol");
  const colors=name=>picture.match(new RegExp(`constant ${name} =\\s*"([^"]*)"`))[1].split(",");
  for (const list of ["PALETTES","BELLIES","EYES"]) {
    assert.equal(colors(list).length,named(list).length,list);
    assert.ok(colors(list).every(color=>/^[0-9a-f]{6}$/.test(color)),list);
  }
  const marks=picture.match(/function _mark\([\s\S]*?\n    }/)[0].match(/return\s+'/g);
  assert.equal(marks.length,named("PATTERNS").length);
});
