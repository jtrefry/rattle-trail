// SPDX-License-Identifier: MIT

// Somebody new has room to look about, and nothing that they do is lost.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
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
  cards.add("","Helped a hiker","",undefined,"valley");
  cards.add("place","Discovered Cedar Run","");
  cards.add("","A jay feather","New","jay");
  turns.tick(0,false);
  turns.enter("plume");
  cards.enter("plume");
  for (let now=0;now<3000;now+=100) turns.tick(now,false);
  assert.deepEqual(log,["a secret","-","a rank","-","Plume","-"]);
  assert.deepEqual(cards.tick(0,false).map(card=>card.title),["A jay feather","Discovered Cedar Run"]);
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
  // Whoever walks at the edge of it does not see the words change with each step.
  const words=x=>stag(x,{got:12}).replace(/^.*? m · | · \d.*$/g,"");
  assert.deepEqual([5.8,6.4,5.9,6.6,6.9,6.4,5.9,6.4].map(words),[..."WWWWCCWW"].map(one=>one==="W" ? "Walk with it" : "It waits. Come, walk with it"));
  assert.deepEqual([8.9,9.5,9.9,9.5].map(words).map(one=>one.startsWith("Go up")),[false,false,true,true]);
});

test("whoever has gathered all the amber is not sent to an empty place",()=>{
  const rush=more=>{ const {way,note}=omenLine({kind:"rush",name:"Amber Rush",left:60000,x:18,z:0,got:3,need:30,held:0,motes:[[1,0,-4,0,0]],tells:[],...more},{x:0,z:0},0); return way+note; };
  assert.equal(rush(),"↑ 4 m · Gathered 3");
  assert.match(rush({motes:[]}),/18 m · Gathered 3$/);
  assert.equal(rush({motes:[],got:30}),"You have all 30 pieces · There is no more to find here");
});

/** Just enough of a page for the parts of the screen, and a clock that the test moves. */
async function page(t,met=[],early=true) {
  const nodes=new Map(), sent=[], told=[];
  let now=1000, dialog=null;
  const node=id=>nodes.get(id) ?? nodes.set(id,{id,later:false,hidden:false,dataset:{},classList:{add() {},remove() {},contains:()=>false},closest:()=>null,close() {},toggleAttribute(name,on) { this.later=on; }}).get(id);
  globalThis.document={getElementById:node,querySelector:()=>dialog};
  const real=performance.now;
  performance.now=()=>now;
  t.after(()=>{ performance.now=real; delete globalThis.document; });
  const {createFirstWalk}=await import("../src/client/first-walk.ts");
  const first=createFirstWalk({tell:title=>told.push(title),hint() {},send:message=>sent.push(...message.parts)});
  const view={hikers:[],playing:{hikers:1,snakes:0}}, you={id:"a",x:0,z:0,bites:0,total:0,role:"hiker",legend:{satchel:[],nerve:1}};
  first.begin(()=>{});
  if (met) first.saw({type:"met",parts:met,early});
  first.watch(you,view);
  return {first,node,sent,told,you,view,open(on) { dialog=on ? {} : null; },
    /** Let seconds pass, and give back what came, and when. */
    pass(seconds) { const came=[]; for (let i=0;i<seconds*4;i++) { now+=250; const before=sent.length; first.watch(you,view); for (const id of sent.slice(before)) came.push([id,Math.round(now/1000)]); } return came; }};
}

test("what somebody has met is there on the next walk, and nothing else",async t=>{
  const {first,node,sent}=await page(t);
  assert.equal(node("map-btn").later,true);
  first.knows("m");
  assert.deepEqual([node("map-btn").later,sent],[false,["map"]]);
  // Another trip, perhaps on another screen: the server knows.
  first.begin(()=>{});
  first.saw({type:"met",parts:["map"],early:false});
  assert.deepEqual([node("map-btn").later,node("journal-btn").later],[false,true]);
  assert.equal(first.early(),false);
  node("menu-all").onclick();
  assert.deepEqual([node("journal-btn").later,node("menu-all").hidden,sent.at(-1)],[false,true,"all"]);
});

test("whoever is not new has everything from the start",async t=>{
  const {first,node,you,view}=await page(t,null);
  assert.deepEqual([node("map-btn").later,node("tasks").dataset.most,first.has("rank"),first.rest()],[false,"all",true,0]);
  first.watch(you,view);
  assert.equal(first.keeps({type:"rank"}),false);
});

test("after the first find is safe, one new thing comes at a time, for a long time",async t=>{
  const {first,pass,you,open,told}=await page(t);
  first.keeps({type:"rank",rank:2});
  you.legend.satchel=[1];
  you.total=120;
  pass(60);
  first.saw({type:"bank",finds:[]});
  you.legend.satchel=[];
  open(true);
  assert.deepEqual(pass(100),[],"nothing comes behind an open journal");
  open(false);
  const came=pass(1500), times=came.map(([,at])=>at), names=came.map(([id])=>id);
  for (let i=1;i<times.length;i++) if (names[i]!=="all") assert.ok(times[i]-times[i-1]>=49,names[i]+" came "+(times[i]-times[i-1])+" s after "+names[i-1]);
  assert.ok(names.indexOf("request")<names.indexOf("points") && names.indexOf("points")<names.indexOf("requests"),names.join());
  assert.deepEqual(told,["Rank 2"]);
});

test("the page and the server have the same list of parts",()=>{
  const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
  const ours=[...read("src/client/first-walk.ts").matchAll(/^  \{id:"([a-z]+)"/gm)].map(([,id])=>id), theirs=read("server/src/game/newcomer.rt").match(/const PARTS[^=]*= \[([^\]]*)\]/)[1].match(/[a-z]+/g);
  assert.deepEqual([...ours,"all"].sort(),theirs.sort());
});
