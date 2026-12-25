// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { along, hourOf, places, ringAt, shaded, wait, warmth, whereIs } from "../src/client/book/sky.ts";
import { landOf } from "../src/client/book/planets.ts";

const read=path=>readFileSync(new URL("../server/src/game/"+path,import.meta.url),"utf8");
const page=world=>read("worlds/"+world+"/pages.rt"), WORLDS=["valley","vesper","plume","thaw","umbra","hither","yon","hall"];
const near=(a,b,by,words)=>assert.ok(Math.abs(a-b)<by,`${words}: ${a}, not ${b}`);
/** How far apart two shares of a turn are. */
const apart=(a,b)=>Math.abs(a-b-Math.round(a-b));

/** The bodies of a system, as its world describes them. */
function system(world) {
  const text=page(world).split("SYSTEM: &[Body] = &[")[1].split("\n];")[0], number=words=>words.split("/").map(Number).reduce((a,b)=>a/b);
  return text.split("Body {").slice(1).map(one=>{
    const [,id,name,shape,around]=one.match(/body\("([\w-]+)", "([^"]+)", Shape::(\w+), "([\w-]*)"\)/);
    const get=key=>{ const found=one.match(new RegExp("\\b"+key+": ([\\d./ ]+)")); return found ? number(found[1]) : 0; };
    const locked=one.match(/Locked\(([\d.]+)\)/), day=one.match(/Day\(([\d.]+), ([\d.]+)\)/);
    return {id,name,shape:shape.toLowerCase(),around:around || null,away:get("away"),size:/size:/.test(one) ? get("size") : 1,turns:get("turns"),starts:get("starts"),
      stretch:get("stretch"),nearest:get("nearest"),locked:locked && Number(locked[1]),day:day && [Number(day[1]),Number(day[2])]};
  });
}

test("the page and the server find every body in the same place",()=>{
  const table=read("book.rt").split("const PLACES")[1].split("];\n")[0];
  const rows=[...table.matchAll(/\(\[([^\]]+)\], ([\d.]+), ([\d.]+)\)/g)];
  assert.equal(rows.length,6);
  for (const [,given,round,out] of rows) {
    const [turns,starts,stretch,nearest,away,clock]=given.split(", ").map(Number), [turn,far]=whereIs({turns,starts,stretch,nearest,away},clock);
    near(turn,Number(round),1e-4,given);
    near(far,Number(out),1e-3,given);
  }
});

test("everybody is on their own path at every hour",()=>{
  for (const world of ["valley","vesper","plume","thaw","umbra","hither"]) for (const body of system(world).filter(body=>body.around)) {
    for (let clock=0;clock<3;clock+=.093) {
      const [round,away]=whereIs(body,clock), {x,z}=along(body,round);
      near(Math.hypot(x,z),away,.01,world+"/"+body.id);
    }
  }
});

test("the ring is in the light when the clock says so",()=>{
  const facing=(world,clock,to)=>{
    const bodies=system(world), at=places(bodies,clock), me=bodies.find(body=>body.id===world), sun=at.get(to), here=at.get(world);
    return apart(ringAt(me,at,clock),Math.atan2(-(sun.z-here.z),sun.x-here.x)/(2*Math.PI));
  };
  // Halfway between sunrise and sunset the sun is overhead, and at both it is a quarter of a turn away.
  near(facing("valley",1.325,"sun"),0,1e-6,"noon at home");
  near(facing("valley",1.95,"sun"),.25,1e-6,"sunrise at home");
  near(facing("valley",1.70,"sun"),.25,1e-6,"sunset at home");
  near(facing("plume",3.25,"goldie"),0,1e-6,"noon on Plume");
  // Vesper's sun sits on the horizon, and only rocks.
  for (let clock=0;clock<1;clock+=.05) near(facing("vesper",clock,"old-red"),.25,1e-6,"Vesper at "+clock);
});

test("a neighbor can hide the sun, and only a close one",()=>{
  const hidden=(world,clock,sun)=>{ const bodies=system(world), at=places(bodies,clock); return shaded(bodies.find(body=>body.id===world),bodies.find(body=>body.id===sun),bodies,at); };
  assert.ok(hidden("hither",.25,"milk"),"Yon stands before the suns at noon");
  assert.ok(!hidden("hither",.05,"milk"));
  // The middle of the dark, by the words on Umbra's own page.
  assert.ok(hidden("umbra",.6,"early") && !hidden("umbra",.1,"early"));
  for (let clock=0;clock<40;clock+=.37) assert.ok(!hidden("valley",clock,"sun") && !hidden("vesper",clock,"old-red"));
});

test("the ice of Thaw goes when the page of Thaw says so",()=>{
  const thaw=system("thaw").find(body=>body.id==="thaw"), minute=name=>Number(read("worlds/thaw.rt").match(new RegExp(`const ${name}: f64 = ([\\d.]+)`))[1])/minute.year;
  minute.year=1;
  minute.year=minute("YEAR");
  assert.equal(warmth(thaw,minute("BREAK")/2),0,"deep winter");
  assert.ok(warmth(thaw,minute("BREAK")-.06)<.35 && warmth(thaw,minute("BREAK")+.09)>.7,"it breaks within a few minutes");
  assert.equal(warmth(thaw,thaw.nearest),1,"high summer");
  assert.ok(warmth(thaw,minute("FREEZE")+.02)<.45,"and freezes again");
});

test("every planet and moon has a look of its own",()=>{
  const seen=new Map();
  for (const world of ["valley","vesper","plume","thaw","umbra","hither"]) for (const body of system(world)) if (body.size && body.shape!=="sun") {
    const land=landOf({...body,light:"plain",dark:"plain"}), look=JSON.stringify(land);
    assert.notEqual(land.low,"plain",body.name+" is only a ball: give it a line in LANDS");
    assert.ok(!seen.has(look),body.name+" looks just like "+seen.get(look));
    seen.set(look,body.name);
  }
  // On this one page it matters a great deal.
  assert.ok(landOf({id:"saturn"}).rings,"everybody can draw it");
});

test("the hour is said, and how long until the next",()=>{
  const world={year:60*60000,hours:[{from:.1,says:"Morning."},{from:.5,says:"Night."}]};
  assert.deepEqual(hourOf(world,7.2),{says:"Morning.",next:{says:"Night.",wait:hourOf(world,7.2).next.wait}});
  near(hourOf(world,7.2).next.wait,18*60000,1,"until night");
  // Before the first of them, it is still the last one.
  assert.equal(hourOf(world,3.05).says,"Night.");
  assert.equal(hourOf({year:1,hours:[]},.5),undefined);
  assert.deepEqual([wait(1000),wait(61000*30),wait(3*3600000),wait(9*86400000)],["1 minute","31 minutes","3 hours","9 days"]);
});
