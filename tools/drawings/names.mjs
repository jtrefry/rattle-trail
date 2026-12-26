// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything that the journal has a drawing of. The server says what there is:
// who lives where, what lies on the trail, and the nicer versions of a pack.
import {readFileSync} from "node:fs";
import {GUIDE} from "../../src/field-guide.ts";

const read=path=>readFileSync(new URL("../../server/src/game/"+path,import.meta.url),"utf8");
const WORLDS=["valley","vesper","plume","thaw","umbra","hither","yon","hall"];
const PLAIN=["mask","tank","canteen","coat","sunshade","lamp","rope","case","jar","satchel"];

/** Those that have a page, and wait for their world to make them. A test on the server keeps this list true. */
const waiting=new Set([...read("book.rt").split("NOT_THERE_YET")[1].split("];")[0].matchAll(/"([\w/-]+)"/g)].map(([,name])=>name));

export const LIVES=WORLDS.flatMap(world=>[...read(`worlds/${world}/pages.rt`).matchAll(/Life \{\s*id: "([\w-]+)",[^}]*?model: "([\w-]+)"/g)]
  .filter(([,id])=>!waiting.has(world+"/"+id)).map(([,,model])=>`${world}-${model}`));
export const GEAR=[...PLAIN.map(item=>`gear-${item}-plain`),
  ...[...read("wear.rt").matchAll(/^    (?:sold|found)\("([\w-]+)", "(\w+)"/gm)].map(([,look,item])=>`gear-${item}-${look}`)];
/** What is brewed on a stove, and the glass before there is anything in it. */
export const BREWS=["vial-empty",...[...read("pack.rt").matchAll(/id: "(\w+)",\s+name: "[^"]+",\s+world: "\w+",\s+effect:/g)].map(([,id])=>"vial-"+id),
  ...[...read("health.rt").split("fn medicine(")[1].split("fn ")[0].matchAll(/=> "(\w+)"/g)].map(([,id])=>"medicine-"+id)];
/** What a section opens with, when it is not about anybody. */
export const COVERS=["cover-beyond","cover-camp","cover-finds","cover-stories"];
/** The six patterns of the valley, by their stones. */
export const FORMS=GUIDE.map(({id})=>"form-"+id);
/** Those that are real animals, all the way through. */
export const FLESH=["valley-frog","valley-trout","valley-mouse"];
