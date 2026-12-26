// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { Material } from "three";

export type Compiled=Parameters<Material["onBeforeCompile"]>[0];

/**
 * Change what a material's shader does, after any changes made before. The
 * name stands for the change: two materials with the same names share a
 * program, so a change that reads differently needs a name of its own. Asked
 * for again, it is not made again: `matte()` hands out the same material on
 * each visit to a world, and a shader that is changed twice does not compile.
 */
export function rework<T extends Material>(material: T,name: string,change: (shader: Compiled) => void): T {
  // A clone has the names, and not the changes.
  const changed=material.onBeforeCompile!==Material.prototype.onBeforeCompile, done=changed ? material.userData.reworked as string | undefined : null;
  if ((";"+done).includes(";"+name+";")) return material;
  const before=done ? material.onBeforeCompile : null, names=(done ?? "")+name+";";
  material.userData.reworked=names;
  material.onBeforeCompile=(shader,renderer)=>{ before?.call(material,shader,renderer); change(shader); };
  material.customProgramCacheKey=()=>names;
  return material;
}
