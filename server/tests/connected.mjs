// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Runs the trail server with the real API, and stand-ins for the chain and
// Arweave. It starts from a saved trail with a paid mint to confirm, a score
// to send, and a birth due, then restarts to see that nothing counts twice.
//   node tests/connected.mjs path/to/trail_api path/to/trail_server
import assert from "node:assert/strict";
import {spawn,spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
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
const uploads=new Map();
const arweave=stand(item=>{
  assert.equal(item.readUInt16LE(0),3);
  const id=createHash("sha256").update(item.subarray(2,67)).digest("base64url");
  uploads.set(id,item);
  return {id};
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

async function call(url,path,body) {
  const response=await fetch(url+path,{method:body ? "POST" : "GET",body:body && JSON.stringify(body),
    headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"}});
  return {status:response.status,body:await response.json()};
}

try {
  const api=await start(apiBinary,{PORT:"18091",DATA_DIR:join(folder,"api"),API_KEYS:key});
  const {body:{newborns:[minted]}}=await call(api.url,"/newborns",{count:1,places:["North River"]});
  await call(api.url,"/newborns/metadata",{newbornId:minted.id,imageId:"image",metadataId:"about"});
  mkdirSync(join(folder,"trail"));
  const world=join(folder,"trail","world.json");
  writeFileSync(world,JSON.stringify({newborns:[],pending:[],claimed_gems:[],next_spawn_at:1,claimed:0,reveals:[],
    reservations:[{owner,kind:"snake",id:minted.id,expiry:1,tx:"0x"+"ab".repeat(32),check_at:0}],
    unsent_scores:[{id:"score-1",role:"hiker",wallet:owner,points:120}],seeded:false}));
  const env={PORT:"18092",RATTLE_ENV:"test",DATA_DIR:join(folder,"trail"),PUBLIC_DIR:here("../../public"),
    API_URL:api.url,API_KEY:key,SESSION_SECRET:"only for this test ".repeat(3),
    RPC_URL:await chain,SNAKE_CONTRACT:"0x"+"2a".repeat(20),CLAIM_SIGNER_KEY:"11".repeat(32),
    ARWEAVE_UPLOAD_URL:await arweave,ARWEAVE_SIGNER_KEY:"22".repeat(32)};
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
    return body.newborns.length && body.newborns.every(snake=>snake.metadataId) && body.newborns;
  });
  for (const snake of born) {
    assert.notEqual(snake.id,minted.id);
    assert.ok(uploads.get(snake.imageId).includes("<svg"));
    const item=uploads.get(snake.metadataId);
    const about=JSON.parse(item.subarray(item.indexOf('{"name"')));
    assert.ok(about.image.endsWith("/"+snake.imageId));
  }
  console.log(born.length+" born, with files stored first");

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
} catch (error) {
  console.error(error);
  process.exitCode=1;
} finally {
  for (const child of running) child.kill();
  rmSync(folder,{recursive:true,force:true});
}
process.exit();
