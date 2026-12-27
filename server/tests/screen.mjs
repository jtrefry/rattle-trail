// SPDX-License-Identifier: MIT

// Measures what covers the screen, in headless Chrome: in the valley and on
// a far world, in calm and in danger, on a wide screen and on phones.
//   node tests/screen.mjs http://localhost:8787 [folder for pictures]
//   node tests/screen.mjs path/to/trail_server
// All of it takes long. A third argument does one share of the sizes, so that
// four can run at once: 0/4, 1/4, 2/4 and 3/4.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {open,serve,stop,until} from "./browser.mjs";

const [target,pictures,part="0/1"]=process.argv.slice(2);
const [which,of]=part.split("/").map(Number);
let sizes=0;
/** Whether this run looks at the next size. */
const mine=()=>sizes++%of===which;

/** Runs in the page: everything over the trail that somebody can see, one box each. */
function boxes() {
  const parts="#stats,#gauge,#omen,#moment,#tip,#biter,.toast,#tools>button,#hint,#sight,#status,#left-by,#guide button,.ail,#care-now,#fangs,#bond-meter,#views,#talk-toggle,#moves button,#pad,#speech span";
  return [...document.querySelectorAll(parts)].filter(node=>node.getClientRects().length && getComputedStyle(node).visibility==="visible" && (node.id!=="status" || node.textContent)).map(node=>{
    const {left,top,right,bottom}=node.getBoundingClientRect();
    return {name:node.id || node.className || node.textContent,text:node.innerText,left,top,right,bottom,spills:node.id!=="pad" && node.clientWidth>0 && node.scrollWidth>node.clientWidth+1};
  });
}
/** Runs in the page: every button in sight whose words name a key. */
function keys() {
  return [...document.querySelectorAll("#play button")].filter(node=>node.getClientRects().length).map(node=>node.innerText.trim()).filter(text=>/ · [A-Z]$/.test(text));
}
/** Runs first in the page: it can change what the server says, and say more. */
const first=`{ const Real=WebSocket; window.WebSocket=class extends Real {
  constructor(...address) { super(...address); window.trail=this; this.addEventListener("message",event=>{
    if (event.own) return;
    const message=JSON.parse(event.data);
    // A real event may begin at any time. The test tells its own.
    if (["omen","omenOver"].includes(message.type)) event.stopImmediatePropagation();
    // A new connection begins with nothing to say, and what waited is gone.
    if (message.type==="welcome") window.lines=(window.lines ?? 0)+1;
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
{ const real=performance.now.bind(performance); let last=real(), now=last; window.ahead=0; window.pace=1; performance.now=()=>{ const at=real(); now+=(at-last)*window.pace; last=at; return now+window.ahead; }; }
window.tell=message=>{ const event=new MessageEvent("message",{data:JSON.stringify(message)}); event.own=true; window.trail.dispatchEvent(event); };`;

const over=(a,b)=>a.left<b.right-1 && b.left<a.right-1 && a.top<b.bottom-1 && b.top<a.bottom-1;
const where=box=>[box.left,box.top,box.right,box.bottom].map(Math.round).join(" ");
/** No box covers another, none is cut off, and none is too small for its words. */
function apart(all,width,height,name,text="") {
  for (const [i,box] of all.entries()) {
    for (const other of all.slice(i+1)) assert.ok(!over(box,other),`${name}: ${box.name} (${where(box)}) covers ${other.name} (${where(other)}): ${text}`);
    assert.ok(!box.spills,`${name}: the words run out of ${box.name}: ${text}`);
    assert.ok(box.left>=0 && box.top>=0 && box.right<=width && box.bottom<=height,`${name}: ${box.name} is cut off: ${text}`);
  }
}
/** The share of the screen under any of the boxes. */
function share(all,width,height) {
  let covered=0, points=0;
  for (let y=2;y<height;y+=4) for (let x=2;x<width;x+=4) {
    points++;
    if (all.some(box=>x>=box.left && x<box.right && y>=box.top && y<box.bottom)) covered++;
  }
  return covered/points;
}

/** The last of them is a low window, with a mouse. */
const SIZES=[[1440,900],[1000,625],[390,844,true],[844,390,true],[667,375,true],[844,390]];
/** News of every kind, all at once. */
const NEWS=[
  {type:"rank",rank:4,title:"Scout",newTitle:true,amber:50},
  {type:"feat",name:"Pathfinder",grade:"Bronze",text:"new stretches of ground walked",count:500,xp:40,amber:10},
  // As long as a story gets.
  {type:"tale",title:"Letters",text:"You sit. You do not move, not even your nose. The forest breathes in, and for a moment nothing here weighs anything at all, and neither do you. Then it breathes out, slowly, and everybody looks at somebody else, as if that was them. The ground is faintly warm, and it hums, and it stops when you look down.",wobble:"we knew. you held on to the right rock",asked:true},
  // This one comes by itself, when it happens.
  {type:"tale",title:"Diamondbacks",text:"It knows the shape of you now, and has decided that you are weather."},
  // No event begins with more words than this one.
  {type:"omen",kind:"sails",name:"Loose Sails",text:"The wind has torn a row of black sails loose, and is blowing them toward the light. The tear still glows. They outrun you, so get in front of them, and catch five."},
  {type:"contract",text:"Every bell has its own air, says the Outfitter, who never gets out. Breathe from 2, and compare.",xp:60,amber:15},
  {type:"tip",id:"vesper",title:"The sun stays where it is",text:"West of here you burn, and east of here you freeze. Everything alive is in the strip between, and so should you be."},
  // It helps while the snake is there, and only then.
  {type:"tip",id:"warning",title:"That rattle is a snake",text:"Look for the coil, and step aside when it strikes."},
  {type:"biter",owner:null,snake:{palette:"brown",pattern:"diamond"}},
  ...Array.from({length:6},()=>({type:"gain",why:"Sail caught",xp:18,amber:5})),
];
/** How many of these take turns in one place. */
const MESSAGES=8;
/** These run in the page, and change what the server says. Somebody is out on a full screen: a bite, finds, an event, and in the valley a torch. */
const BUSY=`const you=view.you, at=you.legend;
  you.bites=1;
  // A real one may come by, and that is another test.
  view.snakes=[];
  at.satchel=[0,1,2,3,4,0,1]; at.nerve=1.6;
  view.omen=you.there
    ? {kind:"sails",name:"Loose Sails",left:65000,x:you.x+30,z:you.z,got:0,need:5,held:0,motes:[[1,you.x+9,you.z-9,0,0]],tells:[]}
    : {kind:"starfall",name:"Starfall",left:65000,x:you.x+30,z:you.z,got:0,need:5,held:0,motes:[],tells:[]};
  if (!you.there) you.torch=you.lit=true;
  if (you.there) { you.health={ails:[{kind:"chill",left:.7},{kind:"bite",left:.5}],worn:[]}; at.pack=["canteen","coat","wrap","antivenom"]; you.there.haven=false; you.there.gauge={ails:[],harsh:"",tank:60,clear:false,...you.there.gauge,air:200,most:300,home:60,out:75}; }`;
const SNAKE=`view.snakes.push({id:"near",x:you.x+3,z:you.z-3,facingX:-1,facingZ:1,stance:"coil",jumping:false,jumpUntil:0,hidden:false,rattled:true,eating:false,palette:"brown",pattern:"diamond",stage:"adult",rattleCount:7});
  view.canFork=true;`;
// The longest lines there are: the way to camp, how long they have been out, where their friend is, and whose shade they are in.
// With the longest name there can be.
const FAR=`you.x+=27; you.company={id:"friend",name:"Maximiliana Featherstone",part:"guide",tied:false,at:{x:you.x-60,z:you.z+40}}; Object.assign(you.there.gauge,{ails:[],over:null,relief:"friend"});`;
const LOW=`you.there.gauge.air=70;`;
/** Hurt, with no medicine for it in the pack. */
const BARE=`at.pack=at.pack.filter(id=>!["wrap","antivenom"].includes(id));`;
/** At a ring that leads to many worlds, beside a friend who has been to all of them. */
const RING=`you.ring=["Vesper","Plume","Thaw","Umbra","Hither","Yon"].map((name,i)=>({to:name.toLowerCase(),name,open:i<5,here:i%3,kit:true}));
  you.company={id:"friend",name:"Juniper Wells",part:"guide",tied:false};`;
/** The end of a story, before their eyes. */
const END=`(you.there ?? (you.home ??= {known:[],scenes:[]})).scenes.push({id:"the end",x:you.x,z:you.z,age:1,lasts:90,mine:true,by:"",ending:true});`;
/** At camp, with full tanks: there is no gauge. */
const CAMP=`you.there.haven=true;`;
/** Every great event there is, by its kind, its name, and how much of it there is to do. */
const EVENTS=(()=>{
  const read=name=>readFileSync(new URL("../src/game/"+name,import.meta.url),"utf8"), valley=[...read("omens.rt").matchAll(/Kind::(\w+) => "([^"]+)"/g)];
  const near=["starfall","stag","thunder","rush"].map(kind=>({kind,name:valley.find(([,one,words])=>one.toLowerCase()===kind && words!==kind)?.[2],need:40}));
  const far=[...read("wonders.rt").matchAll(/id: "(\w+)",\n +world: "\w+",\n +name: "([^"]+)",[^]*?need: (\d+)/g)].map(([,kind,name,need])=>({kind,name,need:Number(need)}));
  return [...near,...far];
})();
/** One of them, far away, with the longest words it has. */
const event=({kind,name,need})=>`view.omen=${JSON.stringify({kind,name,left:599000,got:need-1,need,held:3,tells:[]})}; Object.assign(view.omen,{x:you.x+120,z:you.z-90,motes:[[1,you.x+120,you.z-90,0,0]]});`;
const messages=all=>all.filter(({name})=>/^(moment|tip|biter)$/.test(name));

let errors=()=>[];
try {
  const page=await open(await serve(target,{WORLDS:"on"}),{pictures,first,minutes:60});
  errors=()=>page.errors;
  // A message slides in, and that is over in no time. In the same breath, so that no other comes in between.
  const see=()=>until("a card that is still",()=>page.run(`["moment","tip","biter"].some(id=>document.getElementById(id).getAnimations().some(one=>one.playState==="running")) ? null : (${boxes})()`));
  const wait=ms=>new Promise(done=>setTimeout(done,ms));
  // What somebody gains, and a story, belong to the world that they are on.
  const tell=(...all)=>page.run(all.map(message=>`tell({${["gain","tale","omen"].includes(message.type) ? `world:view.you.there?.id ?? "valley",` : ""}...${JSON.stringify(message)}})`).join(";"));
  /** Every view is changed by this from now on. */
  const change=code=>page.run(`void (window.change=view=>{ ${code} })`);
  const danger=on=>until(on ? "danger" : "calm",()=>page.run(`document.getElementById("play").classList.contains("careful")===${on}`));

  /** The same with the round control under the other thumb. */
  async function otherHand(name,text="") {
    const [width,height]=await page.run("[innerWidth,innerHeight]"), swap=()=>page.run(`void document.getElementById("play").classList.toggle("right-pad")`);
    await swap();
    apart(await see(),width,height,name+", the other hand",text);
    await swap();
  }

  /** Tell all the news where only a story cannot wait. It comes at once, one part after another, and leaves `clear` alone. In danger only `helps` comes, and what somebody asked for. */
  async function aside(name,picture,clear,touch,helps=null) {
    const [width,height]=await page.run("[innerWidth,innerHeight]"), parts=new Set();
    await tell(...NEWS);
    let now=await until("the story, "+name,async()=>{ const all=await see(); return messages(all).length ? all : null; });
    await page.picture(picture);
    for (;messages(now).length;now=await see()) {
      const {text}=messages(now)[0];
      parts.add(text);
      assert.match(text,helps ?? /^(LETTERS|DIAMONDBACKS)/i,`${name}: everything else waits`);
      if (helps) assert.ok(!now.some(({name})=>name.startsWith("toast")),`${name}: a card came by itself`);
      assert.deepEqual(now.filter(box=>over(box,clear)).map(({name})=>name),[],`${name}: this has to be clear: ${text}`);
      apart(now,width,height,name,text);
      if (touch) await otherHand(name,text);
      for (let i=0;i<2;i++) { await page.run("window.ahead+=1400"); await wait(100); }
    }
    assert.ok(parts.size>=3,`${name}: only ${parts.size} parts of the story came`);
    return now;
  }

  /** Whoever wants to go finds the way out: in the row of buttons, or in the menu that is always there. */
  async function wayOut(name) {
    const how=await page.run(`(()=>{
      const $=id=>document.getElementById(id), seen=id=>$(id).getClientRects().length>0 && getComputedStyle($(id)).visibility==="visible";
      const folded=!seen("menu-btn");
      if (folded && seen("tools-toggle")) $("tools-toggle").click();
      let how=seen("leave") ? "the row" : "";
      if (!how && seen("menu-btn")) { $("menu-btn").click(); how=seen("menu-leave") ? "the menu" : ""; $("menu").close(); }
      if (folded && !$("tools").classList.contains("folded")) $("tools-toggle").click();
      return how;
    })()`);
    assert.ok(how,name+": there is no way out of the game");
    // In the valley there is room for it on every wide screen.
    if (name.startsWith("valley") && await page.run("innerWidth>800 && innerHeight>500")) assert.equal(how,"the row",name);
  }

  /** The name of every great event, and what to do in it, on every width. All of them in one go, because there are many. */
  async function events(where) {
    for (const [width,height,touch] of [...SIZES,[1224,800],[1100,760],[900,700],[801,640],[500,400],[768,1024,true],[360,740,true]]) {
      if (!mine()) continue;
      await page.resize(width,height,touch);
      for (const camp of where==="valley" ? [""] : ["",CAMP]) {
        const seen=await page.run(`(async()=>{
          const seen=[], $=id=>document.getElementById(id);
          for (const [name,change] of [${EVENTS.map(one=>`[${JSON.stringify(one.name)},view=>{ ${BUSY+camp+event(one)} }]`).join()}]) {
            window.change=change;
            const slides=()=>["moment","tip","biter"].some(id=>$(id).getAnimations().some(one=>one.playState==="running"));
            while (slides() || !$("omen-name").textContent.startsWith(name) || $("gauge").hidden!==${where==="valley" || Boolean(camp)}) await new Promise(done=>setTimeout(done,30));
            seen.push([name,(${boxes})(),$("omen").innerText]);
          }
          return seen;
        })()`);
        for (const [name,all,text] of seen) apart(all,width,height,`${where} at ${width} by ${height}, ${name}${camp && ", at camp"}`,text);
      }
      // What ails somebody, where there is no button for it.
      await change(BUSY+BARE);
      await until("what ails them",()=>page.run(`document.querySelectorAll("#ails .ail").length>0 && !document.querySelector("#care-acts button")`));
      for (const words of [true,false]) {
        await page.run(`(ail=>{ if (ail.classList.contains("brief")===${words}) ail.click(); })(document.querySelector("#ails .ail"))`);
        apart(await see(),width,height,`${where} at ${width} by ${height}, without medicine${words ? ", and with what helps" : ""}`);
      }
      // The longest story beside all of it, one part after another.
      await change(BUSY);
      await tell(NEWS.find(({title})=>title==="Letters"));
      let all=await until("the longest story",async()=>{
        const all=await see();
        if (/^letters/i.test(messages(all)[0]?.text)) return all;
        await page.run("window.ahead+=1400");
      });
      for (;messages(all).length;all=await see()) {
        apart(all,width,height,`${where} at ${width} by ${height}, with a story`,messages(all)[0].text);
        await page.run("window.ahead+=1400");
        await wait(100);
      }
      // With a lit torch in the valley, and without one.
      for (const torch of [true,false]) {
        await change(BUSY+(torch ? "" : "you.torch=you.lit=false;"));
        if (where==="valley") await until("the torch",()=>page.run(`document.getElementById("torch").hidden!==${torch}`));
        await wayOut(`${where} at ${width} by ${height}${torch ? "" : ", without a torch"}`);
      }
    }
  }

  /** Look at one place on every screen, in calm and in each of its dangers. */
  async function measure(where,dangers,most=1) {
    for (const [width,height,touch] of SIZES) {
      if (!mine()) continue;
      const name=`${where} at ${width} by ${height}`, middle={left:width/4,right:width*3/4,top:height/3,bottom:height*2/3};
      await page.resize(width,height,touch);
      await change(BUSY);
      await danger(false);
      const told=new Set();
      // A busy computer may lose the connection, and whatever waited is gone with it. Then it is all told again.
      for (let again=true;again;) {
        const lines=await page.run("window.lines"), lost=async()=>await page.run("window.lines")!==lines;
        // No message goes by while the test looks, however busy the computer is.
        await page.run("window.pace=.02");
        await tell(...NEWS);
        await until("one message",async()=>await lost() || messages(await see()).length===1);
        // By then somebody has read how to help what ails them.
        await until("names only",()=>page.run(`!document.querySelector("#ails .ail:not(.brief)")`));
        let busy=await see();
        const panels=busy.filter(({name})=>!/^toast|^(moment|tip|biter)$/.test(name));
        const cover=share(panels,width,height);
        console.log(`${name}: ${(100*cover).toFixed(1)}% covered`);
        await page.picture(`${where}-${width}-news`);
        if (width===1000) assert.ok(cover<most,`${name}: ${cover} of the screen is covered`);
        if (touch) {
          const small=busy.filter(({name,top,bottom})=>/^(jump|crouch)$/.test(name) && bottom-top>=44);
          assert.equal(small.length,2,`${name}: a finger can jump and crouch`);
          assert.deepEqual(await page.run(`(${keys})()`),[],`${name}: these name a key, and there is none`);
          await otherHand(name);
        }
        // Every message in its turn, and not only the first.
        told.clear();
        await page.run("void (window.gained=0)");
        while (messages(busy).length) {
          const {text}=messages(busy)[0];
          told.add(text);
          apart(busy,width,height,name,text);
          if (touch) await otherHand(name,text);
          // On a wide screen the hiker is in the middle, with their head at two fifths of the way down.
          if (width>=1000) for (const box of messages(busy)) assert.ok(box.bottom<=height*.4,`${name}: this covers the hiker, down to ${box.bottom}: ${text}`);
          // On a phone the lower half is for what somebody is doing.
          if (width<=800 && height>500) for (const box of messages(busy)) assert.ok(box.bottom<=height*.45,`${name}: the news comes down to ${box.bottom}: ${text}`);
          // A story is about what they see, so there it stays at the edge.
          if (touch && await page.run(`!document.getElementById("moment").hidden && document.getElementById("moment").className==="tale"`))
            assert.deepEqual(messages(busy).filter(box=>over(box,middle)).map(({name})=>name),[],`${name}: a story covers what it is about: ${text}`);
          await page.run("window.ahead+=1400");
          await wait(100);
          busy=await see();
        }
        await page.run("window.pace=1");
        // On a small screen what was gained has waited for them.
        if (width<=800 || height<=500) await until("what was gained",async()=>await lost() || await page.run("window.gained>0"));
        apart(await see(),width,height,name,"after the last message");
        if (await lost()) continue;
        assert.ok(told.size>=MESSAGES,`${name}: only ${told.size} messages came: ${[...told].join(" | ")}`);
        again=false;
      }
      if (where!=="valley") {
        // The first message at camp, where there is no gauge over it.
        await change(BUSY+CAMP);
        await until("no gauge",()=>page.run(`document.getElementById("gauge").hidden`));
        await tell({...NEWS[1],name:"Ten thousand steps "+width});
        await until("a message at camp",async()=>messages(await see()).length===1);
        apart(await see(),width,height,name+", at camp");
        await page.run("window.ahead+=20000");
        await until("nothing more",async()=>messages(await see()).length===0);
        await change(BUSY+FAR);
        await until("the way to a friend",()=>page.run(`document.getElementById("meters").textContent.includes("Maximiliana")`));
        apart(await see(),width,height,name+", far from a friend");
      }
      await change(BUSY+RING);
      await until("the ring",()=>page.run(`document.querySelectorAll("#doors .stone").length===6`));
      if (width<=800 || height<=500) await aside(name+", at a ring",`${where}-${width}-ring-story`,{left:0,right:0,top:0,bottom:0},touch);
      const ring=await see();
      await page.picture(`${where}-${width}-ring`);
      apart(ring,width,height,name+", at a ring");
      if (touch) await otherHand(name+", at a ring");
      await change(BUSY);
      for (const [what,code] of Object.entries(dangers)) {
        await change(BUSY+code);
        await danger(true);
        const tense=await aside(`${name}, with a ${what}`,`${where}-${width}-${what}-story`,middle,touch,/^(LETTERS|That rattle)/i);
        await page.picture(`${where}-${width}-${what}`);
        assert.deepEqual(tense.filter(box=>over(box,middle)).map(({name})=>name),[],`${name}: the middle has to be clear with a ${what}`);
        apart(tense,width,height,`${name}, with a ${what}`);
        if (touch) await otherHand(`${name}, with a ${what}`);
        await change(BUSY);
        await danger(false);
        await until("what waited",async()=>messages(await see()).length===1);
      }
      await change(BUSY+END);
      await until("the end of a story",()=>page.run(`document.getElementById("play").classList.contains("finale")`));
      const end=await aside(name+", at the end of a story",`${where}-${width}-end`,{left:0,right:0,top:0,bottom:0},touch);
      assert.deepEqual(end.filter(({name})=>/^(toast|omen|gauge)/.test(name)).map(({name})=>name),[],`${name}: nothing covers the end of a story`);
      await change(BUSY);
      await until("what waited for the end",async()=>messages(await see()).length===1);
    }
  }

  await page.click("sign");
  await page.click("early-ok");
  // Somebody new is shown only what they need to set out. The rest is one button away.
  await page.click("everything");
  await page.click("hiker");
  // The gate beside the ring of stones.
  await page.run(`document.getElementById("start-point").value="1"`);
  await page.setOut();
  await until("a view",()=>page.run("Boolean(window.view)"));
  // On a first walk most of the screen is not there yet. This is about somebody who has all of it.
  await page.run(`document.getElementById("menu-all").click()`);
  // A card is gone again soon, and a busy machine may not look in time.
  await page.run(`void new MutationObserver(all=>{ window.gained+=all.reduce((sum,one)=>sum+one.addedNodes.length,0); }).observe(document.getElementById("toasts"),{childList:true})`);
  assert.ok(EVENTS.length>=11 && EVENTS.every(({name})=>name),"every event has a name");
  await events("valley");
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
  await events("vesper");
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
