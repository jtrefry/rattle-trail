// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
// Walk through a running connected trail as a new player: sign in,
// make a passkey, save a look, read the API, and join over the WebSocket in both roles.
//
//   node deploy/smoke.mjs https://rattletrail.com
// A second address says where players open the page, if that differs.
import assert from "node:assert/strict";
import {device} from "../server/tests/accounts.mjs";

const base=new URL(process.argv[2] || "http://127.0.0.1:8787");
let cookie="";
async function call(path,method="GET",body) {
  const response=await fetch(new URL(path,base),{method,headers:{Cookie:cookie,"Content-Type":"application/json"},
    body:body && JSON.stringify(body)});
  return {status:response.status,headers:response.headers,body:await response.json().catch(()=>null)};
}

const config=(await call("/config")).body;
assert.equal(config.practice,false,"the trail must be connected, not in practice mode");
assert.equal((await call("/account")).status,401);
assert.equal((await call("/legend")).status,401);
const session=await call("/session","POST");
assert.equal(session.status,200);
cookie=session.headers.get("Set-Cookie").split(";")[0];
assert.equal((await call("/session")).body.signedIn,true);
assert.deepEqual((await call("/account")).body.collection,[]);
const again=await call("/session","POST");
const holder=cookies=>cookies.split(";")[0].split(".")[1];
assert.equal(holder(again.headers.get("Set-Cookie")),holder(cookie));
console.log("signed in, and still the same player the next time");

const asked=(await call("/passkeys/challenge","POST",{for:"create"})).body;
const kept=await call("/passkeys","POST",device(process.argv[3] || base.origin).create(asked));
assert.equal(kept.status,200);
cookie=kept.headers.get("Set-Cookie").split(";")[0];
console.log("a passkey is made, which the trail needs");

const look=(await call("/look")).body;
const saved=await call("/look","PUT",{...look,shirt:look.shirt==="wine" ? "pine" : "wine"});
assert.equal(saved.status,200);
assert.deepEqual((await call("/look")).body,saved.body);
console.log("look saved and read back");

for (const path of ["/api/health","/api/season","/api/totals"]) assert.equal((await call(path)).status,200,path);
assert.equal((await call("/api/newborns")).status,404);
console.log("API reads answer through the trail");

const legend=(await call("/legend")).body;
assert.equal(legend.rank,1);
assert.equal(legend.contracts.length,4);
assert.equal(legend.goods.sets.flatMap(set=>set.finds).length,60);
assert.equal((await call("/legend","POST",{act:"buy",id:"goldleaf"})).status,409);
assert.ok(![...legend.week,...legend.legends].some(row=>"account" in row),"the board names no accounts");
console.log("the camp journal opens, and gives nothing away");

for (const role of ["hiker","snake"]) {
  const socket=new WebSocket(new URL("/ws",base).href.replace(/^http/,"ws"),{headers:{Cookie:cookie}});
  const view=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error(role+" got no view")),15000);
    socket.onerror=()=>reject(new Error(role+" socket failed"));
    socket.onopen=()=>socket.send(JSON.stringify({type:"join",role,name:"smoke",start:0,snakeId:"local"}));
    socket.onmessage=event=>{
      const data=JSON.parse(event.data);
      if (data.type==="error") reject(new Error(data.message));
      if (data.type==="view") { clearTimeout(timer); resolve(data); }
    };
  });
  assert.equal(view.you.role,role);
  assert.equal(view.you.legend.nerve,1);
  if (role==="hiker") assert.equal(view.you.look.shirt,saved.body.shirt);
  socket.close();
  console.log(role+" joined");
}
const page=await (await fetch(base)).text();
const files=[...page.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(match=>match[1]);
assert.ok(files.length>=2,"the page names its script and style");
for (const file of [...files,"/animal-worker.js","/avatars/Male_Adult_01.low.glb","/music/camp.mp3"]) {
  const response=await fetch(new URL(file,base));
  assert.equal(response.status,200,file);
  await response.arrayBuffer();
}
console.log("page and files load");
process.exit(0);
