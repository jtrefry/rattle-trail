// SPDX-License-Identifier: MIT

// A key does what the button with its name on it does, and nothing else.
import test from "node:test";
import assert from "node:assert/strict";

let shown=[];
// Only as much of a page as the keys look at: the buttons at hand, in order, each with its classes.
const pick=what=>what.split(", ").flatMap(one=>{
  if (one.includes(":not([hidden])")) return [];
  const kind=/\.(\w+)$/.exec(one)?.[1];
  if (one.startsWith("#doors")) return [];
  return shown.filter(button=>kind ? button.kinds.includes(kind) : !button.kinds.includes("shares"));
});
globalThis.document={ querySelectorAll:what=>what.includes("kbd") ? shown.map(one=>one.key) : pick(what) };
const { nameHand, useHand }=await import("../src/client/press.ts");

function button(pressed,name,...kinds) {
  const one={kinds,dataset:{what:name},click:()=>pressed.push(name),matches:()=>kinds.includes("shares") && !kinds.includes("urgent")};
  one.key={textContent:"",hidden:false,parentElement:one};
  return one;
}
const letters=()=>shown.map(({key})=>key.hidden ? "" : key.textContent);
/** Nothing is at hand, so no key remembers anything. */
const nothing=()=>{ shown=[]; nameHand(); };

test("two buttons never share a key, whatever is at hand",()=>{
  const names=["Unfold it","Climb down your rope","Pull Bee up"];
  for (let many=0;many<=names.length;many++) {
    nothing();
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
  nothing();
  const pressed=[];
  shown=[button(pressed,"Look up")];
  nameHand();
  assert.equal(useHand("z"),false);
  assert.equal(useHand("q"),false);
  assert.deepEqual(pressed,[]);
});

test("a friend who runs out of air comes first, and one with enough comes last",()=>{
  nothing();
  const pressed=[], names=["Take the tank","Take a jar"].map(name=>button(pressed,name));
  shown=[...names,button(pressed,"air","shares","urgent")];
  nameHand();
  assert.deepEqual(letters(),["Z","","F"]);
  useHand("f"); useHand("z");
  assert.deepEqual(pressed,["air","Take the tank"]);
  nothing();
  shown=[button(pressed,"air","shares"),...names];
  nameHand();
  assert.deepEqual(letters(),["","F","Z"]);
});

test("a key goes on doing what it did, whoever comes near",()=>{
  nothing();
  const pressed=[], climb=button(pressed,"Climb up"), jar=button(pressed,"Take a jar"), air=button(pressed,"air","shares"), gasp=button(pressed,"air","shares","urgent");
  for (const [at,keys] of [[[climb],["F"]],[[air,climb],["Z","F"]],[[air,jar,climb],["","Z","F"]],[[gasp,jar,climb],["Z","","F"]],[[jar,climb],["Z","F"]],[[jar],["F"]],[[air],["F"]],[[air,climb],["Z","F"]]]) {
    shown=at;
    nameHand();
    assert.deepEqual(letters(),keys,at.map(one=>one.dataset.what).join());
  }
});
