// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
// Run with npm run test:hair. This uses the local Chrome installation and a
// loopback-only fixture. It never loads a wallet, server or external assets.
import { build } from "esbuild";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import assert from "node:assert/strict";

async function check(createPreview, Scene, normalizeLook, colors) {
  const canvas=document.querySelector("canvas");
  const preview=await createPreview(canvas);
  const copy=document.createElement("canvas");
  copy.width=copy.height=320;
  const ctx=copy.getContext("2d",{willReadFrequently:true});
  let height, angle, full;
  // Use the production meshes, uniforms, preview pose and lighting. Only
  // change the camera framing and model angle inside this isolated page.
  Scene.prototype.onBeforeRender=function(renderer,scene,camera) {
    const actor=scene.children.find(child=>child.isGroup);
    actor.rotation.y=angle;
    actor.updateMatrixWorld(true);
    camera.position.set(0,full ? 1.08 : height,full ? 3.75 : .68);
    camera.lookAt(0,full ? .94 : height,0);
    camera.updateMatrixWorld(true);
  };
  let checks=0;
  const failures=[];
  function inspect(condition,where) {
    checks++;
    if (!condition) failures.push(where);
  }
  function shot(body,hair,skin) {
    preview(normalizeLook({body,height:100,hair,skin}),"hair");
    ctx.clearRect(0,0,320,320);
    ctx.drawImage(canvas,0,0,320,320);
    return ctx.getImageData(0,0,320,320).data;
  }
  function diff(a,b,x,y,r) {
    let sum=0;
    for(let j=y-r;j<=y+r;j++) for(let i=x-r;i<=x+r;i++) {
      const k=4*(320*j+i);
      for(let c=0;c<3;c++) sum+=Math.abs(a[k+c]-b[k+c]);
    }
    return sum/(3*(2*r+1)**2);
  }
  for(const female of [true,false]) {
    height=female ? 1.54 : 1.64;
    const rig=female ? "Female_Adult_01" : "Male_Adult_01";
    for (const side of [1,-1]) {
      angle=side*Math.PI/2;
      full=false;
      const ref=shot(rig,"black","tan");
      const hair=female ? [[145,35],[181,39],[175,68],[154,55],[119,88],[105,123],[85,117],[24,115]]
        : [[145,45],[206,65],[213,87],[190,102],[145,112],[98,143],[108,166]];
      const skin=female ? [[148,108],[197,124],[215,83],[138,166]]
        : [[171,166],[222,146],[249,112],[161,195]];
      const point=(a,b,[x,y])=>diff(a,b,side===1 ? x : 319-x,y,4);
      for (const color of colors.filter(c=>c!=="black")) {
        const current=shot(rig,color,"tan");
        const name=rig+" "+side+" "+color;
        for (const pt of hair) {
          const d=point(ref,current,pt);
          inspect(d>12,name+" missed hair "+pt+" delta "+d.toFixed(1));
        }
        for (const pt of skin) {
          const d=point(ref,current,pt);
          inspect(d<4,name+" tinted skin "+pt+" delta "+d.toFixed(1));
        }
      }
      const deep=shot(rig,"auburn","deep"), pale=shot(rig,"auburn","fair");
      for (const pt of hair) inspect(point(deep,pale,pt)<10,rig+" "+side+" skin leaked into hair "+pt);
      for (const pt of skin) inspect(point(deep,pale,pt)>19,rig+" "+side+" missing skin "+pt);
      full=true;
      // Also exercise the much coarser texture levels used at wardrobe size.
      const dark=shot(rig,"black","tan"), light=shot(rig,"white","tan");
      const y=female ? 56 : 42;
      inspect(diff(dark,light,160+side*3,y,2)>42,rig+" "+side+" wardrobe temple");
      inspect(diff(dark,light,160+side*10,y+11,1)<12,rig+" "+side+" wardrobe cheek");
    }
  }
  if (!checks || colors.length!==6) throw Error("Hair test did not cover all six colors");
  return {checks,failures};
}

const entry=`
import { createPreview } from "./src/client/world.ts";
import { Scene } from "three";
import { normalizeLook, LOOK_HAIRS } from "./src/look.ts";
const report=result=>fetch("/result",{method:"POST",body:JSON.stringify(result)});
(${check.toString()})(createPreview,Scene,normalizeLook,LOOK_HAIRS).then(report)
  .catch(error=>report({error:String(error)}));`;
const bundle=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,write:false,format:"iife"});
let finish;
const completed=new Promise(resolve=>{finish=resolve;});
const server=createServer(async (req,res)=>{
  if (req.url==="/result" && req.method==="POST" && req.headers.origin==="http://"+req.headers.host) {
    let body="";
    for await (const chunk of req) body+=chunk;
    res.end();
    finish(body);
    return;
  }
  if (req.url==="/") {
    res.setHeader("Content-Type","text/html");
    return res.end('<!doctype html><body><canvas style="width:320px;height:320px"></canvas><script src="/fixture.js"></script></body>');
  }
  if (req.url==="/fixture.js") {
    res.setHeader("Content-Type","text/javascript");
    return res.end(bundle.outputFiles[0].contents);
  }
  if (/^\/(?:(avatars|animations)\/[a-zA-Z0-9._-]+\.glb|pack\.webp)$/.test(req.url)) {
    try { return res.end(await readFile("public"+req.url)); } catch { /* Return a real 404. */ }
  }
  res.writeHead(404).end();
});
const profile=await mkdtemp(join(tmpdir(),"trail-preview-"));
let browser,timer;
server.listen(0,"127.0.0.1");
await once(server,"listening");
try {
  const chrome=process.env.CHROME_BIN || (process.platform==="darwin"
    ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "google-chrome");
  browser=spawn(chrome,[
    "--headless","--disable-background-networking","--no-first-run","--user-data-dir="+profile,
    "http://127.0.0.1:"+server.address().port
  ],{stdio:"ignore"});
  const result=JSON.parse(await Promise.race([
    completed,
    once(browser,"exit").then(()=>{throw Error("Chrome exited before completing the preview");}),
    new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Preview timed out")),60000);}),
  ]));
  assert.ok(!result.error,result.error);
  assert.ok(result.checks>0);
  assert.deepEqual(result.failures,[]);
  console.log(result.checks+" hair and skin checks passed on both rendered Rocketbox rigs.");
} finally {
  clearTimeout(timer);
  server.close();
  if (browser?.pid && browser.exitCode==null && !browser.signalCode) {
    const done=once(browser,"exit");
    browser.kill();
    await done;
  }
  await rm(profile,{recursive:true,force:true,maxRetries:3});
}
