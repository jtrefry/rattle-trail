// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import test from "node:test";
import * as THREE from "three";
import {sightAhead,sightAt} from "../src/client/sights.ts";
import {called} from "../src/client/worlds/thaw/called.ts";
import {early, follow, X} from "../src/client/worlds/thaw/seasons.ts";
import {valleySights} from "../src/client/worlds/valley/sights.ts";
import {MINES} from "../src/mines.ts";

const chamber=name=>name.toLowerCase().replaceAll(" ","-");

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const tree={what:"pine",x:0,y:0,z:-10,tall:9,wide:2.6,rank:0}, fern={what:"fern",x:.4,y:0,z:-5,tall:.8,wide:1,rank:1};
const place={what:"place/three-forks",x:0,y:0,z:-6,tall:6,wide:10,rank:2};

/** Somebody at the middle of everything, looking north. */
function eyes() {
  const camera=new THREE.PerspectiveCamera(60,2,.1,200);
  camera.position.set(0,1.6,0);
  camera.updateMatrixWorld();
  return camera;
}

test("what the pointer is on is what gets a name",()=>{
  const at=(x,y,all)=>sightAt([x,y],all,eyes(),800,400,5)?.what;
  // High up in the picture there is only the tree.
  assert.equal(at(400,80,[tree,fern,place]),"pine");
  assert.equal(at(425,315,[fern,place]),"fern");
  assert.equal(at(425,315,[place]),"place/three-forks");
  assert.equal(at(20,80,[tree,fern]),undefined);
  // There is only sky over a lake.
  const lake={what:"lake",x:0,y:0,z:-20,tall:.2,wide:30,rank:1};
  assert.equal(at(400,250,[lake]),"lake");
  assert.equal(at(400,120,[lake]),undefined);
  // Nothing behind the camera can be pointed at.
  assert.equal(at(400,80,[{...tree,z:10}]),undefined);
});

test("down in a mine the walls are rock, the way out is daylight, and the rest is the room",()=>{
  const mine=MINES[1], {x,z}=mine.exit, camera=new THREE.PerspectiveCamera(60,1.6,.1,200);
  const sights=valleySights(()=>0,{frogs:[],flowers:[],birds:[]},[])({x,z:z-1},{},[]);
  const at=(px,py,turn)=>{
    camera.position.set(x,2.4,z-1+(turn ? -3.4 : 3.4));
    camera.rotation.y=turn;
    camera.updateMatrixWorld();
    return sightAt([px,py],sights,camera,1440,900,9)?.what;
  };
  assert.equal(at(1200,320,0),"rock-wall");
  assert.equal(at(240,320,0),"rock-wall");
  assert.equal(at(720,700,0),"rails");
  assert.equal(at(720,420,Math.PI),"daylight");
  assert.ok(sights.some(one=>one.what==="shaft-entrance"));
});

test("facing something is enough, if it is close",()=>{
  const from={x:0,z:0};
  assert.equal(sightAhead(from,0,[{...tree,z:-6},fern])?.what,"pine");
  assert.equal(sightAhead(from,0,[{...tree,z:-30}]),null);
  assert.equal(sightAhead(from,Math.PI,[{...tree,z:-6}]),null);
  assert.equal(sightAhead(from,0,[{...fern,z:-2}])?.what,"fern");
  // Nobody faces a place. They walk into it.
  assert.equal(sightAhead(from,0,[place]),null);
});

test("everything that the page grows or sets out by itself has a name",()=>{
  const looks=read("server/src/game/looks.rt");
  const words=world=>looks.slice(looks.indexOf("static "+world.toUpperCase()+":"),looks.indexOf("];",looks.indexOf("static "+world.toUpperCase()+":")));
  const anywhere=words("anywhere");
  for (const world of ["vesper","plume","thaw","umbra","hither","yon"]) {
    const folder="src/client/worlds/"+world+"/";
    const kinds=readdirSync(new URL("../"+folder,import.meta.url)).filter(file=>file.endsWith(".ts")).flatMap(file=>{
      const code=read(folder+file), set=/^  sights:\[(.*)\],$/m.exec(code)?.[1] ?? "";
      return [...code.matchAll(/\{is:"([\w-]+)"/g),...set.matchAll(/\["([\w-]+)"/g)].map(match=>match[1]);
    });
    assert.ok(kinds.length>5,world);
    for (const kind of kinds) assert.ok((words(world)+anywhere).includes('("'+kind+'",'),world+": "+kind);
  }
  assert.ok(words("hall").includes('("racks",') && read("src/client/worlds/hall/index.ts").includes('"racks"'));
  const pages=read("server/src/game/worlds/valley/pages.rt")+read("server/src/game/worlds/valley.rt");
  for (const [,kind] of read("src/client/worlds/valley/sights.ts").matchAll(/at\("([\w-]+)"/g))
    assert.ok((words("valley")+words("mines")+anywhere).includes('("'+kind+'",') || pages.includes('model: "'+kind+'"'),"valley: "+kind);
  for (const [,kind] of read("src/client/worlds/valley/sights.ts").matchAll(/ add\("([\w-]+)"/g)) assert.ok(words("mines").includes('("'+kind+'",'),"mines: "+kind);
  const chambers=MINES.flatMap(mine=>mine.cells.map(cell=>cell.name).filter(name=>name && !mine.veins.some(vein=>vein.name===name)));
  assert.ok(chambers.length>15);
  for (const name of chambers) assert.ok(words("mines").includes('("'+chamber(name)+'",'),"mines: "+name);
});

test("nothing on Thaw is called what it was in another season",()=>{
  const there={phase:0,dials:[1,0,.4],scenes:[]};
  /** What each of these is called at a time of the year, or nothing if there is nothing to see. */
  const names=(phase,snow,bloom,...kinds)=>{
    Object.assign(there,{phase,dials:[snow,bloom,1]});
    follow({there,time:0});
    return kinds.map(kind=>called(kind,X+40,0,there)?.[0] ?? null);
  };
  const plants=["flowers","giant-flower","grass","daisies","pinks","bells","lichen"], cold=["drift","hoar","hummock","snow-house"], none=all=>all.map(()=>null);
  const changes=["sleeper","source","empty-source"];
  // Deep winter, twice.
  for (const phase of [0,.25]) {
    assert.deepEqual(names(phase,1,0,...plants),none(plants));
    assert.deepEqual(names(phase,1,0,...cold),cold);
    assert.deepEqual(names(phase,1,0,...changes),["sleeper","source","spent-ice"]);
  }
  // The ice has just gone. The snow is still there, and everybody is getting up.
  assert.deepEqual(names(.505,.9,0,...plants),none(plants));
  assert.deepEqual(names(.505,.9,0,...cold),cold);
  assert.deepEqual(names(.505,.9,0,...changes),["morning-bed","puddle","puddle"]);
  // High summer.
  assert.deepEqual(names(.75,0,1,...plants),plants);
  assert.deepEqual(names(.75,0,1,...cold),none(cold));
  assert.deepEqual(names(.75,0,1,...changes),["empty-bed",null,null]);
  // It is getting late.
  assert.deepEqual(names(.9,.1,1,"sleeper","drift"),["evening-bed",null]);
  assert.deepEqual(names(.96,1,0,"sleeper"),["sleeper"]);
  // Somebody wakes the spring in the middle of winter, and it goes out from there.
  early.value.set(0,0,120,1);
  assert.deepEqual(names(.48,1,0,"flowers","drift","sleeper"),["flowers",null,"morning-bed"]);
  early.value.set(0,0,30,1);
  assert.deepEqual(names(.48,1,0,"flowers","drift","sleeper"),[null,"drift","sleeper"]);
  early.value.set(0,0,0,0);
  there.scenes.push({id:"wake"});
  assert.deepEqual(names(.48,1,0,"mound","larch"),["woken-mound","larch"]);
  // All of them have words.
  const looks=read("server/src/game/looks.rt"), code=read("src/client/worlds/thaw/called.ts")+read("src/client/worlds/thaw/sleepers.ts")+read("src/client/worlds/thaw/things.ts");
  for (const kind of ["morning-bed","empty-bed","evening-bed","puddle","spent-ice","woken-mound","snow-house","supplies"]) {
    assert.ok(code.includes('"'+kind+'"'),kind);
    assert.ok(looks.includes('("'+kind+'", "'),kind);
  }
});
