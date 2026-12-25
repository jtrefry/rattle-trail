// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import test from "node:test";
import { after, choose } from "../src/client/book/notes.ts";

const none={read:[],plain:3};

test("several notes on one page take turns, a new one first, and every one of them is found",()=>{
  let told=none;
  const found=[];
  for (let visit=0; visit<8; visit++) {
    const note=choose(["one","two","three"],told);
    if (note) found.push(note);
    told=after(told,note);
  }
  assert.deepEqual(found.slice(0,4),["three","two","one","three"]);
  assert.equal(choose(["one","two","three","he started it"],told),"he started it","what somebody has just done is answered at once");
});

test("in the long run about one page in four has a note",()=>{
  let told=none, notes=0;
  const pages=Array.from({length:20},(_,page)=>page%2 ? [] : ["a"+page,"b"+page]);
  for (let turn=0; turn<4000; turn++) {
    const note=choose(pages[turn*7%20],told);
    if (note && turn>400) notes++;
    told=after(told,note);
  }
  const share=notes/3600;
  assert.ok(share>.15 && share<.3,`${share} of the pages have one`);
});
