// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import test from "node:test";
import { createLoop } from "../src/client/loop.ts";

test("one missing field never stops the pictures",()=>{
  const waiting=new Map();
  let id=0, drawn=0, tried=0;
  globalThis.requestAnimationFrame=go=>{ waiting.set(++id,go); return id; };
  globalThis.cancelAnimationFrame=which=>{ waiting.delete(which); };
  const turn=()=>{ const all=[...waiting.values()]; waiting.clear(); all.forEach(go=>go()); };
  const told=[], you={}, loop=createLoop([()=>{ tried++; return you.kit.cooking; },()=>{ drawn++; if (drawn===4) loop.stop(); }],error=>told.push(error));
  loop.start();
  loop.start();
  for (let i=0;i<9;i++) turn();
  assert.deepEqual([tried,drawn,told.length,waiting.size],[4,4,1,0]);
  assert.match(String(told[0]),/cooking/);
  // It goes on after a rest.
  loop.start();
  turn();
  assert.equal(drawn,5);
});
