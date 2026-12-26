// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Light that something alive makes. Near a lit lamp it goes dark, and when the
// lamp has gone it waits a moment before it dares again. The server asks the
// same question with `Game::light_near`, so what is dark cannot be found.
import * as THREE from "three";

/** As many lamps as it can be shy of at once. */
const MOST=4;
/** From here to there, in meters from a lamp, it comes back. */
const NEAR=5.5, FAR=9.5;
/** Seconds to go dark, and seconds to dare again. */
const HIDES=.5, DARES=2.6;

/** Where each lamp is, as the camera sees it, and in `w` how much it is feared. */
const lamps={value:Array.from({length:MOST},()=>new THREE.Vector4(0,0,0,0))};
const known: { at: THREE.Vector3; much: number; lit: boolean }[]=[];

/** Each frame: the lamps that burn now, the nearest ones first. */
export function frighten(burning: readonly THREE.Vector3[],camera: THREE.Camera,dt: number) {
  for (const one of known) one.lit=false;
  for (const at of burning.slice(0,MOST)) {
    // The same lamp as before, if it was about here.
    const same=known.find(one=>!one.lit && one.at.distanceTo(at)<3);
    if (same) { same.at.copy(at); same.lit=true; }
    else known.push({at:at.clone(),much:0,lit:true});
  }
  for (const one of known) one.much=THREE.MathUtils.clamp(one.much+(one.lit ? dt/HIDES : -dt/DARES),0,1);
  known.sort((a,b)=>b.much-a.much);
  while (known.length && !(known.at(-1)!.much>0 || known.at(-1)!.lit)) known.pop();
  known.length=Math.min(known.length,MOST);
  lamps.value.forEach((into,i)=>{
    const one=known[i];
    if (!one) { into.w=0; return; }
    const seen=one.at.clone().applyMatrix4(camera.matrixWorldInverse);
    into.set(seen.x,seen.y,seen.z,one.much*one.much*(3-2*one.much));
  });
}

/** How much each lamp is feared, for a test. */
export const feared=()=>lamps.value.map(({w})=>w);

/** Make the light of a material shy. Use it after all else that adds light to its shader. */
export function shy(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.uniforms.lamps=lamps;
  shader.fragmentShader=`uniform vec4 lamps[${MOST}];\n`+shader.fragmentShader.replace("#include <lights_fragment_begin>",`
    for (int i=0;i<${MOST};i++) totalEmissiveRadiance*=1.-.94*lamps[i].w*(1.-smoothstep(${NEAR.toFixed(1)},${FAR.toFixed(1)},distance(-vViewPosition,lamps[i].xyz)));
    #include <lights_fragment_begin>`);
}
