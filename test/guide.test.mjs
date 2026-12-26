// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {createTurns} from "../src/client/calm.ts";
import {setupGuide} from "../src/client/guide.ts";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const page=read("server/src/page/how.rt"), ids=read("src/client/page.ts");
const tip=(id,title)=>({type:"tip",id,title,text:"Walk over it."});

/** Just enough of a page for the guide, with a browser's memory. */
function open(storage={getItem:()=>null,removeItem() {}}) {
  const nodes=new Map();
  const node=id=>{
    if (!nodes.has(id)) nodes.set(id,{hidden:true,textContent:"",showModal() {},close() {}});
    return nodes.get(id);
  };
  globalThis.document={getElementById:node,querySelectorAll:()=>[]};
  globalThis.localStorage=storage;
  const sent=[], turns=createTurns(), guide=setupGuide(turns,message=>sent.push(message),()=>where.world);
  let now=0, held=false;
  const where={world:"valley"};
  guide.begin();
  return {guide,node,sent,where,hold(on) { held=on; },title(later=100) {
    turns.tick(now+=later,held);
    return node("tip").hidden ? null : node("tip-title").textContent;
  }};
}

test("tips take turns, and the server hears of each one that was read",()=>{
  const {guide,node,sent,title}=open();
  guide.hear(tip("hiker","Look for glints"));
  guide.hear(tip("find-hiker","In your pack"));
  assert.equal(title(),"Look for glints");
  node("tip-done").onclick();
  assert.equal(title(),"In your pack");
  assert.deepEqual(sent,[{type:"read",tips:["hiker"]}]);
  // It goes by itself.
  for (let i=0;i<100;i++) title();
  assert.equal(title(),null);
  assert.deepEqual(sent[1],{type:"read",tips:["find-hiker"]});
});

test("whoever has done what a tip is about is not told a second time",()=>{
  const {guide,sent,title,hold}=open();
  guide.hear(tip("find-hiker","In your pack"));
  // Something put it aside before it was read.
  assert.equal(title(),"In your pack");
  hold(true);
  assert.equal(title(),null);
  guide.hear({type:"bank",lost:1});
  assert.deepEqual(sent,[]);
  guide.hear({type:"bank",lost:0});
  assert.deepEqual(sent,[{type:"read",tips:["find-hiker"]}]);
  hold(false);
  assert.equal(title(),null);
  // What nobody has seen yet is still told, and what is up is read to its end.
  guide.hear({type:"find"});
  guide.hear(tip("hiker","Look for glints"));
  assert.equal(title(),"Look for glints");
  guide.hear({type:"find"});
  assert.equal(title(),"Look for glints");
});

test("a tip about a world goes when somebody leaves it, unread",()=>{
  const {guide,sent,where,title}=open();
  guide.hear({...tip("gray","Somebody chose this gray"),world:"gray"});
  // The page hears of it a moment before it hears where the player is.
  assert.equal(title(),"Somebody chose this gray");
  where.world="gray";
  assert.equal(title(),"Somebody chose this gray");
  guide.hear(tip("nerve","Your nerve is rising"));
  guide.hear({...tip("air","This is your air"),world:"gray"});
  where.world="hither";
  assert.equal(title(),"Your nerve is rising");
  for (let i=0;i<100;i++) title();
  assert.deepEqual(sent,[{type:"read",tips:["nerve"]}]);
});

test("a tip that waited for its turn in one world is not shown in the next",t=>{
  const {guide,where,title}=open(), heard=performance.now();
  where.world="gray";
  guide.hear(tip("nerve","Your nerve is rising"));
  assert.equal(title(),"Your nerve is rising");
  guide.hear({...tip("gray","Somebody chose this gray"),world:"gray"});
  where.world="hither";
  t.mock.method(performance,"now",()=>heard+5000);
  for (let i=0;i<100;i++) assert.notEqual(title(),"Somebody chose this gray");
});

test("what a browser remembered is told once, and not shown again",()=>{
  const memory=new Map([["trail-tips",'["hiker","bank"]']]);
  const {guide,sent,title}=open({getItem:key=>memory.get(key) ?? null,removeItem:key=>memory.delete(key)});
  assert.deepEqual(sent,[{type:"read",tips:["hiker","bank"]}]);
  assert.equal(memory.size,0);
  guide.hear(tip("hiker","Look for glints"));
  assert.equal(title(),null);
  guide.hear(tip("nerve","Your nerve is rising"));
  assert.equal(title(),"Your nerve is rising");
});

test("the game goes on where a browser keeps nothing",()=>{
  const blocked=()=>{ throw Error("blocked"); }, {guide,title}=open({getItem:blocked,removeItem:blocked});
  guide.hear(tip("snake","Hunt from cover"));
  assert.equal(title(),"Hunt from cover");
});

test("the page has every part the guide uses, and says what the server does",()=>{
  for (const [,id] of read("src/client/guide.ts").matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(ids.includes('"'+id+'"'),id);
  for (const part of ["gate","dialogs"]) assert.match(read("server/src/page/"+part+".rt"),/how-open/);
  const legend=read("server/src/game/legend.rt");
  assert.match(page,/from 1 up to 3 times/);
  assert.match(legend,/3\.0 \+ 0\.5 \* self\.perk\("nerve"\)/);
  assert.match(page,/only a quarter of them are saved/);
  assert.match(legend,/fn kept_share[^}]+0\.25 \+/);
});
