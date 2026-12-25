// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The API chooses a snake's traits by name, and the game must know every name.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {kindOf} from "../src/client/profile.ts";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const api=read("api/src/traits.rt");
const drawn=name=>[...api.match(new RegExp(`const ${name}: .*?= \\[([^;]*)\\];`,"s"))[1].matchAll(/"(\w+)"/g)].map(match=>match[1]);
test("the game can paint every trait",()=>{
  const painter=read("src/client/snake.ts")+read("src/client/snake-skin.ts")+read("src/client/snake-eyes.ts")+read("src/snake-model/paint.ts")+read("src/snake-model/mouth.ts")+read("tools/snakes/places.js");
  for (const list of ["PALETTES","PATTERNS","BELLIES","EYES","BUILDS","HEAD_MARKS","HOMAGES","RARES","PUPILS","BIRTHPLACES","FANGS"])
    for (const trait of drawn(list)) {
      // A plain head needs no paint.
      if (trait==="plain") continue;
      assert.ok(new RegExp(`\\b${trait}\\b`).test(painter),`${list}: ${trait}`);
    }
});

test("a wild snake is named by its colors and its pattern, and never by its diamonds twice",()=>{
  assert.equal(kindOf({palette:"brown",pattern:"diamond"}),"brown diamondback");
  assert.equal(kindOf({palette:"goldenHour",pattern:"striped"}),"golden hour striped diamondback");
  assert.equal(kindOf({}),"diamondback");
});
