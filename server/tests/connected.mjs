// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Runs the trail server with the real API, and a stand-in for the chain. It
// starts from a saved trail with a paid mint to confirm, a score to send, and
// a birth due, then restarts to see that nothing counts twice. Last, it
// clears the snakes as a new test collection does.
//   node tests/connected.mjs path/to/trail_api path/to/trail_server
import assert from "node:assert/strict";
import {spawn,spawnSync} from "node:child_process";
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";

const [apiBinary,trailBinary]=process.argv.slice(2);
const here=path=>fileURLToPath(new URL(path,import.meta.url));
const folder=mkdtempSync(join(tmpdir(),"trail-"));
const owner="0x"+"1b".repeat(20), key="connected-test-key";
const running=[];

const word=text=>text.padStart(64,"0");
const chain=stand(body=>{
  const {data}=JSON.parse(body).params[0];
  return {jsonrpc:"2.0",id:1,result:"0x"+word(data.startsWith("0x6352211e") ? owner.slice(2) : "1")};
});
function stand(answer) {
  return new Promise(resolve=>{
    const server=createServer((request,response)=>{
      const parts=[];
      request.on("data",part=>parts.push(part));
      request.on("end",()=>{
        const body=JSON.stringify(answer(Buffer.concat(parts)));
        response.writeHead(200,{"Content-Type":"application/json","Content-Length":Buffer.byteLength(body)});
        response.end(body);
      });
    });
    server.listen(0,"127.0.0.1",()=>resolve("http://127.0.0.1:"+server.address().port));
  });
}

async function until(what,check) {
  let problem;
  for (let i=0;i<120;i++) {
    try {
      const value=await check();
      if (value) return value;
    } catch (error) { problem=error; }
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  throw new Error("never saw "+what,{cause:problem});
}

async function start(binary,env) {
  const child=spawn(binary,{env:{PATH:process.env.PATH,...env},stdio:"inherit"});
  running.push(child);
  const url="http://127.0.0.1:"+env.PORT;
  await until(binary+" to answer",async()=>(await fetch(url+"/health")).ok);
  return {url,async stop() {
    const gone=new Promise(resolve=>child.on("exit",resolve));
    child.kill();
    await gone;
  }};
}

async function call(url,path,body,method=body ? "POST" : "GET") {
  const response=await fetch(url+path,{method,body:body && JSON.stringify(body),
    headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"}});
  return {status:response.status,body:await response.json()};
}

// Snakes with pictures, ready to be born.
async function stock(url,count) {
  const pictures=["a","b","c"].map(digit=>digit.repeat(64));
  for (const {id} of (await call(url,"/stock",{count})).body.snakes)
    assert.equal((await call(url,"/stock/"+id,{pictures},"PUT")).status,200);
}

try {
  const api=await start(apiBinary,{PORT:"18091",DATA_DIR:join(folder,"api"),API_KEYS:key});
  await stock(api.url,3);
  const {body:{newborns:[minted]}}=await call(api.url,"/newborns",{count:1,places:["North River"]});
  mkdirSync(join(folder,"trail"));
  const world=join(folder,"trail","world.json");
  writeFileSync(world,JSON.stringify({newborns:[],pending:[],claimed_gems:[],next_spawn_at:1,claimed:0,reveals:[],
    reservations:[{owner,kind:"snake",id:minted.id,expiry:1,tx:"0x"+"ab".repeat(32),check_at:0}],
    unsent_scores:[{id:"score-1",role:"hiker",wallet:owner,points:120}],seeded:false}));
  const env={PORT:"18092",RATTLE_ENV:"test",DATA_DIR:join(folder,"trail"),PUBLIC_DIR:here("../../public"),
    API_URL:api.url,API_KEY:key,SESSION_SECRET:"only for this test ".repeat(3),
    RPC_URL:await chain,SNAKE_CONTRACT:"0x"+"2a".repeat(20),CLAIM_SIGNER_KEY:"11".repeat(32)};
  let trail=await start(trailBinary,env);

  const claimed=await until("the minted snake",async()=>{
    const {status,body}=await call(trail.url,"/api/snakes/"+minted.id);
    return status===200 && body;
  });
  assert.equal(claimed.owner,owner);
  console.log("a paid mint is recorded for its owner");
  const points=async()=>JSON.stringify((await call(trail.url,"/api/totals")).body);
  await until("the score",async()=>(await points()).includes("120"));
  console.log("a saved score is sent");
  const born=await until("a birth",async()=>{
    const {body}=await call(api.url,"/newborns");
    return body.newborns.length && body.newborns;
  });
  for (const snake of born) {
    assert.notEqual(snake.id,minted.id);
    // The birth time and the mark seed, where the contract looks for them.
    const number=BigInt(snake.chainTraits);
    assert.equal(number>>152n,BigInt(snake.bornAt));
    assert.equal((number>>128n)&0xffffffn,BigInt(snake.markSeed));
    assert.equal(snake.chainPictures,"0x"+"a".repeat(64)+"b".repeat(64)+"c".repeat(64));
  }
  console.log(born.length+" born, with traits for the contract");

  const before=await points();
  await until("the trail to be saved",()=>{
    const saved=JSON.parse(readFileSync(world,"utf8"));
    return !saved.reservations.length && !saved.unsent_scores.length && saved.newborns.length===born.length;
  });
  await trail.stop();
  trail=await start(trailBinary,env);
  const smoke=spawnSync(process.execPath,[here("../../deploy/smoke.mjs"),trail.url],{stdio:"inherit"});
  assert.equal(smoke.status,0);
  assert.equal(await points(),before);
  assert.equal((await call(api.url,"/newborns")).body.newborns.length,born.length);
  console.log("a restart counts nothing twice");

  await trail.stop();
  await api.stop();
  const clear=spawnSync("python3",["-I",here("../../deploy/clear-snakes.py"),join(folder,"api"),join(folder,"trail")],{stdio:"inherit"});
  assert.equal(clear.status,0);
  const fresh=await start(apiBinary,{PORT:"18091",DATA_DIR:join(folder,"api"),API_KEYS:key});
  assert.equal((await call(fresh.url,"/snakes/"+minted.id)).status,404);
  assert.deepEqual((await call(fresh.url,"/newborns")).body.newborns,[]);
  assert.equal((await call(fresh.url,"/stock")).body.ready,0);
  await stock(fresh.url,2);
  trail=await start(trailBinary,env);
  assert.equal(await points(),before);
  const next=await until("a birth in the new collection",async()=>(await call(fresh.url,"/newborns")).body.newborns[0]);
  assert.ok(born.every(snake=>Number(snake.id)<Number(next.id)));
  console.log("a new collection starts with no snakes and keeps the scores");
} catch (error) {
  console.error(error);
  process.exitCode=1;
} finally {
  for (const child of running) child.kill();
  rmSync(folder,{recursive:true,force:true});
}
process.exit();
