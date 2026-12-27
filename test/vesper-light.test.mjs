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
import "../tools/quiet.mjs";
import { lookAt } from "../src/client/worlds/painter.ts";
import { TREES } from "../src/client/worlds/vesper/sails.ts";
import { light, starry, sunHigh } from "../src/client/worlds/vesper/light.ts";
import { weather } from "../src/client/worlds/vesper/sunrise.ts";

const PUBLIC=fileURLToPath(new URL("../public",import.meta.url));
const X=6000, HOURS=[0,.25,.75], FAR=600;
/** The light for somebody this far east of the middle, with everything that shows its color as three numbers. */
function seen(east,phase,{there,realm}={there:{scenes:[]},realm:{scenes:[]}},marks=[],dt=0) {
  const {sun,strength,from,sky,horizon,lee,glow,bounce,fill,fillFrom,fillColor,gloom}=light({there:{dials:DIALS.vesper(phase),scenes:there.scenes,marks},realm,focus:{x:X+east},dt},X);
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

/** The steps of the sunrise, as the server has them. */
const rules=readFileSync(new URL("../server/src/game/worlds/vesper/sunrise.rt",import.meta.url),"utf8");
const steps=[...rules.slice(0,rules.indexOf("const SERIAL")).matchAll(/\b(?:step|says|tells)\("(\w+)", ([\d.]+)/g)].map(([,name,from])=>[name,Number(from)]);
const at=name=>steps.find(([other])=>other===name)[1], LASTS=Number(/scene: ([\d.]+)/.exec(rules)[1]);
/** The world while it plays, with the light as far east as it goes. */
const rising=(age,phase=.25)=>({there:{dials:DIALS.vesper(phase),scenes:[{id:"sunrise",age,lasts:LASTS}]},realm:{scenes:[{id:"sunrise",steps}]}});

test("the light of Vesper has no step while the sun rises and sets, anywhere",()=>{
  // The edge of the light goes by like the edge of a cloud, in about half a second. Nothing is quicker than that.
  for (const phase of [.18,.25,.32]) for (const east of [-540,-442,-200,0,200,540]) {
    let last=null;
    for (let age=0;age<=LASTS;age+=.05) {
      const now=seen(east,phase,rising(age));
      if (last) for (const [name,numbers] of Object.entries(now)) numbers.forEach((number,i)=>assert.ok(Math.abs(number-last[name][i])<.6,`${name} jumps from ${last[name][i]} to ${number} after ${age} seconds, ${east} meters east at ${phase}`));
      last=now;
    }
    // It ends as it began.
    const after=seen(east,phase);
    for (const [name,numbers] of Object.entries(after)) numbers.forEach((number,i)=>assert.ok(Math.abs(number-last[name][i])<.02,`${name} jumps when all is over, ${east} meters east at ${phase}`));
  }
});

test("the day comes to every place in Vesper, and so does the first night",()=>{
  assert.deepEqual(steps.map(([name])=>name),["hush","light","ring","lines","whistle","noses","home","stars","draw","back"]);
  for (let east=-600;east<=600;east+=50) {
    // Nobody stands in the full dark before it comes.
    for (let age=0;age<at("light");age+=.5) assert.ok(weather(rising(age),east).meters>-240-east-1 || weather(rising(age),east).meters>=-166,`too dark ${east} meters east after ${age} seconds`);
    for (const age of [at("lines")+8,at("whistle"),at("home")]) {
      const {meters,sun,day}=weather(rising(age),east);
      assert.ok(meters>900 && day>.95,`no day ${east} meters east after ${age} seconds: ${meters}, ${day}`);
      assert.ok(sun>(age<at("whistle") ? 50 : 900),`the sun is late ${east} meters east after ${age} seconds: ${sun}`);
    }
    const {meters,day}=weather(rising(at("stars")+4),east);
    assert.ok(meters<-80 && day<.01,`no night ${east} meters east: ${meters}, ${day}`);
  }
});

test("the light has no step for whoever walks round the world, turns back, and goes round again",()=>{
  const open=[{kind:"over",which:1,value:100}];
  for (const hour of [0,.25,.75]) {
    let east=560, last=seen(east,hour,undefined,open), risen=0;
    // Four meters a second, twenty pictures of each. Over, back after a while, and over again before it is dark.
    for (const [way,seconds] of [[1,40],[-1,24],[1,4],[-1,12],[1,30]]) for (let i=0;i<seconds*20;i++) {
      east+=way*.2;
      if (east>624) east-=1248;
      if (east<-624) east+=1248;
      const now=seen(east,hour,undefined,open,.05);
      for (const [name,numbers] of Object.entries(now)) numbers.forEach((number,j)=>assert.ok(Math.abs(number-last[name][j])<.12,`${name} jumps ${east} meters east at ${hour}: ${last[name]} and ${now[name]}`));
      last=now;
      if (east<-590 && way>0) risen=Math.max(risen,now.glow[0]);
    }
    assert.ok(risen>.2,"no sun came up in front of them");
  }
});

test("the sun stands higher the further west somebody goes",()=>{
  for (let lit=-300;lit<700;lit+=10) assert.ok(sunHigh(lit+10)>=sunHigh(lit));
  assert.equal(starry(-300),1);
  assert.equal(starry(300),0);
});

/** The world without anything in it: only its ground, its sky and its light. */
const bare={id:"vesper",name:"Vesper",ground:[X-640,X+640,-240,240],year:25*60_000,camp:{x:X,z:0},breathes:false,trails:[],rings:[],cold:[],sources:[],places:[],creatures:[],rides:[],scenes:[],gravity:1,things:[],ledges:[]};

test("the Long Dark is black with stars at every hour, and the far west is white",{timeout:patience(240000),skip},async()=>{
  const stage=await openStage({width:120,height:76,realm:()=>bare}), last=new Map(HOURS.map(phase=>[phase,{sky:Infinity,ground:Infinity}]));
  try {
    await stage.enter("vesper");
    for (const east of [-540,-200,0,200,540]) for (const phase of HOURS) {
      // Both ways along the line of light, so that neither the sun nor its shadow decides alone.
      const both=[];
      for (const yaw of [90,270]) { await stage.draw("vesper",{x:X+east,z:60,yaw,pitch:8,phase},12); both.push(await stage.run("stage.bright(2)")); }
      const [[eastSky,eastGround],[westSky,westGround]]=both, sky=(eastSky.middle+westSky.middle)/2, ground=(eastGround.middle+westGround.middle)/2, was=last.get(phase), where=`${east} meters east at ${phase}`;
      assert.ok(sky<was.sky+.01,`the sky gets brighter toward the dark, ${where}: ${sky} after ${was.sky}`);
      // From 200 meters on it is white with frost, which shows as much starlight as there is.
      assert.ok(ground<Math.max(was.ground+.01,east>=200 ? .19 : 0),`the ground gets brighter toward the dark, ${where}: ${ground} after ${was.ground}`);
      last.set(phase,{sky,ground});
      if (east===540) {
        // Black, and never a black screen: what stands in front of it has to have an outline.
        for (const {middle} of [eastSky,westSky]) assert.ok(middle<.055 && middle>.012,`the sky is not black, or nothing but black, ${where}: ${middle}`);
        for (const {middle} of [eastGround,westGround]) assert.ok(middle>.05,`nobody sees the ground ${where}: ${middle}`);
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

test("a sail tree comes out of the haze unseen, and so does each model of it that takes the place of another",{timeout:patience(480000),skip},async()=>{
  for (const phone of [true,false]) {
    // The three trees are dealt out in turns, so three of them, far from each other, are all there are.
    const at=[0,1,2].map(i=>[X,-120+120*i,.4,1,.5]), stage=await openStage({width:390,height:390,smooth:false,phone,realm:()=>({...bare,things:[{kind:"sail-tree",at}]})});
    try {
      await stage.enter("vesper");
      await stage.run(`window.dots=()=>{ const c=document.querySelector("canvas"),gl=c.getContext("webgl2"),all=new Uint8Array(4*c.width*c.height); gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,all); return all; }, 1`);
      // Where one takes the place of the other: see `sailTree`, and PLAIN in far.ts.
      for (const where of phone ? [22,40] : [44]) for (const [,z] of at) {
        const look=away=>stage.draw("vesper",{x:X+away,z,yaw:270,pitch:4+1900/where**2,phase:.2,fov:Math.min(60,900/where)},8);
        // Things are placed anew after eight meters. So the same spot shows the one or the other, by where somebody comes from.
        for (const away of [where+30,where+1.5,where+.4]) await look(away);
        await stage.run("window.far=dots(), 1");
        for (const away of [where-12,where-.5,where+.4]) await look(away);
        const changed=await stage.run("(()=>{ const now=dots(), was=window.far; let many=0; for (let i=0;i<now.length;i+=4) if (Math.abs(now[i]-was[i])+Math.abs(now[i+1]-was[i+1])+Math.abs(now[i+2]-was[i+2])>90) many++; return 4000*many/now.length; })()");
        // It was 2.4 to 3.2 when the far one had no roots and no limbs.
        assert.ok(changed>0 && changed<1.8,`${phone ? "on a phone" : "on a computer"}, ${where} meters from the tree at ${z}, ${changed} of 1000 dots change at once`);
      }
      // From far off, until the first of them is drawn at all: that must change nothing yet.
      const trees="const all=[]; stage.scene.traverse(one=>{ if (one.name.includes('sail-tree')) all.push(one); });";
      let came=0;
      for (let away=180;!came && away>100;away-=4) {
        const look=[{x:X+away,z:0,yaw:270,pitch:4,phase:.2,fov:14},1];
        await stage.run(`(()=>{ ${trees} all.forEach(one=>one.layers.disable(0)); return 1; })()`);
        await stage.draw("vesper",...look);
        await stage.run(`(()=>{ window.without=dots(); ${trees} all.forEach(one=>one.layers.enable(0)); return 1; })()`);
        await stage.draw("vesper",...look);
        const {drawn,changed}=await stage.run(`(()=>{ ${trees} const now=dots(); let changed=0; now.forEach((one,i)=>{ if (Math.abs(one-window.without[i])>4) changed++; }); return {drawn:all.some(one=>one.count && one.visible),changed:1000*changed/now.length}; })()`);
        if (!drawn) continue;
        came=away;
        assert.ok(changed<.2,`${phone ? "on a phone" : "on a computer"}, ${away} meters from the tree, ${changed} of 1000 dots change at once`);
      }
      assert.ok(came,"the tree is drawn at some time");
      assert.deepEqual(stage.errors,[]);
    } finally { stage.close(); }
  }
});

test("whoever turns round on the spot sees every tree that stands there",{timeout:patience(480000),skip},async()=>{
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
