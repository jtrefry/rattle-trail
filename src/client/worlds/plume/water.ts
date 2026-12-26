// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Water that hangs in the air: single drops, and the veil of the finest ones.
import type * as THREE from "three";
import { rework } from "../../rework.ts";

const FACES="float faces=abs(dot(normalize(vNormal),normalize(vViewPosition)));";
/** A drop is clear in the middle, bright at its rim, and has the sky in it as a small spot. */
export function wet(material: THREE.MeshStandardMaterial) {
  rework(material,"wet",shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <color_fragment>",`#include <color_fragment>\n${FACES}\ndiffuseColor.a*=mix(1.,.3,faces*faces);`)
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>\nfloat spot=smoothstep(.93,.97,dot(normalize(vNormal),normalize(vec3(-.42,.62,.66))));\ntotalEmissiveRadiance+=spot*vec3(1.6);diffuseColor.a=max(diffuseColor.a,.9*spot);`);
  });
  return material;
}
/** Water in the air has no edge. It thins out to both sides, and at its foot. */
export function veil(material: THREE.MeshStandardMaterial) {
  rework(material,"veil",shader=>{
    shader.vertexShader="varying float vFoot;\n"+shader.vertexShader.replace("#include <fog_vertex>","#include <fog_vertex>\nvFoot=uv.y;");
    shader.fragmentShader="varying float vFoot;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>\n${FACES}\ndiffuseColor.a*=faces*faces*faces*smoothstep(0.,.12,vFoot)*(1.-.5*smoothstep(.7,1.,vFoot));`);
  });
  return material;
}
