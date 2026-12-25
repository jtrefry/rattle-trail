// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TROUBLES, ailsOf, treatments } from "../src/client/care.ts";
import { ownTime } from "../src/client/sips.ts";

const ail=kind=>({kind,left:.5});
const player=(pack,ails=[],bites=0)=>({id:"me",bites,legend:{pack},health:{ails:ails.map(ail),worn:[]}});
const friend=(ails=[],bites=0)=>({id:"them",name:"Ada",bites,health:ails.length ? {ails:ails.map(ail),worn:[]} : null});
const offered=(you,near)=>treatments(you,near).map(({what,whom})=>what+(whom && " for "+whom));

test("every trouble offers its own medicine, and only from the pack",()=>{
  const all=["antivenom","salve","wrap","breath"], ails=["burn","chill","cough"];
  assert.deepEqual(Object.values(TROUBLES).map(one=>one.medicine),all);
  assert.deepEqual(offered(player(all,ails,1)),all);
  assert.deepEqual(offered(player(["wrap"],ails,2)),["wrap"]);
  assert.deepEqual(offered(player(all)),[]);
});

test("a friend is helped after the player, with the same medicine",()=>{
  assert.deepEqual(offered(player(["wrap"],["chill"]),friend(["chill"])),["wrap","wrap for them"]);
  assert.deepEqual(offered(player(["antivenom","case"]),friend([],2)),["antivenom for them"]);
  // The third bite ends the walk, and no bandage changes that.
  assert.deepEqual(offered(player(["antivenom"]),friend([],3)),[]);
});

test("nobody is offered a second thing while their hands are busy",()=>{
  const busy=player(["wrap"],["chill"]);
  busy.health.care={what:"wrap",whom:"me",since:0,until:1};
  assert.deepEqual(offered(busy,friend(["chill"])),[]);
});

test("a bite counts as one of the troubles, but not twice",()=>{
  assert.deepEqual(ailsOf(player([],[],1)).map(one=>one.kind),["bite"]);
  assert.deepEqual(ailsOf(player([],["bite","burn"],1)).map(one=>one.kind),["bite","burn"]);
  assert.deepEqual(ailsOf(player([],[],0)),[]);
});

test("each tonic does what the page of its world says",()=>{
  const at=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8"), told=at("server/src/game/pack.rt");
  for (const world of ["vesper","plume","thaw","umbra","twins"]) {
    const effect=/\*\*Side effect:\*\* for ten seconds,? ([^\n]+)/.exec(at("docs/plans/"+world+".md"))?.[1];
    assert.ok(effect,"the page of "+world+" says what its tonic does");
    assert.ok(told.includes(`effect: "For ten seconds, ${effect}"`),"the tonic of "+world+" says so too: "+effect);
  }
});

test("whoever drank has their ten seconds once they can see the world",()=>{
  const own=ownTime(), told={ails:[],worn:[],sip:{id:"feather",at:1000}}, there={id:"plume"};
  const at=(now,health=told,where=there)=>own({id:"me",health,there:where},now,now).health?.sip ?? null;
  // The first picture takes nineteen seconds, and the next ones are quick.
  assert.equal(at(1000),null);
  assert.equal(at(20000),null);
  for (let now=20016;now<20060;now+=16) assert.equal(at(now),null);
  assert.deepEqual(at(20064),{id:"feather",at:20064});
  // The server has long stopped talking about it.
  assert.deepEqual(at(29000,null),{id:"feather",at:20064});
  assert.equal(at(30100,null),null);
  assert.equal(at(30200,null),null);
});

test("a tonic is over when its world is left, and a slow machine has it too",()=>{
  const own=ownTime(6000), sip={id:"dusk",at:0}, there={id:"vesper"};
  const at=(now,health,where=there)=>own({id:"me",health,there:where},now,now).health?.sip ?? null;
  for (let now=0;now<=6000;now+=1000) assert.equal(at(now,{ails:[],worn:[],sip}),null);
  assert.deepEqual(at(7000,{ails:[],worn:[],sip}),{id:"dusk",at:7000});
  assert.equal(at(8000,null,null),null);
  assert.equal(at(8100,null),null);
});
