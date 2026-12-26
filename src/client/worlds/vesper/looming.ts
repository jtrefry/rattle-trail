// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What stands so high that one steers by it from the other end of the world.
// The haze would take it, as it takes everything that is far away, and the
// camera does not even look that far. So from some way off it is drawn nearer
// than it is, and as much smaller: that looks the same, to the last dot, and
// the haze only gets as much of it as there is of it over that distance.
import * as THREE from "three";

const from=new THREE.Vector3(), move=new THREE.Matrix4(), size=new THREE.Matrix4();

/** Have `object` loom from `far` meters on. Call what this returns for each frame, with where the camera is. */
export function looming(object: THREE.Object3D,far=104) {
  object.updateMatrix();
  const stands=object.matrix.clone();
  object.matrixAutoUpdate=false;
  return (camera: THREE.Vector3)=>{
    const away=Math.hypot(camera.x-object.position.x,camera.z-object.position.z), share=Math.min(1,far/away);
    object.matrix.copy(stands);
    if (share<1) object.matrix.premultiply(move.makeTranslation(from.copy(camera).negate())).premultiply(size.makeScale(share,share,share)).premultiply(move.makeTranslation(camera));
    object.matrixWorldNeedsUpdate=true;
  };
}
