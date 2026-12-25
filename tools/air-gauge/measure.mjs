// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Plays the air gauge test by itself, and says what can be measured: how long
// it takes to reach the edges, and how often the mark tells the truth.
import assert from "node:assert/strict";
import {BELLS,TANK,TANKS,TRAILS,WORLD,YEAR,bellFull,blocked,cup,homeward,setOut,step,wayHome} from "./rules.ts";

const DT=.05;
let seed=7;
const random=()=>{ seed=(Math.imul(seed,1103515245)+12345)&0x7fffffff; return seed/0x7fffffff; };
const toward=(from,to)=>{ const d=Math.hypot(to.x-from.x,to.z-from.z) || 1; return {x:(to.x-from.x)/d,z:(to.z-from.z)/d}; };

/** Walk to `goal`, and stop early if `enough` says so. */
function walk(trip,goal,running=false,enough=()=>false) {
  for (let i=0;i<20000 && !trip.over && !enough(trip) && Math.hypot(goal.x-trip.at.x,goal.z-trip.at.z)>.4;i++) step(trip,toward(trip.at,goal),running,DT);
}
/** Walk home as the mark expects. Returns whether they got there. */
function goHome(trip) {
  for (let i=0;i<20000 && !trip.over && wayHome(trip.at)>0;i++) step(trip,toward(trip.at,homeward(trip.at)),false,DT);
  return !trip.over;
}

console.log("Time from the ring, walking on the trail:");
for (const [name,trail] of [["west",TRAILS[0]],["east",TRAILS[1]]]) for (const running of [false,true]) {
  const trip=setOut();
  for (const goal of trail.slice(1)) walk(trip,goal,running);
  console.log(`  ${name} edge${running ? ", running" : ""}: ${Math.round(trip.t)} s, for ${Math.round(trip.used)} of the ${TANK*TANKS} s of air in the free kit`);
}

// From anywhere, with just the air that the mark asks for, walk home.
const TRIES=1000, spare=[];
while (spare.length<TRIES) {
  const at={x:WORLD.west+1+random()*(WORLD.east-WORLD.west-2),z:WORLD.north+1+random()*(WORLD.south-WORLD.north-2)};
  if (blocked(at) || !wayHome(at)) continue;
  const mark=wayHome(at), trip={...setOut(),at,air:mark};
  assert(Number.isFinite(mark),"there is a way home from everywhere");
  let left=mark;
  while (!trip.over && wayHome(trip.at)) {
    left=trip.air;
    step(trip,toward(trip.at,homeward(trip.at)),false,DT);
  }
  spare.push(trip.over ? -1 : left/mark);
}
const short=spare.filter(left=>left<0).length;
spare.sort((a,b)=>a-b);
const percent=at=>(100*spare[Math.floor(at*(TRIES-1))]).toFixed(1)+"%";
console.log(`The mark: ${TRIES-short} of ${TRIES} walkers with exactly that much air got home.`);
console.log(`  Air left at camp, as a share of the mark: ${percent(0)} at the least, ${percent(.5)} in the middle case, ${percent(1)} at the most.`);
assert.equal(short,0,"the mark never lies");

console.log("Explorers who turn back when the bar reaches the mark:");
for (const [name,trail] of [["west",TRAILS[0]],["east",TRAILS[1]]]) {
  const trip=setOut();
  const tight=trip=>wayHome(trip.at)>0 && trip.air-wayHome(trip.at)<2;
  for (const goal of trail.slice(1)) if (!tight(trip)) walk(trip,goal,false,tight);
  const far=trip.furthest, turned=trip.t;
  assert(goHome(trip),"a careful explorer gets home");
  console.log(`  ${name}: turned at ${Math.round(far)} m of 600 after ${Math.round(turned)} s, home after ${Math.round(trip.t)} s`);
}

// Someone who knows the bells: go from one full bell to the next while the
// air allows it, and come home when none is in reach.
const lengths=[];
for (let n=0;n<40;n++) {
  const start=n*YEAR/40, trip=setOut(start);
  trip.bells=trip.bells.map(()=>start-YEAR);
  walk(trip,{x:random()<.5 ? -14 : 14,z:0});
  while (trip.t-start<3600) {
    const full=BELLS.filter((bell,i)=>bellFull(bell,trip.bells[i],trip.t)).map(bell=>({bell,away:Math.hypot(bell.x-trip.at.x,bell.z-trip.at.z)}))
      .filter(({bell,away})=>away/3.4+wayHome(bell)<trip.air-5).sort((a,b)=>a.away-b.away);
    if (!full.length) break;
    walk(trip,full[0].bell,false,trip=>trip.air-wayHome(trip.at)<2);
    if (!cup(trip)) break;
  }
  assert(goHome(trip),"a bell walker gets home");
  lengths.push((trip.t-start)/60);
}
lengths.sort((a,b)=>a-b);
console.log(`Explorers who know the bells: out for ${lengths[0].toFixed(1)} to ${lengths.at(-1).toFixed(1)} minutes, ${lengths[20].toFixed(1)} in the middle case.`);
