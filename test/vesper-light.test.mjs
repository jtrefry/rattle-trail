// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// On Vesper it is always day in the west and always night in the east. These
// look at the numbers behind the light, and then at pictures of it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { from, missing as skip, openPage, patience, serve } from "../tools/chrome.mjs";
import { DIALS, openStage } from "../tools/stage/stage.mjs";
import { lookAt } from "../src/client/worlds/painter.ts";
import { TREES } from "../src/client/worlds/vesper/sails.ts";
import { light, starry, sunHigh } from "../src/client/worlds/vesper/light.ts";

const PUBLIC=fileURLToPath(new URL("../public",import.meta.url));
const X=6000, HOURS=[0,.25,.75], FAR=600;
/** The light for somebody this far east of the middle, with everything that shows its color as three numbers. */
function seen(east,phase,scenes=[]) {
  const {sun,strength,from,sky,horizon,lee,glow,bounce,fill,fillFrom,fillColor,gloom}=light({there:{dials:DIALS.vesper(phase),scenes},focus:{x:X+east}},X);
  const colors=Object.fromEntries(Object.entries({sky,horizon,lee,glow,bounce,fillColor}).map(([name,color])=>[name,new THREE.Color(color).toArray()]));
  // What the sun gives to each way that something may face, so that a color or a way that jumps while it gives nothing is no step.
  const way=new THREE.Vector3(...from).normalize().toArray(), given=way.flatMap(much=>new THREE.Color(sun).multiplyScalar(strength*much).toArray());
  return {...colors,given,fill:[fill,...fillFrom],gloom:[gloom]};
}

// The server gives shade where this light throws a shadow: see `sun` in vesper.rt, and the test beside it.
test("the light stands as high as the server says",()=>{
  for (const [sunny,up] of [[0,.203],[100,.2364],[250,.3282],[400,.468]]) {
    const [x,y,z]=light({there:{dials:[0],scenes:[]},focus:{x:X-sunny}},X).from;
    assert.ok(Math.abs(y/Math.hypot(x,z)-up)<.0005 && Math.abs(z/x-14/138)<1e-9,`${sunny} meters`);
  }
});

/** The leaves as the server knows them: see `LEAVES` in shadow.rt. */
const LEAVES=[...readFileSync(new URL("../server/src/game/shadow.rt",import.meta.url),"utf8").matchAll(/Leaf \{ foot: ([\d.]+), tall: ([\d.]+), wide: ([\d.]+), edges: \[(.*)\] \}/g)]
  .map(([,foot,tall,wide,edges])=>({foot:+foot,tall:+tall,wide:+wide,edges:[...edges.matchAll(/\(([\d.]+), ([\d.]+)\)/g)].map(([,south,north])=>[+south,+north])}));

// The test in shadow.rt has the same trees, with the same answers.
test("a sail tree has the leaf that the server thinks it has",()=>{
  assert.deepEqual([[5857,4.5],[5866,10],[-3.25,7.11],[0,0]].map(([x,z])=>lookAt(TREES.length,x,z)),[0,2,2,0]);
  assert.deepEqual(LEAVES.map(({foot,tall,wide})=>({foot,tall,wide:2*wide})),TREES.map(({foot,tall,wide})=>({foot,tall,wide})));
});

test("the server knows the edge of each leaf",{timeout:patience(60000),skip},async()=>{
  const files=await serve(path=>path==="/" ? "<canvas></canvas>" : from(PUBLIC,path)), page=await openPage(files.url,{width:100,height:100});
  try {
    // How far each leaf goes to both sides of its middle, as a share of half its width, at each tenth of the way up.
    const drawn=await page.run(`(async()=>{
      const image=new Image(), canvas=document.querySelector("canvas"), pen=canvas.getContext("2d");
      image.src="/surfaces/vesper-sail-cut.webp";
      await image.decode();
      const {width,height}=Object.assign(canvas,{width:image.width,height:image.height}), one=width/3;
      pen.drawImage(image,0,0);
      const dots=pen.getImageData(0,0,width,height).data;
      return [0,1,2].map(which=>Array.from({length:11},(_,row)=>{
        const y=Math.min(height-1,Math.round((1-.004-.0992*row)*height)), solid=[...Array(one).keys()].filter(x=>dots[4*(y*width+which*one+x)+3]>127);
        return solid.length ? [one/2-solid[0],solid.at(-1)-one/2].map(far=>Math.max(0,2*far/one/.986)) : [0,0];
      }));
    })()`);
    TREES.forEach(({which},i)=>LEAVES[i].edges.forEach((edge,row)=>edge.forEach((far,side)=>
      assert.ok(Math.abs(far-drawn[which][row][side])<.03,`leaf ${i}, ${row} tenths up: ${far}, and ${drawn[which][row][side]} in the picture`))));
  } finally { page.close(); files.close(); }
});

test("the light of Vesper has no step, wherever somebody walks",()=>{
  for (let hour=0;hour<1;hour+=.125) {
    let last=seen(-FAR,hour);
    for (let east=-FAR+1;east<=FAR;east++) {
      const now=seen(east,hour);
      for (const [name,numbers] of Object.entries(now)) numbers.forEach((number,i)=>assert.ok(Math.abs(number-last[name][i])<.06,`${name} jumps ${east} meters east at ${hour}`));
      last=now;
    }
  }
});

// The edge of the day goes by fast there, and it is no wider than a road.
test("the light of Vesper has no step while the sunrise plays",()=>{
  let last=null;
  for (let age=0;age<=60;age+=.05) {
    const now=seen(200,0,[{id:"sunrise",age,lasts:60}]);
    if (last) for (const [name,numbers] of Object.entries(now)) numbers.forEach((number,i)=>assert.ok(Math.abs(number-last[name][i])<.21,`${name} jumps after ${age} seconds`));
    last=now;
  }
});

test("the sun stands higher the further west somebody goes",()=>{
  for (let lit=-300;lit<700;lit+=10) assert.ok(sunHigh(lit+10)>=sunHigh(lit));
  assert.equal(starry(-300),1);
  assert.equal(starry(300),0);
});

/** The world without anything in it: only its ground, its sky and its light. */
const bare={id:"vesper",name:"Vesper",ground:[X-640,X+640,-240,240],year:25*60_000,camp:{x:X,z:0},breathes:false,trails:[],rings:[],sources:[],places:[],creatures:[],rides:[],scenes:[],gravity:1,things:[],ledges:[]};

test("the Long Dark is black with stars at every hour, and the far west is white",{timeout:patience(240000),skip},async()=>{
  const stage=await openStage({width:120,height:76,realm:()=>bare}), last=new Map(HOURS.map(phase=>[phase,Infinity]));
  try {
    await stage.enter("vesper");
    for (const east of [-540,-200,0,200,540]) for (const phase of HOURS) {
      // Both ways along the line of light, so that neither the sun nor its shadow decides alone.
      const both=[];
      for (const yaw of [90,270]) { await stage.draw("vesper",{x:X+east,z:60,yaw,pitch:8,phase},12); both.push(await stage.run("stage.bright(2)")); }
      const [[eastSky,eastGround],[westSky,westGround]]=both, middle=(eastSky.middle+eastGround.middle+westSky.middle+westGround.middle)/4, where=`${east} meters east at ${phase}`;
      assert.ok(middle<last.get(phase)+.01,`it gets brighter toward the dark, ${where}: ${middle} after ${last.get(phase)}`);
      last.set(phase,middle);
      if (east===540) {
        assert.ok(eastSky.middle<.02 && westSky.middle<.02,`the sky is not black ${where}: ${eastSky.middle} and ${westSky.middle}`);
        assert.ok(eastSky.most>.25 && westSky.most>.25,`there are no stars ${where}`);
      }
      // The line comes to within 300 meters of there, and goes 780 away.
      if (east===-540) assert.ok(westSky.mean>(phase===.25 ? .82 : .6),`it is not white hot ${where}: ${westSky.mean}`);
    }
    assert.deepEqual(stage.errors,[]);
  } finally { stage.close(); }
});

test("whoever opens the page in the dark sees the ground at once",{timeout:patience(120000),skip},async()=>{
  // Starlight throws no shadows, and nothing has thrown one before this picture.
  const stage=await openStage({width:120,height:76,realm:()=>bare});
  try {
    await stage.enter("vesper");
    await stage.draw("vesper",{x:X-95,z:45,yaw:270,pitch:-20,phase:.75},12);
    assert.equal(await stage.run('document.querySelector("canvas").getContext("webgl2").getError()'),0,"the card could not draw something");
    const [,ground]=await stage.run("stage.bright(2)");
    assert.ok(ground.most>ground.middle+.02,`the ground is as flat as the sky: ${JSON.stringify(ground)}`);
  } finally { stage.close(); }
});

test("whoever turns round on the spot sees every tree that stands there",{timeout:patience(240000),skip},async()=>{
  // Rings of trees, near and far, so that every model of them is drawn: the full one, the simple one, and the simplest.
  const at=[14,30,55,75].flatMap(away=>Array.from({length:12},(_,i)=>[X+away*Math.sin(Math.PI*i/6),away*Math.cos(Math.PI*i/6),.4,1.2,.5]));
  for (const phone of [true,false]) {
    const stage=await openStage({width:120,height:76,phone,realm:()=>({...bare,things:[{kind:"sail-tree",at}]})});
    const look=async(x,yaw)=>{ await stage.draw("vesper",{x,z:0,yaw,phase:.2},12); return (await stage.run("stage.costly(200)")).filter(line=>/ of sail-tree /.test(line)).sort(); };
    try {
      await stage.enter("vesper");
      for (const yaw of [270,0,180]) {
        await look(X+200,90);
        await look(X,90);
        const turned=await look(X,yaw);
        await look(X+200,yaw);
        assert.deepEqual(turned,await look(X,yaw),`${phone ? "on a phone" : "on a computer"}, turned to ${yaw}`);
        assert.ok(turned.length>1,"no trees at all");
      }
      assert.deepEqual(stage.errors,[]);
    } finally { stage.close(); }
  }
});
