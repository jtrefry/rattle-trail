// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import test from "node:test";
import {leaving} from "../src/client/leaving.ts";

const you=(more={},finds=0,bundle=[])=>({role:"hiker",legend:{satchel:Array(finds).fill(0),bundle,bank:"Bank it at a cabin or an east gate"},...more});

test("whoever leaves hears first what they would lose",()=>{
  const none=leaving(you());
  assert.match(none,/ends this run\.$/);
  assert.equal(leaving(you({},1)),none);
  assert.match(leaving(you({},5)),/lose some of the 5 finds you carry\. Bank it at a cabin or an east gate first\.$/);
  assert.match(leaving(you({role:"snake"},3)),/^Your saved collection .* 3 finds/);
  assert.match(leaving(you({},0,["Honey"])),/gathered for the pot would be lost/);
});

test("a trip to a far world waits, and a drill has nothing to lose",()=>{
  assert.match(leaving(you({there:{id:"vesper"}},5)),/^Your trip waits here for ten minutes/);
  assert.equal(leaving(you({drill:true},5,["Honey"])),leaving(you({role:"snake"})));
  assert.match(leaving(null),/ends this run\.$/);
});
