// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What a model is like, in a few numbers. A test measures everybody again, and
// says who has changed since they were drawn.
import * as THREE from "three";
import type { Sitter } from "./sitters.ts";

/** Triangles, wide, high, deep, and how red, green and blue it is on the whole. */
export type Measure=[faces: number, wide: number, high: number, deep: number, red: number, green: number, blue: number];

export function measure({object}: Sitter): Measure {
  const all=new THREE.Box3(), box=new THREE.Box3(), color=new THREE.Color(), sum=new THREE.Color(0,0,0), shade=new THREE.Color();
  let faces=0;
  object.updateMatrixWorld(true);
  object.traverse(part=>{
    if (!(part instanceof THREE.Mesh) || !part.visible) return;
    const {geometry}=part, spots=geometry.getAttribute("position"), tints=geometry.getAttribute("color") ?? geometry.getAttribute("aTint");
    const many=(geometry.index?.count ?? spots.count)/3;
    geometry.computeBoundingBox();
    all.union(box.copy(geometry.boundingBox!).applyMatrix4(part.matrixWorld));
    const [material]=[part.material].flat() as (THREE.Material & { color?: THREE.Color; uniforms?: THREE.ShaderMaterialParameters["uniforms"] })[];
    color.copy(material?.color ?? shade.set(0x808080));
    // The colors of a snake are on a map of its skin, and the smallest version of that is one dot.
    const map=material?.uniforms?.uMapUnder?.value as THREE.DataTexture | undefined, dot=(map?.mipmaps?.at(-1) as { data: Uint8Array } | undefined)?.data;
    if (dot) color.setRGB(dot[0]!/255,dot[1]!/255,dot[2]!/255);
    else if (tints) {
      shade.setRGB(0,0,0);
      for (let i=0;i<tints.count;i++) { shade.r+=tints.getX(i)/tints.count; shade.g+=tints.getY(i)/tints.count; shade.b+=tints.getZ(i)/tints.count; }
      color.multiply(shade);
    }
    faces+=many;
    sum.r+=color.r*many; sum.g+=color.g*many; sum.b+=color.b*many;
  });
  const size=all.getSize(new THREE.Vector3()), round=(n: number)=>Number(n.toPrecision(3));
  return [Math.round(faces),...[size.x,size.y,size.z,sum.r/faces,sum.g/faces,sum.b/faces].map(round)] as Measure;
}

/** Whether somebody would see the difference on paper. */
export function changed(was: Measure | undefined,now: Measure): boolean {
  if (!was) return true;
  const large=Math.max(was[1],was[2],was[3]);
  return Math.abs(now[0]/was[0]-1)>.12 || [1,2,3].some(i=>Math.abs(now[i]!-was[i]!)>.04*large) || [4,5,6].some(i=>Math.abs(now[i]!-was[i]!)>.04);
}
