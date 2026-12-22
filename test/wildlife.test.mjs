// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { Wildlife, wildCount } from "../src/wildlife.js";
import { Trail } from "../src/trail.js";
import { blocked } from "../src/layout.js";

const now=100000;
const active=Array.from({length:12},(_,i)=>({
  id:String(i),role:"snake",wallet:"0x"+i.toString(16).padStart(40,"0"),
  firstActiveAt:now-22000,activeAt:now-500,x:32,z:40,
}));

test("only distinct sustained opponents displace shared wild snakes",()=>{
  assert.equal(wildCount([],now),12);
  assert.equal(wildCount(active.slice(0,5),now),7);
  assert.equal(wildCount(active.slice(0,11),now),4);
  assert.equal(wildCount(active,now),0);
  assert.equal(wildCount(active,now+60000),12);
  const [a,b,c,d]=active;
  assert.equal(wildCount([a,a,{...b,firstActiveAt:now},{...c,snake:{stage:"newborn"}},{...d,finished:true}],now),11);
  assert.equal(wildCount([a,{...a,role:"hiker"}],now),12);
});

test("server draws distribute threats across cover and retain carried, watched and latched actors",()=>{
  const w=new Wildlife(n=>n-1);
  const alternate=new Wildlife(()=>0);
  w.balance([],now);
  alternate.balance([],now);
  assert.equal(w.sites.length,12);
  assert.equal(w.sites.filter(s=>s.pursues).length,6);
  assert.equal(new Set(w.sites.map(s=>s.region)).size,10);
  assert.notDeepEqual(w.sites.map(s=>s.source),alternate.sites.map(s=>s.source));
  for (const s of w.sites) {
    assert.ok(!blocked(s.x,s.z,"snake"));
    assert.ok(s.warning>=550 && s.windup>=380);
  }
  const [near,held,hooked]=w.sites;
  const p={id:"visitor",role:"hiker",x:near.x,z:near.z};
  w.actors.set(held.id,{...held,carriedBy:p});
  w.actors.set(hooked.id,{...hooked,latched:p});
  w.balance([...active,p],now);
  for (const s of [near,held,hooked]) assert.ok(w.sites.includes(s));
  w.actors.clear();
  w.balance(active.map(a=>({...a,x:-112})),now);
  assert.equal(w.sites.length,0);
  w.balance([],now);
  assert.equal(w.sites.length,12);
  const old=w.sites.slice();
  w.balance([],now+121000);
  assert.ok(w.sites.every(s=>!old.includes(s)));
});

async function map() {
  const db=new Map();
  const storage={get:k=>db.get(k),put:(k,v)=>db.set(k,v),setAlarm(){},transaction:fn=>fn(storage)};
  const g=new Trail({storage},{RATTLE_ENV:"local",TRAIL_FAST:"1"});
  await g.ensureWorld();
  async function hike(n,start=1) {
    const sent=[];
    const ws={deserializeAttachment:()=>({wallet:"0x"+String(n).repeat(40)}),send:t=>sent.push(JSON.parse(t))};
    await g.join(ws,{role:"hiker",start});
    const p=g.playerFor(ws);
    Object.assign(p,{sent,spawnUntil:0});
    return p;
  }
  return {g,hike};
}

test("two hikers see one snake, a second hiker cannot advance its attack, and a drill is isolated",async()=>{
  const {g,hike}=await map();
  const a=await hike(1),b=await hike(2),solo=await hike(3,3);
  assert.equal(a.encounters,b.encounters);
  assert.notEqual(a.encounters,solo.encounters);
  const s=g.wild.sites.find(s=>s.pursues);
  for (const p of [a,b]) Object.assign(p,{x:s.x,z:s.z});
  await g.checkAmbush(a,now);
  const npc=g.wild.actors.get(s.id);
  assert.equal(npc.targetId,a.id);
  await g.checkAmbush(b,now+2000);
  assert.equal(npc.at,now);
  for (const p of [a,b]) {
    g.sendView(p);
    assert.equal(p.sent.at(-1).snakes.filter(x=>x.id===s.id).length,1);
    assert.equal(g.liveSnakeCount(p),0);
    assert.equal(p.bites,0);
  }
  await g.checkAmbush(a,now+s.warning+1);
  await g.checkAmbush(a,now+s.warning+s.windup+2);
  assert.equal(a.bites,1);
  assert.equal(b.bites,0);
  assert.equal(a.biters,undefined);
  assert.equal(solo.encounters.size,0);
});

test("an NPC cannot pay a player for a stop or generate a claim when delivering the last bite",async()=>{
  const {g,hike}=await map();
  const p=await hike(1);
  const s=g.wild.sites.find(s=>!s.pursues);
  const before=g.newborns.map(n=>n.id);
  Object.assign(p,{x:s.x,z:s.z,bites:2,biters:new Map([["prior",{}]])});
  g.scoreSnake=()=>assert.fail("No reward is due for an NPC stop");
  await g.checkAmbush(p,now);
  await g.checkAmbush(p,now+s.warning+1);
  assert.equal(p.finished,true);
  assert.equal(p.score,0);
  assert.deepEqual(g.newborns.map(n=>n.id),before);
});

test("a spent ambush cannot be permanently disabled by a spectator",()=>{
  const w=new Wildlife(()=>0);
  w.balance([],now);
  const s=w.sites[0];
  const p={role:"hiker",x:s.x,z:s.z};
  const a={...s,jumpUntil:now+500};
  w.actors.set(s.id,a);
  w.balance([p],now+5000);
  assert.ok(a.jumpUntil);
  w.balance([p],now+16000);
  assert.equal(a.jumpUntil,0);
  assert.ok(a.hiding && a.hidden);
  assert.ok(w.sites.includes(s));
});

test("both mines have an ambush beyond the protected approach and another deeper in",async()=>{
  const {MINES,mineAt}=await import("../src/mines.js");
  const {g,hike}=await map();
  const p=await hike(1);
  for(const mine of MINES) {
    const sites=g.wild.sites.filter(s=>mineAt(s.x)===mine);
    assert.equal(sites.length,2);
    const spot=sites.find(s=>s.cover==="gallery");
    assert.ok(spot && Math.hypot(spot.x-mine.exit.x,spot.z-mine.exit.z)>11);
    Object.assign(p,{x:mine.exit.x,z:spot.z+8,lit:false});
    const inView=()=>{
      g.sendView(p);
      return p.sent.at(-1).snakes.find(s=>s.id===spot.id);
    };
    assert.equal(inView(),undefined);
    p.lit=true;
    assert.equal(inView()?.stance,"coil");
    assert.ok(!p.encounters.has(spot.id));
    p.safeUntil=now+1000;
    p.z=spot.z+3.3;
    await g.checkAmbush(p,now);
    assert.ok(!p.encounters.has(spot.id));
    await g.checkAmbush(p,now+1100);
    const actor=p.encounters.get(spot.id);
    assert.equal(actor.targetId,p.id);
    assert.equal(p.sent.at(-1).type,"warning");
    await g.checkAmbush(p,now+1100+spot.warning-1);
    assert.equal(actor.z,spot.z);
    p.facingZ=-1;
    p.movedAt=now+1200+spot.warning;
    await g.checkAmbush(p,p.movedAt);
    assert.ok(actor.z>spot.z);
    assert.equal(p.bites,0);
  }
});

test("upper cave practice is private to the drill and never grants a claim",async()=>{
  const {MINES,mineAt}=await import("../src/mines.js");
  const {g,hike}=await map();
  for(const i of [0,1]) {
    const p=await hike(i+1,i+4);
    assert.ok(p.drill && p.lit);
    assert.equal(mineAt(p.x),MINES[i]);
    assert.ok(p.z<0 && !blocked(p.x,p.z,"hiker"));
    const sites=g.snakeSites(p);
    assert.deepEqual(sites.map(s=>s.cover),["gallery","cavern","ledge"]);
    for(const s of sites) assert.equal(mineAt(s.x),MINES[i]);
    assert.notEqual(p.encounters,g.wild.actors);
    assert.deepEqual(g.noteFinds(p),[]);
  }
});
