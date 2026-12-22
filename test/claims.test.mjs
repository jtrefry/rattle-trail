// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { claimKey,signClaim } from "../src/claim.js";
import { makeSessionCookie } from "../src/session.js";
import { idWord,mintOwner } from "../src/base.js";
import { Trail } from "../src/trail.js";

const wallet="0x"+"1".repeat(40);
const snake="0x"+"2".repeat(40);
const gem="0x"+"3".repeat(40);
const env={RATTLE_ENV:"test",SESSION_SECRET:"test-only",SNAKE_CONTRACT:snake,GEM_CONTRACT:gem,
  GEM_FEE_USD_CENTS:50,CLAIM_SIGNER_KEY:"11".repeat(32),GEM_CLAIM_SIGNER_KEY:"22".repeat(32)};

test("claim passes require session-bound trail approval, carry the reserved expiry and use distinct signers",async()=>{
  const cookie=await makeSessionCookie(wallet,env,true);
  const expiry=Math.floor(Date.now()/1000)+120;
  let allowed=false;
  const stub={fetch:async(url,request)=>{
    assert.equal(new URL(url).pathname,"/reserve");
    assert.equal(request.headers["X-Trail-Wallet"],wallet);
    assert.deepEqual(JSON.parse(request.body),{id:"find",kind:"snake"});
    return Response.json({expiry},{status:allowed?200:403});
  }};
  const settings={...env,TRAIL:{idFromName:name=>name,get:()=>stub}};
  const issue=()=>worker.fetch(new Request("https://trail.local/claim-pass",{
    method:"POST",headers:{Cookie:cookie},body:JSON.stringify({kind:"snake",id:"find",wallet:gem})
  }),settings);
  assert.equal((await issue()).status,403);
  allowed=true;
  const pass=await (await issue()).json();
  assert.equal(pass.wallet,wallet);
  assert.equal(pass.expiry,expiry);
  assert.match(pass.signature,/^0x[\da-f]{130}$/);
  for (const different of [{RATTLE_ENV:"production"},{SNAKE_CONTRACT:gem}]) {
    const moved=await signClaim("snake","find",wallet,{...env,...different},expiry);
    assert.notEqual(moved.signature,pass.signature);
  }
  assert.notEqual(pass.signature,(await signClaim("gem","find",wallet,env,expiry)).signature);
  assert.equal(claimKey("gem",{...env,GEM_CLAIM_SIGNER_KEY:"0x"+env.CLAIM_SIGNER_KEY}),null);
  await assert.rejects(signClaim("snake","find",wallet,env,1));
});

test("a find is minted only when the chain names its holder, and an unreadable chain is not an answer",async t=>{
  let token="0x"+"1".padStart(64,"0"), holder="0x"+wallet.slice(2).padStart(64,"0"), ok=true;
  t.mock.method(globalThis,"fetch",async(_,options)=>{
    const {method,params}=JSON.parse(options.body);
    assert.equal(method,"eth_call");
    if (!ok) throw new Error("offline");
    const {data,to}=params[0];
    assert.equal(to,snake);
    if (data==="0x"+idWord("tokenForNewborn(bytes32)").slice(0,8)+idWord("found")) return Response.json({result:token});
    assert.equal(data,"0x"+idWord("ownerOf(uint256)").slice(0,8)+"1".padStart(64,"0"));
    return Response.json({result:holder});
  });
  assert.equal(await mintOwner(env,"snake","found"),wallet);
  token="0x"+"0".repeat(64);
  assert.equal(await mintOwner(env,"snake","found"),"");
  token="0x";
  assert.equal(await mintOwner(env,"snake","found"),null);
  token="0x"+"1".padStart(64,"0");
  holder=null;
  assert.equal(await mintOwner(env,"snake","found"),null);
  ok=false;
  assert.equal(await mintOwner(env,"snake","found"),null);
  assert.equal(await mintOwner({RATTLE_ENV:"test"},"snake","found"),null);
});

test("both roles can enter repeatedly without spending credits or owning a snake",async t=>{
  const settings={...env,PLAY_CONTRACT:snake};
  const calls=[];
  t.mock.method(globalThis,"fetch",async(_,options)=>{
    calls.push(JSON.parse(options.body).method);
    return Response.json({result:"0x0"});
  });
  const db=new Map();
  const storage={get:key=>db.get(key),put:(k,v)=>db.set(k,v),transaction:fn=>fn(storage)};
  const game=new Trail({storage},settings);
  for (const role of ["hiker","hiker","snake"]) {
    const ws={deserializeAttachment:()=>({wallet}),send(){}};
    await game.join(ws,{role});
    assert.equal(game.playerFor(ws).role,role);
    if (role==="snake") assert.equal(game.playerFor(ws).snake.stage,"adult");
    game.drop(ws);
  }
  assert.deepEqual(calls,["eth_call"]);
  assert.equal(db.size,0);
});
