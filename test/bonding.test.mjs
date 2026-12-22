// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { Trail } from "../src/trail.js";
import { Activity, searchHelp } from "../src/standings.js";
import { bondTime, claimRange, discoveryRange, scent, evidence } from "../src/tracking.js";

const wallet="0x"+"c".repeat(40);
const rival="0x"+"d".repeat(40);
async function setup() {
  const data=new Map();
  const storage={
    get:key=>structuredClone(data.get(key)),
    put:(key,value)=>data.set(key,structuredClone(value)),
    transaction:action=>action(storage),setAlarm(){},
  };
  const trail=new Trail({storage},{RATTLE_ENV:"local",TRAIL_FAST:"1"});
  await trail.ensureWorld();
  async function join(role,wallet) {
    const messages=[];
    const ws={deserializeAttachment:()=>({wallet}),send:text=>messages.push(JSON.parse(text))};
    await trail.join(ws,{role,name:role,help:99});
    const p=trail.playerFor(ws);
    p.messages=messages;
    return p;
  }
  const snake=await join("snake",wallet);
  const hiker=await join("hiker",rival);
  const target=trail.newborns[0];
  function find(p) {
    Object.assign(p,{x:target.x,z:target.z});
    trail.sendView(p);
    assert.ok(p.discovered.has(target.id));
  }
  const send=(p,type,extra={})=>trail.webSocketMessage(p.ws,JSON.stringify({type,id:target.id,...extra}));
  return {trail,target,storage,snake,hiker,find,join,send};
}

test("a snake bonds, banks, reads its next clue and plays its catch without a hiker run",async ()=>{
  const {trail,snake,target,find,send,storage}=await setup();
  assert.equal(snake.help,0);
  const amount=trail.newborns.length;
  storage.put("total:"+wallet,50);
  find(snake);
  assert.equal(snake.score,0);
  await send(snake,"claim",{kind:"snake",ready:true});
  assert.equal(trail.newborns.length,amount);
  await send(snake,"bond",{ready:0,duration:0});
  assert.equal(snake.stance,"coil");
  assert.ok(snake.bond.ready>Date.now());
  await send(snake,"claim",{kind:"snake"});
  assert.equal(trail.newborns.length,amount);
  snake.bond.ready=Date.now()-1;
  await send(snake,"heartbeat");
  assert.equal(snake.claimedId,target.id);
  assert.equal(snake.total,300);
  assert.equal(snake.score,250);
  assert.equal(storage.get("rankings")[wallet].snake,250);
  assert.equal(snake.guide.earned.length,1);
  assert.ok(snake.guide.hints[snake.guide.earned[0]]);
  assert.equal(trail.newborns.length,amount-1);
  const restarted=new Trail({storage},trail.env);
  await restarted.ensureWorld();
  assert.ok(!restarted.newborns.some(s=>s.id===target.id));
  const ws={deserializeAttachment:()=>({wallet}),send(){}};
  await restarted.join(ws,{role:"snake",snakeId:target.id});
  assert.equal(restarted.playerFor(ws).snake.id,target.id);
  assert.deepEqual(restarted.playerFor(ws).guide.owned,[target.traits.lineage]);
});

test("a bond gives no reservation and both roles race for exactly one animal",async ()=>{
  for (const snakeFirst of [false,true]) {
    const {trail,target,hiker,snake,find,send}=await setup();
    find(hiker);
    find(snake);
    await send(snake,"bond");
    snake.bond.ready=0;
    const players=snakeFirst ? [snake,hiker] : [hiker,snake];
    await Promise.all(players.map(p=>trail.claim(p,{kind:"snake",id:target.id})));
    trail.broadcast();
    assert.equal((await trail.practiceSnakes(players[0].wallet)).length,1);
    assert.equal((await trail.practiceSnakes(players[1].wallet)).length,0);
    assert.equal(trail.claimed,1);
    assert.ok(!snake.bond);
    assert.equal(hiker.score+snake.score,350);
  }
});

test("movement, striking, canceling and losing proximity break the coil",async ()=>{
  const {trail,snake,target,find,send}=await setup();
  find(snake);
  for (const type of ["move","cancelBond","strike"]) {
    await send(snake,"bond");
    assert.ok(snake.bond);
    await send(snake,type,{x:snake.x+.1,z:snake.z});
    assert.ok(!snake.bond);
    if (type==="move") {
      await send(snake,"bond");
      assert.ok(!snake.bond,"uncoiling takes time before a new attempt");
      snake.uncoilUntil=0;
    }
  }
  snake.jumpUntil=0;
  await send(snake,"bond");
  snake.bond.ready=0;
  target.x+=6;
  assert.ok(!trail.eligible(snake,"snake",target.id));
  assert.ok(!snake.bond);
  assert.ok(!trail.eligible(snake,"gem",target.id));
});

test("live pass eligibility checks the bond, target, and wallet before sharing the same reservation",async ()=>{
  const {trail,snake,target,hiker,find,send}=await setup();
  find(snake);
  find(hiker);
  trail.env={RATTLE_ENV:"test"};
  await send(snake,"bond");
  assert.equal(await trail.reserve(wallet,"snake",target.id),null);
  snake.bond.ready=0;
  assert.equal(await trail.reserve(wallet,"snake","unseen"),null);
  assert.equal(await trail.reserve(wallet,"gem",target.id),null);
  assert.ok(await trail.reserve(wallet,"snake",target.id));
  assert.equal(await trail.reserve(rival,"snake",target.id),null);
});
test("role assistance responds to population, claims per hour, effort and conversion, then expires",()=>{
  const activity=new Activity();
  const h={role:"hiker",wallet},s={role:"snake",wallet:rival};
  for (let i=0;i<12;i++) activity.record(h,i*5000);
  assert.ok(activity.search(55000).snake>0);
  for (let i=12;i<24;i++) activity.record(s,i*5000);
  assert.deepEqual(activity.search(115000),{hiker:0,snake:0});
  for (let i=24;i<28;i++) {
    activity.encounter(h,"one-"+i,i*5000,true);
    activity.record(s,i*5000);
  }
  assert.ok(activity.search(140000).snake>0);
  assert.deepEqual(activity.search(2000000),{snake:0,hiker:0});
  const even={hiker:0,snake:0};
  const baseline={slots:60,wins:4,completed:40,attempts:4};
  const help=(hiker,snake)=>searchHelp({hiker,snake},even);
  assert.equal(help(baseline,baseline).hiker,0);
  assert.ok(help({...baseline,slots:120},baseline).hiker>0);
  assert.ok(help({...baseline,completed:15},baseline).snake>0);
  assert.ok(help({...baseline,attempts:12},baseline).hiker>0);
  assert.ok(help({...baseline,attempts:12},baseline).hiker<=5);
});

test("a coarse scent exposes no animal data, and assistance increases detection without exposing distant snakes",()=>{
  const p={role:"snake",x:28,z:40};
  const mark={id:"mark",x:28,z:50,at:1000,until:40000,kind:"Slither marks",direction:"south"};
  const target={x:28,z:52,tracks:[mark],id:"secret"};
  assert.equal(scent(p,[target],0,2000),undefined);
  assert.deepEqual(evidence(p,[target],0,2000),[]);
  const helped={...p,help:5};
  const signal=scent(helped,[target],0,2000);
  assert.deepEqual(Object.keys(signal).sort(),["fresh","sector"]);
  assert.equal(signal.fresh,true);
  assert.equal(evidence(helped,[target],0,2000).length,1);
  assert.ok(bondTime(helped)<bondTime(p));
  assert.ok(claimRange(helped)>claimRange(p));
  assert.ok(discoveryRange(helped)>discoveryRange(p));
  assert.equal(scent(helped,[{...target,z:70}],0,2000),undefined);
});

test("a drill cannot claim, and repeated encounters collapse across sessions",async ()=>{
  const {trail,hiker,snake,target,find}=await setup();
  find(hiker);
  hiker.drill=true;
  assert.equal(trail.eligible(hiker,"snake",target.id),false);
  find(snake);
  const before=trail.activity.encounters.size;
  trail.activity.encounter({...snake},target.id,Date.now());
  assert.equal(trail.activity.encounters.size,before);
  snake.hollow={};
  trail.startBond(snake,target.id,Date.now());
  assert.ok(!snake.bond);
});


test("an empty local collection can acquire its first animal entirely as a snake",async ()=>{
  const {trail,snake,find,send,storage}=await setup();
  assert.deepEqual(await trail.practiceSnakes(wallet),[]);
  find(snake);
  await send(snake,"bond");
  snake.bond.ready=0;
  await send(snake,"heartbeat");
  await send(snake,"heartbeat");
  assert.equal((await trail.practiceSnakes(wallet)).length,1);
  assert.equal(storage.get("total:"+wallet),250);
  assert.equal(storage.get("rankings")[wallet].hiker,0);
  assert.equal(storage.get("rankings")[wallet].snake,250);
});

test("population help is quoted at camp, locked per run and usable by either role",async ()=>{
  for (const role of ["hiker","snake"]) {
    const {trail,join}=await setup();
    const other=role==="snake" ? "hiker" : "snake";
    const now=Date.now();
    for (let i=12;i>0;i--) trail.activity.record({wallet:rival,role:other},now-i*5000);
    const response=await trail.fetch(new Request("https://trail.local/practice-snakes",{
      headers:{"X-Trail-Wallet":wallet,"X-Role-Offer":"yes"},
    }));
    const {help}=await response.json();
    assert.ok(help[role]>0);
    assert.equal(help[other],0);
    trail.activity=new Activity();
    const player=await join(role,wallet);
    assert.equal(player.help,help[role]);
    assert.equal((await join(role,wallet)).help,0);
  }
});
