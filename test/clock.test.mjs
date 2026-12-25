// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import test from "node:test";
import {catchUp,setClock,trailTime} from "../src/client/clock.ts";

const late=() => Math.round((Date.now()-trailTime())/100)/10;

test("a page that was busy when it was told the time catches up with what has happened",()=>{
  // The trail told the time six seconds ago, and it is read only now.
  setClock(Date.now()-6000);
  assert.equal(late(),6);
  // Something old says nothing new.
  catchUp({you:{says:{text:"Hello!",at:Date.now()-9000}},hikers:[]});
  assert.equal(late(),6);
  catchUp({you:{},hikers:[{health:{sip:{at:Date.now()-2000}}}]});
  assert.equal(late(),2);
  catchUp({you:{says:{text:"A tip of the hat",at:Date.now()}},hikers:[]});
  assert.equal(late(),0);
});

test("a practice trail can be moved on, and nothing old brings it back",()=>{
  setClock(Date.now()+60000);
  catchUp({you:{rolledAt:Date.now()},hikers:[]});
  assert.equal(late(),-60);
});
