// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What a hiker carries is drawn by hand, and the server says what there is.
// These keep the two together, and light enough for a phone.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { jarRest, RESTS, tankRest } from "../src/client/gear/rests.ts";
import { at, made } from "../src/client/gear/stuff.ts";
import * as things from "../src/client/gear/things.ts";
import { feared, frighten } from "../src/client/worlds/shy.ts";

const {canteen,coil,folded,headstraps,jar,lamp,mask,medicine,rolled,satchel,sunshade,tank}=things;
const DRAWN={mask,tank,canteen,coat:rolled,sunshade:folded,lamp,rope:coil,case:medicine,jar};
const rules=readFileSync(new URL("../server/src/game/wear.rt",import.meta.url),"utf8");
const versions=[...rules.matchAll(/^ {4}(?:sold|found)\("([\w-]+)", "(\w+)"/gm)].map(([,id,item])=>({id,item}));
const all=thing=>[...thing.pieces,...thing.cloth ?? [],...thing.glass ?? []];
/** A shape in one word, to tell two of them apart. */
const print=thing=>{ const {position,color,stuff}=made(all(thing)).attributes; return [position.array,color.array,stuff.array].map(list=>list.reduce((sum,n,i)=>sum+n*(1+i%7),0).toFixed(4)).join("|"); };

test("every version of an item looks like nothing else",()=>{
  assert.ok(versions.length>=18,"found the list");
  for (const [item,draw] of Object.entries(DRAWN)) {
    const looks=["",...versions.filter(one=>one.item===item).map(one=>one.id)];
    assert.ok(looks.length>1,`${item} has no nicer version`);
    const prints=looks.map(look=>print(draw(look)));
    assert.equal(new Set(prints).size,looks.length,`two of ${looks} look the same`);
  }
  assert.notEqual(print(sunshade("")),print(sunshade("sunshade-sail")));
});

test("nothing in a pack has a hole in its numbers",()=>{
  const shapes=[...Object.entries(DRAWN).flatMap(([item,draw])=>["",...versions.filter(one=>one.item===item).map(one=>one.id)].map(look=>[item+look,draw(look)])),
    ["open",sunshade("")],["lit",lamp("",true)],["alive",jar("","foxfire")],["unknown",jar("","something new")],["full",satchel("",9)],["straps",{pieces:headstraps("mask-mended")}]];
  for (const [name,thing] of shapes) for (const [kind,{array}] of Object.entries(made(all(thing)).attributes)) assert.ok(array.every(Number.isFinite),`${name} has a bad ${kind}`);
});

/** Points all over a shape, less than a centimeter apart. */
function* points(shape) {
  const spots=shape.attributes.position, order=shape.index, [a,b,c]=[0,1,2].map(()=>new THREE.Vector3());
  for (let i=0;i<(order ?? spots).count;i+=3) {
    [a,b,c].forEach((corner,k)=>corner.fromBufferAttribute(spots,order ? order.getX(i+k) : i+k));
    const parts=Math.max(1,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/.007));
    for (let j=0;j<=parts;j++) for (let k=0;k<=parts-j;k++) yield new THREE.Vector3().addScaledVector(a,j/parts).addScaledVector(b,k/parts).addScaledVector(c,1-(j+k)/parts);
  }
}
/** Every small box of space that a thing is in. */
const boxes=points=>new Set(points.map(({x,y,z})=>[x,y,z].map(n=>Math.floor(n/.008)).join()));

test("nothing on a pack goes through anything else on it",()=>{
  const placed=(thing,[[x,y,z],turn])=>[...points(at(made(all(thing)),x,y,z,[...turn]))];
  const looks=item=>["",...versions.filter(one=>one.item===item).map(one=>one.id)];
  const rows=[
    ...Object.entries(RESTS).flatMap(([item,rest])=>looks(item).map(look=>({item,look,on:placed(DRAWN[item](look),rest)}))),
    ...looks("tank").map(look=>({item:"tank",look,on:[0,1,2,3,4].flatMap(i=>placed(tank(look,i),tankRest(i,5)))})),
    ...looks("jar").map(look=>({item:"jar",look,on:[0,1,2].flatMap(i=>placed(jar(look,""),jarRest(i,3)))})),
  ].map(row=>({...row,boxes:boxes(row.on)}));
  for (const one of rows) for (const other of rows) {
    if (one.item>=other.item) continue;
    const shared=[...one.boxes].filter(box=>other.boxes.has(box)).length;
    assert.ok(shared<4,`${one.item} ${one.look} and ${other.item} ${other.look} are in the same place: ${shared} boxes`);
  }
});

test("a full pack is light enough for a phone, and lighter from afar",()=>{
  const pack=()=>[mask(),tank(),tank(),canteen(),rolled(),folded(),lamp(),coil(),medicine(),jar("","foxfire"),satchel("",3)].reduce((sum,thing)=>sum+made(all(thing)).attributes.position.count/3,0);
  const near=pack();
  things.rounder(.6);
  const phone=pack();
  things.rounder(.35);
  const afar=pack();
  things.rounder(1);
  assert.ok(near<16000 && phone<11000 && afar<8000,[near,phone,afar].join());
});

test("living light goes dark near a lamp, and dares again only after a while",()=>{
  const camera=new THREE.PerspectiveCamera(), at=new THREE.Vector3(3,1,0), lamp=()=>feared()[0];
  frighten([],camera,.1);
  assert.equal(lamp(),0);
  for (let i=0;i<6;i++) frighten([at],camera,.1);
  assert.equal(lamp(),1);
  // Somebody walks with it, and it is still the same lamp.
  for (let i=0;i<20;i++) { at.x+=.4; frighten([at],camera,.1); }
  assert.equal(lamp(),1);
  assert.deepEqual(feared().slice(1),[0,0,0]);
  frighten([],camera,.5);
  assert.ok(lamp()>.8,"it waits");
  for (let i=0;i<30;i++) frighten([],camera,.1);
  assert.equal(lamp(),0);
  // More lamps than it can be shy of at once.
  for (let i=0;i<9;i++) frighten(Array.from({length:7},(_,k)=>new THREE.Vector3(9*k,0,0)),camera,.1);
  assert.deepEqual(feared(),[1,1,1,1]);
  for (let i=0;i<40;i++) frighten([],camera,.1);
});
