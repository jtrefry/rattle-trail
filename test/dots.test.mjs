// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A point without a picture is a square. Small things in the air are round,
// in the valley and on every world.
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import test from "node:test";

const root=new URL("../",import.meta.url).pathname;
const files=globSync("src/client/**/*.ts",{cwd:root}).map(name=>[name,readFileSync(root+name,"utf8")]);

test("no point is drawn as a square",()=>{
  let seen=0;
  for (const [name,text] of files) {
    for (const [look] of text.matchAll(/new THREE\.PointsMaterial\([^)]*\)?/g)) {
      seen++;
      // A star no larger than two dots of the screen has no corners to see.
      const star=/sizeAttenuation:false/.test(look) && Number(look.match(/size:([\d.]+)/)?.[1])<2;
      assert.ok(star || /\bmap:/.test(look),`${name}: give it a picture, with dots(): ${look}`);
    }
    // Whoever sizes its own points shapes them as well.
    if (/gl_PointSize\s*=/.test(text)) assert.match(text,/gl_PointCoord/,name);
  }
  assert.ok(seen>5);
});
