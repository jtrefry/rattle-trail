// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Ten kinds of companions, each let out for a walk with somebody. Noodle has a
// test of its own, which looks at every part of a snake.
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { setWorkerFactory } from "procedural-animals";

globalThis.window ??= {};
const { companions } = await import("../src/client/companions/index.ts");
const { versionsOf } = await import("../src/client/hatch.ts");
setWorkerFactory(() => null);

const DT=1/30, REAL=["fox","packrat","frog","raven","canary"], OURS=["trilobite","butterflies","fireflies","wisp"];
/** Somebody with a companion. `walk` lets them go for so many seconds. */
async function together(kind,{ground=()=>0,water=()=>null,free=()=>true,still=false}={}) {
  const pet=companions[kind]({dot:new THREE.Texture(),ground,water,free,ready:async()=>{},hear() {}}), owner={x:0,z:0,heading:0,low:false};
  let time=0;
  const step=(vx,vz)=>{
    owner.x+=vx*DT; owner.z+=vz*DT; time+=DT;
    if (vx || vz) owner.heading=Math.atan2(vx,vz);
    pet.lives({owner,others:[],found:false,sun:new THREE.Vector3(0,1,0),bright:1,time,dt:DT,still,ground});
  };
  step(0,0);
  for (let i=0;i<6000 && !pet.group.children.length;i++) await new Promise(done=>setTimeout(done,10));
  const animal=REAL.includes(kind) ? pet.group.children[0].userData.animal : null;
  return {pet,owner,animal,walk(seconds,vx,vz,look=()=>{}) { for (let i=0;i<seconds/DT;i++) { step(vx,vz); look(); } },
    /** Where it is, or all of them are. */
    places() {
      if (animal) return [animal.position];
      if (kind==="trilobite" || kind==="wisp") return [pet.group.position];
      return pet.group.getObjectByProperty("isSkinnedMesh",true).parent.children.filter(one=>one.isGroup).map(one=>one.getWorldPosition(new THREE.Vector3()));
    }};
}
const away=({places,owner})=>Math.max(...places().map(({x,z})=>Math.hypot(x-owner.x,z-owner.z)));

for (const kind of [...REAL,...OURS]) test(`the ${kind} keeps up with whoever it belongs to, and stays with them when they stand`,{timeout:300000},async()=>{
  const all=await together(kind), {walk,pet}=all;
  walk(3,0,3.3);
  walk(5,0,3.3,()=>assert.ok(away(all)<2.9,`it is ${away(all).toFixed(1)} m behind`));
  walk(4,0,0);
  walk(12,0,0,()=>assert.ok(away(all)<2.7,`it went ${away(all).toFixed(1)} m away`));
  // Around a corner, and on at a run.
  walk(4,5.5,0);
  walk(3,5.5,0,()=>assert.ok(away(all)<6,`at a run it is ${away(all).toFixed(1)} m behind`));
  walk(6,0,0);
  assert.ok(away(all)<2.7,`it did not come after them: ${away(all).toFixed(1)} m`);
  for (const {x,y,z} of all.places()) assert.ok([x,y,z].every(Number.isFinite));
  pet.leave?.();
});

test("those with feet stand on the ground, uphill and downhill",{timeout:300000},async()=>{
  const ground=(x,z)=>.5*Math.sin(z*.6)+.1*Math.sin(x*2);
  for (const kind of ["fox","packrat","trilobite"]) {
    const all=await together(kind,{ground});
    all.walk(5,0,3,()=>{ for (const {x,y,z} of all.places()) assert.ok(Math.abs(y-ground(x,z))<.12,`the ${kind} is ${(y-ground(x,z)).toFixed(2)} m over the ground`); });
    all.pet.leave?.();
  }
});

test("a bird flies while you walk, and lands when you stand",{timeout:300000},async()=>{
  for (const kind of ["raven","canary"]) {
    const {animal,walk,pet}=await together(kind);
    assert.equal(animal.motion.mode,"ground");
    walk(3,0,3.3);
    walk(3,0,3.3,()=>assert.ok(animal.motion.mode==="air" && animal.position.y>.8,`the ${kind} does not fly`));
    walk(5,0,0);
    assert.equal(animal.motion.mode,"ground");
    pet.leave();
  }
});

test("nobody lies down in water",{timeout:300000},async()=>{
  const wet={ground:()=>-.6,water:()=>-.1};
  for (const kind of ["raven","canary"]) {
    const {animal,walk,pet}=await together(kind,wet);
    walk(3,0,3.3);
    walk(5,0,0);
    assert.notEqual(animal.motion.mode,"ground",`the ${kind} landed in the water`);
    pet.leave();
  }
  for (const kind of ["butterflies","fireflies"]) {
    const all=await together(kind,wet);
    all.walk(12,0,0,()=>{ for (const {y} of all.places()) assert.ok(y>-.1,"one fell in"); });
  }
});

test("a phone can draw the companions of many players",{timeout:300000},async()=>{
  for (const kind of REAL) {
    const {animal,pet}=await together(kind), [,near,middle,far]=versionsOf(animal).map(([,many])=>many/3);
    assert.ok(near<=5300 && middle<=2300 && far<=800,`the ${kind} has ${near}, ${middle}, and ${far} triangles`);
    pet.leave();
  }
  for (const kind of OURS) {
    const {pet}=await together(kind);
    let calls=0, triangles=0;
    pet.group.traverse(one=>{ if (one.isMesh || one.isPoints) calls++; if (one.isMesh) triangles+=one.geometry.index.count/3; });
    assert.ok(calls<=3 && triangles<=9000,`the ${kind} takes ${calls} calls and ${triangles} triangles`);
  }
});
