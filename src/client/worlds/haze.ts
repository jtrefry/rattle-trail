// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The air of a far world. What is far off fades into whatever stands behind it,
// the sky or a hill or the sun, so the land has no edge: warm toward the sun,
// and cool away from it. The dome of the sky, the haze on everything, and still water all ask the
// same few lines of GLSL.
import * as THREE from "three";
import { dawns } from "./daylight.ts";
import { rise } from "./painter.ts";
import type { Air, Light } from "./painter.ts";

/** What every material shares. It is not a `THREE.Color`, because each material would get a copy of that. */
class Shade { r=0; g=0; b=0; set({r,g,b}: THREE.Color) { this.r=r; this.g=g; this.b=b; } }
class Way { x=0; y=0; z=1; set({x,y,z}: { x: number; y: number; z: number }) { this.x=x; this.y=y; this.z=z; } }
/** The sky with all that is in it, and the far hills, as they are in this picture. See `behind.ts`. There is one for good: a material asks for a copy of every picture it is given, and nobody would fill that. */
export const AIR_BEHIND=new THREE.FramebufferTexture(1,1);
AIR_BEHIND.clone=()=>AIR_BEHIND;
const shared={
  airTop:{value:new Shade()}, airLow:{value:new Shade()}, airLee:{value:new Shade()}, airGlow:{value:new Shade()}, airSun:{value:new Way()},
  /** `x` is 1 in a far world, and 0 in the valley, which keeps a haze of its own. `y` is how low it lies, from 0 to 1. */
  airMist:{value:{x:0,y:0}},
  /** Over ground that is too hot everything far away trembles, and the sky lies on the ground like water. `x` is how much, from 0 to 1, and `y` is seconds. */
  airHeat:{value:{x:0,y:0}},
  /** Low down toward the sun the sky is nothing but light of this color, and `w` is how much of it: at 1 it has all of that side, and at 2 it comes from everywhere. */
  airBlaze:{value:{x:0,y:0,z:0,w:0}},
  /** West of `x` the air itself is bright, and more so with every meter. `y` is how thick it is. */
  airVeil:{value:{x:0,y:0}},
  airBehind:{value:AIR_BEHIND},
};
/** How hot the ground is now, for whoever looks over it. A world says so for each frame. */
export const swelter=(much: number,time: number)=>{ Object.assign(shared.airHeat.value,{x:much,y:time}); };
/** Have the sky round the foot of the sun be only light. A world says so for each frame. */
export const blaze=({r,g,b}: THREE.Color,much: number)=>{ Object.assign(shared.airBlaze.value,{x:r,y:g,z:b,w:much}); };
/** Have everything west of `x` go into the light, and whatever is seen through it. */
export const veil=(x: number,thick: number)=>{ Object.assign(shared.airVeil.value,{x,y:thick}); };
export const AIR: Record<string, THREE.IUniform>=shared;

/** `heaven(way)` is the color of the sky along a line of sight, and `horizon(way)` its color where it meets the ground. */
export const HEAVEN=`
  uniform vec3 airTop,airLow,airLee,airGlow,airSun;
  uniform vec4 airBlaze;
  vec3 horizon(vec3 way){
    vec2 flat_=way.xz/max(.001,length(way.xz)),sun=airSun.xz/max(.001,length(airSun.xz));
    return mix(airLee,airLow,smoothstep(-.75,.8,dot(flat_,sun)));
  }
  vec3 blazing(vec3 way,vec3 color){
    if (airBlaze.w<=0.) return color;
    float toward=dot(way.xz/max(.001,length(way.xz)),airSun.xz/max(.001,length(airSun.xz)));
    float most=min(1.,airBlaze.w),all_=max(0.,airBlaze.w-1.);
    return mix(color,airBlaze.xyz,most*smoothstep(mix(.97,-.55,most)-3.*all_,1.,toward)*exp(-1.5*(1.-.6*all_)*max(0.,way.y)));
  }
  vec3 heaven(vec3 way){
    vec3 color=mix(horizon(way),airTop,smoothstep(.02,.62,way.y));
    // The air round the sun is bright, and more so low down, where there is more of it.
    float near=max(0.,dot(way,normalize(airSun)));
    return blazing(way,color+airGlow*(.42*pow(near,5.)+.58*pow(near,28.))*(1.-.6*smoothstep(.1,.7,way.y)));
  }`;

/** `veiled(way)` is how much of the bright air lies along a line from the camera, from 0 to 1. Whoever looks back out of it sees the land again. */
export const VEILED=`
  uniform vec2 airVeil;
  float veiled(vec3 way){
    if (airVeil.y<=0.) return 0.;
    float here=max(0.,airVeil.x-cameraPosition.x),there=max(0.,airVeil.x-cameraPosition.x-way.x),run=abs(way.x);
    return 1.-exp(-airVeil.y*length(way)*(run>.02 ? .5*abs(there*there-here*here)/run : here));
  }`;

// Every material with haze reads it from here. In the valley nothing changes.
const {ShaderChunk,ShaderLib,UniformsLib}=THREE;
ShaderChunk.fog_pars_vertex=ShaderChunk.fog_pars_vertex.replace("varying float vFogDepth;","varying float vFogDepth;varying vec3 vFogWay;uniform vec2 airHeat;");
ShaderChunk.fog_vertex=ShaderChunk.fog_vertex.replace("vFogDepth = - mvPosition.z;",`vFogDepth = - mvPosition.z;vFogWay=mvPosition.xyz*mat3(viewMatrix);
  if (airHeat.x>0.) {
    // Hot air rises in strings, so what one sees through it goes from side to side, and more so low down.
    float high_=cameraPosition.y+vFogWay.y,far_=smoothstep(14.,75.,vFogDepth);
    gl_Position.xy+=airHeat.x*far_*gl_Position.w*vec2(.0032,.0014)*(1.-.75*smoothstep(1.,16.,high_))
      *vec2(sin(high_*2.3-airHeat.y*5.1+vFogWay.x*.19)+.6*sin(high_*5.1-airHeat.y*8.3),sin(vFogWay.x*.41+vFogWay.z*.33+airHeat.y*4.3));
  }`);
ShaderChunk.fog_pars_fragment=ShaderChunk.fog_pars_fragment.replace("varying float vFogDepth;","varying float vFogDepth;varying vec3 vFogWay;uniform vec2 airMist,airHeat;uniform sampler2D airBehind;"+HEAVEN+VEILED);
ShaderChunk.fog_fragment=ShaderChunk.fog_fragment.replace("gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );",`
  if (airMist.x>0.) {
    float away=length(vFogWay);
    // It lies along the ground, so a tree is lost from the foot up.
    float high=cameraPosition.y+vFogWay.y;
    fogFactor=smoothstep(fogNear,fogFar,away*mix(1.,1.45-.75*smoothstep(-1.,13.,high),airMist.y));
    fogFactor=1.-(1.-fogFactor)*(1.-.10*smoothstep(4.,fogNear,away));
    #ifdef HAZE_SHARE
      // Of a landmark the haze takes less.
      fogFactor*=HAZE_SHARE;
    #endif
    vec3 way_=vFogWay/max(.001,away),air_=heaven(way_),behind_=texelFetch(airBehind,ivec2(gl_FragCoord.xy),0).rgb;
    // Where the bright air is thick there is nothing but light, as white as a picture can be.
    float veil_=veiled(vFogWay);
    vec3 bright_=mix(air_,airBlaze.xyz*(1.+1.3*veil_*veil_*veil_),.8);
    // Along the ground the light is bent back up. It looks like water, it is a piece of the sky, and it is always a little farther on.
    vec3 lake_=vec3(0.);
    float wet_=0.;
    if (airHeat.x>0. && high<1.1) {
      float turn_=atan(way_.x,way_.z),shore_=25.+7.*sin(turn_*5.)+4.*sin(turn_*13.+1.),line_=away+1.4*sin(turn_*47.+airHeat.y*1.7)+.8*sin(turn_*131.-airHeat.y*2.9);
      wet_=airHeat.x*smoothstep(shore_,shore_+5.,line_)*smoothstep(1.1,.35,high)*(.72+.2*sin(line_*1.9+turn_*9.-airHeat.y*2.2));
      lake_=heaven(normalize(vec3(way_.x,abs(way_.y)*3.+.05,way_.z)))*1.06;
    }
    #ifdef TONE_MAPPING
      air_=toneMapping(air_);
      lake_=toneMapping(lake_);
      bright_=toneMapping(bright_);
    #endif
    air_=linearToOutputTexel(vec4(air_,1.)).rgb;
    gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(lake_,1.)).rgb,wet_);
    // There is never more haze on a thing than on the hill behind it. What is brighter than the air, as the sun is, shows only where a thing is nearly lost.
    gl_FragColor.rgb=gl_FragColor.rgb*(1.-fogFactor)+min(air_*fogFactor,behind_)+max(behind_-air_,0.)*smoothstep(.6,1.,fogFactor);
    // The bright air lies in front of all that.
    gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(bright_,1.)).rgb,veil_);
  } else gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);`);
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
export const breatheHome=()=>{ shared.airMist.value.x=shared.airHeat.value.x=shared.airBlaze.value.w=shared.airVeil.value.y=0; AIR_BEHIND.dispose(); dawns(undefined); };
