// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { Material, ShaderLib, UniformsUtils } from "three";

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

const TEXTS: Record<string, keyof typeof ShaderLib>={MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshBasicMaterial:"basic"};

/**
 * A name for whatever a material does to its shader without one: a number that
 * comes from the text it makes. So creatures that are painted the same share a
 * program, and the graphics card has less to read.
 */
export function nameOf(material: Material) {
  const text=ShaderLib[TEXTS[material.type]!];
  if (!text) return material.uuid;
  const shader={vertexShader:text.vertexShader,fragmentShader:text.fragmentShader,uniforms:UniformsUtils.clone(text.uniforms),defines:{}};
  material.onBeforeCompile(shader as unknown as Compiled,null as never);
  let sum=0;
  for (const letter of shader.vertexShader+shader.fragmentShader) sum=Math.imul(sum,31)+letter.charCodeAt(0)|0;
  return "text"+sum;
}
