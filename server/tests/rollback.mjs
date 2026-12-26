// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Goes forward a release, back, and forward again, and checks that nothing a
// player had is lost. It runs the real deploy/update.sh in a folder of its
// own, with its own key, and stands in for the download and for systemd. The
// new release is made to look sick after somebody has played on it, so the
// script puts the old one back by itself, on the same data.
//   node tests/rollback.mjs path/to/old/trail_server path/to/new/trail_server
import assert from "node:assert/strict";
import {spawn,spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {chmodSync,copyFileSync,cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,symlinkSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {fileURLToPath} from "node:url";

const [oldServer,newServer]=process.argv.slice(2).map(path=>resolve(path));
const here=path=>fileURLToPath(new URL(path,import.meta.url));
const folder=mkdtempSync(join(tmpdir(),"rollback-"));
const at=(...path)=>join(folder,...path);
const port=process.env.PORT ?? "18094", url="http://127.0.0.1:"+port;

async function until(what,check,tries=300) {
  let problem;
  for (let i=0;i<tries;i++) {
    try {
      const value=await check();
      if (value) return value;
    } catch (error) { problem=error; }
    await new Promise(done=>setTimeout(done,100));
  }
  throw new Error("never saw "+what,{cause:problem});
}

// ---- The server's side of a release ----

function program(path,text) {
  writeFileSync(path,"#!/bin/sh\n"+text);
  chmodSync(path,0o755);
}

/** All that the script may run. If anything goes wrong here, it must never
 *  find the systemctl of the machine that this test is on. */
const TOOLS=["cat","chmod","cmp","cp","date","find","gzip","jq","mkdir","mktemp","mv","nohup","rm","sha256sum","sleep","ssh-keygen","tar"];

function setUp() {
  for (const name of ["live/public","bin","state","data","releases/latest/download"]) mkdirSync(at(name),{recursive:true});
  for (const tool of TOOLS) {
    const {status,stdout}=spawnSync("/bin/sh",["-c","command -v "+tool],{encoding:"utf8"});
    assert.equal(status,0,"this test needs "+tool);
    symlinkSync(stdout.trim(),at("bin",tool));
  }
  // The API is not part of this: it says that it is well.
  program(at("live/trail-api"),"exit 0\n");
  copyFileSync(oldServer,at("live/trail-server"));
  chmodSync(at("live/trail-server"),0o755);
  cpSync(here("../../public"),at("live/public"),{recursive:true});
  // The question whether the trail is well waits here until this test answers.
  program(at("bin/curl"),`for last in "$@"; do from=$last; done
while [ "$#" -gt 0 ]; do [ "$1" = -o ] && to=$2; shift; done
case $from in
  https://releases.test/*) cp "${folder}/releases/\${from#https://releases.test/}" "$to" ;;
  *:8080/health) until [ -e "${folder}/answer" ]; do [ -d "${folder}" ] || exit 1; sleep .1; done
    answer=$(cat "${folder}/answer"); rm "${folder}/answer"; exit "$answer" ;;
esac
`);
  program(at("bin/systemctl"),`[ "$2" = trail-server ] || exit 0
if [ -e "${folder}/pid" ]; then
  old=$(cat "${folder}/pid"); rm "${folder}/pid"; kill "$old"
  while kill -0 "$old" 2>/dev/null; do sleep .1; done
fi
[ "$1" = restart ] || exit 0
PORT=${port} RATTLE_ENV=local TRAIL_FAST=1 WORLDS=on DATA_DIR="${folder}/data" PUBLIC_DIR="${folder}/live/public" \\
  nohup "${folder}/live/trail-server" >>"${folder}/log" 2>&1 </dev/null &
echo $! >"${folder}/pid"
`);
  sh("ssh-keygen",["-q","-t","ed25519","-N","","-C","rollback test","-f",at("key")]);
  writeFileSync(at("signers"),"deploy "+readFileSync(at("key.pub"),"utf8"));
}

function sh(command,words) {
  const {status,stderr}=spawnSync(at("bin",command),words,{encoding:"utf8",env:{PATH:at("bin")}});
  assert.equal(status,0,command+": "+stderr);
}

const systemd=act=>sh("systemctl",[act,"trail-server"]);

/** Sign a release of the new server, as the workflow does. */
function publish(number) {
  const pack=at("pack"), latest=at("releases/latest/download");
  rmSync(pack,{recursive:true,force:true});
  mkdirSync(pack);
  copyFileSync(at("live/trail-api"),join(pack,"trail-api"));
  copyFileSync(newServer,join(pack,"trail-server"));
  chmodSync(join(pack,"trail-server"),0o755);
  cpSync(here("../../public"),join(pack,"public"),{recursive:true});
  mkdirSync(at("releases/download/live-"+number),{recursive:true});
  const tar=at("releases/download/live-"+number,"release.tar.gz");
  sh("tar",["-C",pack,"-czf",tar,"."]);
  const sha256=createHash("sha256").update(readFileSync(tar)).digest("hex");
  writeFileSync(join(latest,"release.json"),JSON.stringify({number,commit:String(number).padStart(40,"0"),sha256}));
  rmSync(join(latest,"release.json.sig"),{force:true});
  sh("ssh-keygen",["-q","-Y","sign","-n","rattle-trail-release","-f",at("key"),join(latest,"release.json")]);
}

/** Run the server's own update script once. */
function update() {
  const child=spawn("/bin/sh",[here("../../deploy/update.sh")],{stdio:"inherit",env:{PATH:at("bin"),
    RELEASES:"https://releases.test",LIVE_DIR:at("live"),STATE_DIR:at("state"),SIGNERS:at("signers"),TRIES:"1"}});
  updating=child;
  return new Promise(done=>child.on("exit",done));
}

let updating, last;
/** Wait for the server that was started after the last one we waited for. */
const awake=()=>until("the trail to answer",async()=>{
  const now=existsSync(at("pid")) && readFileSync(at("pid"),"utf8").trim();
  if (!now || now===last || !(await fetch(url+"/health")).ok) return false;
  last=now;
  return true;
});
const runs=server=>readFileSync(at("live/trail-server")).equals(readFileSync(server));
const says=()=>JSON.parse(readFileSync(at("state/public/release.json"),"utf8")).state;
function answer(well) {
  writeFileSync(at("answer.new"),well ? "0" : "1");
  renameSync(at("answer.new"),at("answer"));
}

// ---- A player ----

function player() {
  let cookie="", socket, view, notes=[];
  const say=message=>socket.send(JSON.stringify(message));
  return {
    say,
    view:()=>view,
    async call(path,body,method=body ? "POST" : "GET") {
      const response=await fetch(url+path,{method,headers:{Cookie:cookie,"Content-Type":"application/json"},body:body && JSON.stringify(body)});
      cookie=response.headers.get("Set-Cookie")?.split(";")[0] ?? cookie;
      assert.equal(response.status,200,path+" "+JSON.stringify(body ?? ""));
      return response.json();
    },
    camp(act,id="") { return this.call("/legend",{act,id}); },
    async profile() { return (await this.call("/legend")).profile; },
    async join() {
      notes=[];
      socket=new WebSocket(url.replace(/^http/,"ws")+"/ws",{headers:{Cookie:cookie}});
      socket.onmessage=event=>{
        const data=JSON.parse(event.data);
        if (data.type==="view") view=data; else notes.push(data);
      };
      await until("a socket",()=>socket.readyState===1);
      say({type:"join",role:"hiker",name:"Rollback",start:1,snakeId:"local"});
      await until("a view",()=>view?.you);
    },
    async walk(x,z,near=.3) {
      await until(`${x}, ${z}`,async()=>{
        const {you}=view, away=Math.hypot(x-you.x,z-you.z);
        if (away<near) return true;
        const step=Math.min(1,.5/away);
        say({type:"move",x:you.x+(x-you.x)*step,z:you.z+(z-you.z)*step});
      },1500);
    },
    async ring(to) {
      await until(to,()=>{
        say({type:"ring",to});
        return view.you.there?.id===to;
      });
    },
    heard:type=>notes.find(note=>note.type===type),
    leave() {
      socket.close();
      view=null;
    },
  };
}

/** Every record as it is on disk, once what is new has been written. */
async function records() {
  await new Promise(done=>setTimeout(done,2500));
  return Object.fromEntries(readdirSync(at("data")).filter(name=>name.endsWith(".json")).sort()
    .map(name=>[name,readFileSync(at("data",name),"utf8")]));
}
const profile=all=>Object.keys(all).find(name=>name.startsWith("legend."));

// ---- Forward, back, and forward ----

try {
  setUp();
  systemd("restart");
  await awake();
  const one=player();
  await one.call("/session",undefined,"POST");
  await one.join();
  one.leave();
  // Make them somebody who has walked here for a while.
  const mine=Object.keys(await records()).find(name=>name.startsWith("legend."));
  systemd("stop");
  const saved=JSON.parse(readFileSync(at("data",mine),"utf8"));
  writeFileSync(at("data",mine),JSON.stringify({...saved,xp:40000,amber:2000,finds:{jay:9,sailseed:1}}));
  systemd("restart");
  await awake();
  const first=await records(), before=await one.profile();

  publish(1);
  const sick=update();
  await awake();
  assert.ok(runs(newServer));
  assert.equal((await one.profile()).amber,before.amber);
  // Play for what only the new release has.
  await one.camp("trade","jay");
  await one.camp("trade","jay");
  await one.camp("pack","antivenom");
  await one.camp("pack","antivenom");
  await one.join();
  // Plant a tree by the ring.
  await one.walk(-110.3,45);
  await until("a tree",()=>{ one.say({type:"play",what:"sail-tree",value:0}); return one.heard("lasting"); });
  await one.walk(-114,45);
  await one.ring("gray");
  one.say({type:"leave",what:"antivenom"});
  await until("a parcel",()=>one.view().you.parcels?.length);
  await one.walk(3100,3.5,.6);
  await until("the stone",()=>{ one.say({type:"act",id:"stone"}); return one.heard("tale"); });
  one.leave();
  const forward=await records(), ahead=await one.profile();
  answer(false);
  await awake();
  assert.ok(runs(oldServer));
  answer(true);
  assert.equal(await sick,1);
  assert.equal(says(),"rolled back");
  console.log("the script put the last release back, by itself");

  // The player goes on, on the last release.
  assert.equal((await one.profile()).amber,ahead.amber);
  await one.camp("buy","petals");
  await one.camp("buy","trailmix");
  const spent=await one.profile(), behind=await records();
  assert.ok(spent.amber<ahead.amber);
  const added=Object.keys(forward).filter(name=>!(name in first));
  for (const name of added) assert.equal(behind[name],forward[name],"the last release changed "+name);
  console.log("it left alone",added.join(", "));

  publish(2);
  const well=update();
  await awake();
  assert.ok(runs(newServer));
  answer(true);
  assert.equal(await well,0);
  assert.equal(says(),"live");
  // All that the new release knew, with what was bought since on the last one.
  assert.deepEqual(await one.profile(),{...ahead,amber:spent.amber,wares:spent.wares,trail:spent.trail,
    stores:{...ahead.stores,trailmix:1},pack:[...ahead.pack,"trailmix"]});
  assert.ok(ahead.known.includes("gray/stone") && spent.wares.includes("petals"));
  // They are still out where they were when the script put the release back.
  await one.join();
  assert.equal(one.view().you.there?.id,"gray");
  await one.walk(3000,1);
  await until("the parcel",()=>one.view().you.parcels?.length);
  one.leave();
  // The tree is as old as it is, and still theirs.
  const planted=all=>JSON.parse(all["lasting.json"]);
  assert.deepEqual(planted(await records()),planted(forward));
  assert.equal(planted(forward)[0].kind,"sail-tree");
  console.log("forward, back, and forward: nothing is lost");
} catch (error) {
  console.error(error);
  if (existsSync(at("log"))) console.error(readFileSync(at("log"),"utf8").slice(-3000));
  process.exitCode=1;
} finally {
  if (updating?.exitCode===null) updating.kill("SIGKILL");
  if (existsSync(at("pid"))) systemd("stop");
  rmSync(folder,{recursive:true,force:true});
}
