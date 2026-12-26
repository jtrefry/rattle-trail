// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The air of a far world. What is far off fades into the very sky that stands
// behind it, so the land has no edge: warm toward the sun, and cool away from
// it. The dome of the sky, the haze on everything, and still water all ask the
// same few lines of GLSL.
import * as THREE from "three";
import { dawns } from "./daylight.ts";
import { rise } from "./painter.ts";
import type { Air, Light } from "./painter.ts";

/** What every material shares. It is not a `THREE.Color`, because each material would get a copy of that. */
class Shade { r=0; g=0; b=0; set({r,g,b}: THREE.Color) { this.r=r; this.g=g; this.b=b; } }
class Way { x=0; y=0; z=1; set({x,y,z}: { x: number; y: number; z: number }) { this.x=x; this.y=y; this.z=z; } }
const shared={
  airTop:{value:new Shade()}, airLow:{value:new Shade()}, airLee:{value:new Shade()}, airGlow:{value:new Shade()}, airSun:{value:new Way()},
  /** `x` is 1 in a far world, and 0 in the valley, which keeps a haze of its own. `y` is how low it lies, from 0 to 1. */
  airMist:{value:{x:0,y:0}},
};
export const AIR: Record<string, THREE.IUniform>=shared;

/** `heaven(way)` is the color of the sky along a line of sight, and `horizon(way)` its color where it meets the ground. */
export const HEAVEN=`
  uniform vec3 airTop,airLow,airLee,airGlow,airSun;
  vec3 horizon(vec3 way){
    vec2 flat_=way.xz/max(.001,length(way.xz)),sun=airSun.xz/max(.001,length(airSun.xz));
    return mix(airLee,airLow,smoothstep(-.75,.8,dot(flat_,sun)));
  }
  vec3 heaven(vec3 way){
    vec3 color=mix(horizon(way),airTop,smoothstep(.02,.62,way.y));
    // The air round the sun is bright, and more so low down, where there is more of it.
    float near=max(0.,dot(way,normalize(airSun)));
    return color+airGlow*(.42*pow(near,5.)+.58*pow(near,28.))*(1.-.6*smoothstep(.1,.7,way.y));
  }`;

// Every material with haze reads it from here. In the valley nothing changes.
const {ShaderChunk,ShaderLib,UniformsLib}=THREE;
ShaderChunk.fog_pars_vertex=ShaderChunk.fog_pars_vertex.replace("varying float vFogDepth;","varying float vFogDepth;varying vec3 vFogWay;");
ShaderChunk.fog_vertex=ShaderChunk.fog_vertex.replace("vFogDepth = - mvPosition.z;","vFogDepth = - mvPosition.z;vFogWay=mvPosition.xyz*mat3(viewMatrix);");
ShaderChunk.fog_pars_fragment=ShaderChunk.fog_pars_fragment.replace("varying float vFogDepth;","varying float vFogDepth;varying vec3 vFogWay;uniform vec2 airMist;"+HEAVEN);
ShaderChunk.fog_fragment=ShaderChunk.fog_fragment.replace("gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );",`
  vec3 far_=fogColor;
  if (airMist.x>0.) {
    float away=length(vFogWay);
    // It lies along the ground, so a tree is lost from the foot up.
    float high=cameraPosition.y+vFogWay.y;
    fogFactor=smoothstep(fogNear,fogFar,away*mix(1.,1.45-.75*smoothstep(-1.,13.,high),airMist.y));
    fogFactor=1.-(1.-fogFactor)*(1.-.10*smoothstep(4.,fogNear,away));
    far_=heaven(vFogWay/max(.001,away));
    #ifdef TONE_MAPPING
      far_=toneMapping(far_);
    #endif
    far_=linearToOutputTexel(vec4(far_,1.)).rgb;
  }
  gl_FragColor.rgb=mix(gl_FragColor.rgb,far_,fogFactor);`);
for (const one of Object.values(ShaderLib) as { uniforms: Record<string, THREE.IUniform> }[]) if (one.uniforms.fogColor) Object.assign(one.uniforms,shared);
Object.assign(UniformsLib.fog,shared);

const color=new THREE.Color();
/** The air is like this now. */
export function breathe({sky,horizon,lee=horizon,glow=0,from,disc=from,mist=0,haze,edge}: Light,air: Air) {
  shared.airTop.value.set(air.top.value.set(sky));
  shared.airLow.value.set(air.low.value.set(horizon));
  shared.airLee.value.set(color.set(lee));
  shared.airGlow.value.set(color.set(glow));
  shared.airSun.value.set({x:disc[0],y:disc[1],z:disc[2]});
  Object.assign(shared.airMist.value,{x:1,y:mist});
  air.haze.value.set(...haze);
  dawns(edge);
}
/** This many meters away the haze has taken everything that is no higher than `high`, counted as `position.y` is. It is the same sum as in the shader. */
export const lostAt=({haze: [,far],mist=0}: Light,high: number)=>far/(1+mist*(.45-.75*rise(-1,13,high)));
/** Home again, where the haze is the valley's own. */
export const breatheHome=()=>{ shared.airMist.value.x=0; dawns(undefined); };
