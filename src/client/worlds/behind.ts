// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What stands behind everything in a far world: the sky, the sun, the giants
// and the far hills. All of it is drawn first, and then it is copied, so that
// whatever the haze takes can go over into just what is behind it. Without
// that, a far tree in front of a dark hill was a hole in the hill, in the
// shape of a tree.
import * as THREE from "three";
import { AIR_BEHIND } from "./haze.ts";

/** Whatever stands behind has a smaller `renderOrder` than this, and whatever has haze on it a larger one. */
const LAST=-10;

/** Put this into the sky of a world. It draws nothing, and takes the copy when its turn comes. */
export function takeBehind(): THREE.Object3D {
  const turn=new THREE.InstancedMesh(new THREE.BufferGeometry().setAttribute("position",new THREE.BufferAttribute(new Float32Array(9),3)),new THREE.MeshBasicMaterial({fog:false}),1), view=new THREE.Vector4();
  turn.count=0;
  turn.renderOrder=LAST;
  turn.frustumCulled=false;
  turn.raycast=()=>{};
  turn.onBeforeRender=renderer=>{
    const {z: width,w: height}=renderer.getCurrentViewport(view), {image}=AIR_BEHIND;
    if (image.width!==width || image.height!==height) {
      AIR_BEHIND.dispose();
      Object.assign(image,{width,height});
    }
    renderer.copyFramebufferToTexture(AIR_BEHIND);
  };
  return turn;
}
