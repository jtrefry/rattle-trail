// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { Trail } from "../src/trail.js";
import { localSnake } from "../src/look.js";
import { chronicle, fieldwork, individualBoard, recordFor } from "../src/reputation.js";
import { progress } from "../src/standings.js";
import { bondTime, claimRange, discoveryRange } from "../src/tracking.js";
import worker from "../src/worker.js";
import { makeSessionCookie } from "../src/session.js";

const a="0x"+"a".repeat(40), b="0x"+"b".repeat(40), c="0x"+"c".repeat(40);
const left={...localSnake(),id:"first",lineage:"gem-1",bornAt:Date.now()-900000000};
const right={...left,id:"second",lineage:"gem-2"};

function setup() {
  const data=new Map();
  const storage={get:key=>structuredClone(data.get(key)),put:(k,v)=>data.set(k,structuredClone(v)),
    transaction:action=>action(storage),setAlarm(){}};
  storage.put("snakes:"+a,[left]);
  storage.put("snakes:"+b,[right]);
  const env={RATTLE_ENV:"local",TRAIL_FAST:"1"};
  const trail=new Trail({storage},env);
  const swap=(wallet,action,props={},now)=>trail.swaps.act(trail,wallet,{action,...props},now);
  return {trail,storage,swap,env};
}

async function join(trail,wallet,snakeId,role="snake") {
  const ws={deserializeAttachment:()=>({wallet}),send(){}};
  await trail.join(ws,{role,snakeId,name:"Reed",life:{bites:9999}});
  return trail.playerFor(ws);
}

async function offer(swap) {
  const {code}=(await swap(a,"create",{id:left.id})).offer;
  const reply=await swap(b,"reply",{code,id:right.id,want:left.id});
  assert.equal(reply.offer.incoming.id,left.id);
  return {code,id:left.id,want:right.id};
}

test("the controlled animal earns only server-credited events and no extra credit from bonuses",async ()=>{
  const {trail,storage}=setup();
  const p=await join(trail,a,left.id);
  const target=await join(trail,b,null,"hiker");
  p.bonus=25;
  assert.equal(p.life.bites,0);
  for (const victim of [target,target,{wallet:a},{drill:true,wallet:c},p.trainer]) {
    trail.scoreSnake(p,victim);
    await p.banking;
  }
  target.bites=3;
  await trail.failRun(target);
  for (let i=0;i<5;i++) {
    trail.scoreSnake(p,null);
    await p.banking;
  }
  const life=await recordFor(storage,left);
  assert.deepEqual([life.bites,life.stops,life.hunts,life.bonds],[1,1,3,0]);
  assert.equal(life.best,1);
  assert.ok(life.marks.includes("Trail keeper"));
  assert.equal((await individualBoard(storage,[left]))[0].points,5);
  assert.equal((await recordFor(storage,right)).bites,0);
  const standIn=await join(trail,c,"local");
  trail.scoreSnake(standIn,null);
  await standIn.banking;
  assert.equal(storage.get("life:local"),undefined);
});

test("a bond goes on the parent record, with separate provenance on the new animal",async ()=>{
  const {trail,storage}=setup();
  await trail.ensureWorld();
  const p=await join(trail,a,left.id);
  const young=trail.newborns.find(s=>s.clue!==left.lineage);
  p.x=young.x;
  p.z=young.z;
  trail.noteFinds(p);
  trail.startBond(p,young.id,Date.now()-4000);
  for (let i=0;i<2;i++) await trail.claim(p,{kind:"snake",id:young.id});
  assert.equal((await recordFor(storage,left)).bonds,1);
  const life=await recordFor(storage,young);
  assert.equal(life.bonds,0);
  assert.equal(life.history[0].label,"Joined through a bond");
  assert.equal(life.best,null);
});

test("a swap keeps lifetime records, prior ranks and age with the ID across restart, without moving wallet rewards",async ()=>{
  const {trail,storage,swap,env}=setup();
  const p=await join(trail,a,left.id);
  trail.scoreSnake(p,null);
  await p.banking;
  trail.drop(p.ws);
  storage.put("earned:"+a,["gem-3"]);
  storage.put("clues:"+a,["gem-4"]);
  const ranks=storage.get("rankings");
  const before=await recordFor(storage,left);
  const confirmation=await offer(swap);
  const reply=await swap(a,"confirm",confirmation);
  assert.ok(reply.complete);
  const fresh=new Trail({storage},env);
  const oldOwner=await join(fresh,a,left.id);
  assert.equal(oldOwner,undefined);
  const next=await join(fresh,b,left.id);
  assert.equal(next.snake.bornAt,left.bornAt);
  assert.equal(next.life.hunts,1);
  assert.equal(next.life.trades,1);
  assert.equal(next.life.best,before.best);
  assert.equal(next.life.history.at(-1).label,"Changed hands");
  assert.deepEqual(next.life.marks,before.marks);
  assert.equal(next.total,0);
  assert.deepEqual(next.guide.earned,[]);
  assert.deepEqual(next.guide.clues,[]);
  assert.deepEqual(storage.get("rankings"),ranks);
  assert.deepEqual(storage.get("earned:"+a),["gem-3"]);
  assert.deepEqual(storage.get("clues:"+a),["gem-4"]);
  const board=await individualBoard(storage,[left]);
  assert.equal(board.length,1);
  assert.equal(board[0].points,1);
  assert.ok(board[0].self);
  assert.ok(!JSON.stringify(board).includes(a));
  fresh.scoreSnake(next,null);
  await next.banking;
  assert.equal(next.life.hunts,2);
  assert.equal(next.total,10);
});

test("swaps never reset first-pattern credit or redirect the next clue",async ()=>{
  const {storage,swap,trail}=setup();
  await trail.ensureWorld();
  await swap(a,"confirm",await offer(swap));
  assert.deepEqual(await fieldwork(storage,a,[right]),[left.lineage]);
  assert.deepEqual(await fieldwork(storage,b,[left]),[right.lineage]);
  const clues=await progress(storage,a,300,[{clue:left.lineage},{clue:right.lineage}]);
  assert.deepEqual(clues.leads,[right.lineage]);
  const hiker=await join(trail,a,null,"hiker");
  const another=trail.newborns.find(s=>s.clue===left.lineage);
  hiker.x=another.x;
  hiker.z=another.z;
  trail.noteFinds(hiker);
  await trail.claim(hiker,{kind:"snake",id:another.id});
  assert.equal(hiker.score,0);
  assert.equal(hiker.firstForm,false);
});

test("new owners get no changes to movement, competitive assistance, reach or bonding from high reputation",async ()=>{
  const {trail,storage}=setup();
  for (let i=0;i<12;i++) await chronicle(storage,left,"bites");
  const veteran=await join(trail,a,left.id);
  const novice=await join(trail,b,right.id);
  assert.ok(veteran.life.marks.length>novice.life.marks.length);
  function capabilities(p) {
    trail.move(p,{x:p.x+10,z:p.z},Date.now());
    return [p.x,p.z,p.help,p.bonus,discoveryRange(p),claimRange(p),bondTime(p),p.cooldownUntil];
  }
  assert.deepEqual(capabilities(veteran),capabilities(novice));
});

test("an offer requires mutual consent for the exact pair and cannot be replayed, raced or used on an active snake",async ()=>{
  const {trail,storage,swap}=setup();
  assert.ok((await swap(c,"create",{id:left.id})).error);
  const confirm=await offer(swap);
  assert.ok((await swap(b,"confirm",confirm)).error);
  assert.ok((await swap(c,"cancel",confirm)).error);
  assert.ok((await swap(a,"confirm",{...confirm,want:"substitute"})).error);
  const player=await join(trail,a,left.id);
  assert.ok((await swap(a,"confirm",confirm)).error);
  assert.deepEqual(storage.get("snakes:"+a),[left]);
  trail.drop(player.ws);
  const attempts=await Promise.all([swap(a,"confirm",confirm),swap(a,"confirm",confirm)]);
  assert.equal(attempts.filter(r=>r.complete).length,1);
  assert.ok((await swap(a,"confirm",confirm)).error);
  assert.equal((await recordFor(storage,left)).trades,1);
});

test("expired, canceled or stale offers cannot change either inventory",async ()=>{
  const {swap,storage}=setup();
  const expired=await offer(swap);
  assert.ok((await swap(a,"confirm",expired,Date.now()+610000)).error);
  const canceled=await offer(swap);
  await swap(b,"cancel",canceled);
  assert.ok((await swap(a,"confirm",canceled)).error);
  const stale=await offer(swap);
  storage.put("snakes:"+b,[]);
  assert.ok((await swap(a,"confirm",stale)).error);
  assert.deepEqual(storage.get("snakes:"+a),[left]);
});

test("local swaps use only the signed session and reject other origins and unauthenticated requests",async ()=>{
  const {trail,env}=setup();
  env.TRAIL={idFromName:x=>x,get:()=>({fetch:(url,init)=>trail.fetch(new Request(url,init))})};
  const cookie=(await makeSessionCookie(a,env,false)).split(";")[0];
  const origin="http://localhost";
  const post=(session,source,id)=>worker.fetch(new Request(origin+"/practice-swap",{
    method:"POST",headers:{Cookie:session,Origin:source,"Content-Type":"application/json"},
    body:JSON.stringify({action:"create",wallet:b,id}),
  }),env);
  assert.equal((await post("",origin,left.id)).status,401);
  assert.equal((await post(cookie,"https://other.invalid",left.id)).status,403);
  assert.equal((await post(cookie,origin,right.id)).status,409);
  assert.equal((await post(cookie,origin,left.id)).status,200);
});

test("a delayed stop belongs to the credited snake even if the player changes animals",async ()=>{
  const {trail,storage}=setup();
  storage.put("snakes:"+a,[left,{...right,id:"alternate"}]);
  const p=await join(trail,a,left.id);
  const target=await join(trail,b,null,"hiker");
  trail.scoreSnake(p,target);
  await p.banking;
  trail.drop(p.ws);
  const alternate=await join(trail,a,"alternate");
  trail.scoreSnake(alternate,target);
  await alternate.banking;
  target.bites=3;
  await trail.failRun(target);
  assert.equal((await recordFor(storage,left)).stops,1);
  assert.equal(storage.get("life:alternate"),undefined);
});

test("personal best survives a fall in standings and equal scores share the same place",async ()=>{
  const {storage}=setup();
  await chronicle(storage,left,"bites");
  await chronicle(storage,right,"hunts");
  assert.deepEqual((await individualBoard(storage,[])).map(r=>r.place),[1,1]);
  await chronicle(storage,right,"bonds");
  const rows=await individualBoard(storage,[]);
  assert.equal(rows[1].id,left.id);
  assert.equal(rows[1].place,2);
  assert.equal(rows[1].life.best,1);
});
