// SPDX-License-Identifier: MIT

// What stands so high that one steers by it from the other end of the world.
// The haze would take it, as it takes everything that is far away, and the
// camera does not even look that far. So from some way off it is drawn nearer
// than it is, and as much smaller: that looks the same, to the last dot, and
// the haze only gets as much of it as there is of it over that distance.
import * as THREE from "three";
import type { Compiled } from "../../rework.ts";

const from=new THREE.Vector3(), move=new THREE.Matrix4(), size=new THREE.Matrix4();

/**
 * Have what looms be lit, and have its grain lie, as it is where it stands, and not where it is drawn. `share` is what `looming` says.
 *
 * The ground that is drawn ends long before something so far away begins, and
 * its foot would hang in the air over that end. But haze lies low. So from
 * afar the haze takes ever more of it from `foot[0]` meters above the ground
 * down, and all of it at `foot[1]`. `thin`, in GLSL, is the share of the haze
 * that is left over the rest of it.
 */
export function truly(shader: Compiled,share: { value: number },foot: readonly [from: number, to: number],thin="1.") {
  shader.uniforms.loomed=share;
  shader.vertexShader="varying float high_;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nhigh_=position.y;");
  shader.fragmentShader=`#define HAZE_SHARE mix(${thin},1./max(.001,fogFactor),(1.-smoothstep(${foot[1].toFixed(1)},${foot[0].toFixed(1)},high_))*(1.-smoothstep(.75,1.,loomed)))\nvarying float high_;\n`+shader.fragmentShader;
  shader.vertexShader="uniform float loomed;\n"+shader.vertexShader.replace("stoneAt=(modelMatrix*stands).xyz;","stoneAt=cameraPosition+((modelMatrix*stands).xyz-cameraPosition)/loomed;");
  shader.fragmentShader="uniform float loomed;\n"+shader.fragmentShader.replace("#include <lights_fragment_begin>",THREE.ShaderChunk.lights_fragment_begin)
    .replace("vec3 stands=cameraPosition-vViewPosition*mat3(viewMatrix);","vec3 stands=cameraPosition-vViewPosition*mat3(viewMatrix)/loomed;");
}

/** Have `object` loom from `far` meters on. Call what this returns for each frame, with where the camera is: it says how much nearer it is drawn, as a share. */
export function looming(object: THREE.Object3D,far=104) {
  object.updateMatrix();
  const stands=object.matrix.clone();
  object.matrixAutoUpdate=false;
  return (camera: THREE.Vector3)=>{
    const away=Math.hypot(camera.x-object.position.x,camera.z-object.position.z), share=Math.min(1,far/away);
    object.matrix.copy(stands);
    if (share<1) object.matrix.premultiply(move.makeTranslation(from.copy(camera).negate())).premultiply(size.makeScale(share,share,share)).premultiply(move.makeTranslation(camera));
    object.matrixWorldNeedsUpdate=true;
    return share;
  };
}
