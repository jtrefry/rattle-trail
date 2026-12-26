// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Changes to what a material's shader does.
import test from "node:test";
import assert from "node:assert/strict";
import { MeshStandardMaterial } from "three";
import { nameOf, rework } from "../src/client/rework.ts";

/** What becomes of a shader that reads "". */
const compiled=material=>{ const shader={vertexShader:""}; material.onBeforeCompile(shader); return shader.vertexShader; };
const adds=word=>shader=>{ shader.vertexShader+=word; };

test("each change is made once and in order, also when a world is built a second time around the same material",()=>{
  const water=new MeshStandardMaterial();
  for (let visit=0;visit<3;visit++) {
    rework(water,"wet",adds("wet "));
    rework(water,"wetter; still",adds("wetter "));
  }
  assert.equal(compiled(water),"wet wetter ");
  assert.equal(water.customProgramCacheKey(),"wet;wetter; still;");
});

test("a clone starts without the changes, and can have them",()=>{
  const clone=rework(new MeshStandardMaterial(),"wet",adds("wet ")).clone();
  assert.equal(compiled(rework(clone,"wet",adds("wet "))),"wet ");
});

test("materials that make the same of their shader have the same name, and others have not",()=>{
  const painted=color=>{ const one=new MeshStandardMaterial(); one.onBeforeCompile=shader=>{ shader.fragmentShader+=`// ${color}`; }; return one; };
  assert.equal(nameOf(painted("red")),nameOf(painted("red")));
  assert.notEqual(nameOf(painted("red")),nameOf(painted("blue")));
});
