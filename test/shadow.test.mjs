// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { shadowGap } from "../src/client/shadow.ts";

/** How far the light goes on past the first thing it meets, in meters, with the sun this many degrees up. */
function gap(up) {
  const sun=new THREE.DirectionalLight(), turn=THREE.MathUtils.degToRad(up);
  sun.position.set(34*Math.cos(turn),34*Math.sin(turn),0);
  sun.shadow.camera.near=1;
  sun.shadow.camera.far=70;
  shadowGap(sun);
  return -sun.shadow.bias*(sun.shadow.camera.far-sun.shadow.camera.near);
}

test("a coiled snake throws a shadow whenever the sun is well up",()=>{
  // A grown one is about 7 cm thick. More than half of that has to be left.
  for (const up of [34,45,60,90]) assert.ok(gap(up)<.032,`${up} degrees: ${gap(up).toFixed(3)} m`);
});

test("a low sun has room enough for no stripes on the ground, and never more than it had",()=>{
  // One dot of the map is 2 cm wide, and on flat ground it is this much deeper at its far end.
  for (const up of [24,34,45,60]) assert.ok(gap(up)>.0215/2/Math.tan(THREE.MathUtils.degToRad(up)),`${up} degrees`);
  for (const up of [0,5,12]) assert.ok(gap(up)<=.0553,`${up} degrees`);
});
