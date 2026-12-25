// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Real snakes, built as the game builds them, from the smallest to the giants.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { setWorkerFactory } from "procedural-animals";

globalThis.window ??= {};
const { createTrailSnake, poseTrailSnake }=await import("../src/client/snake.ts");
// There are no workers here. It builds them itself, one after another.
setWorkerFactory(()=>null);

const SIZES=[.7,1,1.5,2.2,3,3.8,4.6];
/** The light one is what a phone has. */
const lay=(size,quality="light")=>createTrailSnake({stage:"adult",markSeed:7,rattleCount:9,size,stance:"coil"},{quality,onTrail:true,ground:()=>0,water:()=>null,position:new THREE.Vector3(),heading:0});

/** How far its widest reaches from its middle, in lengths of the snake, and how often it goes round. */
function coil({motion}) {
  const {px,pz,TL}=motion, last=px.length-1, xs=Array.from(px), zs=Array.from(pz);
  const middle=list=>(Math.min(...list)+Math.max(...list))/2, x=middle(xs), z=middle(zs);
  let turns=0;
  for (let i=1;i<last;i++) {
    const before=Math.atan2(px[i]-px[i-1],pz[i]-pz[i-1]), after=Math.atan2(px[i+1]-px[i],pz[i+1]-pz[i]);
    turns+=Math.atan2(Math.sin(after-before),Math.cos(after-before))/(2*Math.PI);
  }
  return {x,z,reach:Math.max(...xs.map((at,i)=>Math.hypot(at-x,zs[i]-z)))/TL,turns:Math.abs(turns)};
}
/** How high its head and the root of its rattle are, and the top of its highest coil. */
const heights=({motion:{py,hwMax}})=>({head:py[0],rattle:py.at(-1),coil:Math.max(...Array.from(py).slice(Math.ceil(py.length/3),Math.floor(py.length*.86)))+.64*hwMax});
const whole=(animal,what,at={x:0,z:0})=>{
  const {x,z,reach,turns}=coil(animal);
  assert.equal(animal.motion.script,null,what+" is still winding");
  assert.ok(reach<.17 && turns>1.5,`${what} reaches ${reach.toFixed(2)} of its length, and goes round ${turns.toFixed(1)} times`);
  // A hiker keeps out of the red ring round its real place, so it has to lie in there.
  const beside=Math.hypot(x-at.x,z-at.z);
  assert.ok(beside<.15,`${what} lies ${beside.toFixed(2)} m beside its real place`);
};

test("a snake of every size lies in a whole coil when it is first seen",async()=>{
  for (const size of SIZES) for (const quality of ["light","low"]) whole(await lay(size,quality),`size ${size}, ${quality}`);
});

test("a giant holds its head and its rattle over its own coil, where a hiker can see them from any side",async()=>{
  for (const size of SIZES.filter(size=>size>2)) for (const quality of ["light","low"]) {
    const animal=await lay(size,quality), actor={animal,targetX:0,targetZ:0};
    const look=what=>{
      const {head,rattle,coil}=heights(animal);
      assert.ok(head>coil,`size ${size}, ${what}: its head is ${head.toFixed(2)} m up, and its coil ${coil.toFixed(2)}`);
      assert.ok(rattle>coil*1.4,`size ${size}, ${what}: its rattle is ${rattle.toFixed(2)} m up, and its coil ${coil.toFixed(2)}`);
    };
    look("at rest");
    for (let i=0;i<80;i++) poseTrailSnake(actor,{facingX:0,facingZ:1,jumping:false,jumpUntil:0,stance:"coil",rattled:true},.05);
    look("rattling");
  }
});

test("a giant finishes its coil, whoever makes it rattle or strike meanwhile",async()=>{
  for (const size of [1,4.6]) {
    const animal=await lay(size), actor={animal,targetX:0,targetZ:0};
    let fastest=0;
    const pass=(seconds,now)=>{
      for (let i=0;i<seconds*20;i++) {
        const {px,pz}=animal.motion, x=px[0], z=pz[0];
        poseTrailSnake(actor,{facingX:0,facingZ:1,jumping:false,jumpUntil:0,stance:"coil",...now},.05);
        if (!now?.jumping) fastest=Math.max(fastest,Math.hypot(px[0]-x,pz[0]-z)*20);
      }
    };
    // It crawls away, and lies down again somewhere else.
    for (let i=0;i<200;i++) { actor.targetZ+=.06*Math.sqrt(size); pass(.05,{stance:"crawl"}); }
    assert.ok(coil(animal).turns<1,"it crawled");
    pass(2);
    assert.ok(animal.motion.script,"it has begun to wind");
    fastest=0;
    pass(20);
    assert.ok(fastest<1.7,`size ${size}: its head whips about at ${fastest.toFixed(1)} m/s while it winds`);
    // It goes on, and is not left in peace this time.
    for (let i=0;i<200;i++) { actor.targetZ+=.06*Math.sqrt(size); pass(.05,{stance:"crawl"}); }
    pass(2);
    pass(1,{rattled:true});
    pass(.8,{jumping:true,jumpUntil:Infinity});
    pass(1.5,{rattled:true});
    pass(.5);
    pass(14);
    whole(animal,"size "+size,{x:0,z:actor.targetZ});
  }
});
