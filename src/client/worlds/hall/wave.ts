// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The light that runs down the hall when the last server clicks into its slot.
// Everything goes dark, and then it comes on again rack by rack, both ways, for
// as far as anybody can see. All that is long enough to be seen from far away
// is told here where the light has come to.
import * as THREE from "three";

/** A rack is this wide, in meters. */
export const WIDE=.8;
/** Where it began, how far it has come, and how much of all this there is, from 0 to 1. */
export const WAVE={value:new THREE.Vector4(0,0,0,0)};
/** How far it has run, in meters, this many seconds after it began. Anybody can count the first few racks, and nobody the last. */
export const reached=(seconds: number)=>Math.max(0,seconds)*(1.5+3.7*Math.max(0,seconds));

/** For a shader: how bright a place at `x` is. It is brightest where the light has just come. */
export const SWEEP=`uniform vec4 wave;
  float swept(float x,float dark,float crest){
    // One whole rack after another.
    float gone=wave.y-abs(floor((x-wave.x)/${WIDE.toFixed(3)}+.5)*${WIDE.toFixed(3)}), full=smoothstep(0.,.7,gone);
    return mix(1.,mix(dark,1.+crest*exp(-max(gone,0.)*.2),full),wave.z);
  }`;

/** The same material, but it goes dark and comes on again with the rest of the hall. */
export function swept<M extends THREE.Material>(plain: M,dark=.05): M {
  const one=plain.clone() as M, before=plain.onBeforeCompile;
  one.onBeforeCompile=(shader,renderer)=>{
    before.call(one,shader,renderer);
    shader.uniforms.wave=WAVE;
    shader.vertexShader="varying float along;\n"+shader.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
      vec4 stands=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        stands=instanceMatrix*stands;
      #endif
      along=(modelMatrix*stands).x;`);
    // After the haze, because where no lamp is on the haze is dark too.
    shader.fragmentShader=`varying float along;\n${SWEEP}\n`+shader.fragmentShader.replace("#include <fog_fragment>",`#include <fog_fragment>
      gl_FragColor.rgb*=swept(along,${dark.toFixed(3)},.45);`);
  };
  one.customProgramCacheKey=()=>"swept "+dark+before.toString();
  return one;
}
