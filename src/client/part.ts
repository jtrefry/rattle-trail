// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import * as THREE from "three";
import { rework } from "./rework.ts";

/** How many small holes there can be at once: a rattle and a crown for each of the nearest snakes. */
export const PEEKS=4;

/** How far the player is from the camera, and the size of the picture. `body` is where they are in
 *  it, from its middle, and how much of its height their own height and width are worth. `nook` is
 *  a place that something keeps clear of branches by going in and out of it: its middle, and how
 *  wide it is. Each of `peeks` is a spot of the picture where whatever grows before a snake lets it
 *  show: where, how far away the snake is, and how wide. `hiding.ts` sets them. */
export const clearing={reach:{value:0},screen:{value:new THREE.Vector2(1,1)},body:{value:new THREE.Vector4(0,0,4,2)},nook:{value:new THREE.Vector4(0,0,0,0)},
  peeks:{value:Array.from({length:PEEKS},()=>new THREE.Vector4(0,0,0,0))}};

const point=new THREE.Vector3();
/** Where in the picture somebody is who has to stay in sight. `half` is half their width and height, in meters. */
export function keepInSight(camera: THREE.PerspectiveCamera,middle: THREE.Vector3,half: readonly [number, number]) {
  const reach=camera.position.distanceTo(middle), tall=2*reach*Math.tan(THREE.MathUtils.degToRad(camera.fov)/2);
  camera.updateMatrixWorld();
  point.copy(middle).project(camera);
  clearing.body.value.set(point.x/2*camera.aspect,point.y/2,tall/half[0],tall/half[1]);
}

/** Uneven, as leaves are, from 0 to 1. It belongs to the place and not to the
 *  screen, so an opening has the edge of a bush, and stays where it is when the
 *  camera moves. */
const LEAFY=`float leafy(vec3 at){
  vec3 q=at*46.;
  return .5+.25*(sin(q.x+2.1*sin(q.y*.73))*sin(q.z*1.07+1.7*sin(q.x*.61))+sin(q.y*1.13+1.9*sin(q.z*.83)));
}
`;

/** Stones, tents, and creatures share the plain materials of `matte`. What a creature does must not
 *  happen to a stone, in any world, so all creatures have a copy of their own. */
const copies=new WeakMap<THREE.Material, THREE.Material>();
function ownLook(look: THREE.Material) {
  if (!look.userData.extras) return look;
  let own=copies.get(look);
  if (!own) {
    copies.set(look,own=look.clone());
    own.onBeforeCompile=look.onBeforeCompile;
    own.customProgramCacheKey=look.customProgramCacheKey;
  }
  return own;
}

/** A creature that players walk beside is so large that a camera behind them is
 *  often inside it. Then it makes room round the player, and stays whole
 *  everywhere else. */
export function partCreature(creature: THREE.Object3D) {
  creature.traverse(one=>{
    if (!(one instanceof THREE.Mesh)) return;
    one.material=Array.isArray(one.material) ? one.material.map(ownLook) : ownLook(one.material);
    for (const look of [one.material].flat() as THREE.Material[]) {
      // Two creatures may share a material.
      if (look instanceof THREE.ShaderMaterial || String(look.userData.reworked).includes("part-")) continue;
      // What it does to its own shader already comes first, under a name of its own.
      if (look.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile) look.userData.reworked??="own-"+look.uuid+";";
      partLeaves(look,"beast").needsUpdate=true;
    }
  });
}

/** What grows between the camera and the player makes an opening for them, no
 *  larger than they are, so the woods stay thick and the player stays in sight.
 *  Leaves right at the lens make room for the camera. What is too low to hide
 *  anybody does only that, and a bare limb goes only where it crosses the
 *  player. What somebody built stays whole for whoever looks with their own
 *  eyes. */
export function partLeaves<T extends THREE.Material>(material: T,what: "leaf" | "limb" | "low" | "built" | "beast"="leaf"): T {
  const open=what==="leaf" || what==="limb", grown=what!=="beast", hides=open || what==="low";
  return rework(material,"part-"+what,shader=>{
    shader.uniforms.uReach=clearing.reach;
    shader.uniforms.uScreen=clearing.screen;
    if (open) shader.uniforms.uNook=clearing.nook;
    if (hides) shader.uniforms.uPeeks=clearing.peeks;
    if (grown) {
      shader.uniforms.uBody=clearing.body;
      shader.vertexShader="varying vec3 vLeaf;\n"+shader.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
        {
          vec4 leaf=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            leaf=instanceMatrix*leaf;
          #endif
          vLeaf=(modelMatrix*leaf).xyz;
        }`);
    }
    // A creature is always inside the picture of itself, so it keeps to the middle of it.
    const before=grown ? "(1.-smoothstep(1.,1.5,length((off-uBody.xy)*uBody.zw)))*(1.-smoothstep(uReach-.12,uReach+.12,away))"
      : "(1.-smoothstep(.2,.42,length(off)))*(1.-smoothstep(uReach-.2,uReach+.9,away))";
    const lens=what==="low" ? "1.-smoothstep(.35,.8,away)" : what==="leaf" ? "1.-smoothstep(1.1,1.8,away)" : grown ? "1.-smoothstep(.45,1.1,away)" : "1.-smoothstep(.7,1.5,away)";
    shader.fragmentShader=`uniform float uReach;uniform vec2 uScreen;${open ? "uniform vec4 uNook;" : ""}${hides ? `uniform vec4 uPeeks[${PEEKS}];` : ""}${grown ? "uniform vec4 uBody;varying vec3 vLeaf;\n"+LEAFY : ""}\n`+shader.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
      {
        float away=1./gl_FragCoord.w;
        vec2 off=(gl_FragCoord.xy/uScreen-.5)*vec2(uScreen.x/uScreen.y,1.);
        float gone=${what==="low" ? lens : `${open ? "" : "step(.01,uReach)*"}max(${lens},${before}*step(.01,uReach))`};
        ${open ? "gone=max(gone,1.-smoothstep(uNook.w*.8,uNook.w+.001,distance(vLeaf,uNook.xyz)));" : ""}
        ${hides ? `for (int i=0;i<${PEEKS};i++) if (away<uPeeks[i].z) gone=max(gone,1.1-1.1*smoothstep(uPeeks[i].w*.6,uPeeks[i].w,length(off-uPeeks[i].xy)));` : ""}
        if (gone>0.) { if (gone*1.02>${grown ? "leafy(vLeaf)" : "fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))"}) discard; }
      }`);
  });
}
