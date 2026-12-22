// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { Trail } from "../src/trail.js";
import { cabinZone, refuge, blocked, STARTS, FINISHES, CABINS, protectedHiker } from "../src/layout.js";
import { MINES, mineAt } from "../src/mines.js";
import { safeNest, placeSnake, wander, verifySpawn } from "../src/tracking.js";
import { followToPorch, practiceSites, encounterStep } from "../src/practice.js";
import { species } from "../src/fishing.js";
import { stride } from "../src/stride.js";
import { staff, forkTarget, updateStaff, sweepTargets, sweep } from "../src/staff.js";

async function setup() {
  const db=new Map();
  const storage={get:key=>db.get(key),put:(key,value)=>db.set(key,value),transaction:fn=>fn(storage),setAlarm(){}};
  const game=new Trail({storage},{RATTLE_ENV:"local",TRAIL_FAST:"1"});
  await game.ensureWorld();
  const join=async(role,n,start=1)=>{
    const events=[];
    const ws={send:x=>events.push(JSON.parse(x)),deserializeAttachment:()=>({wallet:"0x"+String(n).repeat(40)})};
    await game.join(ws,{role,start});
    const p=game.playerFor(ws);
    p.events=events;
    p.trainer=null;
    return p;
  };
  return {game,db,join};
}

test("each lane rotates through protected sites and hides hikers during the grace period",async()=>{
  const {game,join}=await setup();
  const s=await join("snake",1);
  for (let i=0;i<STARTS.length;i++) {
    const sites=new Set();
    for (let n=0;n<10;n++) {
      const p=await join("hiker",2,i);
      sites.add(p.x+","+p.z);
      assert.ok(!blocked(p.x,p.z,"hiker") && blocked(p.x,p.z,"snake"));
      assert.ok(p.spawnUntil>Date.now()+7400);
      Object.assign(p,{x:s.x+1,z:s.z});
      game.sendView(s);
      assert.ok(!s.events.at(-1).hikers.some(h=>h.id===p.id));
      assert.ok(protectedHiker(p,Date.now()));
      p.spawnUntil=0;
      game.sendView(s);
      assert.ok(s.events.at(-1).hikers.some(h=>h.id===p.id));
      game.drop(p.ws);
    }
    assert.equal(sites.size,10);
    const gate=FINISHES[i];
    assert.ok(protectedHiker({x:gate.x-5,z:gate.z},0));
  }
});

test("both exits stow gear on daylight, even if a client tries to relight it",async()=>{
  const {game,join}=await setup();
  const p=await join("hiker",1);
  for (const m of MINES) {
    Object.assign(p,{x:m.x,z:m.z+1});
    game.pick(p);
    game.useShaft(p);
    assert.ok(p.lit && mineAt(p.x));
    game.useShaft(p);
    await game.webSocketMessage(p.ws,JSON.stringify({type:"torch"}));
    assert.ok(!p.pick && !p.torch && !p.lit && !mineAt(p.x));
    game.useShaft(p);
    assert.ok(p.lit && p.pick);
  }
});

test("a moving strike uses true facing, a coil covers the rear, and neither bypasses protection",async()=>{
  const {game,join}=await setup();
  const p=await join("hiker",1),s=await join("snake",2);
  const hit=(dx,dz,stance,immune=false)=>{
    Object.assign(p,{x:s.x+dx,z:s.z+dz,bites:0,spawnUntil:immune?Date.now()+4000:0});
    Object.assign(s,{facingX:1,facingZ:0,jumpUntil:0,cooldownUntil:0,stance});
    game.jumpBite(s,{dx:-1,dz:0});
    return p.bites;
  };
  assert.equal(hit(1.3,1.55,"crawl"),1);
  assert.equal(hit(-.1,0,"crawl"),0);
  assert.equal(hit(.1,1,"crawl"),0);
  assert.equal(hit(-1.95,.1,"coil"),1);
  assert.equal(hit(-2.3,0,"coil"),0);
  assert.equal(hit(-1,0,"coil",true),0);
  assert.equal(hit(1,0,"crawl",true),0);
});

test("movement unfolds before a three-second burst and an eight-second slower recovery",async()=>{
  const {game,join}=await setup();
  const s=await join("snake",1);
  const t=Date.now();
  const go=at=>{
    const x=s.x;
    game.move(s,{x:x+1.6,z:s.z,sprint:true},t+at);
    return s.x-x;
  };
  assert.equal(go(0),0);
  assert.equal(go(359),0);
  assert.ok(go(360)>.89);
  assert.ok(go(480)>.89);
  assert.ok(go(3360)<.44*180/130);
  assert.ok(go(3480)<.44*120/130);
  assert.equal(s.boostUntil,t+3360);
  assert.equal(s.recoverUntil,t+11360);
  game.coil(s);
  game.coil(s);
  assert.equal(s.stance,"crawl");
  assert.ok(s.uncoilUntil>Date.now());
});

test("both fish require cooking, healing never restores a clean finish and salmon doubles running time",async()=>{
  assert.deepEqual([species(0),species(1)],["trout","salmon"]);
  const {game,join}=await setup();
  const p=await join("hiker",1);
  Object.assign(p,{...CABINS[0],bites:1});
  const eat=now=>game.fishery.act(p,{job:"eat"},now);
  Object.assign(p.kit,{meal:"raw",species:"trout"});
  eat(500);
  assert.equal(p.bites,1);
  game.fishery.act(p,{job:"cook"},600);
  eat(4200);
  assert.equal(p.bites,0);
  assert.equal(p.healed,1);
  Object.assign(p.kit,{meal:"cooked",species:"salmon"});
  eat(4300);
  assert.equal(p.kit.fedUntil,49300);
  let energy=stride(null,0,false);
  for (let t=100;t<=24000;t+=100) energy=stride(energy,t,true,true);
  assert.equal(energy.ms,0);
  assert.equal(energy.locked,true);
  Object.assign(p,FINISHES[0]);
  await game.finish(p);
  assert.equal(p.score,40);
  game.sendView(p);
  assert.equal(p.events.at(-1).you.clean,false);
});

test("three credited opponents redeem once from the shared pool across two sessions",async()=>{
  const {game,join,db}=await setup();
  const s=await join("snake",1),same=await join("snake",1);
  const credit=async p=>{game.scoreSnake(s,p);await s.banking;};
  await credit(await join("hiker",1));
  await credit(await join("hiker",2,3));
  assert.equal(s.biteCredits,0);
  const a=await join("hiker",3);
  await credit(a);
  await credit(a);
  await credit(await join("hiker",4));
  await game.callKin(s);
  assert.equal(s.biteCredits,2);
  await credit(await join("hiker",5));
  assert.equal(same.biteCredits,3);
  const before=game.newborns.length;
  await Promise.all([game.callKin(s),game.callKin(same)]);
  assert.equal(s.biteCredits,0);
  assert.equal(same.biteCredits,0);
  assert.equal(game.newborns.length,before-1);
  assert.equal(db.get("snakes:"+s.wallet).length,1);
  await game.claim(s,{kind:"snake",id:game.newborns[0].id,kin:true});
  assert.equal(game.newborns.length,before-1);
});

test("old and new baby nests, wander paths and both mine exits respect refuge buffers",async()=>{
  const {game,db}=await setup();
  for (const p of [...STARTS,...FINISHES,...CABINS,...MINES,{x:24.7,z:40}]) {
    assert.ok(!safeNest(p.x,p.z));
    assert.ok(!safeNest(p.x,p.z+9));
  }
  for (let i=0;i<65;i++) {
    const s=placeSnake({traits:{},id:String(i),bornAt:0},[],0);
    assert.ok(verifySpawn(s.proof,s.proof.commitment));
    for (let j=0;j<25;j++) {
      wander(s,1e8+30000*j,2);
      assert.ok(safeNest(s.x,s.z));
    }
  }
  const s=game.newborns[0],proof=s.proof;
  Object.assign(s,CABINS[0]);
  await game.saveWorld();
  await game.loadWorld();
  assert.ok(safeNest(s.x,s.z));
  assert.ok(db.get("world").reveals.some(r=>r.commitment===proof.commitment));
});

test("mine and forest actors flush out of cover and river riders respect the release window",async()=>{
  for (const cover of ["pine","rock","river"]) {
    const spots=practiceSites.filter(s=>s.cover===cover);
    assert.ok(spots.length);
    for (const s of spots) {
      assert.ok(!blocked(s.x,s.z,"snake"));
      const p={x:s.x,z:s.z,encounters:new Map()};
      let warned=false;
      assert.equal(encounterStep(p,s,0,()=>warned=true),false);
      assert.ok(warned);
      assert.equal(p.encounters.size,1);
    }
  }
  const {game,join}=await setup();
  const p=await join("hiker",1,3);
  Object.assign(p,{x:33,z:40,spawnUntil:0});
  const now=Date.now();
  game.fishery.cast(p,{x:37.8,z:40},now);
  for (let t=100;t<2000 && !p.line.until;t+=100) game.advanceFishing(now+t);
  assert.ok(p.line.snake?.latched===p);
  const first=p.line.snake;
  game.fishery.release(p);
  assert.ok(!first.latched);
  assert.equal(p.bites,0);
  game.fishery.cast(p,{x:37.8,z:40},now+3000);
  game.advanceFishing(now+3800);
  game.advanceFishing(now+3900);
  assert.equal(p.line.rider,null);
  game.fishery.release(p);
  game.fishery.cast(p,{x:37.8,z:40},now+5000);
  for (let t=5000;t<9500;t+=100) game.advanceFishing(now+t);
  assert.equal(p.bites,1);
  assert.equal(p.line,null);
  assert.equal(p.biters,undefined);
});

test("a held snake can snap once per flash and the cup releases it outside the refuge",async()=>{
  const {game,join}=await setup();
  const p=await join("hiker",1),s=await join("snake",2);
  Object.assign(p,{x:s.x-1,z:s.z,spawnUntil:0});
  const now=Date.now();
  staff(game,p,now);
  assert.equal(p.carry?.id,s.id);
  game.sendView(s);
  assert.equal(s.events.at(-1).you.carriedBy,p.id);
  updateStaff(game,p,now+9000,true);
  updateStaff(game,p,now+10010,true);
  assert.equal(p.bites,0);
  updateStaff(game,p,now+20100,true);
  assert.equal(p.bites,1);
  assert.ok(!p.carry && !s.carriedBy);
  staff(game,p,now+23999);
  assert.ok(!p.carry,"a released snake is slithering");
  s.stance="coil";
  staff(game,p,now+24000);
  assert.ok(p.carry);
  Object.assign(p,CABINS[0]);
  updateStaff(game,p,now+25000);
  staff(game,p,now+25001);
  assert.equal(p.bites,0);
  assert.ok(p.kit.doseUsed && !s.carriedBy && !blocked(s.x,s.z,"snake"));
});

test("one refuge sweep pushes multiple nearby snakes, then goes on cooldown",async()=>{
  const {game,join}=await setup();
  const p=await join("hiker",1),a=await join("snake",2),b=await join("snake",3);
  Object.assign(p,{x:-105.55,z:40,spawnUntil:0});
  Object.assign(a,{x:-104,z:40,stance:"crawl"});
  Object.assign(b,{x:-103,z:40,stance:"crawl"});
  game.move(p,{x:-109,z:40},4700);
  for(const s of [a,b]) game.move(s,{x:-106,z:40},4780);
  sweep(game,p,4800);
  assert.ok(!a.flungAt && !b.flungAt,"cannot sweep before entry");
  game.move(p,{x:-109,z:40},4900);
  sweep(game,p,5000);
  assert.ok(a.x>-100 && b.x>-100);
  const x=a.x;
  sweep(game,p,5100);
  assert.equal(a.x,x);
});


for (const sprint of [false,true]) test("chase to the porch, then "+(sprint ? "fling a waiting guard" : "fork and collect a dose"),async()=>{
  const {game,join}=await setup();
  const p=await join("hiker",1,6);
  let now=Date.now();
  for(let i=0;i<80 && !cabinZone(p);i++) {
    now+=75;
    game.move(p,{x:p.x,z:51,sprint},now);
    await game.checkAmbush(p,now);
  }
  const guard=p.encounters.get("porch-chase");
  assert.ok(cabinZone(p) && !refuge(p) && guard);
  assert.equal(p.bites,1);
  assert.ok(p.sweepChase.ids.has(guard.id));
  if (sprint) assert.equal(sweepTargets(game,p,now).length,0,"sprinter is beyond eight meters");
  for(let i=0;i<5;i++) followToPorch(p,now+=100);
  assert.deepEqual(sweepTargets(game,p,now).map(s=>s.id),[guard.id]);
  assert.equal(forkTarget(game,p,now),undefined);
  for(let i=0;i<9;i++) followToPorch(p,now+=100);
  now+=5000;
  assert.equal(forkTarget(game,p,now),guard);
  assert.ok(!cabinZone(guard));
  if (sprint) {
    const old=guard.z;
    sweep(game,p,now);
    assert.ok(guard.z>old+6 && guard.flungAt===now);
    assert.equal(sweepTargets(game,p,now+100).length,0);
  } else {
    staff(game,p,now);
    assert.equal(p.carry,guard);
    game.sendView(p);
    assert.equal(p.events.at(-1).snakes.find(s=>s.id===guard.id).carriedBy,p.id);
    Object.assign(p,CABINS[1]);
    updateStaff(game,p,now+200);
    staff(game,p,now+500);
    assert.equal(p.bites,0);
    assert.ok(p.kit.doseUsed && !cabinZone(guard) && !guard.carriedBy);
  }
});

test("the brass line, not temporary immunity, gates guard actions and the equipped stick",async()=>{
  const {game,join}=await setup();
  const h=await join("hiker",1),s=await join("snake",2);
  const send=(type,item)=>game.webSocketMessage(h.ws,JSON.stringify({type,item}));
  const c=CABINS[0],now=Date.now();
  Object.assign(h,{x:c.x,z:c.z+3.01,spawnUntil:0,safeUntil:now+3500});
  Object.assign(s,{x:c.x,z:c.z+3.2,movedAt:now-2000,stance:"crawl",hidden:false});
  assert.equal(sweepTargets(game,h,now).length,0);
  assert.equal(forkTarget(game,h,now),undefined);
  h.z=c.z+2.95;
  assert.equal(forkTarget(game,h,now),s);
  assert.ok(sweepTargets(game,h,now).includes(s));
  await send("equip","axe");
  assert.equal(h.kit.hand,"staff");
  await send("equip","empty");
  await send("staff");
  await send("sweep");
  assert.ok(!s.flungAt && !s.carriedBy);
  await send("equip","staff");
  await send("staff");
  await send("equip","empty");
  assert.ok(h.carry===s && h.kit.hand==="staff");
  Object.assign(h,c);
  h.bites=0;
  await send("descend");
  assert.ok(!h.cellar);
  await send("staff");
  assert.ok(h.kit.doseReady && !h.kit.doseUsed);
  h.bites=1;
  staff(game,h,now+4000);
  assert.ok(h.kit.doseUsed && !h.kit.doseReady && !h.bites);
});

test("only hikers at a hatch can choose a valid exit and underground steps never move the surface player",async()=>{
  const {game,join}=await setup();
  const p=await join("hiker",1),other=await join("snake",2);
  const act=(who,type,more={})=>game.webSocketMessage(who.ws,JSON.stringify({type,...more}));
  await act(p,"descend");
  assert.ok(!p.cellar);
  Object.assign(other,CABINS[0]);
  await act(other,"descend");
  assert.ok(!other.cellar);
  for(const [exit,destination] of CABINS.entries()) {
    const home=CABINS[(exit+1)%CABINS.length];
    Object.assign(p,{...home,spawnUntil:0});
    await act(p,"ascend",{exit});
    assert.equal(refuge(p),home);
    await act(p,"descend");
    assert.ok(p.cellar && protectedHiker(p,Date.now()));
    const z=p.cellar.z;
    p.cellarAt-=150;
    await act(p,"move",{x:p.x,z:-900});
    assert.ok(p.cellar.z<z && p.z===home.z);
    await act(p,"ascend",{exit:-1});
    await act(p,"ascend",{exit:String(exit)});
    assert.ok(p.cellar);
    game.sendView(other);
    assert.ok(!other.events.at(-1).hikers.some(h=>h.id===p.id));
    await act(p,"ascend",{exit});
    assert.ok(!p.cellar && refuge(p)===destination && !blocked(p.x,p.z,"hiker"));
    assert.equal(p.score,0);
  }
});
