// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Look at something, and it has a name: so there has to be something. And what
// is called blue is blue. `tools/stage/names.mjs` makes a sheet of all of them,
// with their words, for somebody to read.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { patience, slow } from "../tools/chrome.mjs";
import { facing, hour, kindsAt, wordsOf } from "../tools/stage/names.mjs";
import { openStage } from "../tools/stage/stage.mjs";

const binary=["trail_replay_unproved","trail_replay"].map(name=>fileURLToPath(new URL("../server/bazel-bin/"+name,import.meta.url))).find(existsSync);
const skip=slow || !binary && "the server is not built here";
/** An hour of each world at which most of it is awake, and has its colors. */
const HOURS={vesper:.02,plume:.3,thaw:.8,umbra:.15,hither:.47,yon:.1};
/** What has a name, and is a part of the ground, of the water, or of something larger. */
const PARTS=["arch","garden","hollow","last-bough","lastbranch","ledge","longbranch","pipe","river","river-ice","seats"];
/** Whoever is not to be seen, and that is what is said of them. */
const HIDES=["shadeling","singer"];
const WIDTH=160, HEIGHT=120, FEW=.0006*WIDTH*HEIGHT;

/** The color of a dot, as somebody would say it. Gold in the shade is brown, and counts as gold. */
function colorOf(red,green,blue) {
  const most=Math.max(red,green,blue), span=most-Math.min(red,green,blue);
  if (span<.16*most) return "gray";
  const hue=60*(most===red ? (green-blue)/span+6 : most===green ? (blue-red)/span+2 : (red-green)/span+4)%360;
  return hue<18 || hue>=335 ? "red" : hue<70 ? "gold" : hue<165 ? "green" : hue<255 ? "blue" : "violet";
}

for (const [world,phase] of Object.entries(HOURS)) test(`whatever has a name on ${world} is there to be seen, in the color that it is called`,{skip,timeout:patience(240_000)},async()=>{
  const {stdout}=spawnSync(binary,["worlds"],{input:world,maxBuffer:2**28}), realm=JSON.parse(stdout.toString().split("\n")[0]);
  const stage=await openStage({realm:()=>realm,width:WIDTH,height:HEIGHT}), words=wordsOf(world), wrong=[];
  try {
    await stage.enter(world);
    for (const {kind,some,there} of await kindsAt(stage,world,phase)) {
      if (kind.startsWith("place/")) continue;
      const names=words.get(kind);
      if (!names) { wrong.push(`${kind} has no name`); continue; }
      if (PARTS.includes(kind) || HIDES.includes(kind)) continue;
      let dots=[];
      // From the front, and if something is in the way, from behind, and then another one of its kind.
      for (const [one,yaw] of some.flatMap(one=>[[one,150],[one,330]])) if (dots.length<3*FEW) {
        await stage.run(`stage.draw(${JSON.stringify(world)},${JSON.stringify({...facing(one,yaw),...hour(world,phase),there,fov:50})},2)`);
        const seen=await stage.run(`stage.seen(${JSON.stringify(one)})`);
        if (seen.length>dots.length) dots=seen;
      }
      const many=dots.length/3;
      if (many<FEW) wrong.push(`of ${kind}, ${many} dots are drawn`);
      const colors=new Set(names.flatMap(({name})=>name.toLowerCase().match(/\b(red|gold|green|blue|violet|gray)\b/g) ?? []));
      for (const color of colors) {
        let share=0;
        for (let i=0;i<dots.length;i+=3) if (colorOf(dots[i],dots[i+1],dots[i+2])===color) share+=1/many;
        if (share<.15) wrong.push(`${kind} is called ${color}, and that is ${Math.round(100*share)} of 100 dots`);
      }
    }
    assert.deepEqual(wrong,[]);
    assert.deepEqual(stage.errors,[]);
  } finally { stage.close(); }
});
