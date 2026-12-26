// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Many small things in the air, each a round dot with a soft edge. Without a
// picture a point is a square, and right in front of the camera it would be as
// large as a plate.
import * as THREE from "three";
import { rework } from "../rework.ts";
import { rise } from "./painter.ts";

let round: THREE.DataTexture | null=null;
/** The picture of one dot, for whatever has a material of its own. */
export function dot(): THREE.DataTexture {
  if (round) return round;
  const side=32, dots=new Uint8Array(side*side*4);
  for (let i=0;i<side*side;i++) {
    const away=Math.hypot(i%side-15.5,Math.floor(i/side)-15.5)/15.5;
    dots.set([255,255,255,255*(1-rise(.3,1,away))],4*i);
  }
  round=new THREE.DataTexture(dots,side,side);
  round.magFilter=round.minFilter=THREE.LinearFilter;
  round.needsUpdate=true;
  return round;
}

/** What a cloud of dots is drawn with. `size` is in meters. A dot that comes near the camera shrinks away. */
export function dots(look: THREE.PointsMaterialParameters): THREE.PointsMaterial {
  const material=new THREE.PointsMaterial({map:dot(),transparent:true,depthWrite:false,...look});
  rework(material,"small",shader=>{ shader.vertexShader=shader.vertexShader.replace("#include <fog_vertex>","#include <fog_vertex>\ngl_PointSize*=smoothstep(.6,3.4,-mvPosition.z);"); });
  return material;
}
