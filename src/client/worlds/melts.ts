// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Something tall can stand in front of a moon or a planet. The haze has the
// color of the empty sky, so whatever is nearly lost in it would cut a pale
// piece out of that. This lets what is behind it through instead, as far as
// the haze has it.
import type { Material, Mesh, BufferGeometry } from "three";
import { rework } from "../rework.ts";
import type { Model } from "./painter.ts";
import { weld } from "./props.ts";

const melting=new Map<Material, Material>();

/** The same material, for something that melts. In front of an empty sky both look the same. */
function melted(old: Material): Material {
  let own=melting.get(old);
  if (!own) {
    melting.set(old,own=old.clone());
    own.transparent=true;
    own.onBeforeCompile=old.onBeforeCompile;
    // The grain of `matte` is a change made before, too. And nobody may weld this to what stays.
    own.userData={...old.userData,extras:undefined,reworked:old.userData.reworked ?? "grain;"};
    // Close by it is solid, so that no tree shows through it.
    rework(own,"melts",shader=>{ shader.fragmentShader=shader.fragmentShader.replace("#include <fog_fragment>",`#include <fog_fragment>
      #ifdef USE_FOG
        float gone=fogFactor*smoothstep(.25,.75,fogFactor);
        gl_FragColor=vec4((gl_FragColor.rgb-gone*far_)/max(.004,1.-gone),1.-gone);
      #endif`); });
  }
  return own;
}

export const melts=(model: Model): Model=>()=>{
  const whole=weld(model());
  for (const mesh of whole.children as Mesh<BufferGeometry, Material>[]) {
    mesh.material=melted(mesh.material);
    // After all that is solid, and before water and light.
    mesh.renderOrder=-1;
  }
  return whole;
};
