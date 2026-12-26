// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The pictures that a far world is covered in are large, and a phone is small.
// This goes there and back in a real browser, and counts what it holds.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { card, missing as skip, patience } from "../tools/chrome.mjs";
import { openStage } from "../tools/stage/stage.mjs";

const at=id=>id==="vesper" ? 6000 : 15000;
/** A world with only its ground, its sky, and what grows by itself. */
const realm=id=>({id,name:id,ground:[at(id)-640,at(id)+640,-240,240],year:1e6,camp:{x:at(id),z:0},breathes:false,trails:[],rings:[],sources:[],places:[],creatures:[],rides:[],scenes:[],gravity:1,things:[],ledges:[]});
const SMALL={width:160,height:100,realm}, look=id=>[id,{x:at(id)-60,z:40,yaw:270},12];
const held=stage=>stage.run("stage.cost()");
/** Its own pictures, and those of its ledge, which every world shares. */
const belongs=id=>name=>name.startsWith(id+"-") || name.startsWith("kit-");

test("only one far world's pictures are held, and none at home",{timeout:patience(240000),skip},async()=>{
  const stage=await openStage(SMALL);
  try {
    const before=await held(stage);
    assert.deepEqual(before.held,[]);
    const left=[];
    for (let visit=0;visit<2;visit++) {
      await stage.enter("vesper");
      await stage.draw(...look("vesper"));
      const there=await held(stage);
      assert.ok(there.held.length>10 && there.held.every(belongs("vesper")),there.held.join());
      assert.ok(there.pictures>=there.held.length-6,"the pictures were not sent to the card");
      // Straight on to another world, as through a ring that leads there.
      await stage.enter("umbra");
      await stage.draw(...look("umbra"));
      assert.ok((await held(stage)).held.every(belongs("umbra")));
      await stage.enter(null);
      const home=await held(stage);
      assert.deepEqual(home.held,[]);
      left.push(home.pictures,home.shapes);
    }
    // A few small ones belong to no world, such as the grain. They stay, and nothing else does.
    assert.ok(left[0]<=before.pictures+5,`${left[0]} pictures stay after going home`);
    assert.deepEqual(left.slice(2),left.slice(0,2),"every visit leaves something behind");
    assert.deepEqual(stage.errors,[]);
  } finally { stage.close(); }
});

/** Without a graphics card, one trip takes a minute or more. */
const TRIPS=card ? 10 : 3;
test("many trips with company leave no more pictures than one",{timeout:patience(600000),skip},async()=>{
  const stage=await openStage({...SMALL,company:true}), nap=()=>new Promise(resolve=>setTimeout(resolve,50));
  const draw=async(id,x,z,frames)=>{ for (let i=0;i<frames;i++) await stage.run(`company.draw(${JSON.stringify(id)},${x},${z},3)`); };
  try {
    // The bodies of the hikers take a while to come.
    let bare=0;
    for (let i=0,last=-1,same=0;i<600 && same<20;i++) {
      await draw(null,0,0,1);
      await nap();
      const now=await stage.run("company.pictures()");
      bare ||= now;
      same=now===last && now>=bare+12 ? same+1 : 0;
      last=now;
    }
    const left=[];
    for (let trip=0;trip<TRIPS;trip++) {
      while (!await stage.run('company.enter("vesper")')) await nap();
      await draw("vesper",5940,40,6);
      const there=await stage.run("company.pictures()");
      await stage.run("company.enter(null)");
      await draw(null,0,0,6);
      left.push(await stage.run("company.pictures()"));
      assert.ok(there>left[trip],"the far world has no pictures of its own");
    }
    assert.equal(left.at(-1),left[0],`after each trip: ${left}`);
    assert.deepEqual(stage.errors,[]);
  } finally { stage.close(); }
});

test("a world waits for its pictures, and nobody sees it bare",{timeout:patience(120000),skip},async()=>{
  let release;
  const wait=new Promise(resolve=>{ release=resolve; });
  const stage=await openStage({...SMALL,before:path=>path==="/surfaces/vesper-sand.webp" ? wait : null});
  try {
    for (let i=0;i<30;i++) { assert.equal(await stage.run('stage.enter("vesper")'),false,"it did not wait"); await new Promise(resolve=>setTimeout(resolve,50)); }
    release();
    await stage.enter("vesper");
    assert.deepEqual(stage.errors,[]);
  } finally { stage.close(); }
});

test("a picture that is lost keeps nobody out",{timeout:patience(120000),skip},async()=>{
  const lost=["vesper-sand","vesper-crust-bump","vesper-sail-cut"], stage=await openStage({...SMALL,lost:lost.map(name=>`/surfaces/${name}.webp`)});
  try {
    await stage.enter("vesper");
    await stage.draw(...look("vesper"));
    const [sky,ground]=await stage.run("stage.bright(2)");
    assert.ok(sky.mean>.05 && ground.mean>.02,"there is nothing to see");
    assert.deepEqual(stage.errors.filter(line=>!line.startsWith("No picture ")),[]);
    assert.equal(stage.errors.length,lost.length);
  } finally { stage.close(); }
});

test("no world has more than 3 MB of pictures",()=>{
  const folder=new URL("../public/surfaces/",import.meta.url), worlds=new Map();
  for (const name of readdirSync(folder)) { const [world]=name.split("-"); if (name.endsWith(".webp")) worlds.set(world,(worlds.get(world) ?? 0)+statSync(new URL(name,folder)).size); }
  for (const [world,size] of worlds) assert.ok(size<=3*2**20,`${world} has ${size} bytes`);
});
