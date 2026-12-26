// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Runs the trail server with the real API. It starts from a saved trail with a
// claim and a score to send and a birth due, then restarts to see that nothing
// counts twice.
//   node tests/connected.mjs path/to/trail_api path/to/trail_server
import assert from "node:assert/strict";
import {spawn,spawnSync} from "node:child_process";
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {testAccounts} from "./accounts.mjs";

const [apiBinary,trailBinary]=process.argv.slice(2);
const here=path=>fileURLToPath(new URL(path,import.meta.url));
const folder=mkdtempSync(join(tmpdir(),"trail-"));
const owner="1b".repeat(16), key="connected-test-key";
const running=[];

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
  const api=await start(apiBinary,{PORT:"18091",DATA_DIR:join(folder,"api"),API_KEYS:"trail:"+key});
  await stock(api.url,3);
  const {body:{newborns:[found]}}=await call(api.url,"/newborns",{count:1,places:["North River"]});
  mkdirSync(join(folder,"trail"));
  const world=join(folder,"trail","world.json");
  writeFileSync(world,JSON.stringify({newborns:[],pending:[],claimed_gems:[],next_spawn_at:1,claimed:0,reveals:[],
    reservations:[{owner,id:found.id}],
    unsent_scores:[{id:"score-1",role:"hiker",account:owner,points:120}],seeded:false}));
  const origin="https://trail.example";
  const env={PORT:"18092",SITE_ORIGIN:origin,RATTLE_ENV:"test",DATA_DIR:join(folder,"trail"),PUBLIC_DIR:here("../../public"),
    API_URL:api.url,API_KEY:key,SESSION_SECRET:"only for this test ".repeat(3)};
  let trail=await start(trailBinary,env);

  const claimed=await until("the claimed snake",async()=>{
    const {status,body}=await call(api.url,`/owners/${owner}/snakes`);
    return status===200 && body.snakes[0];
  });
  assert.equal(claimed.id,found.id);
  console.log("a saved claim is recorded for its owner");
  const points=async()=>JSON.stringify((await call(trail.url,"/api/totals")).body);
  await until("the score",async()=>(await points()).includes("120"));
  console.log("a saved score is sent");
  const born=await until("a birth",async()=>{
    const {body}=await call(api.url,"/newborns");
    return body.newborns.length && body.newborns;
  });
  for (const snake of born) {
    assert.notEqual(snake.id,found.id);
    assert.deepEqual(snake.pictures,["a","b","c"].map(digit=>digit.repeat(64)));
  }
  console.log(born.length+" born, with pictures");

  // Snakes born and claimed at the API, as if found on the trail.
  await stock(api.url,3);
  await testAccounts(trail.url,origin,async account=>{
    const {body:{newborns:[snake]}}=await call(api.url,"/newborns",{count:1,places:["North River"]});
    assert.equal((await call(api.url,"/claims",{newbornId:snake.id,account})).status,200);
    return snake.id;
  });

  const before=await points();
  await until("the trail to be saved",()=>{
    const saved=JSON.parse(readFileSync(world,"utf8"));
    return !saved.reservations.length && !saved.unsent_scores.length && saved.newborns.length===born.length;
  });
  await trail.stop();
  trail=await start(trailBinary,env);
  const smoke=spawnSync(process.execPath,[here("../../deploy/smoke.mjs"),trail.url,origin],{stdio:"inherit"});
  assert.equal(smoke.status,0);
  assert.equal(await points(),before);
  assert.equal((await call(api.url,"/newborns")).body.newborns.length,born.length);
  console.log("a restart counts nothing twice");
} catch (error) {
  console.error(error);
  process.exitCode=1;
} finally {
  // The trail saves once more as it stops.
  await Promise.all(running.filter(child=>child.exitCode===null && child.signalCode===null).map(child=>new Promise(resolve=>{
    child.on("exit",resolve);
    child.kill();
  })));
  rmSync(folder,{recursive:true,force:true});
}
process.exit();
