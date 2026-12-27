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
  // Somebody with a find in the pack, on whichever world.
  const where={world:"valley",you:{},view:{},points:1};
  const seen=()=>({you:{role:"hiker",x:0,z:0,bites:1,legend:{satchel:[1],nerve:1.5,glints:[[1,3,0,0,"jay"]]},...(where.world==="valley" ? {} : {there:{id:where.world,haven:false,dials:[0],gauge:{clear:false}}}),...where.you},view:{snakes:[],hikers:[],...where.view}});
  const sent=[], turns=createTurns(), guide=setupGuide(turns,message=>sent.push(message),seen,()=>where.points);
  let now=0, held=false;
  guide.begin();
  return {guide,node,sent,where,hold(on) { held=on; },title(later=100,danger=false) {
    turns.tick(now+=later,held || danger,danger);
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
  // Nor is somebody who was home before the tip had its turn.
  hold(true);
  guide.hear(tip("find-far","In your pack"));
  guide.hear({type:"bank",lost:0});
  hold(false);
  assert.equal(title(),null);
  assert.deepEqual(sent.slice(1),[{type:"read",tips:["find-far"]}]);
  // What nobody has seen yet is still told, and what is up is read to its end.
  guide.hear({type:"find"});
  guide.hear(tip("hiker","Look for glints"));
  assert.equal(title(),"Look for glints");
  guide.hear({type:"find"});
  assert.equal(title(),"Look for glints");
});

test("a tip goes when somebody does what it says, and counts as read",()=>{
  const {guide,sent,title}=open();
  guide.hear(tip("stove","The stove in here is hot"));
  assert.equal(title(),"The stove in here is hot");
  guide.done("another");
  assert.equal(title(),"The stove in here is hot");
  guide.done("stove");
  assert.equal(title(),null);
  assert.deepEqual(sent.at(-1),{type:"read",tips:["stove"]});
});

test("whoever does it before the tip has its turn is not told how",()=>{
  const {guide,sent,title}=open();
  guide.hear(tip("stove","The stove in here is hot"));
  guide.done("stove");
  guide.done("stove");
  assert.equal(title(),null);
  assert.deepEqual(sent,[{type:"read",tips:["stove"]}]);
});

test("a tip about a world goes when somebody leaves it, unread",t=>{
  const {guide,sent,where,title}=open(), heard=performance.now();
  guide.hear({...tip("gray","Somebody chose this gray"),world:"gray"});
  // The page hears of it a moment before it hears where the player is.
  assert.equal(title(),"Somebody chose this gray");
  where.world="gray";
  assert.equal(title(),"Somebody chose this gray");
  guide.hear(tip("nerve","Your nerve is rising"));
  guide.hear({...tip("air","This is your air"),world:"gray"});
  where.world="hither";
  t.mock.method(performance,"now",()=>heard+5000);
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

/** What each tip is about, and a moment when that is over: for a hiker with one bite, one find, and one craft point. */
const OVER={
  hiker:{you:{legend:{satchel:[1],nerve:1.5,glints:[[1,60,0,0,"jay"]]}}}, snake:{you:{role:"hiker"}},
  "find-hiker":{you:{legend:{satchel:[],nerve:1.5}}}, "find-snake":{you:{role:"snake",legend:{satchel:[],nerve:1}}}, "find-far":{you:{legend:{satchel:[],nerve:1.5}}},
  bank:{later:70000}, nerve:{you:{legend:{satchel:[],nerve:2}}}, warning:{later:7000}, bite:{you:{bites:0}}, "bite-far":{you:{bites:0}},
  omen:{view:{omen:null}}, rank:{points:0}, air:{you:{role:"snake"}},
  "snake-ring":{you:{role:"hiker"}}, "vesper-heat":{you:{role:"hiker"}}, "vesper-shadow":{you:{role:"hiker"}},
};
const tips=[...read("server/src/game/tips.rt").split("#[cfg(test)]")[0].matchAll(/(role: SNAKE, \.\.)?tip\("([\w-]+)", "\w+", Where::(\w+)(?:\("(\w+)"\))?, "([^"]+)"/g)].map(([,snake,id,place,world,title])=>({role:snake ? "snake" : "hiker",id,place,world,title}));

test("no tip is shown when it is not true any more, and each comes again when it is",t=>{
  assert.ok(tips.length>=28,String(tips.length));
  for (const {role,id,place,world,title:name} of tips) {
    const {guide,node,sent,where,title}=open();
    const home=world ?? (place==="Far" ? "vesper" : "valley"), about={...tip(id,name),...(place==="Anywhere" ? {} : {world:home})};
    let clock=1000;
    const mock=t.mock.method(performance,"now",()=>clock);
    const set=over=>Object.assign(where,{world:home,points:1,...over,you:{role,...over.you},view:{...(id==="omen" ? {omen:{got:0,held:0,x:90,z:0}} : {}),...over.view}});
    set({});
    // Another one is up, and before its turn comes it is not true any more.
    guide.hear({type:"tip",id:"first",title:"First",text:"Wait."});
    assert.equal(title(),"First");
    guide.hear(about);
    const over=OVER[id] ?? (id.endsWith("-end") ? {you:{x:50}} : {world:"hall"===home ? "gray" : "hall"});
    set(over);
    clock+=over.later ?? 3000;
    node("tip-done").onclick();
    assert.equal(title(),null,id+" is shown when it is over");
    assert.ok(!sent.some(({tips})=>tips.includes(id)),id+" was not read");
    // Now it is true again.
    set({});
    guide.hear(about);
    assert.equal(title(),name,id);
    // It goes at once when it is over, if that is before anybody has read it.
    set(over);
    clock+=over.later ?? 3000;
    assert.equal(title(),null,id+" stays when it is over");
    mock.mock.restore();
  }
});

test("a rattle is said there and then, once, and never at camp",()=>{
  const {guide,where,title}=open();
  guide.hear(tip("nerve","Your nerve is rising"));
  assert.equal(title(100,true),null);
  guide.hear(tip("warning","That rattle is a snake"));
  guide.hear(tip("warning","That rattle is a snake"));
  assert.equal(title(100,true),"That rattle is a snake");
  where.world="vesper";
  where.you={there:{id:"vesper",haven:true,dials:[]}};
  assert.equal(title(),"Your nerve is rising");
});

test("nobody reads of other things in the middle of a great event, or of the dark to come in the dark",()=>{
  const {guide,where,title}=open();
  where.world="umbra";
  where.view={omen:{got:1,held:0,x:90,z:0}};
  guide.hear({...tip("umbra","Soon it will be dark"),world:"umbra"});
  assert.equal(title(),null);
  guide.hear({...tip("omen","A great event"),world:"umbra"});
  assert.equal(title(),"A great event");
  where.view={};
  assert.equal(title(),"Soon it will be dark");
  where.you={there:{id:"umbra",haven:false,dials:[1],gauge:{}}};
  assert.equal(title(),null);
  where.you={};
  assert.equal(title(),"Soon it will be dark");
});

/** A tip that takes 20 seconds. */
const long={type:"tip",id:"nerve",title:"Your nerve is rising",text:"x".repeat(180)};

test("what was on the screen for a moment counts as shown, also after a reload",()=>{
  const {guide,sent,title}=open();
  guide.hear(long);
  for (let i=0;i<23;i++) assert.equal(title(),long.title);
  assert.deepEqual(sent,[]);
  for (let i=0;i<4;i++) title();
  assert.deepEqual(sent,[{type:"read",tips:["nerve"]}]);
  // The connection drops, and the server has not heard it. The tip stays up, and is not told again.
  guide.begin(true);
  assert.equal(title(),long.title);
  assert.deepEqual(sent.slice(1),[{type:"read",tips:["nerve"]}]);
  guide.hear(long);
  let times=1, up=true;
  for (let i=0;i<600;i++) { const now=title()!==null; if (now && !up) times++; up=now; }
  assert.equal(times,1);
  assert.equal(sent.length,2);
});

test("whoever was interrupted sees the rest of a tip, and one that they have read does not come back",()=>{
  for (const [steps,again] of [[30,true],[110,false]]) {
    const {guide,title,hold}=open();
    guide.hear(long);
    for (let i=0;i<steps;i++) title();
    hold(true);
    assert.equal(title(),null);
    hold(false);
    assert.equal(title()===long.title,again,String(steps));
  }
});

test("a tip that keeps being cut off is told at most twice",()=>{
  const {guide,sent,title}=open();
  // One bite, and a snake that comes and goes.
  guide.hear({type:"tip",id:"stove",title:"The stove",text:"It is hot."});
  title(); title(100,true); title();
  assert.deepEqual(sent,[{type:"read",tips:["stove"]}]);
});

test("whoever picks something up needs nobody to tell them that it glints",()=>{
  const {guide,sent,title,hold}=open();
  hold(true);
  guide.hear(tip("hiker","Something glints"));
  guide.hear({type:"find"});
  hold(false);
  assert.equal(title(),null);
  assert.deepEqual(sent,[{type:"read",tips:["hiker"]}]);
});

test("a tip that was almost read before somebody left is not told again",()=>{
  const {guide,sent,where,title}=open();
  where.world="gray";
  guide.hear({...tip("gray","Somebody chose this gray"),world:"gray"});
  // It takes 4000 ms, and 90 more for each of 13 letters.
  title();
  title(4600);
  where.world="valley";
  assert.equal(title(),null);
  assert.deepEqual(sent,[{type:"read",tips:["gray"]}]);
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
  guide.hear(tip("hiker","Look for glints"));
  assert.equal(title(),"Look for glints");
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
