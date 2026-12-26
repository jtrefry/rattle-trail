// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A key does what the button with its name on it does, and nothing else.
import test from "node:test";
import assert from "node:assert/strict";

let shown=[], first={};
globalThis.document={
  querySelectorAll:what=>what.includes("kbd") ? shown.map(one=>one.key) : first[what] ?? (what.includes("#doors") ? shown : []),
};
const { nameHand, useHand }=await import("../src/client/press.ts");

function button(pressed,name) {
  const one={click:()=>pressed.push(name)};
  one.key={textContent:"",hidden:false,parentElement:one};
  return one;
}
const letters=()=>shown.map(({key})=>key.hidden ? "" : key.textContent);

test("two buttons never share a key, whatever is at hand",()=>{
  const names=["Unfold it","Climb down your rope","Pull Bee up"];
  for (let many=0;many<=names.length;many++) {
    const pressed=[];
    shown=names.slice(0,many).map(name=>button(pressed,name));
    nameHand();
    const keys=letters();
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

test("a friend who runs out of air comes first, and the rest keep their order",()=>{
  const pressed=[], [tank,jar,air]=shown=["Take the tank","Take a jar","Share your air"].map(name=>button(pressed,name));
  first={"#acts .urgent":[air]};
  nameHand();
  assert.deepEqual(letters(),["Z","","F"]);
  useHand("f"); useHand("z");
  assert.deepEqual(pressed,["Share your air","Take the tank"]);
  first={};
  nameHand();
  assert.deepEqual([tank,jar,air].map(({key})=>key.hidden),[false,false,true]);
});
