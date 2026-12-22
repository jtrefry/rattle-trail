// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
// The connected trail: records in the private API, mints on the chain. Set
// TRAIL_API_URL and TRAIL_API_KEY to run the same checks against a fresh
// api/ server instead of the stand-in below.
import test from "node:test";
import assert from "node:assert/strict";
import { Trail } from "../src/trail.js";
import { FINISHES } from "../src/layout.js";

const url=process.env.TRAIL_API_URL || "http://api.test";
const key=process.env.TRAIL_API_KEY || "test-key";
const ann="0x"+"a".repeat(40), bob="0x"+"b".repeat(40);
const snakes="0x"+"2".repeat(40), gems="0x"+"3".repeat(40);
const realFetch=globalThis.fetch;

function standIn() {
  const all=[],owners=new Map(),scores=new Map(),looks=new Map();
  const answer=(body,status=200)=>Response.json(body,{status});
  return async request=>{
    assert.equal(request.headers.get("Authorization"),"Bearer "+key);
    const path=new URL(request.url).pathname, body=request.method==="GET" ? null : await request.json();
    const waiting=()=>all.filter(s=>s.status==="unclaimed");
    if (path==="/newborns" && !body) return answer({newborns:waiting()});
    if (path==="/newborns") {
      const made=body.places.slice(0,body.count).map((place,i)=>({id:String(all.length+i+1),place,
        status:"unclaimed",bornAt:Math.floor(Date.now()/1000),palette:"copper",pattern:"diamond"}));
      all.push(...made);
      return answer({newborns:made});
    }
    if (path==="/newborns/metadata") {
      const {newbornId,...ids}=body;
      return answer(Object.assign(all.find(s=>s.id===newbornId),ids));
    }
    if (path==="/claims") {
      const s=all.find(s=>s.id===body.newbornId);
      if (!s) return answer({error:"newborn not found"},404);
      if (s.owner && s.owner!==body.wallet) return answer({error:"newborn already claimed"},409);
      Object.assign(s,{status:"claimed",owner:body.wallet,stage:"newborn"});
      owners.set(s.owner,s);
      return answer(s);
    }
    if (path==="/gem-claims") return answer({id:body.gemId,owner:body.wallet});
    if (path==="/scores" && !/^0x[0-9a-f]{40}$/i.test(body.wallet)) return answer({error:"wallet is required"},400);
    if (path==="/scores") { scores.set(body.id,body); return answer({}); }
    if (path==="/totals") {
      const out={hiker:0,snake:0,overall:0};
      for (const s of scores.values()) { out[s.role]+=s.points; out.overall+=s.points; }
      return answer(out);
    }
    const [,kind,wallet]=path.split("/");
    if (kind==="owners") return owners.has(wallet) ? answer(owners.get(wallet)) : answer({error:"none"},404);
    if (kind==="hikers") return looks.has(wallet) ? answer(looks.get(wallet)) : answer({body:"Male_Adult_01",height:100,
      skin:"tan",hair:"brown",shirt:"pine",pants:"pine",boots:"pine",pack:"pine"});
    return answer({error:"not found"},404);
  };
}

async function setup(t) {
  const api=process.env.TRAIL_API_URL ? realFetch : standIn();
  const chain={minted:new Map(),online:true}, net={api:true,scores:true};
  t.mock.method(globalThis,"fetch",async(input,init)=>{
    const request=new Request(input,init);
    if (request.url.startsWith(url)) {
      if (!net.api || (!net.scores && request.url.endsWith("/scores"))) throw new Error("api offline");
      return api(request);
    }
    if (!chain.online) throw new Error("chain offline");
    const {params:[call]}=await request.json();
    // One find is minted at a time here, so any lookup is about that find.
    const holder=chain.minted.get(call.to);
    const word=!holder ? "0" : call.data.length===74 && call.data.endsWith("1".padStart(64,"0")) ? holder.slice(2) : "1";
    return Response.json({result:"0x"+word.padStart(64,"0")});
  });
  const data=new Map();
  const storage={get:async k=>structuredClone(data.get(k)),put:async(k,v)=>{data.set(k,structuredClone(v));},
    transaction:action=>action(storage),setAlarm(){}};
  const env={RATTLE_ENV:"test",API_URL:url,API_KEY:key,SNAKE_CONTRACT:snakes,GEM_CONTRACT:gems};
  const open=async()=>{ const trail=new Trail({storage},env); await trail.ensureWorld(); return trail; };
  const trail=await open();
  async function join(game,wallet,role="hiker") {
    const ws={deserializeAttachment:()=>({wallet}),send(){},close(){}};
    await game.join(ws,{role,name:role});
    return game.playerFor(ws);
  }
  async function born() {
    trail.nextSpawnAt=1;
    await trail.maybeSpawn();
    return trail.newborns.at(-1);
  }
  const beside=(p,s)=>{ Object.assign(p,{x:s.x,z:s.z,spawnUntil:0}); trail.sendView(p); };
  const totals=async()=>(await trail.apiGet("/totals"));
  return {trail,open,join,born,beside,chain,net,storage,totals};
}

test("newborns are created, published, and kept in place across a restart",async t=>{
  const {trail,open,born}=await setup(t);
  const snake=await born();
  assert.ok(snake.traits.metadataId);
  assert.equal(trail.pending.length,0);
  const again=await open();
  const same=again.newborns.find(s=>s.id===snake.id);
  assert.equal(same.homeX,snake.homeX);
  assert.equal(again.newborns.length,trail.newborns.length);
});

test("a trail with no saved world takes its newborns from the API, and an offline API clears nothing",async t=>{
  const {trail,open,born,storage,net}=await setup(t);
  await born();
  const ids=trail.newborns.map(s=>s.id).sort();
  net.api=false;
  assert.deepEqual((await open()).newborns.map(s=>s.id).sort(),ids);
  net.api=true;
  await storage.put("world",undefined);
  const fresh=await open();
  assert.deepEqual(fresh.newborns.map(s=>s.id).sort(),ids);
  assert.ok(fresh.newborns.every(s=>s.proof && Number.isFinite(s.x)));
});

test("a paid mint is recorded whatever happens to the run",async t=>{
  const {trail,join,born,beside,chain}=await setup(t);
  const cases=[
    p=>trail.failRun(Object.assign(p,{bites:3}),false),
    p=>{ p.finished=true; },
    p=>{ p.carry={x:p.x,z:p.z,heldAt:Date.now(),flashAt:Date.now()+9000}; },
    p=>{ p.kit.busy=Date.now()+9000; },
  ];
  for (const interrupt of cases) {
    chain.minted.clear();
    const p=await join(trail,ann), snake=await born();
    beside(p,snake);
    assert.ok(await trail.reserve(ann,"snake",snake.id));
    await interrupt(p);
    chain.minted.set(snakes,ann);
    await trail.webSocketMessage(p.ws,JSON.stringify({type:"claim",kind:"snake",id:snake.id,tx:"0x"+"a".repeat(64)}));
    assert.ok(!trail.newborns.includes(snake));
    assert.deepEqual(trail.reservations,[]);
    assert.equal((await trail.apiGet(`/owners/${ann}/snake`)).id,snake.id);
    trail.drop(p.ws);
  }
});

test("the trail finds a mint by itself after the player leaves and the pass expires",async t=>{
  const {trail,join,born,beside,chain}=await setup(t);
  const p=await join(trail,ann), snake=await born();
  beside(p,snake);
  await trail.reserve(ann,"snake",snake.id);
  trail.drop(p.ws);
  const [r]=trail.reservations;
  r.expiry=Math.floor(Date.now()/1000)-300;
  chain.online=false;
  const rival=await join(trail,bob);
  beside(rival,snake);
  assert.equal(await trail.reserve(bob,"snake",snake.id),null,"an unread chain must not free the find");
  chain.online=true;
  chain.minted.set(snakes,ann);
  assert.equal(await trail.reserve(bob,"snake",snake.id),null);
  assert.ok(!trail.newborns.includes(snake));
  assert.equal((await trail.apiGet(`/owners/${ann}/snake`)).id,snake.id);
});

test("an unpaid pass frees the find after its grace period",async t=>{
  const {trail,join,born,beside}=await setup(t);
  const p=await join(trail,ann), snake=await born();
  beside(p,snake);
  await trail.reserve(ann,"snake",snake.id);
  await trail.settleMints();
  assert.equal(trail.reservations.length,1);
  trail.reservations[0].expiry=Math.floor(Date.now()/1000)-30;
  await trail.settleMints(Date.now()+20000);
  assert.equal(trail.reservations.length,1);
  trail.reservations[0].expiry-=60;
  const rival=await join(trail,bob);
  beside(rival,snake);
  assert.ok(await trail.reserve(bob,"snake",snake.id));
});

test("both roles save scores, and an offline API gets them later exactly once",async t=>{
  const {trail,join,net,totals}=await setup(t);
  const before=await totals();
  const h=await join(trail,ann), s=await join(trail,bob,"snake");
  Object.assign(h,{spawnUntil:0});
  for (let i=0;i<3;i++) { trail.scoreSnake(s,h); await s.banking; }
  assert.equal(s.score,50,"one bite score per opponent in ten minutes");
  assert.equal(s.total,50);
  net.scores=false;
  Object.assign(h,FINISHES[0]);
  await trail.finish(h);
  assert.equal(h.scoreSaved,false);
  assert.equal(trail.unsentScores.length,1);
  net.scores=true;
  await trail.resendScores();
  await trail.resendScores();
  assert.deepEqual(trail.unsentScores,[]);
  const after=await totals();
  assert.equal(after.snake-before.snake,50);
  assert.equal(after.hiker-before.hiker,h.score);
});

test("a score the API refuses does not hold back the others",async t=>{
  const {trail,totals}=await setup(t);
  const before=await totals();
  const good={id:crypto.randomUUID(),role:"hiker",wallet:ann,points:70};
  trail.unsentScores=[{id:"refused",role:"hiker",wallet:"nobody",points:1},good];
  await trail.resendScores();
  await trail.resendScores();
  assert.deepEqual(trail.unsentScores.map(s=>s.id),["refused"]);
  assert.equal((await totals()).hiker-before.hiker,70);
});

test("births pause when enough snakes wait",async t=>{
  const {trail}=await setup(t);
  const count=trail.newborns.length;
  trail.newborns.push(...Array.from({length:40},(_,i)=>({id:"x"+i})));
  trail.nextSpawnAt=1;
  await trail.maybeSpawn();
  assert.equal(trail.newborns.length,count+40);
});
