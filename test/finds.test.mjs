// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as THREE from "three";
import { FOUND, findModel } from "../src/client/finds.ts";
import { FAR_FINDS } from "../src/client/worlds/index.ts";

const goods=readFileSync(new URL("../server/src/game/goods.rt",import.meta.url),"utf8");
const listed=text=>[...text.matchAll(/^\s+find\("([\w-]+)", /gm)].map(found=>found[1]);
const ids=listed(goods);
const folder=new URL("../server/src/game/worlds/",import.meta.url);
// What each far world has, and what their great events give.
const far=[...readdirSync(folder).filter(file=>file.endsWith(".rt")).map(file=>new URL(file,folder)),new URL("../server/src/game/wonders.rt",import.meta.url)].flatMap(file=>listed(readFileSync(file,"utf8")));

test("every find has a look of its own",()=>{
  assert.equal(ids.length,60);
  assert.deepEqual(FOUND.toSorted(),ids.toSorted());
  const looks=new Map();
  assert.deepEqual(Object.keys(FAR_FINDS).toSorted(),far.toSorted());
  for (const id of [...ids,...far]) {
    const parts=[];
    findModel(id).traverse(part=>{
      if (!part.isMesh) return;
      part.geometry.computeBoundingBox();
      const {min,max}=part.geometry.boundingBox;
      parts.push([part.material.color.getHex(),...min.toArray(),...max.toArray(),...part.position.toArray()].map(n=>Number(n.toFixed(4))));
    });
    const look=JSON.stringify(parts);
    assert.ok(!looks.has(look),id+" looks like "+looks.get(look));
    looks.set(look,id);
  }
});

test("a find is big enough to see, small enough to carry, and whole",()=>{
  for (const id of [...ids,...far]) {
    const model=findModel(id), size=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    const longest=Math.max(size.x,size.y,size.z);
    assert.ok(longest>.17 && longest<.62,id+" is "+longest.toFixed(2));
    model.traverse(part=>{
      if (part.isMesh) assert.ok(part.geometry.attributes.position.array.every(Number.isFinite),id);
    });
  }
});
