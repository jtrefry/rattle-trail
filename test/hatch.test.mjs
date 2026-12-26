// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// To shape a hen or a mine takes long, and the page has to go on meanwhile.
import assert from "node:assert/strict";
import test from "node:test";
import { createAnimal } from "../src/client/hatch.ts";
import { buildAnimalData } from "procedural-animals";

test("one worker shapes the whole animal, and two that look the same share the shape",async()=>{
  const asked=[], fired=[];
  globalThis.Worker=class {
    async postMessage(order) {
      asked.push(order);
      const {task,species,opts}=structuredClone(order);
      assert.equal(task,"all");
      const data=await buildAnimalData(species,{...opts,worker:false});
      this.onmessage({data:{type:"progress",msg:"mesh"}});
      this.onmessage({data:{type:"done",data}});
    }
    terminate() { fired.push(this); }
  };
  try {
    const look={variant:"common-frog",seed:3,quality:"low"}, ground=()=>0;
    const [one,other]=await Promise.all([1,2].map(heading=>createAnimal("frog",{...look,ground,heading})));
    assert.notEqual(one.object,other.object);
    assert.equal(asked.length,1);
    await createAnimal("frog",{...look,seed:4,ground});
    assert.equal(asked.length,2);
    // Nobody waits here for work that never comes.
    assert.equal(fired.length,2);
  } finally { delete globalThis.Worker; }
});

test("if a worker fails, the next one may try again",async()=>{
  let tries=0;
  globalThis.Worker=class {
    postMessage() { tries++; queueMicrotask(()=>this.onmessage({data:{type:"error",message:"no room"}})); }
    terminate() {}
  };
  try {
    for (let i=0;i<2;i++) await assert.rejects(createAnimal("frog",{seed:9,quality:"low"}),/no room/);
    assert.equal(tries,2);
  } finally { delete globalThis.Worker; }
});
