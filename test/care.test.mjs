// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { TROUBLES, ailsOf, treatments } from "../src/client/care.ts";
import { learn, relax, whereIs } from "../src/client/limbs.ts";
import { createTroubles } from "../src/client/troubles.ts";
import { awaking, createSips } from "../src/client/sips.ts";
import { trailTime } from "../src/client/clock.ts";
import { stoveNote } from "../src/client/stove.ts";
import { chosen } from "../src/client/tags.ts";
import { withAfar } from "../src/client/afar.ts";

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

test("a page says once that its world can be seen",()=>{
  const seen=awaking(), at=(now,where="plume")=>seen(where,now);
  // The first picture takes nineteen seconds, and the next ones are quick.
  assert.equal(at(1000),false);
  assert.equal(at(20000),false);
  for (let now=20016;now<20060;now+=16) assert.equal(at(now),false);
  assert.equal(at(20064),true);
  for (let now=20080;now<30000;now+=16) assert.equal(at(now),false,"once is enough");
  // Then they come home.
  for (let now=30000;now<30060;now+=16) assert.equal(at(now,"valley"),false);
  assert.equal(at(30064,"valley"),true);
});

test("a slow machine says so too",()=>{
  const seen=awaking(6000);
  for (let now=0;now<=6000;now+=1000) assert.equal(seen("vesper",now),false);
  assert.equal(seen("vesper",7000),true);
  assert.equal(seen("vesper",8000),false);
});

test("whoever drank the Frost Tonic sees everybody slow down, and then catch up at a walk",()=>{
  const nothing=()=>{}, sips=createSips({scene:new THREE.Scene(),puffs:{emit:nothing,ripple:nothing},still:false,noise:nothing,ground:()=>0});
  const PACE=3.5, dt=1/60, real=Date.now;
  let clock=real(), x=0, before=null, slowest=Infinity, fastest=0, over=null;
  Date.now=()=>clock;
  const me={id:"me",x:0,z:0,health:{ails:[],worn:[],sip:{id:"frost",at:trailTime()}}};
  try {
    for (let i=0;i<60*40;i++) {
      clock+=1000*dt;
      x+=PACE*dt;
      const you=i*dt<10 ? me : {...me,health:undefined}, [,friend]=sips.follow([you,{id:"friend",x,z:0}],you,dt);
      if (before!==null) {
        const speed=(friend.x-before)/dt/PACE;
        slowest=Math.min(slowest,speed); fastest=Math.max(fastest,speed);
        assert.ok(speed>-1e-6,"nobody walks backward");
      }
      before=friend.x;
      if (over===null && i>600 && friend.x===x) over=i*dt;
    }
  } finally { Date.now=real; }
  assert.ok(slowest<.32,`they were slow: ${slowest}`);
  assert.ok(fastest<1.65,`they rushed at ${fastest} times their pace`);
  assert.ok(over!==null && over<25,`they were where they are after ${over} seconds`);
  assert.equal(before,x);
  // Somebody who goes through a ring is not seen on the way.
  const [,gone]=sips.follow([me,{id:"friend",x:900,z:0}],me,dt);
  assert.equal(gone.x,900);
});

/** A body with only the bones that a pose needs, standing straight. */
function body() {
  const model=new THREE.Group(), group=new THREE.Group(), marks={bitten:{value:new THREE.Vector2()}};
  for (const name of ["frost","burn","salve"]) marks[name]={value:0};
  const bone=(name,on,x,y,z=0)=>{ const one=new THREE.Bone(); one.name="Bip01_"+name; one.position.set(x,y,z); on.add(one); return one; };
  const pelvis=bone("Pelvis",model,0,1), spine=bone("Spine2",bone("Spine1",bone("Spine",pelvis,0,.1),0,.12),0,.12), neck=bone("Neck",spine,0,.15), head=bone("Head",neck,0,.1);
  for (const [side,out] of [["L",1],["R",-1]]) {
    bone(side+"Eye",head,.03*out,.08,.09);
    bone(side+"_Foot",bone(side+"_Calf",bone(side+"_Thigh",pelvis,.1*out,0),0,-.45),0,-.45);
    bone(side+"_Hand",bone(side+"_Forearm",bone(side+"_UpperArm",bone(side+"_Clavicle",spine,.05*out,.1),.12*out,0),.27*out,0),.25*out,0);
  }
  group.add(model);
  const actor={group,marks,stride:0};
  learn(actor,model);
  return actor;
}

test("each trouble shows on the body, also when it is the only thing wrong",()=>{
  const quiet={emit(){},ripple(){}}, camera=new THREE.PerspectiveCamera();
  /** Where the hands and the head end up, and what is on the skin. */
  const after=(health,bites,still,gear=[])=>{
    const actor=body(), troubles=createTroubles(quiet,still,()=>{}), person={id:"them",x:0,z:0,bites,health,gear};
    for (let i=0;i<40;i++) { relax(actor); troubles.pose(actor,person,null,false,.05,i*.05,camera); }
    actor.group.updateMatrixWorld(true);
    const {frost,burn,bitten}=actor.marks;
    return {at:["L_Hand","R_Hand","Head"].flatMap(name=>whereIs(actor,name).toArray()),skin:[frost.value,burn.value,bitten.value.x,bitten.value.y]};
  };
  const well={ails:[],worn:[]}, sick=kind=>({ails:[ail(kind)],worn:[]});
  for (const still of [false,true]) {
    const poses=[after(well,0,still),after(null,1,still),after(sick("chill"),0,still),after(sick("burn"),0,still),after(sick("cough"),0,still)];
    assert.ok(poses[1].skin[2]>.9,"a bite has its mark");
    assert.ok(after(null,2,still).skin[3]>.9,"and so has the second one");
    assert.ok(poses[2].skin[0]>.5 && poses[3].skin[1]>.5);
    // Whoever has a lamp in the left hand holds their chest with the right.
    const across=(pose,hand)=>pose.at[hand==="L" ? 0 : 3], lamp=after(sick("cough"),0,still,[{id:"lamp",on:true}]);
    assert.ok(Math.abs(across(poses[4],"L"))<.2 && across(poses[4],"R")<-.4);
    assert.ok(Math.abs(across(lamp,"R"))<.2 && across(lamp,"L")>.4);
    // Nobody needs the colors: no two of them stand alike.
    poses.forEach((one,i)=>poses.slice(0,i).forEach((other,j)=>assert.ok(Math.hypot(...one.at.map((at,k)=>at-other.at[k]))>.1,`${i} looks like ${j}`)));
  }
});

test("whoever is helped puts their staff away, and somebody who limps leans on it",()=>{
  const {emptied}=createTroubles({emit(){},ripple(){}},false,()=>{}), kit={hand:"staff"}, person={id:"them",x:0,z:0,bites:1,health:null,kit};
  assert.equal(emptied(person,false).kit.hand,"staff");
  assert.equal(emptied(person,true).kit.hand,"empty");
  assert.equal(emptied({...person,bites:0,health:{ails:[ail("burn")],worn:[]}},false).kit.hand,"empty");
});

test("the stove says which finds go in, or what is missing",()=>{
  const aster={id:"aster",name:"Purple aster"}, puffball={id:"puffball",name:"Giant puffball"};
  assert.match(stoveNote([aster,puffball]),/Next in: Purple aster and giant puffball\.$/);
  assert.match(stoveNote([aster,aster]),/Next in: Purple aster, twice\.$/);
  assert.match(stoveNote([aster]),/you have one: purple aster\. One more will do\.$/);
  assert.match(stoveNote([]),/you have none now\. They lie along every trail/);
});

test("a name stands over whoever needs help first, then over a friend, and then over whom you look at",()=>{
  const you={role:"hiker",id:"me",x:0,z:0,company:{id:"friend"}}, one=(id,x,more={})=>({id,name:id,x,z:0,bites:0,...more});
  const spots={ill:{x:10,y:10},friend:{x:700,y:20},ahead:{x:410,y:300},aside:{x:20,y:300}}, middle={x:400,y:300}, hidden=[];
  const names=(hikers,now=1e6)=>chosen(you,hikers,now,{above:id=>spots[id] ?? null,clear:id=>!hidden.includes(id)},middle);
  const all=[one("ahead",9),one("aside",10),one("friend",30),one("ill",38,{bites:2,health:{ails:[{kind:"chill",left:1}],worn:[]}})];
  assert.deepEqual(names(all).map(tag=>tag.words),["ill · bitten twice and cold · 38 m","friend · 30 m","ahead · 9 m"]);
  // Near by, the body itself says it all, and nobody has a name through what they say.
  assert.deepEqual(names([one("ahead",3)]),[]);
  assert.deepEqual(names([one("ahead",9,{says:{at:1e6-1000,text:"Hello"}})]),[]);
  assert.equal(names([one("ahead",9,{bites:3})])[0].words,"ahead · down · 9 m");
  assert.deepEqual(names([one("nowhere",9,{bites:1})]),[]);
  // A tree hides a stranger, and nobody who needs help.
  hidden.push("ahead","ill");
  assert.deepEqual(names(all).map(tag=>tag.id),["ill","friend"]);
});

test("somebody far away stays there while the server only tells of those who are near",()=>{
  const view=(hikers,more={})=>({you:{id:"me"},hikers:hikers.map(id=>({id})),...more}), ids=one=>one.hikers.map(({id})=>id);
  const before=view(["near","far"]);
  assert.deepEqual(ids(withAfar(view(["near"],{nearOnly:true}),before)),["near","far"]);
  // Otherwise whoever is not named has gone.
  assert.deepEqual(ids(withAfar(view(["near"]),before)),["near"]);
  assert.deepEqual(ids(withAfar(view([],{nearOnly:true,you:{id:"me",there:{id:"vesper"}}}),before)),[]);
  assert.deepEqual(ids(withAfar(view(["near"],{nearOnly:true}),null)),["near"]);
});
