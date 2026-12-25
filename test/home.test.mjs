// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const page=read("src/client/worlds/valley/index.ts");
const MODELS=/export const MODELS[^{]*\{([^}]*)\}/.exec(page)[1].split(",").map(entry=>entry.split(":")[0].trim().replaceAll('"',"")).filter(Boolean);
const PLACES=["valley","old_mine","juniper"].map(name=>[name,read(`server/src/game/worlds/${name}.rt`)]);

test("everything that stands in the valley and its mines is drawn",()=>{
  const kinds=new Set(PLACES.flatMap(([,text])=>[...text.matchAll(/\bthing\("([a-z-]+)"/g)].map(found=>found[1])));
  assert.ok(kinds.size>15);
  assert.deepEqual([...kinds].sort(),[...MODELS].sort());
});

test("every scene there is played by something",()=>{
  const files=["bodies","concert","deer","growing","knitter","mines","mittens","night","oddities","regular","stones"].map(name=>read(`src/client/worlds/valley/${name}.ts`)).join("\n");
  const played=new Set([...files.matchAll(/playing\(\w+,\s*"([a-z0-9-]+)"\)/g)].map(found=>found[1]));
  for (const [place,text] of PLACES) for (const moment of text.split(/\n    Moment \{\n/).slice(1)) {
    if (!/\n\s+scene: /.test("\n"+moment)) continue;
    const id=/moment\("([a-z0-9-]+)"/.exec(moment)[1];
    assert.ok(played.has(id),`nothing plays ${id} in ${place}`);
  }
});
