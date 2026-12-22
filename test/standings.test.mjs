// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { Activity, bank, boards, boosted, walletProgress } from "../src/standings.js";
import { AMETHYST, needsStone, tracking } from "../src/field-guide.js";
import { Trail } from "../src/trail.js";
import { FINISHES } from "../src/layout.js";

const wallet="0x"+"a".repeat(40);
const second="0x"+"b".repeat(40);
const walker={wallet,name:"June",role:"hiker"};
const rattler={...walker,role:"snake"};

function game() {
  const data=new Map();
  const storage={
    get:key=>structuredClone(data.get(key)),
    put:(key,value)=>data.set(key,structuredClone(value)),
    transaction:action=>action(storage),setAlarm(){},
  };
  const trail=new Trail({storage},{RATTLE_ENV:"local",TRAIL_FAST:"1"});
  return {storage,trail};
}

async function join(trail,player,start=1) {
  const ws={deserializeAttachment:()=>({wallet:player.wallet}),send(){}};
  await trail.join(ws,{role:player.role,name:player.name,start,bonus:10000});
  return trail.playerFor(ws);
}

test("role offers count active wallet time once, with a neutral band and expiry",()=>{
  const activity=new Activity();
  const even={hiker:0,snake:0};
  for (let i=0;i<11;i++) {
    for (let j=0;j<20;j++) activity.record(walker,5000*i);
    activity.record({...rattler,wallet:second,drill:true},5000*i);
    activity.record({...rattler,wallet:second,finished:true},5000*i);
  }
  assert.deepEqual(activity.offer(55000),even);
  activity.record(walker,55000);
  assert.deepEqual(activity.offer(55000),{hiker:0,snake:25});
  for (let i=12;i<20;i++) activity.record(rattler,5000*i);
  assert.deepEqual(activity.offer(95000),{hiker:0,snake:5});
  activity.record(rattler,55000);
  assert.deepEqual(activity.offer(95000),even);
  for (let i=20;i<60;i++) activity.record(rattler,5000*i);
  assert.deepEqual(activity.offer(300000),{hiker:25,snake:0});
  assert.deepEqual(activity.offer(2100000),even);
});

test("a quoted bonus survives a changing population for one join and ignores client rates",async ()=>{
  const {trail}=game();
  const now=Date.now();
  for (let i=0;i<12;i++) trail.activity.record(walker,now-i*5000);
  const response=await trail.fetch(new Request("https://trail.local/practice-snakes",{
    headers:{"X-Trail-Wallet":wallet,"X-Role-Offer":"yes"},
  }));
  assert.equal((await response.json()).offer.snake,25);
  trail.activity=new Activity();
  const snake=await join(trail,rattler);
  assert.equal(snake.bonus,25);
  trail.scoreSnake(snake,null);
  await snake.banking;
  assert.equal(snake.score,boosted(10,25));
  assert.equal((await join(trail,rattler)).bonus,0);
  assert.equal((await join(trail,walker,3)).bonus,0);
});

test("points reveal only available missing patterns and do not confer the amethyst perk",()=>{
  const nests=[{clue:"gem-1"},{clue:"gem-3"},{clue:AMETHYST},{clue:AMETHYST}];
  const owned=["gem-1"],clues=["gem-3"];
  assert.deepEqual(walletProgress(299,[],owned,clues,nests).leads,[]);
  const journal=walletProgress(600,[],owned,clues,nests);
  assert.deepEqual(journal,{total:600,leads:[AMETHYST],next:600});
  const guide={owned,clues,earned:journal.leads};
  assert.ok(tracking({guide,collected:[]}).some(g=>g.id===AMETHYST));
  assert.ok(needsStone(guide,AMETHYST));
  assert.deepEqual(clues,["gem-3"]);
  assert.deepEqual(walletProgress(600,journal.leads,owned,clues,[{clue:"gem-4"}]).leads,[AMETHYST,"gem-4"]);
  assert.equal(nests.length,4);
});

test("snake bites pay once per wallet pair across reconnects with one failure assist and capped hunts",async ()=>{
  const {trail,storage}=game();
  const snake=await join(trail,rattler);
  const target=await join(trail,{...walker,wallet:second});
  trail.scoreSnake(snake,{...target,wallet});
  trail.scoreSnake(snake,{...target,drill:true});
  trail.scoreSnake(snake,{name:"Rowan"});
  assert.equal(snake.banking,undefined);
  trail.scoreSnake(snake,target);
  await snake.banking;
  assert.equal(snake.score,50);
  trail.drop(snake.ws);
  const rejoined=await join(trail,rattler);
  trail.scoreSnake(rejoined,target);
  await rejoined.banking;
  assert.equal(rejoined.score,0);
  target.bites=3;
  await trail.failRun(target);
  trail.scoreSnake(rejoined,target,true);
  await rejoined.banking;
  assert.equal(storage.get("total:"+wallet),75);
  for (let n=0;n<5;n++) {
    trail.scoreSnake(rejoined,null);
    await rejoined.banking;
  }
  assert.equal(storage.get("total:"+wallet),105);
  assert.equal(storage.get("rankings")[wallet].snake,105);
});

test("both roles bank to one total and unlock information without changing shared supply",async ()=>{
  const {storage,trail}=game();
  await trail.ensureWorld();
  const ids=trail.newborns.map(s=>s.id);
  assert.ok(ids.length);
  await bank(storage,rattler,200,trail.newborns);
  const hiker=await join(trail,walker);
  Object.assign(hiker,{x:FINISHES[0].x,z:FINISHES[0].z});
  await trail.finish(hiker);
  await trail.finish(hiker);
  assert.equal(hiker.total,300);
  assert.equal(hiker.journal.leads.length,1);
  assert.deepEqual(trail.newborns.map(s=>s.id),ids);
  assert.deepEqual(await trail.practiceSnakes(wallet),[]);
  const next=await join(trail,walker);
  assert.deepEqual(next.guide.earned,hiker.journal.leads);
  assert.ok(next.guide.hints[next.guide.earned[0]]);
  const other=await join(trail,{...walker,wallet:second});
  assert.deepEqual(other.guide.earned,[]);
  const scores=boards(storage.get("rankings"),trail.players.values(),wallet);
  assert.deepEqual(scores.total,[{name:"June",points:300,self:true}]);
  assert.equal(scores.hiker[0].points,100);
  assert.equal(scores.snake[0].points,200);
  assert.deepEqual(scores.run,[]);
});

test("this run excludes drills and completed runs and no board exposes an address",()=>{
  const active=[{...walker,score:55},{...rattler,score:70,wallet:second,name:"Lee"},
    {...walker,score:100,finished:true},{...walker,score:200,drill:true}];
  const ranks=boards({[wallet]:{...walker,hiker:300,snake:15,total:315}},active,wallet);
  assert.deepEqual(ranks.run,[{name:"Lee",points:70,self:false},{name:"June",points:55,self:true}]);
  assert.ok(!JSON.stringify(ranks).includes(wallet));
  assert.ok(!JSON.stringify(ranks).includes(second));
});

test("idle tabs, duplicate snakes and the hiker's own wallet cannot inflate a local crossing",async ()=>{
  const {trail}=game();
  const hiker=await join(trail,walker);
  const own=await join(trail,rattler);
  const opponent=await join(trail,{...rattler,wallet:second});
  const duplicate=await join(trail,{...rattler,wallet:second});
  const now=Date.now();
  own.activeAt=now;
  assert.equal(trail.liveSnakeCount(hiker,now),0);
  opponent.activeAt=duplicate.activeAt=now;
  assert.equal(trail.liveSnakeCount(hiker,now),1);
  assert.equal(trail.liveSnakeCount(hiker,now+60000),0);
});
