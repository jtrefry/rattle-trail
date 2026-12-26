// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The bag and the journal name what somebody has found and still carries.
import assert from "node:assert/strict";
import test from "node:test";
import { found } from "../src/client/found.ts";

test("each kind of find is named once, the rarest first",()=>{
  assert.deepEqual(found(["Pine cone","Lost Bell","Pine cone","Acorn"],[0,3,0,0]),[
    {name:"Lost Bell",rarity:3,many:1},{name:"Acorn",rarity:0,many:1},{name:"Pine cone",rarity:0,many:2},
  ]);
  assert.deepEqual(found([],[]),[]);
});
