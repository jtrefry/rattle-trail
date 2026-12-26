// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Sunlight that is not the same everywhere. A world has one sun, and as a rule
// all of it is lit alike. On Vesper the light has an edge, and somebody in the
// dark sees it lie on the ground far away and come nearer. So here each point
// works out for itself how far it is on the sunny side. What stands high is
// lit first and longest, as a mountain is in the evening.
//
// This changes the few lines that every material of three.js reads its light
// from. A world whose light has no `edge` is lit as before.
import * as THREE from "three";
import type { Edge } from "./painter.ts";

/** How many steps there may be from dark to light. */
const STEPS=6;
/** The numbers for the shaders. None is a class of three.js, because each material would get a copy of that. */
const where={x:0,y:0,z:0}, one={x:1,y:1,z:1,w:1}, sun=new Float32Array(4*STEPS), sky=new Float32Array(2*STEPS);
const DAY: Record<string, THREE.IUniform>={dayEdge:{value:where},dayOne:{value:one},daySun:{value:sun},daySky:{value:sky}};

const {ShaderChunk,ShaderLib,UniformsLib}=THREE;
ShaderChunk.lights_pars_begin=`
  // How far east the edge lies, how high the ground is there, and how much of all this counts.
  uniform vec3 dayEdge;
  // One over what the sun and the sky give to whoever looks.
  uniform vec4 dayOne,daySun[${STEPS}];
  uniform vec2 daySky[${STEPS}];
  vec4 dayAt(float meters){
    vec4 given=vec4(daySun[0].rgb,daySky[0].x);
    for (int i=1;i<${STEPS};i++) given=mix(given,vec4(daySun[i].rgb,daySky[i].x),vec4(vec3(smoothstep(daySun[i-1].w,daySun[i].w,meters)),smoothstep(daySky[i-1].y,daySky[i].y,meters)));
    return given;
  }
`+ShaderChunk.lights_pars_begin;
ShaderChunk.lights_fragment_begin=`
  vec4 dayShare=vec4(1.);
  if (dayEdge.z>0.) {
    vec3 stands=cameraPosition-vViewPosition*mat3(viewMatrix);
    // What stands beyond the end of the world is in front of the sun, so the edge is no straight line.
    float meters=dayEdge.x-stands.x+3.4*sin(stands.z*.083)+1.7*sin(stands.z*.23+stands.x*.04)+min(60.,4.5*max(0.,stands.y-dayEdge.y));
    dayShare=mix(dayShare,dayAt(meters)*dayOne,dayEdge.z);
  }
`+ShaderChunk.lights_fragment_begin
  .replace("getDirectionalLightInfo( directionalLight, directLight );","getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color*=dayShare.rgb;")
  .replace("#if defined( RE_IndirectSpecular )","#if defined( RE_IndirectDiffuse )\n\tirradiance*=dayShare.a;\n#endif\n#if defined( RE_IndirectSpecular )");
for (const each of Object.values(ShaderLib) as { uniforms: Record<string, THREE.IUniform> }[]) if (each.uniforms.directionalLights) Object.assign(each.uniforms,DAY);
Object.assign(UniformsLib.lights,DAY);

/** The light is like this now, or as it is everywhere else. */
export function dawns(edge: Edge | undefined) {
  where.z=edge?.share ?? 0;
  if (!edge) return;
  where.x=edge.x; where.y=edge.high;
  // The last of each goes on for ever.
  for (let i=0;i<STEPS;i++) {
    const [at,{r,g,b}]=edge.sun[Math.min(i,edge.sun.length-1)]!, [from,much]=edge.sky[Math.min(i,edge.sky.length-1)]!, more=i<edge.sun.length ? 0 : i, after=i<edge.sky.length ? 0 : i;
    sun.set([r,g,b,at+more],4*i);
    sky.set([much,from+after],2*i);
  }
  const {given: [r,g,b],fills}=edge, over=(much: number)=>1/Math.max(.004,much);
  Object.assign(one,{x:over(r),y:over(g),z:over(b),w:over(fills)});
}
