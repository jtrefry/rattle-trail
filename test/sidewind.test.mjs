// SPDX-License-Identifier: MIT

// How the snakes of Vesper's sun side go, with a real snake, frame by frame.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { setWorkerFactory } from "procedural-animals";

globalThis.window ??= {};
const { createTrailSnake, poseTrailSnake }=await import("../src/client/snake.ts");
const { strokes }=await import("../src/client/worlds/vesper/sidewind.ts");
setWorkerFactory(()=>null);

const snake=()=>createTrailSnake({stage:"adult",markSeed:7,rattleCount:9,finish:"vesper-sun",stance:"coil"},{quality:"light",onTrail:true,ground:()=>0,water:()=>null,position:new THREE.Vector3(),heading:0});

test("a snake of the sun side goes sideways: what lies on the sand never slides, and it leaves slanted strokes",async()=>{
  const animal=await snake(), actor={animal,targetX:0,targetZ:0}, {px,py,pz,r,len,TL}=animal.motion, last=px.length-1;
  const pose=person=>poseTrailSnake(actor,{facingX:Math.sin(.7),facingZ:Math.cos(.7),jumping:false,jumpUntil:0,rattled:true,...person},1/60);
  for (let i=0;i<120;i++) pose({stance:"coil"});
  const before=strokes.count;
  let far=0, slid=0, steps=0, down=0, seen=0, worst=0, which="";
  const was=Array.from(px,()=>[0,0,false]);
  for (let i=0;i<420;i++) {
    far+=2.8/60;
    actor.targetX=Math.sin(.7)*far; actor.targetZ=Math.cos(.7)*far;
    pose({stance:"crawl"});
    if (i<90) { for (let k=0;k<=last;k++) was[k]=[px[k],pz[k],false]; continue; }
    let lies=0;
    for (let k=0;k<=last;k++) {
      const low=py[k]-r[k]<.001*TL, [x,z,lay]=was[k];
      // The neck looks ahead, and the rattle is held up.
      if (k>last*.24 && k<last*.8) {
        seen++;
        if (low) lies++;
        if (low && lay) { slid+=Math.hypot(px[k]-x,pz[k]-z); steps++; }
      }
      was[k]=[px[k],pz[k],low];
      if (k<last*.8) { const off=Math.abs(Math.hypot(px[k+1]-px[k],py[k+1]-py[k],pz[k+1]-pz[k])/len[k]-1); if (off>worst) { worst=off; which=`${k} in frame ${i}`; } }
    }
    down+=lies;
    const middle=Math.hypot(px[last>>1]-actor.targetX,pz[last>>1]-actor.targetZ);
    assert.ok(middle<.75*TL,`frame ${i}: its middle is ${middle.toFixed(1)} m from where the server has it`);
  }
  assert.ok(down/seen>.25 && down/seen<.75,`${(down/seen).toFixed(2)} of it lies on the sand`);
  // It goes 47 mm in a frame. What lies on the sand may give a tenth of that.
  assert.ok(slid/steps<.006,`what lies on the sand slides ${(1000*slid/steps).toFixed(1)} mm in a frame`);
  assert.ok(worst<.2,`part ${which} is ${worst.toFixed(2)} too long or too short`);
  const made=strokes.list.slice(before-strokes.count);
  assert.ok(made.length>=7,`${made.length} strokes`);
  for (const one of made.slice(0,-3)) {
    const slant=Math.acos(one.dx*Math.sin(.7)+one.dz*Math.cos(.7))*180/Math.PI;
    assert.ok(slant>35 && slant<75,`a stroke at ${slant.toFixed(0)} degrees`);
    assert.ok(one.laid>.8*one.long,`${one.laid.toFixed(1)} of ${one.long.toFixed(1)} m is laid`);
  }
  // It winds itself up from where its body is, without a jump.
  let jump=0;
  for (let i=0;i<500;i++) {
    for (let k=0;k<=last;k++) was[k]=[px[k],pz[k]];
    pose({stance:"coil"});
    for (let k=0;k<=last;k++) jump=Math.max(jump,Math.hypot(px[k]-was[k][0],pz[k]-was[k][1]));
  }
  assert.ok(jump<.3,`it jumps ${jump.toFixed(2)} m as it coils`);
  assert.ok(Math.hypot(px[last>>1]-actor.targetX,pz[last>>1]-actor.targetZ)<1,"it coils where it stopped");
});
