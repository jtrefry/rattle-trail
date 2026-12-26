// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where there is little room, a story is told one part after another.
import assert from "node:assert/strict";
import test from "node:test";
import {partAt,parts} from "../src/client/told.ts";

test("a part ends with a sentence, or at a comma, and no word is lost",()=>{
  assert.deepEqual(parts("Short."),["Short."]);
  const long="You did not go through. Only your arms did, and the snake, as far as Yon. Neither of them was upside down. They argued at once, about a rock, and then about whose mother it was. Now there are two snakes on your staff.";
  const all=parts(long);
  assert.equal(all.join(" "),long);
  assert.ok(all.length>1);
  for (const part of all) assert.ok(part.length<=120 && part.endsWith("."),part);
  const breathless="and then the wind went round the rock, over the rock, and under the rock which nobody had thought of before, and came out behind everybody who was still looking at the front";
  assert.equal(parts(breathless).join(" "),breathless);
  assert.ok(parts(breathless)[0].endsWith(","));
  const word="z".repeat(300);
  assert.equal(parts(word).join(""),word);
});

test("every part has its time, and a short one is there for a moment too",()=>{
  const all=["a".repeat(90),"Up."];
  assert.equal(partAt(all,0),0);
  assert.equal(partAt(all,.7),0);
  assert.equal(partAt(all,.8),1);
  assert.equal(partAt(all,1),1);
});
