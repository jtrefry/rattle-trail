// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Somebody new has room to look about, and nothing that they do is lost.
import assert from "node:assert/strict";
import test from "node:test";
import {createCards,createTurns} from "../src/client/calm.ts";
import {soFar} from "../src/client/first-walk.ts";
import {omenLine} from "../src/client/omens.ts";

const message=(name,log,more={})=>({ms:1000,draw:()=>log.push(name),erase:()=>log.push("-"),...more});

test("on a first walk it is quiet for a while after each message",()=>{
  const log=[], turns=createTurns(), tick=now=>turns.tick(now,false,false,turns.free(now)+9000);
  turns.say(message("one",log));
  turns.say(message("two",log));
  for (let now=0;now<=1100;now+=100) tick(now);
  assert.deepEqual(log,["one","-"]);
  for (let now=1200;now<9900;now+=100) tick(now);
  assert.deepEqual(log,["one","-"]);
  for (let now=9900;now<10500;now+=100) tick(now);
  assert.deepEqual(log,["one","-","two"]);
});

test("what helps at once, and what somebody asked for, does not wait for that",()=>{
  for (const how of ["now","soon"]) {
    const log=[], turns=createTurns(), tick=now=>turns.tick(now,false,false,turns.free(now)+9000);
    turns.say(message("one",log));
    for (let now=0;now<=1100;now+=100) tick(now);
    turns.say(message("two",log,{[how]:true}));
    tick(1200);
    assert.deepEqual(log,["one","-","two"],how);
  }
});

test("on a first walk there is one card at a time, the oldest first, and a find is there at once",()=>{
  const cards=createCards(), titles=(now,quiet)=>cards.tick(now,false,false,quiet).map(card=>card.title);
  cards.add("","First","");
  cards.add("","Second","");
  assert.deepEqual(titles(0,0),["First"]);
  let now=0;
  while (titles(now,Math.max(cards.free(now),0)+9000).length) now+=100;
  const over=now;
  cards.add("rarity-1","A jay feather","New","jay");
  assert.deepEqual(titles(over+100,over+9000),["A jay feather"]);
  now=over+100;
  while (titles(now,cards.free(now)+9000).length) now+=100;
  assert.deepEqual(titles(now+8000,cards.free(now+8000)+9000),[]);
  assert.deepEqual(titles(now+9200,cards.free(now+9200)+9000),["Second"]);
});

test("what is about one world stays there",()=>{
  const log=[], turns=createTurns(), cards=createCards();
  turns.say(message("a secret",log,{now:true,world:"valley"}));
  turns.say(message("a trailhead",log,{world:"valley"}));
  turns.say(message("a rank",log));
  turns.say(message("Plume",log,{world:"plume"}));
  cards.add("","Discovered Cedar Run","",undefined,"valley");
  cards.add("","A jay feather","New","jay");
  turns.tick(0,false);
  turns.enter("plume");
  cards.enter("plume");
  for (let now=0;now<3000;now+=100) turns.tick(now,false);
  assert.deepEqual(log,["a secret","-","a rank","-","Plume","-"]);
  assert.deepEqual(cards.tick(0,false).map(card=>card.title),["A jay feather"]);
});

test("what somebody did before their first bank is told in one message",()=>{
  const rank=rank=>({type:"rank",rank,title:"",newTitle:false,amber:0});
  assert.deepEqual(soFar([rank(2),rank(3),{type:"contract"},{type:"contract"},{type:"feat"}]),{title:"Rank 3",detail:"2 requests answered and one feat. Your journal has all of it."});
  assert.deepEqual(soFar([{type:"feat"}]),{title:"Well walked",detail:"One feat. Your journal has all of it."});
  assert.deepEqual(soFar([rank(2)]),{title:"Rank 2",detail:"Your journal has all of it."});
});

test("the line about the stag says how to walk with it",()=>{
  const stag=(x,more={})=>{
    const {way,note}=omenLine({kind:"stag",name:"The Ghost Stag",left:90000,x,z:0,got:0,need:40,held:0,motes:[],tells:[],...more},{x:0,z:0},0);
    return way+note;
  };
  assert.match(stag(30),/30 m · Go up to it slowly, and it waits$/);
  assert.match(stag(5),/5 m · Walk with it. It likes company$/);
  assert.match(stag(5,{got:12}),/5 m · Walk with it · 12\/40 s$/);
  // It stands there, and no time counts.
  assert.match(stag(7,{got:12}),/7 m · It waits\. Come, walk with it · 12\/40 s$/);
  assert.match(stag(12,{got:12,held:1}),/12 m · It took fright\. Go slowly, and it waits · 12\/40 s$/);
  assert.match(stag(5,{got:40}),/gave you a gift/);
});

test("what is on the screen is still there after the page is opened again, and in the next run",async()=>{
  const nodes=new Map(), kept=new Map();
  const node=id=>nodes.get(id) ?? nodes.set(id,{id,later:false,hidden:false,classList:{add() {},remove() {}},closest:()=>null,close() {},toggleAttribute(name,on) { this.later=on; }}).get(id);
  globalThis.document={getElementById:node};
  globalThis.sessionStorage={getItem:key=>kept.get(key) ?? null,setItem:(key,value)=>kept.set(key,value)};
  const {createFirstWalk}=await import("../src/client/first-walk.ts");
  const view={hikers:[],playing:{hikers:1,snakes:0}}, you={x:0,z:0,bites:0,role:"hiker",legend:{fresh:true,satchel:[],nerve:1}};
  const open=()=>{ const first=createFirstWalk({tell() {},hint() {}}); first.begin(()=>{}); first.watch(you,view); return first; };
  const first=open();
  assert.equal(node("map-btn").later,true);
  first.knows("m");
  assert.equal(node("map-btn").later,false);
  first.begin(()=>{});
  first.watch(you,view);
  assert.equal(node("map-btn").later,false);
  open();
  assert.deepEqual([node("map-btn").later,node("journal-btn").later],[false,true]);
  node("menu-all").onclick();
  open();
  assert.deepEqual([node("journal-btn").later,node("menu-all").hidden],[false,true]);
  delete globalThis.document;
  delete globalThis.sessionStorage;
});
