// SPDX-License-Identifier: MIT

// How the giant of Vesper overtakes itself, with a real snake, frame by frame.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { setWorkerFactory } from "procedural-animals";

globalThis.window ??= {};
const { createTrailSnake, poseTrailSnake }=await import("../src/client/snake.ts");
const { overtaking }=await import("../src/client/worlds/vesper/overtake.ts");
setWorkerFactory(()=>null);

test("the back of the giant goes by its head, and no part of it is stretched, or lies in another",async()=>{
  const animal=await createTrailSnake({stage:"adult",size:4.6,markSeed:7,rattleCount:12,finish:"vesper-sun",stance:"coil"},{quality:"light",onTrail:true,ground:()=>0,water:()=>null,position:new THREE.Vector3(),heading:0});
  const actor={animal,targetX:0,targetZ:0}, {px,py,pz,gx,gz,len,TL,hwMax}=animal.motion, last=px.length-1;
  assert.ok(TL>10,`${TL} m`);
  // It comes round a long bend, as somebody who is hunted does.
  let turn=.3;
  const pose=person=>poseTrailSnake(actor,{facingX:Math.sin(turn),facingZ:Math.cos(turn),jumping:false,jumpUntil:0,rattled:true,...person},1/60);
  for (let i=0;i<60;i++) pose({stance:"coil"});
  for (let i=0;i<900;i++) {
    turn+=.12/60*Math.sin(i/140);
    actor.targetX+=Math.sin(turn)*4/60; actor.targetZ+=Math.cos(turn)*4/60;
    pose({stance:"crawl"});
  }
  const ahead=k=>(px[k]-px[0])*Math.sin(turn)+(pz[k]-pz[0])*Math.cos(turn);
  let head=[];
  const was=Array.from(px,()=>[0,0]);
  let jump=0, slowest=0, near=Infinity, worst=0, which="";
  assert.ok(ahead(last)<-.6*TL,`its rattle is ${ahead(last).toFixed(1)} m behind`);
  for (let i=0;i<620;i++) {
    overtaking.share=Math.min(1,i/540);
    for (let k=0;k<=last;k++) was[k]=[px[k],pz[k]];
    pose({stance:"crawl"});
    // It takes a second to come to rest.
    if (i===60) head=[gx[0],gz[0]];
    for (let k=0;k<=last;k++) jump=Math.max(jump,Math.hypot(px[k]-was[k][0],pz[k]-was[k][1]));
    for (let k=0;k<last*.8;k++) { const off=Math.abs(Math.hypot(px[k+1]-px[k],py[k+1]-py[k],pz[k+1]-pz[k])/len[k]-1); if (off>worst) { worst=off; which=`${k} in frame ${i}`; } }
    if (i>60) for (let k=0;k<last;k+=3) for (let j=k;j<last*.9;j+=3) if ((j-k)/last*TL>5*hwMax) {
      const gap=Math.hypot(px[j]-px[k],pz[j]-pz[k])/(2*hwMax);
      if (gap<near) { near=gap; slowest=i; }
    }
  }
  assert.ok(Math.hypot(gx[0]-head[0],gz[0]-head[1])<.1,"its head stays where it stopped");
  assert.ok(ahead(last)>.02*TL,`its rattle ends ${ahead(last).toFixed(1)} m ahead of its head`);
  assert.ok(jump<.12,`it jumps ${jump.toFixed(2)} m in a frame`);
  assert.ok(near>.95,`in frame ${slowest} two parts of it are ${near.toFixed(2)} of its width apart`);
  assert.ok(worst<.2,`part ${which} is ${worst.toFixed(2)} too long or too short`);
  // Then it lies down as if that had been the plan.
  overtaking.share=null;
  jump=0;
  for (let i=0;i<900;i++) {
    for (let k=0;k<=last;k++) was[k]=[px[k],pz[k]];
    pose({stance:"coil"});
    for (let k=0;k<=last;k++) jump=Math.max(jump,Math.hypot(px[k]-was[k][0],pz[k]-was[k][1]));
  }
  assert.ok(jump<.3,`it jumps ${jump.toFixed(2)} m as it coils`);
  assert.ok(Math.hypot(px[last>>1]-head[0],pz[last>>1]-head[1])<.4*TL,"it coils where it stopped");
});
