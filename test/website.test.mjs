// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { NOT_YET, SHOTS } from "../tools/pictures/shots.mjs";

const at=path=>new URL("../"+path,import.meta.url);
// The last world has no page, and the regular of each world is only met in person.
const worlds=readdirSync(at("server/src/game/worlds"),{withFileTypes:true}).filter(entry=>entry.isDirectory() && entry.name!=="hall").map(entry=>entry.name);
const lives=world=>[...readFileSync(at(`server/src/game/worlds/${world}/pages.rt`),"utf8").matchAll(/Life \{\s*id: "([\w-]+)"/g)].map(([,id])=>id).filter(id=>id!=="regular");

test("every world and everybody on it has a place for the camera",()=>{
  const wanted=worlds.flatMap(world=>[world,...lives(world).map(life=>`${world}-${life}`)]).sort();
  assert.ok(wanted.length>60);
  assert.deepEqual(SHOTS.map(shot=>shot.name).sort(),wanted);
});

test("whoever waits for a better model has no picture",()=>{
  for (const [name,why] of Object.entries(NOT_YET)) {
    assert.ok(SHOTS.some(shot=>shot.name===name) && why,name);
    assert.ok(!existsSync(at(`public/journal/${name}.webp`)) && !existsSync(at(`public/journal/${name}-small.webp`)),name+" has a picture. If it is a good one, take the name off NOT_YET");
  }
});

test("every world has its picture, and the pictures are quick to load",()=>{
  for (const world of worlds) assert.ok(existsSync(at(`public/journal/${world}.webp`)),"no picture of "+world);
  for (const file of readdirSync(at("public/journal"))) {
    assert.ok(SHOTS.some(shot=>file===shot.name+".webp" || file===shot.name+"-small.webp"),"nobody shows "+file);
    assert.ok(statSync(at("public/journal/"+file)).size<(file.includes("-small") ? 100_000 : 330_000),file+" is too heavy");
  }
});
