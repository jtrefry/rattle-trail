// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Two real servers, one after the other, on the same records: whoever was
// playing goes on from where they were, after a polite stop and after a kill.
//
//   node tests/restart.mjs SERVER
//
// It keeps to a folder of its own and to one port of this machine.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const server=resolve(process.argv[2] ?? "bazel-bin/trail_server_unproved");
const port=process.env.PORT ?? "18095", url="http://127.0.0.1:"+port;
const folder=mkdtempSync(join(tmpdir(),"restart-")), records=join(folder,"data");
const pause=ms=>new Promise(done=>setTimeout(done,ms));

async function until(what,check,tries=1500) {
  let problem;
  for (let i=0;i<tries;i++) {
    try { const got=await check(); if (got) return got; } catch (error) { problem=error; }
    await pause(100);
  }
  throw new Error("never saw "+what,{cause:problem});
}

let running, log="";
async function run() {
  running=spawn(server,{env:{...process.env,RATTLE_ENV:"local",TRAIL_FAST:"1",WORLDS:"on",PORT:port,DATA_DIR:records,PUBLIC_DIR:resolve(import.meta.dirname,"../../public")}});
  running.stderr.on("data",text=>log+=text);
  running.stdout.on("data",text=>log+=text);
  await until("the server",async()=>(await fetch(url+"/health")).ok);
}
async function stop(signal) {
  const gone=new Promise(done=>running.once("exit",done));
  running.kill(signal);
  await gone;
}

/** Somebody with a browser, which has nothing but a cookie. */
async function player(name) {
  let cookie, socket, view, notes, closed;
  const say=message=>socket.send(JSON.stringify(message));
  const one={
    get you() { return view?.you; },
    get notes() { return notes; },
    get closed() { return closed; },
    say,
    async join(role=view?.you.role ?? "hiker") {
      cookie??=(await fetch(url+"/session",{method:"POST"})).headers.get("set-cookie").split(";")[0];
      [notes,view,closed]=[[],undefined,undefined];
      socket=new WebSocket(url.replace(/^http/,"ws")+"/ws",{headers:{Cookie:cookie}});
      socket.onmessage=({data})=>{ const message=JSON.parse(data); if (message.type==="view") view=message; else notes.push(message); };
      socket.onclose=({code})=>{ closed=code; };
      await until("a socket",()=>socket.readyState===1);
      say({type:"join",role,name,start:1,snakeId:role==="snake" && one.owns ? SNAKE.id : "local"});
      await until("a view",()=>view?.you);
    },
    drop() { socket.close(); },
    async walk(x,z,near=.4) {
      await until(`${name} at ${x}, ${z}`,()=>{
        const {you}=view, away=Math.hypot(x-you.x,z-you.z);
        if (away<near) return true;
        const step=Math.min(1,.5/away);
        say({type:"move",x:you.x+(x-you.x)*step,z:you.z+(z-you.z)*step});
      });
    },
    async ring(to) {
      await until(to,()=>{ say({type:"ring",to}); return view.you.there?.id===to; });
    },
  };
  return one;
}

/** What must be the same, however the server stopped. */
const carried=you=>({world:you.there?.id,pack:[...you.legend.pack].sort(),satchel:you.legend.satchel,bites:you.bites,score:you.score,role:you.role});
const apart=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

const SNAKE={id:"s1",bornAt:1000,palette:"rust",pattern:"striped",temperament:"shy",birthplace:"riverFord",markSeed:7};
/** Give a snake to whoever stands at the far camp. The server must be down. */
function giveSnake() {
  const {account}=JSON.parse(readFileSync(join(records,"paused.json"),"utf8")).find(row=>row.world==="gray" && row.trip.x<3010);
  writeFileSync(join(records,`snakes.${account}.json`),JSON.stringify([SNAKE]));
}

try {
  await run();
  const out=await player("Out"), home=await player("Home"), snake=await player("Snake");
  await Promise.all([out.join(),home.join(),snake.join()]);
  await Promise.all([out.walk(-114,45),home.walk(-100,41),snake.walk(-113,45)]);
  // One far out, one still in the valley, and one a snake at a camp far away.
  await out.ring("gray");
  await out.walk(3026,3.5);
  await snake.ring("gray");
  await stop("SIGTERM");
  giveSnake();
  snake.owns=true;
  await run();
  await Promise.all([out.join(),home.join(),snake.join()]);
  await until("a snake",()=>{ snake.say({type:"morph",role:"snake",snakeId:SNAKE.id}); return snake.you.role==="snake"; });
  for (const [signal,lost] of [["SIGTERM",1],["SIGKILL",6]]) {
    await out.walk(out.you.x+7,out.you.z);
    await home.walk(home.you.x+6,home.you.z);
    const all=[out,home,snake];
    // Whatever happened in the last second may be lost in a crash, and only that.
    const before=all.map(one=>({...carried(one.you),x:one.you.x,z:one.you.z,air:one.you.there?.gauge?.air}));
    await stop(signal);
    await until("the end of every socket",()=>all.every(one=>one.closed));
    if (signal==="SIGTERM") assert.deepEqual(all.map(one=>one.closed),[1012,1012,1012]);
    await run();
    await Promise.all(all.map(one=>one.join()));
    all.forEach((one,i)=>{
      const {x,z,air,...kept}=before[i];
      assert.deepEqual(carried(one.you),kept);
      assert.ok(apart(one.you,{x,z})<=lost,`${apart(one.you,{x,z})} m away after ${signal}`);
      if (air) assert.ok(Math.abs(one.you.there.gauge.air-air)<15);
      assert.ok(one.notes.some(note=>note.type==="notice" && note.message.includes("with everything you had")),JSON.stringify(one.notes));
    });
    console.log(signal+": everybody is where they were");
  }
  assert.deepEqual(JSON.parse(readFileSync(join(records,"paused.json"))).length,3);
  // A form changes at a camp only, also by going and coming back.
  assert.ok(apart(out.you,{x:3000,z:0})>30);
  out.drop();
  await until("the end of the socket",()=>out.closed);
  await out.join("snake");
  assert.equal(out.you.role,"snake");
  assert.ok(apart(out.you,{x:3000,z:0})<4,`a snake ${apart(out.you,{x:3000,z:0})} m from the camp`);
  console.log("another form starts at the camp");
} catch (error) {
  console.error(error,"\n"+log.split("\n").slice(-12).join("\n"));
  process.exitCode=1;
} finally {
  if (running?.exitCode==null && running?.signalCode==null) await stop("SIGKILL");
  rmSync(folder,{recursive:true,force:true});
}
process.exit();
