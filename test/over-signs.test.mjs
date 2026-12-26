// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A ring lies a hand high over the ground, and a coil begins below that. So it must never be drawn over a snake.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { dangerSign, overSigns } from "../src/client/signs.ts";

test("every sign is drawn before every snake, and whatever is behind it shows through",()=>{
  const snake=new THREE.Group().add(new THREE.Mesh(),new THREE.Group().add(new THREE.Mesh())), {laid}=dangerSign(1.8);
  overSigns(snake);
  const first=[];
  snake.traverse(one=>{ if (one.isMesh) first.push(one.renderOrder); });
  assert.equal(first.length,2);
  assert.equal(laid.length,3);
  for (const {mesh} of laid) {
    assert.ok(mesh.renderOrder>0 && mesh.renderOrder<Math.min(...first));
    // three.js draws whatever is `transparent` after all the rest.
    assert.equal(mesh.material.transparent,false);
    assert.notEqual(mesh.material.blending,THREE.NormalBlending);
    // It hides nothing that comes after it.
    assert.equal(mesh.material.depthWrite,false);
  }
});
