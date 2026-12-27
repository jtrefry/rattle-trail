// SPDX-License-Identifier: MIT

// Whatever a hiker carries, they can be drawn, and so can everybody near them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { learn, relax } from "../src/client/limbs.ts";
import { skinMarks } from "../src/client/marks.ts";
import { makeSpare } from "../src/client/spare.ts";

// Pictures are not looked at here, so nothing has to come.
const nothing=new Proxy(()=>nothing,{get:(_,key)=>key===Symbol.toPrimitive ? ()=>"" : nothing,set:()=>true});
globalThis.document={createElement:()=>({getContext:()=>nothing}),createElementNS:()=>({addEventListener() {},removeEventListener() {},style:{}})};
const { createGear, fit, headMiddle, placesOn, roundHead, strip }=await import("../src/client/gear/wear.ts");

/** One of the game's hikers, as the page has them, without the pictures on their clothes. */
async function hiker(name) {
  const file=readFileSync(new URL(`../public/avatars/${name}.low.glb`,import.meta.url)), long=file.readUInt32LE(12), json=JSON.parse(file.subarray(20,20+long));
  for (const one of ["images","textures","samplers"]) delete json[one];
  json.materials=json.materials.map(({name})=>({name}));
  // The file has a head of 12, and then two parts that each begin with their length and their kind.
  const text=Buffer.from(JSON.stringify(json)), plain=Buffer.concat([text,Buffer.alloc(-text.length&3,32)]), head=Buffer.from(file.subarray(0,20)), rest=file.subarray(20+long);
  head.writeUInt32LE(20+plain.length+rest.length,8);
  head.writeUInt32LE(plain.length,12);
  const bare=Uint8Array.from(Buffer.concat([head,plain,rest]));
  const {scene: model}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bare.buffer,"");
  const group=new THREE.Group(), actor={group};
  group.add(model);
  group.updateMatrixWorld(true);
  learn(actor,model);
  actor.worn=fit(actor,model,name,"blue",skinMarks());
  assert.ok(actor.worn,"no body was found");
  return actor;
}

test("the straps of a mask lie on the head, and under a ponytail",async()=>{
  for (const name of ["Female_Adult_01","Male_Adult_01"]) {
    const {worn:{body}}=await hiker(name), middle=headMiddle(body), mouth=placesOn(body.female).mouth[1];
    for (const up of [.05,.045,-.005,-.012]) {
      const out=Array.from({length:25},(_,i)=>roundHead(body,middle,(i-12)/12*2.72+Math.PI,mouth+up));
      // From one step to the next it follows the head, and never stands off it.
      for (let i=1;i<out.length;i++) assert.ok(Math.abs(out[i]-out[i-1])<.025,`${name} ${up}: ${out.map(one=>Math.round(one*1000))}`);
      assert.ok(out[12]<.11,`${name} ${up}: ${out[12]} behind`);
    }
  }
});

const rules=readFileSync(new URL("../server/src/game/wear.rt",import.meta.url),"utf8");
const nicer=[...rules.matchAll(/^ {4}(?:sold|found)\("([\w-]+)", "(\w+)"/gm)].map(([,look,id])=>({id,look}));
const ITEMS=["mask","tank","canteen","coat","sunshade","lamp","rope","case","jar","satchel"];
/** Every item, plain and nicer, as the server sends it: in use or not, and a bag with nothing in it. */
const versions=[...ITEMS.map(id=>({id})),...nicer].flatMap(one=>one.id==="satchel" ? [{...one,much:0},one,{...one,much:4}] : one.id==="jar" ? [one,{...one,much:2,holds:["foxfire"]}] : one.id==="tank" ? [one,{...one,much:2}] : [one,{...one,on:true}]);
const everything=ITEMS.map(id=>({id}));

for (const name of ["Female_Adult_01","Male_Adult_01"]) test(`${name} can carry anything, alone, with another thing, and with everything`,async()=>{
  assert.ok(nicer.length>=18,"found the list");
  const actor=await hiker(name), gear=createGear(new THREE.Scene(),true,true), camera=new THREE.PerspectiveCamera();
  let last="";
  const wear=(rows,busy)=>{
    last=JSON.stringify(rows)+(busy ? " with busy hands" : "");
    relax(actor);
    gear.begin(null,camera);
    gear.wear(actor,{gear:rows,self:true},busy,false,.016,1);
    gear.finish({you:{gear:rows},adrift:[],eyes:true,camera,bright:1,pace:0,dt:.016,time:1});
  };
  try {
    wear([],false);
    for (const one of versions) {
      for (const busy of [false,true]) {
        wear([one],busy);
        wear([],busy);
        wear([...everything.filter(other=>other.id!==one.id),one],busy);
      }
      for (const other of versions) if (!one.look && !other.look && ITEMS.indexOf(other.id)>ITEMS.indexOf(one.id)) wear([one,other],false);
    }
  } catch (error) { throw new Error("cannot wear "+last,{cause:error}); }
  for (const part of actor.worn.parts) assert.ok(part.geometry.attributes.position.count>0);
  strip(actor.worn);
  assert.equal(actor.worn.parts.length,0);
  wear(everything,false);
  assert.ok(actor.worn.parts.length>0,"nothing comes back after it was taken off");
});

test("what cannot be drawn is left out, once in the console, and tried again later",context=>{
  const said=context.mock.method(console,"error",()=>{}).mock;
  let time=0, broken=true, plain=0, drawn=0;
  const {spare}=makeSpare(()=>time), round=()=>{ for (const who of ["odd","fine"]) spare(who,()=>{ if (who==="odd" && broken) throw new Error("no shape"); drawn++; },()=>{ plain++; }); };
  for (let i=0;i<10;i++) round();
  assert.deepEqual([drawn,plain,said.callCount()],[10,10,1],"the other one goes on, and the console hears it once");
  time=5000;
  round();
  assert.equal(said.callCount(),1,"the same trouble twice is no news");
  time=10000;
  broken=false;
  round();
  round();
  assert.equal(drawn,15,"both are drawn again");
});
