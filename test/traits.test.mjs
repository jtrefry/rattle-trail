// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The API chooses a snake's traits by name, and the game must know every name.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const api=read("api/src/traits.rt");
const drawn=name=>[...api.match(new RegExp(`const ${name}: .*?= \\[([^;]*)\\];`,"s"))[1].matchAll(/"(\w+)"/g)].map(match=>match[1]);
test("the game can paint every trait",()=>{
  const painter=read("src/client/snake.js")+read("src/client/snake-skin.js")+read("src/client/snake-eyes.js")+read("src/snake-model/mouth.js")+read("tools/snakes/places.js");
  for (const list of ["PALETTES","PATTERNS","BELLIES","EYES","BUILDS","HEAD_MARKS","HOMAGES","RARES","PUPILS","BIRTHPLACES","FANGS"])
    for (const trait of drawn(list)) {
      // A plain head needs no paint.
      if (trait==="plain") continue;
      assert.ok(new RegExp(`\\b${trait}\\b`).test(painter),`${list}: ${trait}`);
    }
});
