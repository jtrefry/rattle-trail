// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { Trail } from "./src/trail.js";
import { STARTS, FINISHES, SIGNS, blocked, onTrail, inWater, MINE } from "./src/layout.js";
import { MINES, MINE_HITS, CELL, cavePoint, surveyPoint, mineAt, mineBlocked } from "./src/mines.js";
import { pressure, hintFor, verifySpawn, placeSnake, evidence, wander } from "./src/tracking.js";
import { ambushes, trainingHiker, trackerStep } from "./src/practice.js";
import { recordSurvey, drawMap } from "./src/client/navigation.js";
import { AMETHYST, GUIDE, tracking } from "./src/field-guide.js";
import { normalizeLook } from "./src/look.js";

function practice(data = new Map()) {
  const storage = {
    get: key => data.get(key),
    put: (key, value) => data.set(key, value),
    transaction: action => action(storage),
    setAlarm() {},
  };
  return new Trail({ storage }, { RATTLE_ENV:"local", TRAIL_FAST:"1" });
}

const wallet = "0x" + "1".repeat(40);
async function join(trail, start = 1) {
  const ws = { deserializeAttachment: () => ({ wallet }), send() {} };
  await trail.join(ws, { start, role:"hiker" });
  const player=trail.playerFor(ws);
  player.spawnUntil=0; // Route fixtures jump ahead past entry protection.
  return player;
}

// Route simulations advance the trail clock by one walking step.
function walk(trail,player,target) {
  trail.move(player,target,(player.stride?.at ?? Date.now())+130);
}

test("three different starts, off-trail travel and working eastern gates", async () => {
  const trail = practice();
  for (const [index, gate] of FINISHES.entries()) {
    const player = await join(trail, index);
    assert.ok(Math.abs(player.x-STARTS[index].x)<=3);
    assert.ok(Math.abs(player.z-STARTS[index].z)<=2);
    assert.ok(!blocked(player.x,player.z,"hiker"));
    assert.ok(gate.x - player.x > 300);
    await trail.finish(player);
    assert.equal(player.score, 0);
    Object.assign(player,STARTS[index]);
    for (let i=0; i<6; i++) walk(trail,player, {x:player.x,z:player.z+2});
    assert.equal(onTrail(player.x,player.z), false);
    Object.assign(player, { x:gate.x-1.2, z:gate.z, stride:null });
    await trail.webSocketMessage(player.ws, JSON.stringify({type:"move", ...gate}));
    assert.equal(player.finished,true);
    assert.equal(player.score,100);
    await trail.finish(player);
    assert.equal(player.total,100*(index+1));
  }
  assert.equal((await join(trail)).total,300);
});

test("pick, strike, reveal and collect at the rock, once per practice run", async () => {
  const trail = practice();
  await trail.ensureWorld();
  const player = await join(trail);
  trail.pick(player);
  assert.equal(player.pick,false);
  Object.assign(player,{x:MINE.x,z:MINE.z+5});
  for (let i=0;i<10;i++) walk(trail,player,MINE);
  assert.ok(player.z < MINE.z+1.2);
  trail.mine(player);
  assert.equal(player.strikes.size,0);
  trail.pick(player);
  assert.ok(player.pick && player.lit && player.torch);
  trail.useShaft(player);
  assert.equal(mineAt(player.x),MINE);
  const vein = MINE.veins.find(v => v.id === "gem-1");
  for (let z=MINE.exit.z; z>0; z-=0.5) walk(trail,player,cavePoint(MINE,vein.x,z));
  for (let n=0;n<12;n++) walk(trail,player,{x:vein.x,z:vein.z+1.5});
  for (let i=0;i<MINE_HITS;i++) {
    player.miningUntil = 0;
    trail.mine(player);
    trail.mine(player);
    assert.equal(player.strikes.get(vein.id),i+1);
    await trail.claim(player,{kind:"gem"});
    assert.equal(player.collected.has(vein.id),i+1 === MINE_HITS);
  }
  await trail.claim(player,{kind:"gem"});
  assert.equal(player.score,0);
  assert.equal(player.collected.size,1);
});

test("practice saves chosen rig and colors across sessions, including legacy outfits", async () => {
  const trail = practice();
  const look = normalizeLook({body:"Sports_Female_01",height:103,shirt:"clay",pack:"moss"});
  assert.equal(look.body,"Female_Adult_01");
  const response = await trail.fetch(new Request("http://trail.local/practice-look",{
    method:"PUT",headers:{"X-Trail-Wallet":wallet},body:JSON.stringify(look),
  }));
  assert.equal(response.status,200);
  assert.deepEqual((await join(trail)).look,look);
  assert.equal(normalizeLook({body:"Gardener_Male_01"}).body,"Male_Adult_01");
});

test("a cold alarm preserves the mine and a local run can recover an old empty mine", async () => {
  const data = new Map([["world", { gems:[], claimed:7 }]]);
  const trail = practice(data);
  await trail.alarm();
  assert.equal(data.get("world").gems.length,6);
  assert.equal(data.get("world").claimed,7);
  const fresh = practice(data);
  await fresh.alarm();
  assert.deepEqual(fresh.gems,trail.gems);
});

test("Cedar Run connects to the mine and south finish through collision checks", async () => {
  const trail = practice();
  await trail.ensureWorld();
  const player = await join(trail);
  function follow(points) {
    for (const [x,z] of points) {
      for (let i=0; i<100 && Math.hypot(player.x-x,player.z-z)>0.01; i++) {
        walk(trail,player,{x,z});
      }
      assert.ok(Math.hypot(player.x-x,player.z-z)<0.1, `Blocked approaching ${x}, ${z}`);
    }
  }
  follow([[-96,40],[-77,34],[-53,42],[-32,36],[-14,40],[6,40],[18,40],[36,40],
    [38,41.6],[42,41.6],[46,40],[52,40],[56,62],[64,66],[64,62.7]]);
  trail.pick(player);
  assert.ok(player.pick);
  follow([[64,66],[56,74],[74,74],[98,62],[122,70],[142,60],[164,72],[181,70],[194,70]]);
  assert.ok(player.atFinish);
});

test("practice snakes warn before contact, strike once and end the third-bite run", async () => {
  const trail = practice();
  const player = await join(trail);
  trail.wild.sites=ambushes.slice(); // Fix the route for this simulation.
  Object.assign(player, {x:-101,z:40});
  await trail.checkAmbush(player);
  assert.equal(player.encounters.size,1);
  assert.equal(player.bites,0);
  for (const [x,z] of [[-97,40.85],[-27,36],[13,39.3]]) {
    Object.assign(player,{x,z});
    const now=Date.now();
    await trail.checkAmbush(player,now);
    await trail.checkAmbush(player,now+550);
    await trail.checkAmbush(player,now+1000);
    await trail.checkAmbush(player,now+1550);
  }
  assert.equal(player.bites,3);
  assert.ok(player.finished);
  assert.equal(player.total,0);
});

test("every mine chamber and seam is reachable through the real collision boundaries", () => {
  for (const mine of MINES) {
    const seen = new Set([mine.exit]);
    for (const cell of seen) {
      for (const next of mine.cells) {
        if (seen.has(next) || Math.abs(next.i-cell.i)+Math.abs(next.j-cell.j)!==1) continue;
        for (let t=0; t<=CELL; t+=0.125) {
          const x = cell.x+t*(next.i-cell.i);
          const z = cell.z+t*(next.j-cell.j);
          const here = cavePoint(mine,x,z);
          const plan = surveyPoint(mine,here.x,here.z);
          assert.ok(Math.hypot(plan.x-x,plan.z-z)<1e-8);
          assert.equal(mineBlocked(mine,here.x,here.z,0.38),false);
        }
        seen.add(next);
      }
    }
    assert.equal(seen.size,mine.cells.length);
    assert.equal(mine.veins.length,3);
    assert.ok(mine.cells.some(cell=>cell.narrow));
  }
});

test("a practice newborn is claimed once, persists and can be played at its nest", async () => {
  const data = new Map();
  const trail = practice(data);
  await trail.ensureWorld();
  const player = await join(trail);
  const other = await join(trail);
  const hatchling = trail.newborns[0];
  const claim = { kind:"snake",id:hatchling.id,tx:"local" };
  await trail.claim(player,claim);
  assert.equal(player.score,0);
  for (const hiker of [player,other]) {
    Object.assign(hiker,{x:hatchling.x,z:hatchling.z});
    trail.noteFinds(hiker);
    trail.noteFinds(hiker);
    assert.equal(hiker.score,100);
  }
  await Promise.all([trail.claim(player,claim),trail.claim(other,claim)]);
  assert.equal(player.score+other.score,450);
  const fresh = practice(data);
  await fresh.ensureWorld();
  assert.ok(!fresh.newborns.some(item=>item.id===hatchling.id));
  assert.equal((await fresh.practiceSnakes(wallet)).length,1);
  const ws = {deserializeAttachment:()=>({wallet}),send(){}};
  await fresh.join(ws,{role:"snake",snakeId:hatchling.id});
  const snake = fresh.playerFor(ws);
  assert.equal(snake.snake.id,hatchling.id);
  assert.deepEqual([snake.x,snake.z],[hatchling.x,hatchling.z]);
});

test("wooden signs stop both roles, while only hikers can enter the finish", () => {
  assert.ok(SIGNS.length);
  for (const role of ["snake","hiker"]) {
    for (const [x,z] of SIGNS) assert.ok(blocked(x,z,role));
    for (const {x,z} of FINISHES) {
      assert.ok(blocked(x,z+2.35,role));
      assert.equal(blocked(x,z,role),role==="snake");
    }
  }
});

test("each practice stone narrows the search for a distinct, reachable diamondback", async () => {
  const trail = practice();
  await trail.ensureWorld();
  assert.equal(GUIDE.length,6);
  assert.equal(new Set(GUIDE.map(entry=>entry.pattern)).size,6);
  for (const entry of GUIDE) {
    const newborn = trail.newborns.find(item=>item.traits.lineage===entry.id);
    assert.ok(newborn,entry.name);
    assert.equal(newborn.clue,entry.id);
    assert.ok(hintFor(newborn).hint.length>20);
    assert.equal(inWater(newborn.x,newborn.z),false);
    assert.equal(onTrail(newborn.x,newborn.z),false);
    assert.ok(verifySpawn(newborn.proof,newborn.proof.commitment));
    assert.equal(newborn.traits.pattern,entry.pattern);
    assert.equal(blocked(newborn.x,newborn.z,"hiker"),false);
    assert.equal(blocked(newborn.x,newborn.z,"snake"),false);
  }
});

test("a stone is a tracking clue, saved by finishing and retired by a matching claim", async () => {
  const data = new Map();
  const trail = practice(data);
  await trail.ensureWorld();
  const vein = MINE.veins.find(v=>v.id==="gem-1");
  const search = async () => {
    const hiker = await join(trail);
    Object.assign(hiker,{x:vein.x,z:vein.z+1.5,pick:true});
    for (let i=0;i<MINE_HITS;i++) {
      hiker.miningUntil = 0;
      trail.mine(hiker);
    }
    await trail.claim(hiker,{kind:"gem"});
    assert.equal(hiker.score,0);
    assert.deepEqual(tracking({...hiker,collected:[...hiker.collected]}),[GUIDE[0]]);
    return hiker;
  };
  const failed = await search();
  await trail.failRun(failed);
  assert.deepEqual((await join(trail)).guide.clues,[]);
  const finished = await search();
  Object.assign(finished,FINISHES[1]);
  await trail.finish(finished);
  const next = await join(trail);
  assert.deepEqual(next.guide.clues,[vein.id]);
  const stakeout = trail.newborns.find(item=>item.traits.lineage===vein.id);
  Object.assign(next,{x:stakeout.x,z:stakeout.z});
  trail.noteFinds(next);
  await trail.claim(next,{kind:"snake",id:stakeout.id});
  assert.equal(next.score,350);
  assert.deepEqual(tracking({...next,collected:[]}),[]);
  trail.nextSpawnAt = 0;
  trail.populateNests();
  const repeat = await join(trail);
  const sibling = trail.newborns.find(item=>item.traits.lineage===vein.id);
  assert.notEqual(sibling.id,stakeout.id);
  assert.notEqual(sibling.proof.commitment,stakeout.proof.commitment);
  Object.assign(repeat,{x:sibling.x,z:sibling.z});
  trail.noteFinds(repeat);
  await trail.claim(repeat,{kind:"snake",id:sibling.id});
  assert.equal(repeat.claimedId,sibling.id);
  assert.equal(repeat.score,0);
  assert.equal(repeat.guide.owned.length,1);
});

test("real hiker steps apply sprint only on foot and charge only for movement", async () => {
  const trail = practice();
  const player = await join(trail);
  const start = player.x;
  const advance = sprint => walk(trail,player,{x:player.x+2,z:player.z,sprint});
  advance(false);
  const distance = player.x-start;
  advance(true);
  assert.ok(player.x-start > distance*2.5);
  assert.ok(player.stride.running);
  const remaining = player.stride.ms;
  walk(trail,player,{x:player.x,z:player.z,sprint:true});
  assert.ok(player.stride.ms > remaining);
  trail.crouch(player);
  advance(true);
  assert.equal(player.stride.running,false);
  trail.crouch(player);
  Object.assign(player,{x:40,z:36,water:"swim"});
  advance(true);
  assert.equal(player.stride.running,false);
});

test("a snake can cross the river, hunt the east-bank lizard, and see it respawn on land", async () => {
  const trail=practice();
  await trail.ensureWorld();
  const lizard=trail.food.find(item=>item.kind==="lizard");
  assert.ok(lizard);
  assert.equal(inWater(lizard.x,lizard.z),false);
  assert.equal(blocked(lizard.x,lizard.z,"snake"),false);
  const ws={deserializeAttachment:()=>({wallet}),send(){}};
  await trail.join(ws,{role:"snake",snakeId:"local"});
  const snake=trail.playerFor(ws);
  let swam=false;
  for (let i=0;i<65 && snake.x<lizard.x-.4;i++) {
    trail.move(snake,{x:snake.x+.42,z:40},(snake.lastCrawl ?? Date.now())+120);
    if (snake.water==="swim") swam=true;
  }
  assert.ok(swam);
  assert.ok(snake.x>45 && !snake.water);
  assert.ok(snake.lastCrawl>snake.uncoilUntil);
  snake.uncoilUntil=0; // The simulated crawl has passed the lock.
  trail.hunt(snake);
  await snake.banking;
  assert.equal(snake.score,10);
  assert.ok(!trail.food.some(item=>item.id===lizard.id));
  trail.foodGoneAt=Date.now()-21000;
  trail.respawnFood();
  const next=trail.food.find(item=>item.kind==="lizard");
  assert.ok(next);
  assert.equal(inWater(next.x,next.z),false);
});

test("saved submerged lizards move ashore without changing IDs or other prey", async () => {
  const mouse={id:"mouse",x:18,z:22,kind:"mouse"};
  const saved=new Map([["world",{food:[{id:"old",x:41,z:36,kind:"lizard"},mouse]}]]);
  const trail=practice(saved);
  await trail.ensureWorld();
  const [lizard,other]=saved.get("world").food;
  assert.equal(lizard.id,"old");
  assert.equal(lizard.kind,"lizard");
  assert.equal(inWater(lizard.x,lizard.z),false);
  assert.deepEqual(other,mouse);
  const reloaded=practice(saved);
  await reloaded.ensureWorld();
  assert.deepEqual(reloaded.food,[lizard,mouse]);
});

test("the server keeps each birth draw secret, restores it, then opens only the claimed one",async()=>{
  const data=new Map();
  const trail=practice(data);
  await trail.ensureWorld();
  const proofList=async game=>(await game.fetch(new Request("https://trail.local/spawn-proofs"))).json();
  const live=await proofList(trail);
  assert.equal(live.commitments.length,6);
  assert.deepEqual(live.reveals,[]);
  const cold=practice(data);
  await cold.ensureWorld();
  assert.deepEqual(await proofList(cold),live);
  const player=await join(cold);
  const snake=cold.newborns[0];
  const frames=[];
  player.ws.send=s=>frames.push(JSON.parse(s));
  const view=()=>{cold.sendView(player);return frames.at(-1)};
  assert.equal(view().newborns.length,0);
  player.collected.add(snake.clue);
  const hint=view().you.guide.hints[snake.clue];
  assert.deepEqual(Object.keys(hint).sort(),["habitat","hint","pattern"]);
  assert.ok(!JSON.stringify(frames).includes(snake.id));
  Object.assign(player,{x:snake.x,z:snake.z});
  await cold.claim(player,{kind:"snake",id:snake.id});
  assert.equal(cold.newborns.length,6,"no claim before discovery");
  assert.equal(view().newborns[0].id,snake.id);
  assert.ok(!JSON.stringify(frames).includes(snake.proof.seed));
  await cold.claim(player,{kind:"snake",id:snake.id});
  const after=await proofList(cold);
  assert.equal(after.reveals.length,1);
  assert.equal(after.commitments.length,5);
  const [reveal]=after.reveals;
  assert.ok(verifySpawn(reveal,live.commitments[0]));
  assert.ok(!verifySpawn({...reveal,x:reveal.x+1},live.commitments[0]));
  assert.ok(!verifySpawn({...reveal,id:"another"},live.commitments[0]));
  assert.ok(!verifySpawn(reveal,live.commitments[1]));
  assert.equal(view().you.guide.hints[snake.clue],undefined);
});

test("legacy fixed sites relocate once and keep their collection identity",async()=>{
  const data=new Map([["world",{practiceSeeded:true,newborns:[
    {id:"before",traits:{},homeX:-78,homeZ:36,x:-78,z:36,bornAt:123}
  ]}]]);
  const game=practice(data);
  await game.ensureWorld();
  const snake=game.newborns.find(s=>s.id==="before");
  assert.equal(snake.traits.lineage,"gem-5");
  assert.ok(snake.proof);
  assert.equal(game.newborns.length,6);
  const next=practice(data);
  await next.ensureWorld();
  assert.deepEqual(next.newborns.find(s=>s.id==="before").proof,snake.proof);
});

test("signs come from past movement, age out and become harder to spot for everyone",()=>{
  assert.deepEqual([0,3,9,21,999].map(pressure),[0,1,2,3,3]);
  const snake=placeSnake({id:"track",bornAt:0,traits:{}},[],0);
  // Use an open stretch in the cedar junction to exercise movement.
  Object.assign(snake,{x:-77,z:34,homeX:-77,homeZ:34,zone:1});
  for (let i=1;i<=12 && !snake.tracks.length;i++) wander(snake,i*25000,3);
  const mark=snake.tracks[0];
  assert.ok(mark);
  assert.equal(mark.x,-77);
  assert.equal(mark.z,34);
  assert.ok(Math.hypot(mark.x-snake.x,mark.z-snake.z)>1);
  const [fresh]=evidence(mark,[snake],3,mark.at);
  assert.ok(fresh.fresh && fresh.direction);
  assert.ok(!JSON.stringify(fresh).includes(snake.proof.seed));
  assert.deepEqual(evidence({x:194,z:10},[snake],0,mark.at),[]);
  assert.equal(evidence(mark,[snake],3,mark.at+20000)[0].direction,null);
  assert.deepEqual(evidence(mark,[snake],3,mark.at+45000),[]);
});

test("a warning has just one coarse direction, no coordinates and no heartbeat replay",async()=>{
  const trail=practice();
  const player=await join(trail);
  const frames=[];
  player.ws.send=s=>frames.push(JSON.parse(s));
  const ws={deserializeAttachment:()=>({wallet}),send(){}};
  await trail.join(ws,{role:"snake"});
  const snake=trail.playerFor(ws);
  Object.assign(player,{x:snake.x-6,z:snake.z});
  trail.rattle(snake);
  trail.rattle(snake);
  trail.sendView(player);
  await trail.webSocketMessage(player.ws,JSON.stringify({type:"heartbeat"}));
  assert.deepEqual(frames.filter(v=>v.type==="warning"),[{type:"warning",sector:0}]);
  assert.ok(frames.at(-1).snakes.every(s=>s.id!==snake.id));
  assert.ok(snake.hidden);
  snake.rattledAt=0;
  player.x-=20;
  trail.rattle(snake);
  assert.equal(frames.filter(v=>v.type==="warning").length,1);
});

test("half of local ambushes chase, telegraph a lunge and can miss a sidestep",async()=>{
  assert.equal(ambushes.filter(s=>s.pursues).length*2,ambushes.length);
  const trail=practice();
  const player=await join(trail);
  trail.wild.sites=ambushes.slice();
  Object.assign(player,{x:-101,z:40});
  for(let t=0;t<=1100;t+=100) await trail.checkAmbush(player,t);
  const chaser=player.encounters.get(ambushes[1].id);
  assert.ok(chaser.x<-97 && chaser.aim);
  assert.equal(player.bites,0);
  player.x-=3;
  await trail.checkAmbush(player,1600);
  assert.ok(chaser.jumpUntil);
  assert.equal(player.bites,0);
});

test("a practice hiker searches, flees, resets, and takes an aimed bite without moving the snake or scoring",async()=>{
  const trail=practice();
  const ws={deserializeAttachment:()=>({wallet}),send(){}};
  await trail.join(ws,{role:"snake"});
  const snake=trail.playerFor(ws);
  const h=snake.trainer;
  assert.equal(h.mode,"search");
  assert.ok(h.x>snake.x);
  const start=h.x;
  snake.hidden=false;
  trackerStep(h,snake,h.at+100);
  assert.ok(h.x<start && h.memory);
  const seen=h.memory.x;
  snake.hidden=true;
  snake.x-=1;
  trackerStep(h,snake,h.at+100);
  assert.equal(h.memory.x,seen);
  snake.x+=1;
  for(const mode of ["flee","patrol","hold"]) {
    await trail.webSocketMessage(ws,JSON.stringify({type:"trainer",mode,pace:1.5}));
    const npc=snake.trainer;
    assert.equal(npc.mode,mode);
    const before=npc.x;
    trackerStep(npc,snake,npc.at+100);
    if (mode==="hold") assert.equal(npc.x,before);
    if (mode==="flee") assert.ok(npc.x>before);
  }
  const anchor={x:snake.x,z:snake.z};
  trail.jumpBite(snake,{dx:1,dz:0});
  trail.jumpBite(snake,{dx:1,dz:0});
  assert.deepEqual({x:snake.x,z:snake.z},anchor);
  assert.equal(snake.trainer.bites,1);
  assert.equal(snake.score,0);
  assert.equal(trainingHiker(snake,"off",1,0),null);
});

test("a mine survey reveals only entered cells, keeps the other mine separate, and hides vein labels",()=>{
  const visited=new Set();
  const names=[];
  const ctx=new Proxy({fillText:name=>names.push(name)},{get:(obj,key)=>obj[key] || (()=>{})});
  const canvas={getContext:()=>ctx};
  for(const mine of MINES) {
    const you={...mine.exit,collected:[]};
    recordSurvey(visited,you);
    names.length=0;
    drawMap(canvas,you,0,visited);
    assert.deepEqual(names,["Shaft entrance"]);
    const seam=mine.cells.find(c=>c.name===mine.veins[0].name);
    recordSurvey(visited,seam.point);
    names.length=0;
    drawMap(canvas,you,0,visited);
    assert.deepEqual(names.sort(),[seam.name,"Shaft entrance"].sort());
  }
  assert.equal(visited.size,4);
});

test("live reservations require discovery, active proximity and the right wallet, including personal mining progress",async()=>{
  const trail=practice();
  await trail.ensureWorld();
  const hiker=await join(trail);
  const second=await join(trail);
  second.wallet="0x"+"2".repeat(40);
  const snake=trail.newborns[0];
  trail.env={RATTLE_ENV:"test"};
  assert.equal(await trail.reserve(wallet,"snake",snake.id),null);
  for (const p of [hiker,second]) {
    Object.assign(p,{x:snake.x,z:snake.z});
    trail.noteFinds(p);
  }
  hiker.finished=true;
  assert.equal(await trail.reserve(wallet,"snake",snake.id),null);
  hiker.finished=false;
  const expiry=await trail.reserve(wallet,"snake",snake.id);
  assert.ok(expiry>Date.now()/1000);
  assert.equal(await trail.reserve(wallet,"snake",snake.id),expiry);
  assert.equal(await trail.reserve(second.wallet,"snake",snake.id),null);
  const gem=trail.gems[0];
  Object.assign(second,{x:gem.x,z:gem.z+1.5,pick:true});
  gem.found=true;
  assert.equal(await trail.reserve(second.wallet,"gem",gem.id),null);
  second.strikes.set(gem.id,4);
  assert.ok(await trail.reserve(second.wallet,"gem",gem.id));
});

test("amethyst works after the matching pattern was found and keeps its hearing perk after a crossing",async()=>{
  const game=practice();
  await game.ensureWorld();
  const player=await join(game);
  const vein=game.gems.find(g=>g.id===AMETHYST);
  assert.equal(vein.name,"Amethyst");
  player.guide.owned.push(AMETHYST);
  Object.assign(player,{x:vein.x,z:vein.z+1.5,pick:true});
  for (let i=0;i<MINE_HITS;i++) {
    player.miningUntil=0;
    game.mine(player);
  }
  await game.claim(player,{kind:"gem",id:AMETHYST});
  assert.ok(player.collected.has(AMETHYST));
  assert.equal(player.score,0);
  assert.deepEqual(tracking({...player,collected:[...player.collected]}),[]);
  Object.assign(player,FINISHES[0]);
  await game.finish(player);
  const next=await join(game);
  assert.ok(next.guide.clues.includes(AMETHYST));
  game.wild.sites=ambushes.slice();
  Object.assign(next,{x:-105,z:40});
  const events=[];
  next.ws.send=value=>events.push(JSON.parse(value));
  await game.checkAmbush(next);
  await game.checkAmbush(next);
  assert.deepEqual(events,[{type:"warning",distant:true}]);
  assert.equal(next.encounters.size,0);
  next.x=-101;
  await game.checkAmbush(next);
  assert.equal(events.at(-1).sector,0);
  assert.equal(next.encounters.size,1);
});

test("distant warnings are private to amethyst hikers, with no exact bearing, source or extra visibility",async()=>{
  const game=practice();
  const ws={deserializeAttachment:()=>({wallet}),send(){}};
  await game.join(ws,{role:"snake"});
  const snake=game.playerFor(ws);
  snake.hidden=false;
  const hearing=await join(game),ordinary=await join(game);
  const nearEvents=[],normalEvents=[];
  hearing.ws.send=s=>nearEvents.push(JSON.parse(s));
  ordinary.ws.send=s=>normalEvents.push(JSON.parse(s));
  hearing.collected.add(AMETHYST);
  ordinary.collected.add("gem-1");
  for (const hiker of [hearing,ordinary]) Object.assign(hiker,{x:snake.x-16,z:snake.z});
  game.rattle(snake);
  assert.deepEqual(nearEvents,[{type:"warning",distant:true}]);
  assert.deepEqual(normalEvents,[]);
  game.sendView(hearing);
  assert.ok(!nearEvents.at(-1).snakes.some(s=>s.id===snake.id));
  hearing.x=snake.x-23;
  snake.rattledAt=0;
  game.rattle(snake);
  assert.equal(nearEvents.length,2);
  hearing.x=snake.x-5;
  snake.rattledAt=0;
  game.rattle(snake);
  assert.deepEqual(nearEvents.at(-1),{type:"warning",sector:0});
});

test("a hatchling eases to the nest boundary, can turn and go home, and never snaps to spawn",async()=>{
  const game=practice();
  const ws={deserializeAttachment:()=>({wallet}),send(){}};
  await game.join(ws,{role:"snake"});
  const snake=game.playerFor(ws);
  const birth={x:snake.x,z:snake.z};
  snake.snake={stage:"newborn",birth};
  let now=Date.now();
  const go=(dx,dz)=>game.move(snake,{x:snake.x+dx,z:snake.z+dz},now+=120);
  for(let i=0;i<65;i++){
    const before=snake.x;
    go(.42,0);
    assert.ok(snake.x>=before && snake.x-birth.x<=8);
    if (before-birth.x>7.5) assert.ok(snake.x-before<.16);
  }
  assert.ok(snake.x>birth.x+7.99);
  let message;
  ws.send=s=>{message=JSON.parse(s);};
  game.sendView(snake);
  assert.ok(message.you.nestEdge);
  go(0,.4);
  assert.ok(snake.z>birth.z+.35);
  for (let i=0;i<5;i++) go(-.42,0);
  game.sendView(snake);
  assert.equal(message.you.nestEdge,false);
  assert.ok(snake.x<birth.x+6.5);
});

test("the striking snake gets one private result per accepted attempt, with a count or miss cooldown",async()=>{
  const game=practice();
  const sent=[];
  const ws={deserializeAttachment:()=>({wallet}),send:text=>sent.push(JSON.parse(text))};
  await game.join(ws,{role:"snake"});
  const snake=game.playerFor(ws);
  const results=()=>sent.filter(e=>e.type==="strike");
  snake.trainer=trainingHiker(snake,"hold",2.8,Date.now());
  for(let bites=1;bites<=3;bites++){
    snake.cooldownUntil=snake.jumpUntil=0;
    game.jumpBite(snake,{dx:1,dz:0});
    game.jumpBite(snake,{dx:1,dz:0});
    assert.equal(results().length,bites);
    assert.deepEqual(results().at(-1),{type:"strike",outcome:"bite",bites});
  }
  snake.cooldownUntil=snake.jumpUntil=0;
  game.jumpBite(snake,{dx:1,dz:0});
  assert.deepEqual(results().at(-1),{type:"strike",outcome:"miss",seconds:10});
  snake.cooldownUntil=snake.jumpUntil=0;
  game.food=[{id:"prey",x:snake.x+1,z:snake.z}];
  game.hunt(snake);
  assert.deepEqual(results().at(-1),{type:"strike",outcome:"prey"});
  const hiker=await join(game);
  Object.assign(hiker,{x:snake.x+1,z:snake.z});
  const received=[];
  hiker.ws.send=text=>received.push(JSON.parse(text));
  snake.cooldownUntil=snake.jumpUntil=0;
  game.jumpBite(snake,{dx:1,dz:0});
  assert.deepEqual(results().at(-1),{type:"strike",outcome:"bite",bites:1});
  assert.ok(!received.some(e=>e.type==="strike"));
});

test("a third bite leaves a visible, untargetable hiker and a resettable practice tracker",async()=>{
  const game=practice();
  const sent=[];
  const ws={deserializeAttachment:()=>({wallet}),send:text=>sent.push(JSON.parse(text))};
  await game.join(ws,{role:"snake"});
  const snake=game.playerFor(ws);
  const hiker=await join(game);
  Object.assign(hiker,{x:snake.x+1,z:snake.z,bites:2});
  snake.trainer=trainingHiker(snake,"hold",2.8,Date.now());
  snake.trainer.bites=2;
  function bite() {
    snake.cooldownUntil=snake.jumpUntil=0;
    game.jumpBite(snake,{dx:1,dz:0});
    game.sendView(snake);
    return sent.at(-1).hikers;
  }
  const rowan=snake.trainer;
  assert.equal(bite().find(h=>h.id===rowan.id).bites,3);
  const down=bite().find(h=>h.id===hiker.id);
  assert.equal(down.bites,3);
  assert.ok(down.fallAge>=0);
  assert.ok(hiker.finished);
  assert.equal(game.nearestHiker(snake,5,()=>true),null);
  hiker.stagger.at-=9000;
  game.sendView(snake);
  assert.deepEqual(sent.at(-1).hikers.map(h=>h.id),[rowan.id]);
  await game.webSocketMessage(ws,JSON.stringify({type:"trainer",mode:"hold",pace:2.8}));
  assert.equal(snake.trainer.bites,0);
  assert.equal(snake.trainer.stagger,undefined);
});

test("movement and practice pursuit obey a shared stagger episode without moving idle hikers",async()=>{
  const game=practice();
  const hiker=await join(game);
  Object.assign(hiker,{...STARTS[1],bites:2,stagger:{at:0,duration:1000,side:1,force:1},nextStagger:4000});
  const origin={x:hiker.x,z:hiker.z};
  game.move(hiker,origin,370);
  assert.deepEqual({x:hiker.x,z:hiker.z},origin);
  game.move(hiker,{x:origin.x+2,z:origin.z},500);
  assert.ok(hiker.x>origin.x && hiker.z>origin.z+.15);
  assert.ok(Math.hypot(hiker.x-origin.x,hiker.z-origin.z)<.5);
  const npc={...hiker,mode:"flee",at:400,pace:2.8,bites:2,x:-108,z:40,home:{x:-108,z:40}};
  trackerStep(npc,{x:-112,z:40,hidden:false},500);
  assert.ok(npc.x>-108 && npc.z>40);
  const stopped={x:npc.x,z:npc.z};
  npc.bites=3;
  trackerStep(npc,{x:-112,z:40},700);
  assert.deepEqual({x:npc.x,z:npc.z},stopped);
});
