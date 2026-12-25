// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import type { Material } from "three";

export type Compiled=Parameters<Material["onBeforeCompile"]>[0];

/**
 * Change what a material's shader does, after any changes made before. The
 * name stands for the change: two materials with the same names share a
 * program, so a change that reads differently needs a name of its own.
 */
export function rework<T extends Material>(material: T,name: string,change: (shader: Compiled) => void): T {
  const before=material.userData.reworked ? material.onBeforeCompile : null, names=(material.userData.reworked ?? "")+name+";";
  material.userData.reworked=names;
  material.onBeforeCompile=(shader,renderer)=>{ before?.call(material,shader,renderer); change(shader); };
  material.customProgramCacheKey=()=>names;
  return material;
}
