// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Noodle the hatchling walks with somebody. This lets the real one do it, over
// flat ground, slopes, and water, and looks at where its body is.
import test from "node:test";
import assert from "node:assert/strict";
import { setWorkerFactory } from "procedural-animals";

globalThis.window ??= {};
const { noodle } = await import("../src/client/companions/noodle.ts");
setWorkerFactory(() => null);

const DT=1/30;
/** Somebody with a Noodle, and what it says. `walk` lets them go for so many seconds. */
async function together({ground=()=>0,water=()=>null,free=()=>true}={}) {
  const heard=[], pet=noodle({ground,water,free,ready:async()=>{},hear:what=>heard.push(what)});
  const owner={x:0,z:0,heading:0,low:false}, others=[];
  let time=0;
  const step=(vx,vz,found=false)=>{
    owner.x+=vx*DT; owner.z+=vz*DT; time+=DT;
    if (vx || vz) owner.heading=Math.atan2(vx,vz);
    pet.lives({owner,others,found,sun:null,bright:1,time,dt:DT,still:false,ground});
  };
  step(0,0);
  for (let i=0;i<4000 && !pet.group.children.length;i++) await new Promise(done=>setTimeout(done,10));
  const animal=pet.group.children[0].userData.animal, motion=animal.motion;
  return {heard,pet,owner,others,animal,motion,step,walk(seconds,vx,vz,look=()=>{}) { for (let i=0;i<seconds/DT;i++) { step(vx,vz); look(); } }};
}
const away=(motion,{x,z})=>Math.hypot(motion.px[0]-x,motion.pz[0]-z);
/** Whether it lies in a coil that is done. */
const coiled=motion=>!motion.script && motion.layer.postures.some(({name,target})=>name==="coil" && target>0);

test("Noodle keeps beside somebody who walks or runs, and never goes between their feet",{timeout:240000},async()=>{
  for (const pace of [1.2,3.3,5.5]) {
    const {pet,owner,motion,walk}=await together();
    walk(2,0,pace);
    walk(4,0,pace,()=>{ const far=away(motion,owner); assert.ok(far>.35 && far<1.6,`at ${pace} m/s it is ${far.toFixed(2)} m away`); });
    // They turn around, and walk right through the place where it was.
    walk(2,0,-pace,()=>assert.ok(away(motion,owner)>.12,"it is under their feet"));
    pet.leave();
  }
});

test("Noodle lies down in a coil beside whoever stands still, and gets up when they go",{timeout:240000},async()=>{
  const {pet,owner,motion,heard,walk}=await together();
  walk(3,0,3.3);
  let t=0, done=0;
  walk(6,0,0,()=>{ t+=DT; if (!done && coiled(motion)) done=t; });
  assert.ok(done>0 && done<5,`it lay down after ${done.toFixed(1)} s`);
  assert.ok(away(motion,owner)<1.5);
  // It is glad to be there, for a moment.
  assert.ok(heard.length>=1 && heard.length<=4,heard.length+" noises");
  const before=heard.length;
  walk(20,0,0);
  assert.equal(heard.length,before,"it rattles at nobody");
  walk(1.5,0,3.3);
  assert.ok(!coiled(motion) && away(motion,owner)<1.7,"it stayed where it was");
  pet.leave();
});

test("Noodle shakes its button when somebody comes, and when you find something",{timeout:240000},async()=>{
  const {pet,heard,others,step,walk}=await together();
  walk(9,0,0);
  let before=heard.length;
  others.push({id:"ann",x:1.5,z:0});
  walk(2,0,0);
  assert.ok(heard.length>before,"nobody heard it when somebody came");
  walk(4,0,0);
  before=heard.length;
  step(0,0,true);
  walk(2,0,0);
  assert.ok(heard.length>before,"nobody heard it when you found something");
  pet.leave();
});

test("Noodle lies on the ground, uphill and downhill, and its button is over all of it",{timeout:240000},async()=>{
  const ground=(x,z)=>.7*Math.sin(z*.7)+.1*Math.sin(x*3), {pet,motion,walk}=await together({ground});
  walk(1,0,3.3);
  walk(4,0,3.3,()=>{
    const {px,py,pz,r}=motion, last=px.length-1;
    for (let i=3;i<last*.8;i++) {
      const over=py[i]-r[i]-ground(px[i],pz[i]);
      assert.ok(over>-.05 && over<.06,`part ${i} is ${over.toFixed(3)} m over the ground`);
    }
    assert.ok(py[last]-ground(px[last],pz[last])>.07,"its button lies on the ground");
  });
  pet.leave();
});

test("Noodle swims, and does not lie down on the water",{timeout:240000},async()=>{
  const water=(x,z)=>z>3 ? -.1 : null, {pet,motion,walk}=await together({water,ground:(x,z)=>z>3 ? -.9 : 0});
  walk(4,0,2.4);
  walk(5,0,0);
  assert.ok(!motion.script && !coiled(motion));
  assert.ok(Array.from(motion.py).every(y=>y>-.3),"it sank");
  pet.leave();
});

test("Noodle goes round a tree on the other side of its hiker",{timeout:240000},async()=>{
  // Trees all along the left of the path.
  const free=(x,z)=>!(x>.4 && x<1.2 && z>4 && z<14), {pet,owner,motion,walk}=await together({free});
  walk(3,0,2.4);
  walk(1.6,0,2.4,()=>assert.ok(motion.px[0]<owner.x+.4,"it went through a tree"));
  pet.leave();
});
