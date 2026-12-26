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
const lay=(size,quality="light",look={})=>createTrailSnake({stage:"adult",markSeed:7,rattleCount:9,size,stance:"coil",...look},{quality,onTrail:true,ground:()=>0,water:()=>null,position:new THREE.Vector3(),heading:0});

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

/** The share of its rattle that shows from `eye`, past the body, which is a row of balls. */
function shows({motion:{px,py,pz,r,TL}},eye) {
  const last=px.length-1, at=i=>new THREE.Vector3(px[i],py[i],pz[i]), way=at(last).sub(at(last-1)).normalize();
  let seen=0;
  for (let k=1;k<=8;k++) {
    const bead=at(last).addScaledVector(way,.035*TL*k/8), ray=bead.clone().sub(eye), far=ray.length();
    ray.normalize();
    const covered=Array.from(px,(_,i)=>i).slice(0,-6).some(i=>{
      const joint=at(i).sub(eye), near=joint.dot(ray);
      return near<far-.02 && joint.addScaledVector(ray,-near).length()<r[i]*.95;
    });
    if (bead.y>.02 && !covered) seen++;
  }
  return seen/8;
}

test("a coiled snake of every size holds up its rattle, and a hiker sees it from every side",async()=>{
  for (const size of SIZES) for (const seed of [7,31,55]) for (const finish of size===1 ? [undefined,"vesper-sun"] : [undefined]) {
    const animal=await lay(size,"light",{markSeed:seed,finish}), actor={animal,targetX:0,targetZ:0}, {TL}=animal.motion;
    const pose=now=>{ for (let i=0;i<60;i++) poseTrailSnake(actor,{facingX:0,facingZ:1,jumping:false,jumpUntil:0,stance:"coil",...now},.05); };
    const look=(what,least)=>{
      const {rattle,coil}=heights(animal);
      assert.ok(rattle>coil,`size ${size}, ${what}: its rattle is ${rattle.toFixed(2)} m up, and its coil ${coil.toFixed(2)}`);
      assert.ok(rattle>least*TL,`size ${size}, ${what}: its rattle is only ${(rattle/TL).toFixed(3)} of its length up`);
      // Its own neck may stand in front of it for a moment, from one side at most.
      const sides=Array.from({length:12},(_,k)=>shows(animal,new THREE.Vector3(Math.sin(k*Math.PI/6),0,Math.cos(k*Math.PI/6)).multiplyScalar(size>2 ? 7 : 5).setY(1.6)));
      assert.ok(sides.filter(share=>share>.4).length>=11,`size ${size}, seed ${seed}, ${what}: from the sides it shows ${sides}`);
    };
    pose({});
    look("at rest",finish ? .11 : .055);
    pose({rattled:true});
    look("rattling",finish ? .1 : .07);
    pose({hidden:true});
    look("hidden",.09);
  }
});

/** The share of its body that lies on the ground. */
const lying=({motion:{py,r,TL}})=>Array.from(py).filter((up,i)=>up-r[i]<.012*TL).length/py.length;

test("a raised rattle leaves the coil on the ground, however it turns",async()=>{
  for (const size of [1,4.6]) for (const seed of [7,31]) for (const finish of [undefined,"vesper-sun"]) {
    const animal=await lay(size,"light",{markSeed:seed,finish}), actor={animal,targetX:0,targetZ:0};
    const look=(what,least)=>{
      const share=lying(animal), {x,z}=coil(animal);
      assert.ok(share>least,`size ${size}, ${finish}, ${what}: only ${share.toFixed(2)} of it is on the ground`);
      assert.ok(Math.hypot(x,z)<.13*animal.motion.TL,`size ${size}, ${finish}, ${what}: it lies ${Math.hypot(x,z).toFixed(2)} m beside its place`);
    };
    look("at rest",.6);
    for (const turn of [0,2.5,-1]) {
      for (let i=0;i<480;i++) poseTrailSnake(actor,{facingX:Math.sin(turn),facingZ:Math.cos(turn),jumping:false,jumpUntil:0,stance:"coil",rattled:true},1/60);
      look("turned by "+turn,.45);
    }
  }
});

test("a rattle that buzzes swings to both sides, and a quiet one is still",async()=>{
  const animal=await lay(1), actor={animal,targetX:0,targetZ:0}, {px,pz}=animal.motion;
  const swing=now=>{
    const went=[];
    for (let i=0;i<120;i++) {
      poseTrailSnake(actor,{facingX:0,facingZ:1,jumping:false,jumpUntil:0,stance:"coil",...now},1/60);
      if (i>60) went.push(Math.atan2(px.at(-1)-px.at(-2),pz.at(-1)-pz.at(-2)));
    }
    return Math.max(...went.map(one=>Math.abs(Math.sin(one-went[0]))));
  };
  assert.ok(swing({})<.1,"it is quiet");
  assert.ok(swing({rattled:true})>.3,"it buzzes");
});

test("a giant bites whoever stands beside it, on that side, and never drops its head or its rattle",async()=>{
  const animal=await lay(4.6), actor={animal,targetX:0,targetZ:0}, {px,py,pz,TL}=animal.motion;
  for (let side=0;side<8;side++) {
    const turn=side*Math.PI/4, facing={facingX:Math.sin(turn),facingZ:Math.cos(turn),stance:"coil"}, prey=new THREE.Vector3(2*facing.facingX,1.05,2*facing.facingZ);
    const pose=(frames,now,each=()=>{})=>{ for (let i=0;i<frames;i++) { poseTrailSnake(actor,{jumping:false,jumpUntil:0,...facing,...now},1/60); each(); } };
    pose(360,{rattled:true});
    let nearest=9;
    const rattle=()=>assert.ok(py.at(-1)>.05*TL,`its rattle drops to ${py.at(-1).toFixed(2)} m`);
    pose(30,{jumping:true,jumpUntil:Date.now()+1e6,prey},()=>{
      nearest=Math.min(nearest,Math.hypot(px[0]-prey.x,py[0]-prey.y,pz[0]-prey.z));
      rattle();
    });
    assert.ok(nearest<.6,`side ${side}: its head comes no nearer than ${nearest.toFixed(2)} m`);
    pose(120,{rattled:true},()=>{ rattle(); assert.ok(py[0]>.4,`its head drops to ${py[0].toFixed(2)} m`); });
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

test("a snake that rattles holds its head toward whoever it warns",async()=>{
  for (const [size,seed,turn] of [[1,1,2],[1,7,0],[.7,2,-1]]) {
    const animal=await lay(size,"light",{markSeed:seed}), actor={animal,targetX:0,targetZ:0}, {motion}=animal;
    for (let i=0;i<120;i++) poseTrailSnake(actor,{facingX:Math.sin(turn),facingZ:Math.cos(turn),jumping:false,jumpUntil:0,stance:"coil",rattled:true},.05);
    const {x,z}=coil(animal), ahead=((motion.px[0]-x)*Math.sin(turn)+(motion.pz[0]-z)*Math.cos(turn))/motion.TL;
    assert.ok(ahead>.1,`size ${size}, seed ${seed}: its head is only ${ahead.toFixed(2)} of its length ahead of its middle`);
  }
});
