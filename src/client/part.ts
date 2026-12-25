// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import * as THREE from "three";
import { rework } from "./rework.ts";

/** How far the player is from the camera, and the size of the picture. */
export const clearing={reach:{value:0},screen:{value:new THREE.Vector2(1,1)}};

/** A creature that players walk beside is so large that a camera behind them is
 *  often inside it. Then it makes room round the player, and stays whole
 *  everywhere else. */
export function partCreature(creature: THREE.Object3D) {
  creature.traverse(one=>{
    if (!(one instanceof THREE.Mesh)) return;
    for (const look of [one.material].flat() as THREE.Material[]) {
      // Two creatures may share a material.
      if (look instanceof THREE.ShaderMaterial || String(look.userData.reworked).includes("part-")) continue;
      // What it does to its own shader already comes first, under a name of its own.
      if (look.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile) look.userData.reworked??="own-"+look.uuid+";";
      partLeaves(look,"beast").needsUpdate=true;
    }
  });
}

/** Leaves between the camera and the player dissolve, so the woods stay thick
 *  and the player stays in sight. What is too low to hide anybody only makes
 *  room for the camera itself, and a bare limb goes only where it crosses the
 *  player. What somebody built stays whole for whoever looks with their own
 *  eyes. */
export function partLeaves<T extends THREE.Material>(material: T,what: "leaf" | "limb" | "low" | "built" | "beast"="leaf"): T {
  return rework(material,"part-"+what,shader=>{
    shader.uniforms.uReach=clearing.reach;
    shader.uniforms.uScreen=clearing.screen;
    shader.fragmentShader="uniform float uReach;uniform vec2 uScreen;\n"+shader.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
      {
        float away=1./gl_FragCoord.w;
        vec2 off=(gl_FragCoord.xy/uScreen-.5)*vec2(uScreen.x/uScreen.y,1.);
        float middle=1.-smoothstep(${what==="limb" || what==="beast" ? ".2,.42" : ".34,.72"},length(off));
        float gone=${what==="low" ? "1.-smoothstep(.35,.8,away)" : (what==="built" || what==="beast" ? "step(.01,uReach)*" : "")+"max(1.-smoothstep(.7,1.5,away),middle*(1.-smoothstep(uReach-.2,uReach+.9,away))*step(.01,uReach))"};
        if (gone>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;
      }`);
  });
}
