// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A key does what the button with its name on it does, and nothing else.
import test from "node:test";
import assert from "node:assert/strict";

let shown=[];
globalThis.matchMedia=()=>({matches:false});
globalThis.document={querySelectorAll:()=>shown};
const { nameHand, useHand }=await import("../src/client/keys.ts");

function button(pressed,name) {
  const key={textContent:""};
  return {key,querySelector:()=>key,click:()=>pressed.push(name)};
}

test("two buttons never share a key, whatever is at hand",()=>{
  const names=["Unfold it","Climb down your rope","Pull Bee up"];
  for (let many=0;many<=names.length;many++) {
    const pressed=[];
    shown=names.slice(0,many).map(name=>button(pressed,name));
    nameHand();
    const keys=shown.map(one=>one.key.textContent);
    assert.deepEqual(keys,["F","Z",""].slice(0,many));
    for (const [i,key] of keys.entries()) {
      if (!key) continue;
      assert.equal(useHand(key.toLowerCase()),true);
      assert.deepEqual(pressed.splice(0),[names[i]]);
    }
  }
});

test("a key does nothing when there is nothing for it, and says so",()=>{
  const pressed=[];
  shown=[button(pressed,"Look up")];
  nameHand();
  assert.equal(useHand("z"),false);
  assert.equal(useHand("q"),false);
  assert.deepEqual(pressed,[]);
});
