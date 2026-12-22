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

test("the contract has a color or a mark for every trait",()=>{
  for (const [colors,list] of [["COLORS","PALETTES"],["BELLY_COLORS","BELLIES"],["EYE_COLORS","EYES"],["MARKS","PATTERNS"]])
    assert.equal(named(colors).length,named(list).length,colors);
});
