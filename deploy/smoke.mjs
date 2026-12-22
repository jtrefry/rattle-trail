// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
// Walk through a running connected trail as a new throwaway wallet: sign in,
// save a look, read the API, and join over the WebSocket in both roles.
//
//   node deploy/smoke.mjs https://testnet.rattletrail.com
import assert from "node:assert/strict";
import { secp256k1 } from "@noble/curves/secp256k1";
import { keccak_256 } from "@noble/hashes/sha3";

const base=new URL(process.argv[2] || "http://127.0.0.1:8787");
const key=secp256k1.utils.randomPrivateKey();
const hex=bytes=>[...bytes].map(b=>b.toString(16).padStart(2,"0")).join("");
const wallet="0x"+hex(keccak_256(secp256k1.getPublicKey(key,false).slice(1)).slice(-20));
let cookie="";
async function call(path,method="GET",body) {
  const response=await fetch(new URL(path,base),{method,headers:{Cookie:cookie,"Content-Type":"application/json"},
    body:body && JSON.stringify(body)});
  return {status:response.status,headers:response.headers,body:await response.json().catch(()=>null)};
}

const config=(await call("/config")).body;
assert.equal(config.practice,false,"the trail must be connected, not in practice mode");
assert.equal((await call("/session","POST",{wallet,issuedAt:Date.now()})).status,401);
const issuedAt=Date.now(), text=`Rattle Trail sign-in ${wallet} ${issuedAt}`;
const signed=secp256k1.sign(keccak_256(new TextEncoder().encode(`\x19Ethereum Signed Message:\n${text.length}${text}`)),key);
const session=await call("/session","POST",{wallet,issuedAt,signature:"0x"+hex(signed.toCompactRawBytes())+(27+signed.recovery).toString(16)});
assert.equal(session.status,200);
cookie=session.headers.get("Set-Cookie").split(";")[0];
console.log("signed in");

const look=(await call("/look")).body;
const saved=await call("/look","PUT",{...look,shirt:look.shirt==="wine" ? "pine" : "wine"});
assert.equal(saved.status,200);
assert.deepEqual((await call("/look")).body,saved.body);
console.log("look saved and read back");

for (const path of ["/api/health","/api/season","/api/totals"]) assert.equal((await call(path)).status,200,path);
assert.equal((await call("/api/newborns")).status,404);
console.log("API reads answer through the trail");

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
  if (role==="hiker") assert.equal(view.you.look.shirt,saved.body.shirt);
  socket.close();
  console.log(role+" joined");
}
const page=await (await fetch(base)).text();
const files=[...page.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(match=>match[1]);
assert.ok(files.length>=2,"the page names its script and style");
for (const file of [...files,"/animal-worker.js","/avatars/Male_Adult_01.low.glb"]) {
  const response=await fetch(new URL(file,base));
  assert.equal(response.status,200,file);
  await response.arrayBuffer();
}
console.log("page and files load");
process.exit(0);
