// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {setupGuide,TIPS} from "../src/client/guide.ts";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const page=read("public/index.html");

/** Just enough of a page for the guide, with a browser's memory. */
function open(memory=new Map()) {
  const nodes=new Map();
  const node=id=>{
    if (!nodes.has(id)) nodes.set(id,{hidden:true,textContent:"",showModal() {},close() {}});
    return nodes.get(id);
  };
  globalThis.document={getElementById:node,querySelectorAll:()=>[]};
  globalThis.localStorage={getItem:key=>memory.get(key) ?? null,setItem:(key,value)=>memory.set(key,value)};
  const guide=setupGuide();
  guide.begin();
  return {guide,node,memory,title:()=>node("tip").hidden ? null : node("tip-title").textContent};
}
const you=(more={})=>({role:"hiker",bites:0,legend:{nerve:1},...more});

test("tips take turns, and each is shown once in a browser",()=>{
  const {guide,node,memory,title}=open();
  guide.watch(you());
  guide.hear({type:"find"},"hiker");
  assert.equal(title(),TIPS.hiker[0]);
  node("tip-done").onclick();
  assert.equal(title(),TIPS["find-hiker"][0]);
  node("tip-done").onclick();
  assert.equal(title(),null);
  guide.watch(you({bites:1}));
  assert.equal(title(),TIPS.bite[0]);
  guide.stop();
  const later=open(memory);
  later.guide.watch(you());
  assert.equal(later.title(),null);
  later.node("tips-again").onclick();
  later.guide.watch(you());
  assert.equal(later.title(),TIPS.hiker[0]);
  later.guide.stop();
});

test("the game goes on where a browser keeps nothing",()=>{
  const {guide,title}=open();
  globalThis.localStorage={getItem() { throw Error("blocked"); },setItem() { throw Error("blocked"); }};
  guide.watch(you({role:"snake"}));
  assert.equal(title(),TIPS.snake[0]);
  guide.stop();
});

test("the page has every part the guide uses, and says what the server does",()=>{
  for (const [,id] of read("src/client/guide.ts").matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(page.includes('id="'+id+'"'),id);
  assert.ok(page.match(/how-open/g).length>=3);
  const goods=read("server/src/game/goods.rt"), legend=read("server/src/game/legend.rt");
  assert.match(page,/60 finds in 10 sets/);
  assert.equal(goods.match(/ pet: "/g).length,10);
  assert.match(page,/from 1 up to 3 times/);
  assert.match(legend,/3\.0 \+ 0\.5 \* self\.perk\("nerve"\)/);
  assert.match(page,/only a quarter of them are saved/);
  assert.match(legend,/let keep = 0\.25 \+/);
});
