// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What a hiker carries is drawn by hand, and the server says what there is.
// These keep the two together, and light enough for a phone.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { made } from "../src/client/gear/stuff.ts";
import * as things from "../src/client/gear/things.ts";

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
