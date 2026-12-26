// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { GLOBES, NOT_YET, SHOTS } from "../tools/pictures/shots.mjs";

const at=path=>new URL("../"+path,import.meta.url);
// The last world has no page, and the regular of each world is only met in person.
const worlds=readdirSync(at("server/src/game/worlds"),{withFileTypes:true}).filter(entry=>entry.isDirectory() && entry.name!=="hall").map(entry=>entry.name);
const read=world=>readFileSync(at(`server/src/game/worlds/${world}/pages.rt`),"utf8");
// Whoever has no model at all has no page either. The server's own test keeps that list.
const list=/NOT_THERE_YET: \[&str; \d+\] = \[([^\]]*)\]/.exec(readFileSync(at("server/src/game/book.rt"),"utf8"))[1];
const nobody=new Set([...list.matchAll(/"([\w-]+)\/([\w-]+)"/g)].map(([,world,life])=>`${world}-${life}`));
const lives=world=>[...read(world).matchAll(/Life \{\s*id: "([\w-]+)"/g)].map(([,id])=>id).filter(id=>id!=="regular");

test("every world and everybody on it has a place for the camera",()=>{
  const wanted=worlds.flatMap(world=>[world,...lives(world).map(life=>`${world}-${life}`)]).sort();
  assert.ok(wanted.length>60);
  assert.deepEqual(SHOTS.map(shot=>shot.name).sort(),wanted);
});

test("whoever waits for a better model has no picture, and the model says so",()=>{
  for (const [name,[file,why]] of Object.entries(NOT_YET)) {
    assert.ok(SHOTS.some(shot=>shot.name===name) && why,name);
    const said=readFileSync(at(file),"utf8").split("\n").some(line=>/No picture on the website yet: ([^.]*)\./.exec(line)?.[1].split(", ").includes(name));
    assert.ok(said,`Is there a better model of ${name} in ${file}? Then run node tools/pictures/take.mjs ${name}, look hard at its picture, and take the name off NOT_YET in tools/pictures/shots.mjs. If not, put the line back`);
    // A world has a painting until then.
    if (worlds.includes(name)) continue;
    assert.ok(!existsSync(at(`public/journal/${name}.webp`)) && !existsSync(at(`public/journal/${name}-small.webp`)),name+" has a picture. If it is a good one, take the name off NOT_YET");
  }
});

test("whoever has a page and no picture has a drawing in the journal",()=>{
  for (const world of worlds) for (const [,id,model] of read(world).matchAll(/Life \{\s*id: "([\w-]+)"[^]*?model: "([\w-]+)"/g)) {
    if (id==="regular" || nobody.has(`${world}-${id}`) || existsSync(at(`public/journal/${world}-${id}.webp`))) continue;
    for (const end of ["-3.webp","-3-small.webp"]) assert.ok(existsSync(at(`public/drawings/${world}-${model}${end}`)),`Run node tools/drawings/draw.mjs ${world}-${model}`);
  }
});

test("everybody else with a model has a picture",()=>{
  for (const {name} of SHOTS) {
    if (!(name in NOT_YET) && !nobody.has(name)) assert.ok(existsSync(at(`public/journal/${name}.webp`)),`Run node tools/pictures/take.mjs ${name}, and look hard at its picture. If it is a poor one, say in NOT_YET in tools/pictures/shots.mjs why there is none`);
  }
});

test("every world has its picture, and the pictures are quick to load",()=>{
  for (const world of worlds) assert.ok(existsSync(at(`public/journal/${world}.webp`)),"no picture of "+world);
  // The page says which of them are painted, and which are from the game.
  const painted=/PAINTED: \[&str; \d+\] = \[([^\]]*)\]/.exec(readFileSync(at("server/src/website.rt"),"utf8"))[1];
  const waiting=worlds.filter(world=>world in NOT_YET).sort();
  assert.deepEqual([...painted.matchAll(/"([\w-]+)"/g)].map(([,world])=>world).sort(),waiting);
  assert.deepEqual(GLOBES.map(({world})=>world).sort(),waiting);
  for (const file of readdirSync(at("public/journal"))) {
    assert.ok(SHOTS.some(shot=>file===shot.name+".webp" || file===shot.name+"-small.webp"),"nobody shows "+file);
    assert.ok(statSync(at("public/journal/"+file)).size<(file.includes("-small") ? 100_000 : 330_000),file+" is too heavy");
  }
});
