// SPDX-License-Identifier: MIT

// The great events of the far worlds: each is drawn, and the line at the top
// of the screen says everything that somebody has to know.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { omenLine } from "../src/client/omens.ts";
import { FAR_COMPANIONS } from "../src/client/worlds/index.ts";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const rules=read("server/src/game/wonders.rt");
const kinds=[...rules.matchAll(/^ +id: "(\w+)",\n +world: "\w+",/gm)].map(match=>match[1]);

test("every far event is drawn",()=>{
  assert.equal(kinds.length,7);
  const drawn=read("src/client/events/index.ts").match(/SHOWS[^{]*\{([^}]*)\}/)[1].split(",");
  assert.deepEqual(drawn.toSorted(),kinds.toSorted());
});

test("the front row is there to clap",()=>{
  const pet=rules.match(/pet: "(\w+)"/)[1];
  assert.ok(FAR_COMPANIONS[pet]);
});

const you={x:0,z:0};
const event=more=>({kind:"sails",name:"Loose Sails",left:65000,x:0,z:0,got:1,need:5,held:0,motes:[[1,0,-20,0,0],[2,0,8,0,0]],tells:[],...more});
const note=(more,yaw=0)=>{ const line=omenLine(event(more),you,yaw); return line.way+line.note; };

test("the line at the top says which way, what to do, and how much is done",()=>{
  assert.equal(omenLine(event(),you,0).title,"Loose Sails · 1:05");
  assert.equal(note(),"↓ 8 m · Get in front of it · Caught 1/5");
  // Nothing is caught from the back of a creature.
  assert.equal(omenLine(event(),{...you,along:{ride:0,place:0,nearer:false}},0).note," · Get down first, and in front of it · Caught 1/5");
  assert.match(note({kind:"seeds",motes:[]}),/^Wait for one to let go/);
  assert.match(note({kind:"spring",x:0,z:-30}),/^↑ 30 m · Catch up with it/);
  assert.match(note({kind:"spring",x:0,z:-3}),/^Keep up with it/);
  assert.equal(note({got:5}),"You did it · Stay and watch, if you like");
  // The way is by itself, because it stays on a phone when the rest goes.
  assert.equal(omenLine(event(),you,0).way,"↓ 8 m");
});

test("a hum has no arrow, only how close it is",()=>{
  for (const [z,word] of [[-30,"Faint"],[-12,"Nearer"],[-6,"Close"],[-2,"Very close"]])
    assert.equal(note({kind:"hum",motes:[[1,0,z,900,0]]}).split(" · ")[0],word);
});

test("letters are carried to the box",()=>{
  assert.match(note({kind:"letters",held:1}),/^↓ 8 m to a letter · Carrying 1/);
  assert.match(note({kind:"letters",held:3,x:0,z:-10}),/^↑ 10 m to the box · Carrying 3/);
});

test("the stone that is lit is named",()=>{
  const motes=[[1,0,-4.4,0,0],[2,4.4,0,0,0],[3,0,4.4,0,0],[4,-4.4,0,0,0]], lamps={kind:"lamps",motes,need:3};
  assert.match(note({...lamps,tells:[[4.4,0,-100],[0,4.4,750]]}),/^Watch: triangle/);
  assert.match(note({...lamps,tells:[[4.4,0,500]]}),/^Watch · /);
  assert.match(note({...lamps,held:2}),/^Your turn: 2 of 4/);
});

test("a server that is coming back is counted down",()=>{
  assert.match(note({kind:"restart",motes:[[1,1,0,1800,0]]}),/^Hold still: 2/);
  assert.match(note({kind:"restart",motes:[[1,0,-6,3000,0]]}),/^↑ 6 m to a dark one/);
});
