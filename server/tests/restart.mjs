// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Two real servers, one after the other, on the same records: whoever was
// playing goes on from where they were, after a polite stop and after a kill.
// The same for a connection that is lost and leaves the server waiting: the
// next one of that player takes over, and nothing is ever in two hands.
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
  // Each `join` is another page, unless it says otherwise.
  let page=0, turn=0;
  let cookie, socket, view, notes, closed;
  const ends=[];
  const say=message=>socket.send(JSON.stringify(message));
  const one={
    get you() { return view?.you; },
    get omen() { return view?.omen; },
    get notes() { return notes; },
    get closed() { return closed; },
    /** How each of their connections ended, the first one first. */
    ends,
    say,
    /** `again` is for a page that lost its connection and opens another. Which one that is can be given too, and when somebody pressed its button. */
    async join(role=view?.you.role ?? "hiker",{again=false,turn: which=++turn,pressed=Date.now(),quiet=false}={}) {
      if (!again) page++;
      cookie??=(await fetch(url+"/session",{method:"POST"})).headers.get("set-cookie").split(";")[0];
      [notes,view,closed]=[[],undefined,undefined];
      // The last one is not closed here. That is how it is for whoever walks out of reach of it.
      const mine=socket=new WebSocket(url.replace(/^http/,"ws")+"/ws",{headers:{Cookie:cookie}}), number=ends.push(undefined)-1;
      mine.onmessage=({data})=>{ if (socket!==mine) return; const message=JSON.parse(data); if (message.type==="view") view=message; else notes.push(message); };
      mine.onclose=({code})=>{ ends[number]=code; if (socket===mine) closed=code; };
      await until("a socket",()=>mine.readyState===1);
      say({type:"join",role,name,start:1,snakeId:role==="snake" && one.owns ? SNAKE.id : "local",page:name+(typeof again==="number" ? again : page),turn:which,asked:Date.now()-pressed});
      if (!quiet) await until("a view",()=>view?.you);
    },
    get page() { return page; },
    drop() { socket.close(); },
    /** What the camp page would hear of the runs that wait. */
    async waits() { return (await (await fetch(url+"/legend",{headers:{Cookie:cookie}})).json()).waits; },
    async walk(x,z,near=.4) {
      await until(`${name} at ${x}, ${z}`,()=>{
        const {you}=view, away=Math.hypot(x-you.x,z-you.z);
        if (away<near) return true;
        const step=Math.min(1,.5/away);
        say({type:"move",x:you.x+(x-you.x)*step,z:you.z+(z-you.z)*step});
      },300).catch(error=>{ throw new Error(`${error.message}, but at ${view.you.x}, ${view.you.z}`); });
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

/** Change what is written down about this player. The server must be down. */
function rewrite(name,{row={},profile={}}) {
  const file=join(records,"paused.json"), rows=JSON.parse(readFileSync(file,"utf8")), mine=rows.find(one=>name(one));
  const {hiker,trip,...rest}=row, book=join(records,`journey.${mine.account}.json`);
  Object.assign(mine,rest);
  Object.assign(mine.hiker,hiker);
  Object.assign(mine.trip,trip);
  writeFileSync(file,JSON.stringify(rows));
  writeFileSync(book,JSON.stringify({...JSON.parse(readFileSync(book,"utf8")),...profile}));
}

try {
  await run();
  const out=await player("Out"), home=await player("Home"), snake=await player("Snake");
  await Promise.all([out.join(),home.join(),snake.join()]);
  await Promise.all([out.walk(-115,45),home.walk(-100,41),snake.walk(-111.5,45)]);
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
      assert.ok(one.notes.some(note=>note.type==="notice" && note.message.includes("You have everything you had")),JSON.stringify(one.notes));
    });
    console.log(signal+": everybody is where they were");
  }
  assert.deepEqual(JSON.parse(readFileSync(join(records,"paused.json"))).length,3);

  // One has bites, finds, and some nerve in the valley. The other has one medicine far out.
  const FINDS=["jay","jay","jay","jay","jay","jay","jay","jay","jay","sailseed"];
  await stop("SIGTERM");
  rewrite(row=>row.world==="valley",{row:{bites:2,hiker:{nerve:2.5,finds:FINDS,score:120},trip:{nerve:2.5,finds:FINDS}}});
  rewrite(row=>row.world==="gray" && row.trip.x>3010,{row:{trip:{pack:["wrap"],air:200}},profile:{stores:{wrap:1}}});
  await run();
  await Promise.all([out.join(),home.join()]);
  assert.equal(home.you.bites,2);
  assert.equal(home.you.legend.satchel.length,10);
  await home.walk(home.you.x+4,home.you.z);
  for (const [how,go] of [["the server still waits",()=>home.join()],["the page was loaded again",async()=>{ home.drop(); await until("the end",()=>home.closed); await home.join(); }]]) {
    const had={...carried(home.you),nerve:home.you.legend.nerve}, at={x:home.you.x,z:home.you.z}, first=home.ends.length-1;
    await go();
    assert.deepEqual({...carried(home.you),nerve:home.you.legend.nerve},had,how);
    assert.ok(apart(home.you,at)<1,`${apart(home.you,at)} m away when ${how}`);
    if (how.includes("waits")) await until("the end of the first",()=>home.ends[first]===4001);
  }
  console.log("a lost connection in the valley: the same place, bites, finds, and nerve");
  // Three connections, and each lays down all the medicine it has.
  const lying=()=>(out.you.parcels ?? []).length;
  for (let i=0;i<3;i++) {
    out.say({type:"leave",what:"wrap"});
    await until("a wrap on the ground",()=>lying()>0);
    await out.join();
    await pause(300);
    assert.equal(lying(),1,"one wrap is one wrap");
    assert.ok(!out.you.legend.pack.includes("wrap"));
  }
  assert.deepEqual(out.ends.slice(-4),[4001,4001,4001,undefined]);
  console.log("one medicine and four connections: still one medicine");
  // Nobody holds this one any more, so nobody breathes.
  out.say({type:"here",drawn:true});
  await until("an answer",()=>out.notes.some(note=>note.type==="heard"));
  const air=out.you.there.gauge.air;
  await pause(12000);
  await out.join();
  const used=air-out.you.there.gauge.air;
  assert.ok(used<8,`${used} s of air in 12 s of silence`);
  console.log("a page that has gone silent does not breathe");

  // A page that lost its connection is no second window, also if the older one is later than the newer.
  const ended=out.ends.length;
  await out.join("hiker",{again:true,turn:102});
  await out.join("hiker",{again:true,turn:103});
  await until("the end of the older one",()=>out.ends[ended]);
  assert.equal(out.ends[ended],4002);
  const stays=out.ends.length-1, late=out.you.id;
  await out.join("hiker",{again:true,turn:101,quiet:true});
  await until("the end of the late one",()=>out.closed);
  assert.deepEqual([out.closed,out.ends[stays]],[4002,undefined],"the late one took over");
  console.log("one page never takes itself for another window");

  // A phone lost its wire, and its player went on at a computer. The phone finds the trail again, and nobody touches it.
  await out.join("hiker");
  const phone=out.page, pressed=Date.now();
  await pause(300);
  await out.join("hiker");
  const desk=out.page, sat=Date.now();
  const comesBack=async()=>{
    const plays=out.ends.length-1;
    await out.join("hiker",{again:phone,pressed,quiet:true});
    await until("the end of the phone's connection",()=>out.closed);
    assert.deepEqual([out.closed,out.ends[plays]],[4001,undefined],"the phone took the game away");
  };
  await comesBack();
  // A crash forgets a second at most, and so also who was first in it.
  await pause(1500);
  await stop("SIGKILL");
  await run();
  // The phone is faster after a stop as well.
  await out.join("hiker",{again:phone,pressed,quiet:true});
  await until("the end of the phone's connection",()=>out.closed);
  assert.equal(out.closed,4001);
  await out.join("hiker",{again:desk,pressed:sat});
  await comesBack();
  const plays=out.ends.length-2;
  await out.join("hiker",{again:phone});
  await until("the end of the other one",()=>out.ends[plays]);
  assert.equal(out.ends[plays],4001);
  console.log("a page that comes back by itself does not take the game away, and a press does");

  // Going and coming back as another form carries nobody anywhere.
  await out.join("hiker");
  assert.notEqual(out.you.id,late);
  const was={...carried(out.you),x:out.you.x,z:out.you.z,air:out.you.there.gauge.air};
  assert.ok(apart(was,{x:3000,z:0})>30);
  out.drop();
  await until("the end of the socket",()=>out.closed);
  const [waits]=await out.waits();
  assert.deepEqual([waits.role,waits.where],["hiker","in the gray world"]);
  assert.ok(waits.left>590000 && waits.left<=600000,`${waits.left} ms left`);
  await out.join("snake");
  assert.deepEqual([out.you.role,Boolean(out.you.there)],["snake",false]);
  assert.ok(out.notes.some(note=>note.type==="notice" && note.message.startsWith("Your hiker waits in the gray world, for 10 minutes")),JSON.stringify(out.notes));
  const back=()=>{
    const {x,z,air,...kept}=was;
    assert.deepEqual(carried(out.you),kept);
    assert.ok(apart(out.you,was)<1,`${apart(out.you,was)} m from there`);
    assert.ok(out.you.there.gauge.air<=air,`${out.you.there.gauge.air} s of air after ${air}`);
  };
  // By the button, and by loading the page.
  await until("the hiker",()=>{ out.say({type:"morph",role:"hiker",snakeId:""}); return out.you.role==="hiker"; });
  back();
  await out.join("snake");
  await out.join("hiker");
  back();
  console.log("another form begins in the valley, and the hiker is where they were");

  // On Vesper, beside a Pacer, which walks on whether anybody looks or not.
  const setDown=async(x,z)=>{
    await stop("SIGTERM");
    rewrite(row=>row.world!=="valley" && !row.snake,{row:{world:"vesper",bites:0,trip:{x,z,air:240,most:240,pack:[],finds:[],outing:{world:"vesper",pack:[],since:Date.now(),troubles:[]}}}});
    await run();
    await out.join("hiker");
    assert.equal(out.you.there?.id,"vesper");
  };
  await setDown(6000,2);
  const pacer=()=>{ const [x,z]=out.you.there.creatures[0]; return {x,z}; };
  await setDown(pacer().x+3,pacer().z);
  await until("a walk under the Pacer",()=>{
    const {you}=out, to=pacer(), away=apart(you,to), step=Math.min(1,.5/away);
    if (you.along) return true;
    if (away>2) out.say({type:"move",x:you.x+(to.x-you.x)*step,z:you.z+(to.z-you.z)*step});
    out.say({type:"play",what:"along",value:0});
  },600);
  let covered=0;
  const goesOn=async(how,back)=>{
    // It stops to look now and then.
    await until("a Pacer that walks",async()=>{ const was=pacer(); await pause(500); return apart(was,pacer())>.5; });
    const from=pacer(), {air}=out.you.there.gauge, began=Date.now();
    await back();
    await pause(400);
    const {you}=out, gone=(Date.now()-began)/1000, used=air-you.there.gauge.air;
    assert.ok(you.along,`${how}: not under the Pacer any more, but ${apart(you,pacer())} m from it. ${JSON.stringify(out.notes.filter(note=>note.type==="notice"))}`);
    assert.ok(apart(you,pacer())<6,`${how}: ${apart(you,pacer())} m from it`);
    covered+=apart(from,pacer());
    // Less if it leads them past a bell. `ride_on.rt` has the rest of it.
    assert.ok(used<gone+6,`${how}: ${used} s of air in ${gone} s`);
  };
  await goesOn("a cut",async()=>{ out.drop(); await pause(3000); await out.join("hiker",{again:true}); });
  await goesOn("a wire that nobody closes",async()=>{ await pause(9000); await out.join("hiker",{again:true}); });
  await goesOn("a kill",async()=>{ await stop("SIGKILL"); await pause(2000); await run(); await out.join("hiker",{again:true}); });
  // How far it goes depends on how often it stands still, but it walked as each of them began.
  assert.ok(covered>3,`it went only ${covered} m`);
  console.log("a creature takes them along through a cut, a silence, and a kill");

  // A great event is not over because the server was.
  await setDown(6012,2);
  await until("a great event",()=>{ out.say({type:"omen",kind:"sails"}); return out.omen; });
  await until("a few sails",()=>out.omen.motes.length>2);
  // They are written down once a second.
  await pause(1100);
  const event=out.omen;
  await stop("SIGKILL");
  // Its time stands still meanwhile, but for the second that a crash forgets, and what a busy computer needs.
  await pause(12000);
  await run();
  await out.join("hiker",{again:true});
  await until("the event",()=>out.omen);
  assert.deepEqual([out.omen.kind,out.omen.got],[event.kind,event.got]);
  const flying=out.omen.motes.map(([id])=>id);
  assert.ok(event.motes.every(([id])=>flying.includes(id)),`${flying} of ${event.motes.map(([id])=>id)} still fly`);
  assert.ok(event.left-out.omen.left<9000,`${event.left-out.omen.left} ms of it were gone`);
  console.log("a great event goes on after a kill, with all that is left of it");
} catch (error) {
  console.error(error,"\n"+log.split("\n").slice(-12).join("\n"));
  process.exitCode=1;
} finally {
  if (running?.exitCode==null && running?.signalCode==null) await stop("SIGKILL");
  rmSync(folder,{recursive:true,force:true});
}
process.exit();
