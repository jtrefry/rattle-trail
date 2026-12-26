// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the trail asks of a graphics card that has too little room.
import test from "node:test";
import assert from "node:assert/strict";
import { makeThrift, settle } from "../src/client/thrift.ts";

globalThis.document={hidden:false};

/** A card with room for a picture `room` pixels wide, that says each of `errors` once. */
function card(room=Infinity) {
  const hear=new Map(), canvas={width:0,height:0,addEventListener:(name,act)=>hear.set(name,act)};
  const errors=[], asked={ratio:1,overs:0,lost:false};
  const gl={NO_ERROR:0,OUT_OF_MEMORY:1285,isContextLost:()=>asked.lost,getError:()=>errors.shift() ?? 0,
    // Chrome halves both sides until it fits.
    get drawingBufferWidth() { return canvas.width/half(); },get drawingBufferHeight() { return canvas.height/half(); }};
  const half=()=>{ let by=1; while (canvas.width/by>one.room) by*=2; return by; };
  const one={room,errors,asked,canvas,gl,domElement:canvas,shadowMap:{enabled:true},capabilities:{maxTextureSize:16384},info:{memory:{textures:3,geometries:4}},
    getContext:()=>gl,getPixelRatio:()=>asked.ratio,
    setPixelRatio(ratio) { asked.ratio=ratio; canvas.width=Math.floor(1000*ratio); canvas.height=Math.floor(600*ratio); },
    forceContextLoss() { asked.overs++; one.lose(); },forceContextRestore() { one.restore(); },
    lose() { asked.lost=true; hear.get("webglcontextlost")(); },restore() { asked.lost=false; one.capabilities={maxTextureSize:16384}; hear.get("webglcontextrestored")(); }};
  one.setPixelRatio(1.4);
  return one;
}

test("a picture is never larger than what the card gave",()=>{
  const small=card(500);
  settle(small);
  assert.ok(small.canvas.width<=500 && small.canvas.width>=250,"asks for "+small.canvas.width);
  const large=card();
  settle(large);
  assert.equal(large.canvas.width,1400);
});

test("the whole picture comes back when the card has room again",()=>{
  let time=0;
  const one=card(800), look=makeThrift(one,()=>time);
  look();
  assert.ok(one.canvas.width<=800);
  time=61_000;
  look();
  assert.ok(one.canvas.width<=800,"still no room, and nobody saw the try");
  one.room=Infinity;
  time=100_000;
  look();
  assert.ok(one.canvas.width<=800,"it waits longer the second time");
  time=200_000;
  look();
  assert.equal(one.canvas.width,1400);
});

test("a photograph that found no room brings smaller ones, and never more than twice",context=>{
  context.mock.method(console,"warn",()=>{});
  context.mock.timers.enable({apis:["setTimeout"]});
  let time=0;
  const one=card(), look=makeThrift(one,()=>time), settled=()=>{ look(); time+=2000; look(); context.mock.timers.tick(1000); };
  settled();
  assert.equal(one.asked.overs,0,"a card with room is left alone");
  // While the card is busy, it would answer only after all the rest.
  const {getError}=one.gl;
  one.gl.getError=()=>assert.fail("the page waits for the card");
  one.info.memory.textures++;
  look(true); time+=9000; look(true);
  one.gl.getError=getError;
  look();
  one.info.memory.textures++;
  one.errors.push(1281,1285);
  settled();
  assert.deepEqual([one.asked.overs,one.capabilities.maxTextureSize,one.shadowMap.enabled],[1,1024,true]);
  one.errors.push(1285);
  settled();
  assert.deepEqual([one.asked.overs,one.capabilities.maxTextureSize,one.shadowMap.enabled],[2,512,false]);
  one.errors.push(1285);
  settled();
  assert.equal(one.asked.overs,2,"there is no less to ask for, so it goes on with what it has");
});

test("a card that gives up twice is asked for less, unless nobody was looking",context=>{
  context.mock.method(console,"warn",()=>{});
  let time=0;
  const one=card(), look=makeThrift(one,()=>time), lose=()=>{ time+=10_000; look(); one.lose(); look(); one.restore(); };
  document.hidden=true;
  lose();
  lose();
  document.hidden=false;
  lose();
  assert.equal(one.capabilities.maxTextureSize,16384,"once can happen to anybody");
  time+=600_000;
  lose();
  assert.equal(one.capabilities.maxTextureSize,16384,"and again another day");
  lose();
  assert.equal(one.capabilities.maxTextureSize,1024);
  assert.ok(one.canvas.width<1400);
});
