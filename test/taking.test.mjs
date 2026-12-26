// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { onTheWay, taking } from "../src/client/worlds/taking.ts";

const REST=new THREE.Vector3(10,.2,0);
/** A page on which one hiker takes something, a frame of a twentieth of a second at a time. */
function page(you,hikers=[]) {
  const asked={cast:[],strolls:0,glances:0}, thing=new THREE.Group();
  const take=taking({cast:asked.cast,stroll:()=>{ asked.strolls++; },glance:()=>{ asked.glances++; },sound:{rustle() {}},height:()=>0},thing,REST);
  const frame=(play,begins)=>{ asked.cast.length=0; return take({you,view:{hikers},dt:.05},play && {age:play.age,mine:play.mine},begins); };
  return {asked,thing,frame};
}
const me={id:"me",x:10,z:-.6};

test("a thing goes from the ground to the hand, before the eyes, past the shoulder, and into the pack",()=>{
  let last=onTheWay(0,[0,.2,.6]), beside=0;
  assert.deepEqual(last,[0,.2,.6]);
  for (let t=0;t<=2.95;t+=1/60) {
    const now=onTheWay(t,[0,.2,.6]);
    assert.ok(Math.hypot(...now.map((n,i)=>n-last[i]))<.1,"in one leap at "+t.toFixed(2));
    // From the hips up it never goes through the middle of a body.
    if (now[1]>.8 && Math.abs(now[2])<.15) assert.ok(now[0]>.25,"through somebody at "+t.toFixed(2));
    if (now[0]>.35 && now[1]>1.3) beside+=1/60;
    last=now;
  }
  assert.ok(beside>.3,"nobody behind them sees what it is");
  assert.ok(last[2]<-.2,"not in the pack");
});

test("whoever takes something kneels, and has a hand on it until it is in the pack",()=>{
  const {asked,thing,frame}=page(me);
  let kneels=0, seen=0;
  for (let age=0;age<5;age+=.05) {
    const shown=frame({age,mine:true});
    if (!shown) continue;
    seen+=.05;
    const [cue]=asked.cast;
    assert.equal(cue.id,"me");
    if (cue.low) kneels+=.05;
    if (age>.7 && age<1.9) assert.ok(cue.steady===1 && Math.hypot(cue.hand.x-(thing.position.x-me.x),cue.hand.y-.03-thing.position.y)<.02,"the hand is not on it");
  }
  assert.ok(kneels>.5 && kneels<1.2 && seen>2.6 && seen<3.1,`${kneels} on their knees, ${seen} in the hand`);
  assert.equal(asked.strolls,0);
});

test("whoever is too far away goes up to it first, and a friend sees the hand of whoever takes theirs",()=>{
  const far={id:"me",x:10,z:-2.4}, {asked,thing,frame}=page(far);
  for (let i=0;i<10;i++) assert.ok(frame({age:i*.05,mine:true}));
  assert.equal(asked.strolls,1);
  assert.ok(thing.position.distanceTo(REST)<1e-6,"it came to them");
  const friend=page({id:"me",x:14,z:0},[{id:"friend",x:10.4,z:-.5}]);
  assert.ok(friend.frame({age:.3,mine:false}));
  assert.equal(friend.asked.cast[0].id,"friend");
  assert.equal(friend.asked.strolls+friend.asked.glances,0);
});

test("a hand waits on what takes a while, lets go of it if they give up, and takes nothing for whoever comes late",()=>{
  const slow=page(me);
  for (let i=0;i<40;i++) assert.equal(slow.frame(null,true),false,"theirs already");
  assert.ok(slow.asked.cast[0].low && slow.asked.cast[0].steady===1);
  slow.frame(null,false);
  assert.equal(slow.asked.cast.length,0);
  assert.equal(page(me).frame({age:200,mine:true}),false);
});
