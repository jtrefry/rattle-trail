// SPDX-License-Identifier: MIT

// The screen says one thing at a time, and nothing while a player has to see
// what is in front of them.
import assert from "node:assert/strict";
import test from "node:test";
import {createCalm,createCards,createTurns,inDanger,seesAnEnd,skyShows} from "../src/client/calm.ts";
import {packNote,slotsOf} from "../src/client/far-panel.ts";

const you=(more={})=>({role:"hiker",id:"me",x:0,z:0,...more});
const view=(more={})=>({hikers:[],snakes:[],...more});
const out=(air,home)=>({there:{id:"vesper",haven:false,gauge:{air,home}}});

test("a hiker is in danger with little air, or near a snake",()=>{
  assert.equal(inDanger(you(),view()),false);
  assert.equal(inDanger(you(out(200,100)),view()),false);
  assert.equal(inDanger(you(out(119,100)),view()),true);
  assert.equal(inDanger(you(out(60,100)),view()),true);
  const snake=(z,more={})=>view({snakes:[{x:0,z,rattled:false,...more}]});
  assert.equal(inDanger(you(),snake(-7)),true);
  assert.equal(inDanger(you(),snake(-10)),false);
  assert.equal(inDanger(you(),snake(-10,{rattled:true})),true);
  assert.equal(inDanger(you(),snake(-1,{carriedBy:"me"})),false);
  assert.equal(inDanger(you({there:{haven:true}}),snake(-3)),false);
  assert.equal(inDanger(you({finished:true}),snake(-3)),false);
});

test("nothing lies over the sky of Vesper while the kites fold, or while the color comes",()=>{
  const at=(since,id="vesper")=>skyShows(you({there:{id,dials:[0,0,0,since]}}));
  assert.deepEqual([-60,-31,-20,2,12,40].map(since=>at(since)),[false,true,false,true,true,false]);
  assert.equal(at(2,"plume"),false);
  assert.equal(skyShows(you()),false);
});

test("a snake has to see the hiker that it waits for",()=>{
  assert.equal(inDanger(you({role:"snake"}),view({hikers:[{id:"me",x:0,z:0},{id:"other",x:5,z:0}]})),true);
  assert.equal(inDanger(you({role:"snake"}),view({hikers:[{id:"me",x:0,z:0}],snakes:[{x:1,z:0}]})),false);
});

test("danger lasts a moment longer than its cause",()=>{
  const calm=createCalm(1500);
  assert.equal(calm(0,false),false);
  assert.equal(calm(100,true),true);
  assert.equal(calm(1500,false),true);
  assert.equal(calm(1601,false),false);
});

/** Messages that write down what happens to them. */
function stage() {
  const turns=createTurns(), log=[];
  let now=0;
  return {turns,log,
    say:(name,more={})=>turns.say({ms:1000,draw:()=>log.push(name),erase:()=>log.push("-"+name),read:()=>log.push(name+" read"),...more}),
    wait(ms,held=false,danger=false) { for (const end=now+ms;now<end;) { now+=100; turns.tick(now,held,danger); } return log.splice(0); }};
}

test("messages take turns, and a tip lets the others go first",()=>{
  const {turns,say,wait}=stage();
  say("one"); say("tip",{late:true}); say("two");
  assert.deepEqual(wait(100),["one"]);
  assert.deepEqual(wait(1000),["-one","one read","two"]);
  assert.deepEqual(wait(1000),["-two","two read","tip"]);
  turns.next();
  assert.deepEqual(wait(100),["-tip","tip read"]);
});

test("in danger nothing comes by itself, also no story, but for what helps or was asked for",()=>{
  const {say,wait}=stage(), danger=ms=>wait(ms,true,true);
  say("rank"); say("diamondbacks",{now:true}); say("tip",{late:true});
  assert.deepEqual(danger(5000),[]);
  say("step aside",{late:true,helps:true});
  assert.deepEqual(danger(300),["step aside"]);
  // A story does not take its place, and what somebody asked for does.
  say("the long mound",{now:true});
  assert.deepEqual(danger(300),[]);
  assert.deepEqual(danger(1000),["-step aside","step aside read"]);
  say("sign",{now:true,helps:true});
  assert.deepEqual(danger(1200),["sign","-sign","sign read"]);
  assert.deepEqual(wait(3300),["diamondbacks","-diamondbacks","diamondbacks read","the long mound","-the long mound","the long mound read","rank","-rank","rank read","tip"]);
});

test("a story that is up when a snake comes near goes, and goes on after it",()=>{
  const {say,wait}=stage(), shares=[];
  say("story",{now:true,ms:6000,go:share=>shares.push(share)});
  assert.deepEqual(wait(4000),["story"]);
  assert.deepEqual(wait(3000,true,true),["-story"]);
  assert.deepEqual(wait(100),["story"]);
  // From a little before where it was.
  assert.ok(shares.at(-1)>.35 && shares.at(-1)<.5,String(shares.at(-1)));
  assert.deepEqual(wait(3600),["-story","story read"]);
});

test("one whose moment has not come lets the others go on",()=>{
  const {say,wait}=stage();
  let dark=true;
  say("soon it will be dark",{when:()=>!dark}); say("rank");
  assert.deepEqual(wait(1100),["rank","-rank","rank read"]);
  dark=false;
  assert.deepEqual(wait(100),["soon it will be dark"]);
});

test("a slow computer shows nothing for longer than a fast one, and nobody reads behind a dialog",()=>{
  const {turns,log}=stage();
  turns.say({ms:9000,draw:()=>log.push("tip"),erase:()=>log.push("gone"),read:()=>log.push("read")});
  for (const now of [0,3000,6000,8900]) turns.tick(now,false);
  assert.deepEqual(log.splice(0),["tip"]);
  turns.rest(60000);
  turns.tick(60050,false);
  assert.deepEqual(log.splice(0),[]);
  turns.tick(60200,false);
  assert.deepEqual(log,["gone","read"]);
});

test("in danger they wait, and what was cut off comes back",()=>{
  const {say,wait}=stage();
  say("one"); say("two");
  assert.deepEqual(wait(400),["one"]);
  assert.deepEqual(wait(5000,true),["-one"]);
  assert.deepEqual(wait(100),["one"]);
  // This time it was nearly read, so it does not come a third time.
  assert.deepEqual(wait(850),[]);
  assert.deepEqual(wait(100,true),["-one","one read"]);
  assert.deepEqual(wait(100),["two"]);
});

test("news that is no longer true is never shown",()=>{
  const {say,wait}=stage();
  let event=true;
  say("event",{still:()=>event}); say("late event",{still:()=>event}); say("after");
  assert.deepEqual(wait(200),["event"]);
  event=false;
  assert.deepEqual(wait(100),["-event","after"]);
});

test("the words of a story are there at once, whatever else is up, and in danger too",()=>{
  const {say,wait}=stage();
  say("rank"); say("tip",{late:true});
  assert.deepEqual(wait(300),["rank"]);
  say("letter",{now:true});
  assert.deepEqual(wait(100),["-rank","letter"]);
  assert.deepEqual(wait(500,true),[]);
  assert.deepEqual(wait(500,true),["-letter","letter read"]);
  say("stone",{now:true});
  assert.deepEqual(wait(1200,true),["stone","-stone","stone read"]);
  // The rest waited.
  assert.deepEqual(wait(1100),["rank","-rank","rank read","tip"]);
});

test("the next thing that somebody reads takes the place of the last, which comes back only to whoever is still there",()=>{
  for (const stays of [true,false]) {
    const {say,wait}=stage();
    let there=true;
    say("first",{now:true,ms:3000,still:()=>there});
    assert.deepEqual(wait(1500),["first"]);
    there=stays;
    say("second",{now:true});
    assert.deepEqual(wait(1000),["-first","second"]);
    assert.deepEqual(wait(100),stays ? ["-second","second read","first"] : ["-second","second read"]);
  }
  // Two at once are about the same thing, and take turns.
  const {say,wait}=stage();
  say("one",{now:true}); say("two",{now:true});
  assert.deepEqual(wait(1200),["one","-one","one read","two"]);
});

test("the end of a story is for whoever is part of it, and for whoever stands near",()=>{
  const at=(scene,where={x:0,z:0})=>you({...where,there:{scenes:[{id:"up",x:0,z:0,mine:false,...scene}]}});
  assert.equal(seesAnEnd(at({ending:true},{x:30,z:0})),true);
  assert.equal(seesAnEnd(at({ending:true},{x:90,z:0})),false);
  assert.equal(seesAnEnd(at({ending:true,mine:true},{x:90,z:0})),true);
  assert.equal(seesAnEnd(at({ending:true,wide:true},{x:90,z:0})),true);
  assert.equal(seesAnEnd(at({mine:true})),false);
  assert.equal(seesAnEnd(you()),false);
});

test("the same news is one card with a number, and what people say is not",()=>{
  const cards=createCards(4,1000);
  for (let i=0;i<5;i++) cards.add("","Picked in time","+4 XP");
  cards.add("say","Ada","Hello!"); cards.add("say","Ben","Hi!"); cards.add("say","Ada","Look out!");
  assert.deepEqual(cards.tick(0,false).map(one=>[one.title,one.many]),[["Ada",1],["Ben",1],["Picked in time",5]]);
  // In danger only the newest word is up. The rest keeps.
  assert.deepEqual(cards.tick(500,true).map(one=>one.title),["Ada"]);
  assert.deepEqual(cards.tick(1000,false).map(one=>one.title),["Ben","Picked in time"]);
  assert.deepEqual(cards.tick(2000,false),[]);
});

test("a find keeps its card, however much else happens at once",()=>{
  const cards=createCards(4,1000), titles=()=>cards.tick(0,false).map(one=>one.title);
  cards.add("rarity-2","Pinch of stardust","No room, so it went home by itself");
  cards.add("note","Looker","It looks.");
  for (const one of ["Great event","Fallen star","Picked in time","Close by"]) cards.add("",one,"+4 XP");
  assert.deepEqual(titles(),["Close by","Picked in time","Fallen star","Pinch of stardust"]);
  for (const one of ["Ada","Ben","Cat"]) cards.add("say",one,"Hello!");
  cards.add("note","Looker","It looks.");
  assert.deepEqual(titles(),["Cat","Ben","Ada","Pinch of stardust"]);
});

test("the end of an event waits for a minute, and what somebody has found for as long as it takes",()=>{
  let clock=0;
  const cards=createCards(4,1000,()=>clock), titles=(none=false)=>cards.tick(clock,none,none).map(one=>one.title);
  const news=()=>{ cards.add("omen","The Ghost Stag","It fades into the trees."); cards.add("place","Discovered the Frost Orchard","+40 XP"); };
  news();
  // Beside a snake, and then a few steps away from it.
  for (clock=0;clock<50000;clock+=1000) assert.deepEqual(titles(true),[]);
  cards.enter("valley");
  assert.deepEqual(titles(),["Discovered the Frost Orchard","The Ghost Stag"]);
  for (let i=0;i<5;i++) { clock+=1000; titles(); }
  // Behind the stove, for ten minutes.
  news();
  for (let i=0;i<600;i++) { clock+=1000; cards.rest(clock); }
  assert.deepEqual(titles(),["Discovered the Frost Orchard"]);
});

test("nothing that somebody has earned is lost because there is so much of it, and none of it unseen",()=>{
  const cards=createCards(4,1000), seen=new Set();
  for (let i=0;i<9;i++) cards.add("place","Place "+i,"");
  for (let now=0;now<=20000;now+=100) {
    const shown=cards.tick(now,false);
    assert.ok(shown.length<=4);
    // A phone has room for two.
    shown.forEach((card,i)=>{ card.unseen=i>1; if (i<2) seen.add(card.title); });
  }
  assert.equal(seen.size,9);
  assert.deepEqual(cards.tick(20100,false),[]);
});

test("a card does not cut off what somebody reads, and nothing begins beside it",()=>{
  const turns=createTurns(), log=[], say=(id,more={})=>({draw() { log.push(id); },erase() { log.push("-"); },ms:1000,...more});
  turns.say(say("one"));
  turns.say(say("two",{soon:true}));
  let now=0;
  for (;now<900;now+=100) turns.tick(now,false);
  for (;now<3000;now+=100) turns.tick(now,false,false,-Infinity,true);
  assert.deepEqual(log,["one","-"]);
  turns.tick(now,false);
  assert.deepEqual(log,["one","-","two"]);
});

test("a note about a creature does not wait until there is another one",()=>{
  const cards=createCards(4,1000);
  cards.add("note","Looker","It looks."); cards.add("","Picked in time","+4 XP"); cards.add("say","Ada","Hello!");
  assert.deepEqual(cards.tick(0,true,true),[]);
  for (let now=1000;now<=9000;now+=1000) assert.deepEqual(cards.tick(now,true,true),[]);
  assert.deepEqual(cards.tick(9100,false).map(one=>one.title),["Ada","Picked in time"]);
});

test("the panel shows eight slots: what is packed, the finds by threes, and room",()=>{
  // The mask, the tanks, and two things more leave four slots for finds.
  assert.deepEqual(slotsOf([0,1,2,3],12),["packed","packed","packed","packed",[0,1,2],[3],[],[]]);
  assert.deepEqual(slotsOf([],24),Array(8).fill([]));
  const ring="Carry it home through the ring";
  assert.equal(packNote(0,12,ring),"No finds yet · Room for 12 · 3 go in a slot");
  assert.equal(packNote(1,12,ring),"1 find · Room for 11 more · 3 go in a slot");
  assert.equal(packNote(12,12,ring),"Pack full · Carry it home through the ring");
  assert.equal(packNote(0,0,ring),"All kit · No room for finds");
});
