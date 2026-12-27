// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";

/** As much of a page as the buttons beside a ring need. */
const node=()=>({hidden:false,dataset:{},children:[],className:"",textContent:"",classList:{toggle() {}},
  append(...more) { this.children.push(...more); },replaceChildren(...all) { this.children=all; },querySelectorAll:()=>[]});
const box=node();
globalThis.document={activeElement:null,createElement:node,getElementById:()=>box};
const { setupDoors }=await import("../src/client/doors.ts");

const words=one=>[one.textContent,...one.children.map(words)].join(" ");
const nothing=()=>{}, doors=setupDoors({send:nothing,expect:nothing,pack:nothing,look:async()=>false});
const see=you=>{ doors.draw({role:"hiker",...you}); return box.hidden ? null : words(box); };

test("a ring says so when nothing behind it is ready, and only while somebody stands there",()=>{
  assert.equal(see({}),null);
  assert.match(see({ring:[]}),/The ring is cold/);
  assert.equal(see({}),null);
  assert.match(see({ring:[]}),/not ready yet/);
  assert.equal(see({role:"snake",ring:[]}),null);
  assert.doesNotMatch(see({ring:[{to:"valley",name:"the valley",open:true,here:0}]}),/cold|not ready/);
});
