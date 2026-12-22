// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { BANKS, Fishery, checkPan, CAST_MS, COOK_MS, REEL_MS, TUG_MS, publicLine } from "../src/fishing.js";
import { CABINS, HOLLOW_LOGS, blocked, inWater, protectedHiker } from "../src/layout.js";
import { stride } from "../src/stride.js";
import { fissures, fissureAt, takeCover, exitPassage, TRANSIT_MS } from "../src/passages.js";
import { Trail } from "../src/trail.js";

const shore=()=>({x:33,z:40,role:"hiker",bites:0,kit:{rod:true}});
const cast={job:"cast",dx:1,dz:0};

test("three trail approaches require the tools, three separate strokes, flax and crafting",()=>{
  for (const bank of BANKS) {
    const p={...shore(),...bank.willow,kit:{cuts:0}};
    const water=new Fishery();
    const act=(job,t)=>water.act(p,{...cast,job},t);
    act("chop",0);
    assert.equal(p.kit.cuts,0);
    Object.assign(p,bank.tools);
    act("tools",100);
    Object.assign(p,bank.willow);
    act("chop",1100);
    act("chop",1101);
    assert.equal(p.kit.cuts,1);
    act("chop",2100);
    act("chop",3100);
    act("craft",4100);
    assert.ok(!p.kit.rod);
    Object.assign(p,bank.flax);
    act("cut",5100);
    act("craft",6100);
    assert.ok(!p.kit.rod);
    act("twist",6100);
    assert.ok(p.kit.twine);
    act("craft",7200);
    assert.ok(!p.kit.rod);
    act("craft",8400);
    assert.ok(p.kit.rod);
    p.z=bank.tools.z+1.05;
    act("cast",8500);
    assert.ok(!p.line);
    act("cast",10000);
    assert.ok(inWater(p.line.x,p.line.z));
  }
});

test("the float waits for a real fish and the reel yields only a raw trout",()=>{
  const water=new Fishery(),p=shore();
  water.act(p,cast,0);
  for(let now=0;now<=15000 && !p.line.fish;now+=100) water.advance(now);
  const {fish,until}=p.line;
  assert.ok(fish && Math.hypot(p.line.x-fish.x,p.line.z-fish.z)<.49);
  assert.ok(until-TUG_MS>=CAST_MS+2200);
  assert.equal(publicLine(p,until-TUG_MS).tug,1400);
  water.advance(until-1);
  assert.ok(!p.line.reel);
  water.advance(until);
  assert.ok(p.line.reel && !p.kit.meal);
  water.advance(until+REEL_MS);
  assert.equal(p.kit.meal,"raw");
  assert.ok(!p.kit.fedUntil && !p.line && !fish.owner);
  assert.ok(!water.visible(p,until+REEL_MS).some(f=>f.id===fish.id));
});

test("raw salmon needs an uninterrupted cook at a cabin and an explicit meal",()=>{
  for (const cabin of CABINS) {
    const water=new Fishery(),p=shore();
    p.kit.meal="raw";
    p.kit.species="salmon";
    water.act(p,{job:"eat"},50);
    water.act(p,{job:"cook"},100);
    assert.ok(!p.kit.fedUntil && !p.kit.cooking);
    Object.assign(p,cabin);
    water.act(p,{job:"cook"},200);
    p.z+=4;
    checkPan(p,400);
    Object.assign(p,cabin);
    checkPan(p,5000);
    assert.equal(p.kit.meal,"raw");
    water.act(p,{job:"cook"},5100);
    checkPan(p,5100+COOK_MS);
    assert.equal(p.kit.meal,"cooked");
    assert.ok(!p.kit.fedUntil);
    water.act(p,{job:"eat"},9000);
    assert.equal(p.kit.fedUntil,54000);
    water.act(p,{job:"eat"},9300);
    assert.equal(p.kit.fedUntil,54000);
    const start=stride(null,0,false);
    assert.equal(stride(start,100,true,true).ms,11950);
    assert.equal(stride(start,100,true,false).ms,11900);
    assert.equal(p.bites,0);
  }
});

test("an onshore bite scatters fish farther and longer than a splash, without beaching them",()=>{
  const water=new Fishery();
  const fish=water.fish[25];
  Object.assign(fish,{x:39,z:15});
  const shore={x:33,z:15};
  water.advance(100);
  water.noise(shore,100);
  assert.equal(fish.scared,0);
  water.noise({x:38,z:15},100);
  const quiet=fish.scared;
  water.noise(shore,100,true);
  assert.ok(fish.scared>quiet);
  water.advance(300);
  assert.ok(fish.x>39);
  for(let t=400;t<6000;t+=100) {
    water.advance(t);
    assert.ok(water.fish.every(f=>inWater(f.x,f.z)));
  }
});

function hooked() {
  const saved=new Map();
  const storage={get:k=>structuredClone(saved.get(k)),put:(k,v)=>saved.set(k,structuredClone(v)),transaction:fn=>fn(storage)};
  const game=new Trail({storage},{});
  const p={...shore(),ws:{send(){}},id:"angler",wallet:"0x"+"1".repeat(40)};
  const snake={x:37.6,z:40,role:"snake",wallet:"0x"+"2".repeat(40),id:"snake",snake:{stage:"adult"},score:0,ws:{send(){}}};
  game.sendView=()=>{};
  game.fishery.act(p,cast,0);
  game.advanceFishing(700);
  assert.ok(!snake.latched && !p.line.snake);
  game.fishery.act(snake,{job:"latch"},800);
  assert.equal(snake.latched,p);
  return {game,p,snake};
}

test("snake latch is optional, private, and hits only the angler once after the reel",async()=>{
  const {game,p,snake}=hooked();
  const bystander={...shore(),x:33.4,id:"other"};
  game.players.set("bystander",bystander);
  assert.deepEqual(Object.keys(publicLine(p,800)).sort(),["age","reel","tug","x","z"]);
  assert.equal(publicLine(p,800).tug,TUG_MS);
  game.advanceFishing(2200);
  game.advanceFishing(2700);
  assert.equal(p.bites,0);
  assert.ok(snake.x>34 && snake.x<37);
  game.advanceFishing(3300);
  game.advanceFishing(5500);
  assert.equal(p.bites,1);
  assert.equal(bystander.bites,0);
  await snake.banking;
  assert.equal(snake.score,50);
  assert.ok(!p.line && !snake.latched && !p.kit.meal);
});

test("dropping the line, moving, detaching or disconnecting cancels the ambush",()=>{
  for (const action of ["release","move","detach","disconnect"]) {
    const {game,p,snake}=hooked();
    if (action==="move") game.move(p,{x:32,z:40},1300);
    else if (action==="disconnect") game.fishery.leave(snake);
    else game.fishery.act(action==="detach" ? snake : p,{job:"release"},1300);
    game.advanceFishing(4200);
    assert.ok(!p.line && !snake.latched && p.bites===0);
  }
});

test("cabins keep the doorway clear and protect departing hikers briefly",()=>{
  const game=new Trail({storage:{}},{});
  for (const c of CABINS) {
    const p={...shore(),...c,z:c.z+1.68};
    assert.ok(protectedHiker(p,0));
    for(const d of [0,2,2.99]) assert.ok(blocked(c.x,c.z+d,"snake"));
    assert.ok(!blocked(c.x,c.z+3.04,"snake"));
    game.move(p,{x:c.x,z:c.z+2.6},1000);
    assert.ok(p.z>c.z+1.75);
    assert.ok(protectedHiker(p,5000));
    for(let t=5000;t<=5500 && p.z<c.z+3;t+=100) game.move(p,{x:c.x,z:c.z+4},t);
    assert.ok(p.z>=c.z+3);
    assert.ok(protectedHiker(p,p.safeUntil-1));
    assert.equal(protectedHiker(p,p.safeUntil),false);
  }
});

test("each hollow supports concealment, traversal and an outward bite from either end",()=>{
  const game=new Trail({storage:{}},{});
  assert.ok(HOLLOW_LOGS.length>=5);
  for (const log of HOLLOW_LOGS) for (const side of [1,-1]) {
    const s={x:log.x-side*1.87,z:log.z,snake:{stage:"adult"},role:"snake",ws:{send(){}}};
    takeCover(s,1000);
    assert.ok(s.hollow && s.hidden);
    for(let n=0;n<10;n++) game.move(s,{x:s.x+side,z:s.z},1000+n*120);
    game.jumpBite(s,{dx:-side,dz:0});
    assert.ok(s.hollow && !s.jumpUntil);
    game.jumpBite(s,{dx:side,dz:0});
    assert.ok(!s.hidden && !s.hollow && s.jumpUntil);
    assert.ok((s.x-log.x)*side>1.8 && !blocked(s.x,s.z,"snake"));
  }
});

test("six underground shortcuts work both ways, with a transit delay and hiker exclusion",()=>{
  assert.equal(fissures.length,12);
  for(const f of fissures) {
    const p={x:f.x,z:f.z,role:"hiker",snake:{stage:"adult"}};
    assert.equal(fissureAt(p),f);
    takeCover(p,1000);
    assert.ok(!p.passage);
    p.role="snake";
    takeCover(p,1000);
    exitPassage(p,1000+TRANSIT_MS-1);
    assert.ok(p.passage && p.hidden);
    exitPassage(p,1000+TRANSIT_MS);
    assert.equal(fissureAt(p).id,f.to.id);
    assert.ok(!p.passage && !p.hidden && !blocked(p.x,p.z,"snake"));
  }
});
