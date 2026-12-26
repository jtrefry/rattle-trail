// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How close a shadow comes to whoever throws it.
import * as THREE from "three";

const way=new THREE.Vector3();
/**
 * The map of shadows is coarse, so the light must reach a little past the first
 * thing it meets, or the ground is full of stripes. The lower the sun, the more
 * of that is needed. Too much of it, and a coiled snake, which is no thicker
 * than this gap, throws no shadow and seems to hang in the air. So it is only
 * ever as much as this sun needs. Call it whenever the sun has moved.
 */
export function shadowGap(sun: THREE.DirectionalLight) {
  way.subVectors(sun.position,sun.target.position);
  const low=Math.hypot(way.x,way.z)/Math.max(.01,way.y);
  sun.shadow.bias=-Math.min(.0008,.00006+.00025*low);
  // A wall is lit at a slant also when the sun is high.
  sun.shadow.normalBias=.008;
}
