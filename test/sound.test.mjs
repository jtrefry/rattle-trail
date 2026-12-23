// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { mulberry32 } from "../src/client/maps.ts";
import { reactionSamples, reactionMix, syncReaction } from "../src/client/hiker-audio.ts";
import { createAudio } from "../src/client/audio.ts";
import { waterLevel } from "../src/client/water-audio.ts";
import { distantMix, warningMix, rattleSamples } from "../src/client/forest-audio.ts";

test("water fades over four meters of shoreline and stays quiet inland",()=>{
  const near=x=>waterLevel({x,z:40});
  assert.equal(near(40),1);
  assert.ok(near(34)>near(33) && near(33)>near(32));
  assert.equal(near(31),0);
  assert.equal(waterLevel({x:20,z:58}),1);
  assert.equal(waterLevel({x:50,z:18}),1);
  assert.equal(waterLevel({x:28,z:30}),1);
  assert.equal(near(-114),0);
});

test("rattle has varied impacts, a soft attack and a clear tail at either sample rate",()=>{
  for (const rate of [44100,48000]) {
    const data=rattleSamples(rate,mulberry32(42));
    assert.notDeepEqual(data,rattleSamples(rate,mulberry32(43)));
    assert.ok(data.length>=rate && data.length<rate*1.5);
    let peak=0;
    for(const v of data) peak=Math.max(peak,Math.abs(v));
    assert.ok(peak>.1 && peak<1);
    const rms=part=>Math.sqrt(part.reduce((sum,x)=>sum+x*x,0)/part.length);
    const main=rms(data.slice(rate*.2,rate*.8));
    assert.ok(main>rms(data.slice(0,rate*.04))*2);
    assert.ok(main>rms(data.slice(-rate*.06))*4);
  }
});

test("warning variations include both old tones and fresh shake profiles without range input",()=>{
  const random=mulberry32(55);
  const options=Array.from({length:64},()=>warningMix(0,0,random));
  assert.deepEqual(new Set(options.map(m=>m.voice)),new Set(["classic","dry","hollow","short"]));
  assert.ok(options.every(m=>m.pan>0 && m.pan<1 && m.speed>.9 && m.speed<1.1));
  assert.ok(new Set(options.map(m=>m.gain)).size>50);
  assert.ok(warningMix(2,0,random).pan<0);
  assert.ok(rattleSamples(48000,random,"short").length<48000);
});

test("amethyst echoes are softer, diffuse and filtered across all four rattle voices",()=>{
  const voices=new Set();
  for(let seed=0;seed<100;seed++){
    const far=distantMix(mulberry32(seed)),near=warningMix(0,0,mulberry32(seed));
    voices.add(far.voice);
    assert.equal(far.pan,0);
    assert.ok(far.gain<near.gain && far.gain>0);
    assert.ok(far.cutoff>=2800 && far.cutoff<=4000);
  }
  assert.equal(voices.size,4);
});

test("injury cues follow each bite, stumble and contact once across repeated snapshots",()=>{
  const state={}, cues=[];
  const hiker={bites:0};
  const frame=(time=null)=>syncReaction(state,hiker,time,1000,cue=>cues.push(cue));
  frame();
  for (let bites=1;bites<=3;bites++) {
    hiker.bites=bites;
    hiker.stagger={at:800+10*bites,duration:900};
    frame();
    frame();
    if (bites<3) {
      hiker.stagger.at++;
      frame();
      frame();
    }
  }
  assert.deepEqual(cues,["bite","stagger","bite","stagger","bite"]);
  frame(.48);
  assert.equal(cues.length,5);
  frame(.5);
  frame(.5);
  assert.equal(cues.at(-1),"knees");
  frame(1.4);
  frame(1.88);
  assert.deepEqual(cues.slice(5),["knees","hands","body"]);
  syncReaction({}, {...hiker,fallAge:2500},1.88,3300,()=>assert.fail("late witness heard a replay"));
  hiker.bites=0;
  hiker.stagger=undefined;
  frame();
  hiker.bites=1;
  hiker.stagger={at:988,duration:900};
  frame();
  assert.equal(cues.at(-1),"bite");
});

test("the local hiker is centered and nearby hikers fade and pan as the snake turns",()=>{
  const listener={id:"self",x:0,z:0};
  const mix=(x,yaw=0)=>reactionMix(listener,{id:"other",x,z:0},yaw);
  assert.equal(reactionMix(listener,listener,1).pan,0);
  assert.ok(mix(2).gain>mix(8).gain && mix(8).gain>0);
  assert.equal(mix(12).gain,0);
  assert.ok(mix(2).pan>0 && mix(2,Math.PI).pan<0);
});

test("injury effects vary by effort and surface, with finite samples and quiet tails",()=>{
  for (const cue of ["bite","stagger","knees","hands","body"]) {
    const render=(seed,options)=>reactionSamples(cue,options,mulberry32(seed));
    for (const female of [true,false]) for (const water of [true,false]) for (const bites of [1,2,3]) {
      const data=render(15+bites,{female,water,bites});
      let peak=0;
      for (const v of data) peak=Math.max(peak,Math.abs(v));
      assert.ok(peak>.02 && peak<1);
      assert.ok(Math.abs(data.at(-1))<.001);
    }
    assert.notDeepEqual(render(43),render(44));
    if (cue!=="bite") assert.notDeepEqual(render(43),render(43,{water:true}));
    if (cue==="bite" || cue==="stagger") assert.notDeepEqual(render(43),render(43,{bites:2}));
  }
});

test("muting consumes an injury without replaying it on unmute",()=>{
  const audio=createAudio();
  const world={yaw:()=>0,fallTime:()=>null};
  const you={id:"self",role:"hiker",bites:0};
  audio.hikers(you,[],world);
  audio.setMuted(true);
  you.bites=1;
  you.stagger={at:Date.now(),duration:900};
  audio.hikers(you,[],world);
  audio.setMuted(false);
  // No AudioContext exists in Node. Any playback attempt here would throw.
  audio.hikers(you,[],world);
});
