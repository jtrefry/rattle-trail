// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import {readdirSync,readFileSync} from "node:fs";
import test from "node:test";

const game=new URL("../server/src/game/",import.meta.url);
/** The rules in one file, without its tests. */
const rules=name=>readFileSync(new URL(name,game),"utf8").split("\n#[cfg(test)]")[0];
const [before,table,after]=rules("margins.rt").split(/pub static ANSWERS.*?= \[\n|\n\];/s);

test("each note in the margins answers something that a player can really do",()=>{
  const answers=[...table.matchAll(/answer\("([\w-]+)", On::\w+, "([\w-]+)", [\d.]+, "(.+)"\)/g)];
  assert.ok(answers.length>=12,"there are "+answers.length);
  assert.equal(answers.length,table.trim().split("\n").length,"every line of the table is a note");
  const all=[before,after,...readdirSync(game).filter(name=>name.endsWith(".rt") && name!=="margins.rt").map(rules)].join("\n");
  for (const [,id,cause] of answers) assert.ok(all.includes(`"${cause}"`),`no rule ever says "${cause}", which "${id}" waits for`);
});

test("they are written by somebody with no hands and no capital letters",()=>{
  for (const [,says] of table.matchAll(/, "([^"]+)"\)/g)) {
    assert.equal(says,says.toLowerCase());
    assert.ok(says.length<90,says);
  }
});
