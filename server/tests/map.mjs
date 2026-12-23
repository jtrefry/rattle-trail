// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Compares the browser's map with the server's at a grid of points.
//   node tests/map.mjs bazel-bin/trail_replay [part] [parts]
import {spawnSync} from "node:child_process";
import {blocked,onTrail,nearClimb,cabinZone,logMouth,waterMode,resolveMove} from "../../src/layout.ts";
import {mineAt,entranceAt,veinAt,MINES} from "../../src/mines.ts";

const [binary,part="0",parts="1"]=process.argv.slice(2);
const all=[];
// Steps of every length and heading, the same ones each time.
let mix=1;
const roll=()=>(mix=Math.imul(mix,48271)+11>>>0)/2**32;
const step=()=>{ const a=roll()*2*Math.PI,r=.05+roll()*2; return [r*Math.cos(a),r*Math.sin(a)]; };
for (let x=-121;x<=201;x+=.71) for (let z=-1;z<=81;z+=.67) all.push([x,z,...step()]);
for (const m of MINES) for (let x=m.origin-4;x<m.origin+150;x+=.61) for (let z=-86;z<=122;z+=.59) all.push([x,z,...step()]);
const points=all.filter((_,i)=>i%Number(parts)===Number(part));
const run=spawnSync(binary,["map"],{input:points.map(p=>p.join(" ")).join("\n"),maxBuffer:2**30});
const lines=run.stdout.toString().trim().split("\n");
let wrong=0;
for (const [i,[x,z,dx,dz]] of points.entries()) {
  const at={x,z};
  const flags=[];
  for (const role of ["hiker","snake"]) for (const options of [{},{jump:true},{climb:true}]) flags.push(blocked(x,z,role,options));
  flags.push(onTrail(x,z),nearClimb(x,z),cabinZone(at),logMouth(at),mineAt(x),entranceAt(x,z),veinAt(x,z));
  const ends=["hiker","snake"].map(role=>resolveMove(x,z,x+dx,z+dz,role,{}));
  const want=flags.map(f=>f ? 1 : 0).join("")+" "+(waterMode(x,z) || "-");
  const [got,water,...moved]=(lines[i] || "").split(" ");
  if (want!==got+" "+water || moved.length!==4 ||
      ends.some((end,n)=>Math.hypot(moved[2*n]-end.x,moved[2*n+1]-end.z)>1e-9)) {
    if (wrong++<5) console.error(x,z,"wanted",want,ends,"got",lines[i]);
  }
}
console.log(`${points.length} points compared, ${wrong} differ`);
process.exit(wrong ? 1 : 0);
