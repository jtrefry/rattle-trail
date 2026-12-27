// SPDX-License-Identifier: MIT

// Something that only throws a shadow. A material that writes no color hides
// it, and still the graphics card is asked to draw it in every picture. A phone
// has few such calls to give away.
import type * as THREE from "three";

/** Let this throw its shadow, and have no part in the picture itself. No other mesh may have its shape. */
export function onlyShadow<T extends THREE.Mesh>(mesh: T): T {
  const {geometry}=mesh, nothing=()=>{ geometry.setDrawRange(Infinity,0); };
  mesh.castShadow=true;
  mesh.onBeforeShadow=()=>{ geometry.setDrawRange(0,Infinity); };
  mesh.onAfterShadow=nothing;
  nothing();
  return mesh;
}
