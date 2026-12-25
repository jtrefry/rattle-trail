// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BEAT, ENCORE, hertz, LAST_NOTE, LONG, MISSING, MOON_BEATS, PIECE, STOPS } from "../src/client/worlds/umbra/score.ts";
import { sample } from "../src/client/worlds/umbra/band.ts";
import { carries, QUIET } from "../src/client/worlds/umbra/waves.ts";
import { WORKED_RATE } from "../src/client/worlds/painter.ts";

const rules=readFileSync(new URL("../server/src/game/worlds/umbra/concert.rt",import.meta.url),"utf8"), world=readFileSync(new URL("../server/src/game/worlds/umbra.rt",import.meta.url),"utf8");
const seconds=name=>Number(rules.match(new RegExp(`const ${name}: f64 = ([\\d.]+)`))[1]);
/** When a step of the ending begins, in seconds. */
const step=name=>{ const encore=world.slice(world.lastIndexOf("Moment {",world.indexOf('moment("encore"')),world.indexOf('moment("encore"')); return Number(encore.match(new RegExp(`"${name}", ([\\d.]+)`))[1]); };

test("the Long Piece stops two notes before its end",()=>{
  const joke=LONG.filter(({part,at})=>part==="sings" && at>=30);
  // Shave and a haircut.
  assert.deepEqual(joke.map(({key})=>key),[77,72,72,74,72]);
  assert.deepEqual(joke.map(({at})=>at),[30,31,31.5,32,33]);
  // Two bits. Nobody plays there.
  assert.equal(LONG.filter(({at,long})=>at>=STOPS && at<=MISSING[1]+1 || at<STOPS && at+long>STOPS).length,0);
});

test("in the encore both are played, and the last one is the pupil's",()=>{
  const from=LAST_NOTE-12, tune=ENCORE.filter(({part,at})=>(part==="sings" || part==="pupil") && at>=from && at<=LAST_NOTE);
  assert.deepEqual(tune.map(({key})=>key),[77,72,72,74,72,76,77]);
  assert.deepEqual(ENCORE.filter(({part})=>part==="pupil").map(({at,key})=>[at,key]),[[LAST_NOTE,77]]);
});

test("the page and the server agree on when",()=>{
  assert.equal(PIECE*BEAT,seconds("PIECE"));
  assert.equal(STOPS*BEAT,seconds("STOPS"));
  assert.equal(MOON_BEATS[0]*BEAT,step("moons"));
  assert.equal(LAST_NOTE*BEAT,step("whole"));
});

test("everything they play belongs to one scale",()=>{
  for (const {key} of [...LONG,...ENCORE]) assert.ok([5,7,9,10,0,2,4].includes(key%12),"key "+key);
});

/** How much of one pitch there is in a sound. */
function strength(wave,hz) {
  let a=0, b=0;
  for (let i=0;i<wave.length;i++) { const turn=2*Math.PI*hz*i/WORKED_RATE; a+=wave[i]*Math.cos(turn); b+=wave[i]*Math.sin(turn); }
  return Math.hypot(a,b);
}
test("every instrument is in tune, begins and ends in silence, and is never too loud",()=>{
  for (const [kind,key] of [["rattle",65],["glass",74],["cup",84],["pipe",60],["hum",45],["young",77],["voice",60],["voice",70]]) {
    const wave=sample(kind,key,1.5), hz=hertz(key);
    for (const off of [-2,-1,1,2]) assert.ok(strength(wave,hz)>1.2*strength(wave,hertz(key+off)),`${kind} is nearer to ${key+off} than to ${key}`);
    assert.ok(Math.abs(wave[0])<.08 && Math.abs(wave.at(-1))<.01,kind+" clicks");
    assert.ok(wave.every(one=>Math.abs(one)<=1),kind+" is too loud");
  }
  // The pupil gets it wrong, and that can be heard.
  const wrong=sample("young",77,.8,-.9);
  assert.ok(strength(wrong,hertz(76.1))>1.6*strength(wrong,hertz(77)));
});

test("the Organ's moons stand where the server feels for boots, in the same order, with the notes that the moons hum",()=>{
  const feels=readFileSync(new URL("../server/src/game/worlds/umbra/organ.rt",import.meta.url),"utf8"), shows=readFileSync(new URL("../src/client/worlds/umbra/organ.ts",import.meta.url),"utf8"), sky=readFileSync(new URL("../src/client/worlds/umbra/sky.ts",import.meta.url),"utf8");
  const vents=["SMALL","MIDDLE","GREAT"].map(name=>feels.match(new RegExp(`const ${name}: Pt = at\\((-?[\\d.]+), (-?[\\d.]+)\\)`)).slice(1).map(Number));
  const moons=[...shows.matchAll(/\{wide:([\d.]+),color:\w+,key:(\d+),x:X(-?[\d.]+),z:(-?[\d.]+)\}/g)].map(one=>one.slice(1).map(Number));
  assert.deepEqual(moons.map(([,,x,z])=>[x,z]),vents);
  // Small, middle, great: as in the sky, where the one that goes round most often is the smallest.
  assert.deepEqual(moons.map(([wide])=>wide),moons.map(([wide])=>wide).sort((a,b)=>a-b));
  const halves=[...sky.matchAll(/times:(\d),half:([\d.]+)/g)].map(one=>one.slice(1).map(Number)).sort((a,b)=>b[0]-a[0]);
  assert.deepEqual(halves.map(([,half])=>half),halves.map(([,half])=>half).sort((a,b)=>a-b));
  assert.deepEqual(moons.map(([,key])=>key%12),[0,9,5]);
});

test("in the Quiet no ring leaves anybody's feet, and a rattle shows as far as anywhere",()=>{
  const from=(away,voice,reach)=>carries({x:QUIET.x+away,z:QUIET.z,reach,loud:1,voice});
  for (const away of [0,20,QUIET.wide-.1]) {
    assert.equal(from(away,"step",8),0);
    for (const voice of ["clap","word","tap"]) assert.ok(from(away,voice,27)>0 && from(away,voice,27)<9,voice);
    assert.equal(from(away,"none",13),13);
  }
  for (const voice of ["step","word","clap","none"]) assert.equal(from(QUIET.wide+.1,voice,8),8);
});
