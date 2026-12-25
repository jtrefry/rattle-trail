// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Measures what covers the screen, in headless Chrome: in the valley and on
// a far world, in calm and in danger, on a wide screen and on phones.
//   node tests/screen.mjs http://localhost:8787 [folder for pictures]
//   node tests/screen.mjs path/to/trail_server
import assert from "node:assert/strict";
import {open,serve,stop,until} from "./browser.mjs";

const [target,pictures]=process.argv.slice(2);

/** Runs in the page: everything over the trail that somebody can see, one box each. */
function boxes() {
  const parts="#stats,#gauge,#omen,#moment,#tip,#biter,.toast,#tools>button,#hint,#sight,#status,#left-by,#guide button,.ail,#care-now,#fangs,#bond-meter,#views,#talk-toggle,#pad,#speech span";
  return [...document.querySelectorAll(parts)].filter(node=>node.getClientRects().length && getComputedStyle(node).visibility==="visible" && (node.id!=="status" || node.textContent)).map(node=>{
    const {left,top,right,bottom}=node.getBoundingClientRect();
    return {name:node.id || node.className,left,top,right,bottom};
  });
}
/** Runs first in the page: it can change what the server says, and say more. */
const first=`{ const Real=WebSocket; window.WebSocket=class extends Real {
  constructor(...address) { super(...address); window.trail=this; this.addEventListener("message",event=>{
    if (event.own) return;
    const message=JSON.parse(event.data);
    if (message.type!=="view") return;
    window.view=message;
    if (!window.change) return;
    // Nobody else hears the real one.
    event.stopImmediatePropagation();
    window.change(message);
    window.tell(message);
  }); }
}; }
/** The page's own clock, which can be hurried. */
{ const real=performance.now.bind(performance); window.ahead=0; performance.now=()=>real()+window.ahead; }
window.tell=message=>{ const event=new MessageEvent("message",{data:JSON.stringify(message)}); event.own=true; window.trail.dispatchEvent(event); };`;

const over=(a,b)=>a.left<b.right-1 && b.left<a.right-1 && a.top<b.bottom-1 && b.top<a.bottom-1;
/** The share of the screen under any of the boxes. */
function share(all,width,height) {
  let covered=0, points=0;
  for (let y=2;y<height;y+=4) for (let x=2;x<width;x+=4) {
    points++;
    if (all.some(box=>x>=box.left && x<box.right && y>=box.top && y<box.bottom)) covered++;
  }
  return covered/points;
}

const SIZES=[[1440,900],[1000,625],[390,844,true],[844,390,true],[667,375,true]];
/** News of every kind, all at once. */
const NEWS=[
  {type:"rank",rank:4,title:"Scout",newTitle:true,amber:50},
  {type:"feat",name:"Pathfinder",grade:"Bronze",text:"new stretches of ground walked",count:500,xp:40,amber:10},
  {type:"tale",title:"Letters",text:"Everything here has a line of light under it, and the letters keep theirs all night long.",wobble:"we knew"},
  {type:"contract",text:"Every bell has its own air, says the Outfitter, who never gets out. Breathe from 2, and compare.",xp:60,amber:15},
  {type:"tip",id:"vesper",title:"The sun stays where it is",text:"West of here you burn, and east of here you freeze. Everything alive is in the strip between, and so should you be."},
  {type:"biter",owner:null,snake:{palette:"brown",pattern:"diamond"}},
  ...Array.from({length:6},()=>({type:"gain",why:"Sail caught",xp:18,amber:5})),
];
/** How many of these take turns in one place. */
const MESSAGES=6;
/** These run in the page, and change what the server says. Somebody is out on a full screen: a bite, finds, an event, and in the valley a torch. */
const BUSY=`const you=view.you, at=you.legend;
  you.bites=1;
  at.satchel=[0,1,2,3,4,0,1]; at.nerve=1.6;
  view.omen=you.there
    ? {kind:"sails",name:"Loose Sails",left:65000,x:you.x,z:you.z,got:1,need:5,held:0,motes:[[1,you.x+9,you.z-9,0,0]],tells:[]}
    : {kind:"starfall",name:"Starfall",left:65000,x:you.x+30,z:you.z,got:1,need:5,held:0,motes:[],tells:[]};
  if (!you.there) you.torch=you.lit=true;
  if (you.there) { you.health={ails:[{kind:"chill",left:.7},{kind:"bite",left:.5}],worn:[]}; at.pack=["canteen","coat","wrap","antivenom"]; you.there.haven=false; you.there.gauge={ails:[],harsh:"",tank:60,clear:false,...you.there.gauge,air:200,most:300,home:60,out:75}; }`;
const SNAKE=`view.snakes.push({id:"near",x:you.x+3,z:you.z-3,facingX:-1,facingZ:1,stance:"coil",jumping:false,jumpUntil:0,hidden:false,rattled:true,eating:false,palette:"brown",pattern:"diamond",stage:"adult",rattleCount:7});
  view.canFork=true;`;
const LOW=`you.there.gauge.air=70;`;
/** At a ring that leads to many worlds, beside a friend who has been to all of them. */
const RING=`you.ring=["Vesper","Plume","Thaw","Umbra","Hither","Yon"].map((name,i)=>({to:name.toLowerCase(),name,open:i<5,here:i%3,kit:true}));
  you.company={id:"friend",name:"Juniper Wells",part:"guide",tied:false};`;
const messages=all=>all.filter(({name})=>/^(moment|tip|biter)$/.test(name));

let errors=()=>[];
try {
  const page=await open(await serve(target,{WORLDS:"on"}),{pictures,first,minutes:9});
  errors=()=>page.errors;
  const see=()=>page.run(`(${boxes})()`), wait=ms=>new Promise(done=>setTimeout(done,ms));
  const tell=message=>page.run(`tell(${JSON.stringify(message)})`);
  /** Every view is changed by this from now on. */
  const change=code=>page.run(`void (window.change=view=>{ ${code} })`);
  const danger=on=>until(on ? "danger" : "calm",()=>page.run(`document.getElementById("play").classList.contains("careful")===${on}`));

  /** It slides in, and that is over in no time. */
  const still=()=>page.run(`["moment","tip","biter"].every(id=>!document.getElementById(id).getAnimations().some(one=>one.playState==="running"))`);

  /** Look at one place on every screen, in calm and in each of its dangers. */
  async function measure(where,dangers,most=1) {
    for (const [width,height,touch] of SIZES) {
      const name=`${where} at ${width} by ${height}`, middle={left:width/4,right:width*3/4,top:height/3,bottom:height*2/3};
      await page.resize(width,height,touch);
      await change(BUSY);
      await danger(false);
      for (const news of NEWS) await tell(news);
      await until("one message",async()=>messages(await see()).length===1);
      await until("a card that is still",still);
      // By then somebody has read how to help what ails them.
      await until("names only",()=>page.run(`!document.querySelector("#ails .ail:not(.brief)")`));
      let busy=await see();
      const panels=busy.filter(({name})=>!/^toast|^(moment|tip|biter)$/.test(name));
      const cover=share(panels,width,height);
      console.log(`${name}: ${(100*cover).toFixed(1)}% covered`);
      await page.picture(`${where}-${width}-news`);
      if (width===1000) assert.ok(cover<most,`${name}: ${cover} of the screen is covered`);
      // Every message in its turn, and not only the first.
      const told=new Set();
      while (messages(busy).length) {
        const text=await page.run(`["moment","tip","biter"].map(id=>document.getElementById(id)).find(one=>!one.hidden)?.textContent`);
        told.add(text);
        for (const [i,box] of busy.entries()) for (const other of busy.slice(i+1))
          assert.ok(!over(box,other),`${name}: ${box.name} covers ${other.name}: ${text}`);
        // On a wide screen the hiker is in the middle, with their head at two fifths of the way down.
        if (width>=1000) for (const box of messages(busy)) assert.ok(box.bottom<=height*.4,`${name}: this covers the hiker: ${text}`);
        for (const box of busy) assert.ok(box.left>=0 && box.top>=0 && box.right<=width && box.bottom<=height,`${name}: ${box.name} is cut off: ${text}`);
        await page.run("window.ahead+=1400");
        await wait(100);
        await until("a card that is still",still);
        busy=await see();
      }
      assert.ok(told.size>=MESSAGES,`${name}: only ${told.size} messages came`);
      await change(BUSY+RING);
      await until("the ring",()=>page.run(`document.querySelectorAll("#doors .stone").length===6`));
      for (const news of NEWS) await tell(news);
      await wait(300);
      const ring=await see();
      if (width<=800 || height<=500) assert.equal(messages(ring).length,0,`${name}: messages wait while somebody picks a stone`);
      await page.picture(`${where}-${width}-ring`);
      for (const [i,box] of ring.entries()) for (const other of ring.slice(i+1))
        assert.ok(!over(box,other),`${name}, at a ring: ${box.name} covers ${other.name}`);
      for (const box of ring) assert.ok(box.left>=0 && box.top>=0 && box.right<=width && box.bottom<=height,`${name}, at a ring: ${box.name} is cut off`);
      await change(BUSY);
      for (const [what,code] of Object.entries(dangers)) {
        await change(BUSY+code);
        await danger(true);
        for (const news of NEWS) await tell(news);
        await wait(300);
        const tense=await see();
        await page.picture(`${where}-${width}-${what}`);
        assert.deepEqual(tense.filter(box=>over(box,middle)).map(({name})=>name),[],`${name}: the middle has to be clear with a ${what}`);
        assert.equal(messages(tense).length,0,`${name}: messages wait for a ${what}`);
        await change(BUSY);
        await danger(false);
        await until("what waited",async()=>messages(await see()).length===1);
      }
    }
  }

  await page.click("sign");
  await page.click("hiker");
  // The gate beside the ring of stones.
  await page.run(`document.getElementById("start-point").value="1"`);
  await page.click("start");
  await page.shown("play");
  await until("a view",()=>page.run("Boolean(window.view)"));
  await measure("valley",{snake:SNAKE});

  // On foot to the ring, and through the gray to the evening.
  const walk=async(x,z,near=1)=>until("the ring",()=>page.run(`(()=>{ const {you}=view, there=Math.hypot(you.x-(${x}),you.z-(${z}))<${near};
    if (!there) trail.send(JSON.stringify({type:"move",x:${x},z:${z},sprint:true}));
    return there; })()`));
  const go=async(x,z,to)=>{
    await walk(x,z);
    await page.run(`trail.send(JSON.stringify({type:"ring",to:"${to}"}))`);
    await until(to,()=>page.run(`view.you.there?.id==="${to}"`));
  };
  await page.run("window.change=null");
  await go(-114,45.4,"gray");
  await go(3000,-4,"vesper");
  await page.run(`document.querySelectorAll("dialog[open]").forEach(dialog=>dialog.close())`);
  await measure("vesper",{snake:SNAKE,"little air":LOW},1/6);
  assert.deepEqual(page.errors,[]);
  console.log("nothing covers anything else, and the middle stays clear in danger");
} catch (error) {
  // A view that the page refuses says why there.
  console.error(errors().slice(0,3).join("\n"));
  throw error;
} finally {
  await stop();
}
