// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Plays practice sessions on the JavaScript trail with a fixed clock and
// random sequence, and records each event with everything the trail sent.
import {webcrypto} from "node:crypto";
import {Trail} from "../../src/trail.js";
import {fissures} from "../../src/passages.js";
import {MINES} from "../../src/mines.js";
import {LOGS} from "../../src/layout.js";

let now=0, state=0, ids=0;
const next=()=>{
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return ((state>>>16)^(state<<16))>>>0;
};
Date.now=()=>now;
Object.defineProperty(globalThis,"crypto",{configurable:true,value:{
  subtle:webcrypto.subtle,
  randomUUID:()=>"id-"+(++ids),
  getRandomValues:array=>{
    for (let i=0;i<array.length;i++) array[i]=array instanceof Uint32Array ? next() : next()&255;
    return array;
  },
}});
let clock=null;
globalThis.setInterval=callback=>(clock=callback);
globalThis.clearInterval=()=>{ clock=null; };
const settle=async()=>{ for (let i=0;i<2;i++) await new Promise(resolve=>setImmediate(resolve)); };
const wallet=n=>"0x"+String(n).repeat(40).slice(0,40);

// The less common states, so a report shows what the sessions covered.
function reached({you,...view}) {
  const kit=you.kit || {};
  return Object.entries({rod:kit.rod,meal:kit.meal,cooked:kit.meal==="cooked",fed:kit.fedUntil,healed:you.healed,
    cellar:you.cellar,hollow:you.hollow,passage:you.passageUntil,dust:view.dust.length,gem:you.collected.length,
    finished:you.finished && you.bites<3,stopped:you.bites>2,claimed:you.claimedId,carrying:you.carrying,
    carried:you.carriedBy,latched:you.latched,bond:you.bond,sweep:you.sweepUntil,line:you.line,reel:you.line?.reel,
    fish:view.fish.length,underground:you.lit,swim:you.water==="swim",trainer:view.trainer,honors:you.honors?.length,
    scent:view.signal,tracks:view.tracks.length,kin:you.biteCredits,dose:kit.doseUsed || kit.doseReady,
    exhausted:you.stamina?.locked,climbing:you.climbing,food:view.food.length}).filter(([,on])=>on).map(([name])=>name);
}

export async function open(seed) {
  now=1800000000000+seed*1000;
  state=seed>>>0;
  ids=0;
  clock=null;
  const data=new Map();
  // Cloudflare never lets two transactions on one trail overlap.
  let turn=Promise.resolve();
  const storage={get:key=>structuredClone(data.get(key)),put:(key,value)=>{data.set(key,structuredClone(value));},
    transaction:action=>(turn=turn.then(()=>action(storage))),setAlarm(){}};
  const trail=new Trail({storage,acceptWebSocket(){}},{RATTLE_ENV:"local",TRAIL_FAST:"1"});
  await trail.ensureWorld();
  const session={seed,start:now,events:[]}, expected=[], sockets=new Map(), views=new Map(), wallets=new Map();
  const seen=new Set();
  let sent={};
  const slot=id=>sent[id] ||= {messages:[]};
  async function event(op,fields,run) {
    session.events.push({at:now,op,...fields});
    sent={};
    const answer=await run();
    await settle();
    // JavaScript pays for a bite after it has sent the views, so compare
    // what everybody would see once all is settled.
    const viewed=Object.keys(sent).filter(id=>sent[id].view).sort();
    trail.broadcast();
    await settle();
    for (const [id,{view,messages}] of Object.entries(sent)) {
      if (view) {
        views.set(Number(id),view);
        for (const kind of reached(view)) seen.add("state: "+kind);
      }
      for (const m of messages) seen.add(m.type==="notice" ? m.message : m.type+(m.outcome || ""));
    }
    expected.push({...sent,answer,viewed,rng:state,clock:Boolean(clock)});
    return answer;
  }
  const player=id=>sockets.has(id) ? trail.playerFor(sockets.get(id)) : null;
  return {
    session,expected,views,seen,trail,player,wallet,
    get now() { return now; },
    wait(ms) { now+=ms; },
    async join(id,data,who=id) {
      const ws={deserializeAttachment:()=>({wallet:wallet(who)}),
        send:text=>{ const m=JSON.parse(text); if (m.type==="view") slot(id).view=m; else slot(id).messages.push(m); },
        close:(code,reason)=>{ slot(id).messages.push([code,reason]); }};
      sockets.set(id,ws);
      wallets.set(id,wallet(who));
      await event("join",{ws:id,wallet:wallet(who),data},()=>trail.join(ws,data));
    },
    say:(id,data)=>event("message",{ws:id,data},()=>trail.webSocketMessage(sockets.get(id),JSON.stringify(data))),
    leave:id=>event("leave",{ws:id},()=>trail.webSocketClose(sockets.get(id))),
    tick:()=>event("tick",{},()=>trail.alarm()),
    fast:()=>event("fast",{},()=>clock?.()),
    place:(id,x,z)=>event("place",{ws:id,x,z},()=>{
      Object.assign(player(id),{x,z,spawnUntil:0,stride:null});
    }),
    status:who=>event("status",{wallet:wallet(who)},async()=>{
      const response=await trail.fetch(new Request("http://t/practice-snakes",
        {headers:{"X-Trail-Wallet":wallet(who),"X-Role-Offer":"yes"}}));
      const {collection,...rest}=await response.json();
      return {wallet:wallet(who),local:true,snakes:collection.length,collection,...rest};
    }),
    swap:(who,data)=>event("swap",{wallet:wallet(who),data},async()=>{
      const response=await trail.fetch(new Request("http://t/practice-swap",
        {method:"POST",headers:{"X-Trail-Wallet":wallet(who)},body:JSON.stringify(data)}));
      return response.json();
    }),
    proofs:()=>event("proofs",{},async()=>(await trail.fetch(new Request("http://t/spawn-proofs"))).json()),
  };
}

// A crowd that wanders, fights, fishes, mines, and hides, helped along by
// dropping players next to things worth doing. Its choices come from its own
// random sequence, so they never disturb the trail's.
export async function crowd(seed,steps) {
  const s=await open(seed);
  let mix=seed*7919+17;
  const roll=n=>{ mix=(Math.imul(mix,48271)+11)>>>0; return Math.floor((mix>>>8)/2**24*n); };
  const pick=list=>list[roll(list.length)];
  const players=[];
  const add=async()=>{
    const id=players.length ? Math.max(...players)+1 : 1;
    const role=roll(2) ? "hiker" : "snake";
    const who=1+id%5;
    const mine=s.trail.practice && await s.trail.practiceSnakes(wallet(who));
    const data={type:"join",name:"P "+id+"!",role,start:roll(7)};
    if (role==="snake" && mine.length && roll(3)) data.snakeId=pick(mine).id;
    await s.join(id,data,who);
    if (s.player(id)) players.push(id);
  };
  for (let i=0;i<4;i++) await add();
  for (let step=0;step<steps;step++) {
    s.wait(pick([40,65,65,100,130,130,250]));
    if (step%40===39) await s.tick();
    if (step%2) await s.fast();
    if (roll(60)===0 && players.length<9) await add();
    if (roll(150)===0 && players.length>3) await s.leave(players.splice(roll(players.length),1)[0]);
    if (roll(120)===0) await s.status(1+roll(5));
    if (roll(300)===0) await s.proofs();
    for (let i=players.length-1;i>=0;i--) if (!s.player(players[i])) players.splice(i,1);
    if (!players.length) { await add(); continue; }
    const id=pick(players), p=s.player(id), others=players.filter(o=>o!==id).map(s.player).filter(Boolean);
    if (p.finished) { if (roll(6)===0) { await s.leave(id); players.splice(players.indexOf(id),1); } continue; }
    if (roll(25)===0) await visit(s,id,p,others,roll,pick);
    else await act(s,id,p,others,roll,pick);
  }
  return s;
}

async function visit(s,id,p,others,roll,pick) {
  const jitter=()=>(roll(100)-50)/60;
  const born=s.trail.newborns;
  const spots=p.role==="hiker"
    ? [[26,18],[30,20],[33,18],[31,41],[33.8,40],[19,17.5],[20.1,16.4],[51,54],[17.9,15.9],[64,65],[193,40],[52,18],
      ...MINES.flatMap(m=>[[m.exit.x,m.exit.z-1],...m.veins.map(v=>[v.x,v.z+1.5])])]
    : [[38.4,40],[38.4,19],[40,61],[24.1,42.27],...LOGS.map(l=>[l.x+1.92,l.z]),...fissures.map(f=>[f.x,f.z]),[14,28],[18,22],[48,38]];
  const other=others.length && pick(others);
  const choice=roll(4);
  if (choice===0 && other) return s.place(id,other.x+jitter()*1.5,other.z+jitter()*1.5);
  if (choice===1 && born.length) { const n=pick(born); return s.place(id,n.x+jitter(),n.z+jitter()); }
  const [x,z]=pick(spots);
  return s.place(id,x+jitter()/3,z+jitter()/3);
}

async function act(s,id,p,others,roll,pick) {
  const say=data=>s.say(id,data);
  const near=(list,range)=>list.filter(o=>Math.hypot(o.x-p.x,o.z-p.z)<range);
  const heading=p.heading ??= roll(360);
  if (roll(12)===0) p.heading=roll(360);
  const a=heading*Math.PI/180;
  const walk=(extra={})=>say({type:"move",x:p.x+Math.cos(a)*1.4,z:p.z+Math.sin(a)*1.4,...extra});
  if (roll(200)===0) return say(pick([{type:"nonsense"},{type:"move"},{type:"fish"},{type:"bond",id:"none"},{type:"equip",item:"sword"}]));
  if (roll(20)===0) return say({type:"heartbeat"});
  if (p.role==="hiker") {
    if (p.cellar) return say(pick([{type:"move",x:p.x+1,z:p.z+roll(3)-1},{type:"ascend",exit:roll(3)},{type:"move",x:p.x-1,z:p.z}]));
    if (p.carry) return roll(5) ? walk() : say({type:"staff"});
    if (p.line) return roll(60) ? say({type:"heartbeat"}) : say({type:"fish",job:"release"});
    const kit=p.kit;
    if (roll(3)===0) {
      return say(pick([{type:"fish",job:"tools"},{type:"fish",job:"chop"},{type:"fish",job:"cut"},{type:"fish",job:"twist"},
        {type:"fish",job:"craft"},{type:"fish",job:"cook"},{type:"fish",job:"eat"},{type:"mine"},{type:"mine"},
        {type:"pick"},{type:"shaft"},{type:"torch"},{type:"claim",kind:"gem"},{type:"descend"},{type:"jump"},{type:"climb"},
        {type:"crouch"},{type:"staff"},{type:"staff"},{type:"sweep"},{type:"equip",item:pick(["staff","staff","axe","rod","pick","empty"])},{type:"finish"}]));
    }
    if (kit.rod && roll(4)===0) return say({type:"fish",job:"cast",dx:40-p.x,dz:roll(3)-1});
    const find=near(s.trail.newborns,4)[0];
    if (find && roll(2)) return say({type:"claim",kind:"snake",id:find.id});
    return walk({sprint:roll(3)===0});
  }
  if (p.carriedBy) return say({type:roll(6) ? "heartbeat" : "jumpBite"});
  if (p.bond) return say({type:"heartbeat"});
  const prey=[...near(others.filter(o=>o.role==="hiker"),9),...(p.trainer ? near([p.trainer],9) : [])];
  const find=near(s.trail.newborns,4)[0];
  if (find && roll(2)) return say({type:"bond",id:find.id});
  if (prey.length && roll(4)) {
    const h=prey[0],d=Math.hypot(h.x-p.x,h.z-p.z);
    if (d<2.4 && roll(2)) return say({type:"jumpBite",dx:h.x-p.x,dz:h.z-p.z});
    return say({type:"move",x:h.x+.07,z:h.z-.04,sprint:roll(4)===0});
  }
  if (roll(3)===0) {
    return say(pick([{type:"cover"},{type:"cover"},{type:"coil"},{type:"hide"},{type:"rattle"},{type:"hunt"},
      {type:"fish",job:"latch"},{type:"fish",job:"latch"},{type:"kin"},{type:"strike"},{type:"cancelBond"},
      {type:"trainer",mode:pick(["search","flee","patrol","hold","fish"]),pace:pick([1.5,2.8,4.5]),yaw:roll(6)}]));
  }
  return walk({sprint:roll(5)===0});
}

// Two wallets trade practice snakes.
export async function market(seed) {
  const s=await open(seed);
  for (const who of [1,2]) {
    await s.join(who,{role:"hiker",name:"Trader"});
    const n=s.trail.newborns[who];
    await s.place(who,n.x+1,n.z);
    await s.say(who,{type:"heartbeat"});
    await s.say(who,{type:"claim",kind:"snake",id:n.id});
    await s.leave(who);
  }
  const own=async who=>(await s.status(who)).collection[0].id;
  const [a,b]=[await own(1),await own(2)];
  await s.swap(1,{action:"create",id:"nothing"});
  const {offer}=await s.swap(1,{action:"create",id:a});
  await s.swap(1,{action:"create",id:a});
  await s.swap(2,{action:"inspect",code:offer.code});
  await s.swap(2,{action:"reply",code:offer.code,id:b,want:"wrong"});
  await s.swap(2,{action:"reply",code:offer.code,id:b,want:a});
  await s.swap(1,{action:"status"});
  await s.swap(2,{action:"confirm",code:offer.code,id:b,want:a});
  await s.join(3,{role:"snake",snakeId:b,name:"B"},2);
  await s.swap(1,{action:"confirm",code:offer.code,id:a,want:b});
  await s.join(4,{role:"snake",snakeId:b,name:"B"},2);
  await s.leave(3);
  await s.swap(1,{action:"confirm",code:offer.code,id:a,want:b});
  await s.join(5,{role:"snake",snakeId:b,name:"B"},2);
  await s.status(1);
  await s.status(2);
  const second=await s.swap(1,{action:"create",id:b});
  await s.swap(1,{action:"cancel",code:second.offer.code});
  await s.swap(1,{action:"status"});
  s.wait(700000);
  await s.tick();
  await s.proofs();
  return s;
}

// One hiker does everything a hike has to offer, with a snake in the way:
// make a rod, fish, cook, heal, reel in a snake, milk one, clear the porch,
// mine a stone, and cross the finish.
export async function tour(seed) {
  const s=await open(seed);
  let mix=seed*31+7;
  const roll=n=>{ mix=(Math.imul(mix,48271)+11)>>>0; return Math.floor((mix>>>8)/2**24*n); };
  const you=id=>s.views.get(id)?.you;
  const fish=(id,job,more={})=>s.say(id,{type:"fish",job,...more});
  let beat=0;
  async function idle(id,ms,until=()=>false) {
    for (let spent=0;spent<ms && !until();spent+=130) {
      s.wait(130);
      if (++beat%40===0) {
        await s.tick();
        // Nobody on this hike may be sent home for standing still.
        for (const other of [1,2]) if (s.player(other)) await s.say(other,{type:"heartbeat"});
      }
      await s.fast();
      await s.say(id,{type:"heartbeat"});
    }
  }
  async function bite(x=25,z=44) {
    await s.place(1,x,z);
    await s.place(2,x+1.3,z);
    await idle(2,1200);
    await s.say(2,{type:"move",x:x+1.1,z});
    await s.say(2,{type:"jumpBite",dx:-1,dz:0});
    await idle(1,1700);
  }
  await s.join(1,{role:"hiker",name:"Tour",start:roll(3)});
  await s.join(2,{role:"snake",name:"Fang"});
  await s.say(2,{type:"trainer",mode:"patrol",pace:1.5});
  await bite();
  await s.place(1,26,18);
  await fish(1,"tools");
  await idle(1,800);
  await s.place(1,30,20.2);
  for (let i=0;i<3;i++) { await fish(1,"chop"); await idle(1,1100); }
  await s.place(1,33,18.3);
  await fish(1,"cut");
  await idle(1,1100);
  await fish(1,"twist");
  await idle(1,2400);
  await fish(1,"craft");
  await idle(1,1600);
  const cast=async()=>{
    await s.place(1,33.8,19.2);
    await s.say(1,{type:"equip",item:"rod"});
    await fish(1,"cast",{dx:1,dz:(roll(5)-2)/10});
  };
  for (let i=0;i<5;i++) {
    await cast();
    await idle(1,20000,()=>you(1).kit.meal);
    if (!you(1).kit.meal) continue;
    await s.place(1,20.35,15.95);
    await fish(1,"cook");
    if (i===1) { await s.place(1,25,44); await idle(1,300); await s.place(1,20.35,15.95); await fish(1,"cook"); }
    await idle(1,3900);
    await fish(1,"eat");
    await s.say(1,{type:"move",x:21,z:16.2,sprint:true});
  }
  await cast();
  await idle(1,900);
  const line=you(1).line;
  if (line) await s.place(2,line.x+.4,line.z+.2);
  await fish(2,"latch");
  await idle(2,4000);
  if (you(1).bites<2) await bite(26,44.3);
  for (let i=0;i<2 && !you(1).finished;i++) {
    await s.place(1,25,44);
    await s.place(2,26.2,44);
    await s.say(1,{type:"equip",item:"staff"});
    await idle(2,1300);
    if (you(2).stance!=="coil") await s.say(2,{type:"coil"});
    await s.say(1,{type:"staff"});
    await idle(1,400);
    await s.say(1,{type:"move",x:24.6,z:44});
    if (i===0) await s.place(1,20.35,15.95);
    else await s.say(2,{type:"jumpBite"});
    await s.say(1,{type:"staff"});
    await idle(1,1500);
  }
  await s.join(4,{role:"hiker",name:"Drill",start:6},4);
  for (let i=0;i<140 && !s.views.get(4).canFling;i++) {
    s.wait(130);
    await s.fast();
    const at=you(4);
    await s.say(4,{type:"move",x:at.x+(51-at.x)*.2,z:Math.max(52.6,at.z-.7),sprint:true});
  }
  await s.say(4,{type:"equip",item:"staff"});
  await s.say(4,{type:"sweep"});
  await idle(4,2500);
  const mine=MINES[seed%2],vein=mine.veins[roll(mine.veins.length)];
  await s.place(1,mine.x,mine.z+3.4);
  await s.say(1,{type:"pick"});
  await s.say(1,{type:"shaft"});
  await idle(1,300);
  await s.place(1,vein.x,vein.z+.9);
  for (let i=0;i<5;i++) { await s.say(1,{type:"mine"}); await idle(1,1500); }
  await s.say(1,{type:"claim",kind:"gem"});
  await s.say(1,{type:"torch"});
  await idle(1,300);
  await s.place(1,mine.exit.x,mine.exit.z);
  await s.say(1,{type:"shaft"});
  await idle(1,300);
  await s.place(1,192.4,40);
  for (let i=0;i<4;i++) { s.wait(130); await s.say(1,{type:"move",x:194.5,z:40}); }
  await s.status(1);
  await s.status(2);
  await s.leave(1);
  await s.join(5,{role:"hiker",name:"Again",start:1},1);
  await idle(5,6000);
  return s;
}
