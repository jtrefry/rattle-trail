// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What is drawn of one thing: take the picture with it and without it, and look
// at the dots that differ.
import * as THREE from "three";
import type { Sight } from "../../src/client/sights.ts";

/** Whatever is wider than this is the ground, the sky, or the hills, in meters. */
const GROUND=40;
/** No plant that grows everywhere is wider than this. */
const GROWN=2.8;

/** The name of an object, or of the nearest thing that it is a part of. */
export function named(one: THREE.Object3D): string {
  let of: THREE.Object3D | null=one;
  while (of && !of.name) of=of.parent;
  return of?.name ?? "";
}

/** Ways to take away all that is drawn where this stands, and of a `plant` only what grows right there. Each gives back how to put it there again. */
function partsOf({x,y,z,tall,wide}: Sight,scene: THREE.Scene,plant: boolean): (()=>()=>void)[] {
  const half=plant ? .05 : wide/2+.4, place=new THREE.Box3(new THREE.Vector3(x-half,y-3,z-half),new THREE.Vector3(x+half,y+tall+3,z+half));
  const box=new THREE.Box3(), at=new THREE.Vector3(), matrix=new THREE.Matrix4(), nothing=new THREE.Matrix4().makeScale(0,0,0), found: (()=>()=>void)[]=[];
  scene.traverseVisible(one=>{
    if (!(one instanceof THREE.Mesh) || plant && named(one)!=="cover") return;
    if (one instanceof THREE.InstancedMesh) {
      const put=(i: number,what: THREE.Matrix4)=>{ one.setMatrixAt(i,what); one.instanceMatrix.needsUpdate=true; };
      for (let i=0;i<one.count;i++) {
        one.getMatrixAt(i,matrix);
        const old=matrix.clone();
        if (place.containsPoint(at.setFromMatrixPosition(matrix.premultiply(one.matrixWorld)))) found.push(()=>{ put(i,nothing); return ()=>put(i,old); });
      }
      return;
    }
    one.geometry.boundingBox ?? one.geometry.computeBoundingBox();
    box.copy(one.geometry.boundingBox!).applyMatrix4(one.matrixWorld);
    if (Math.max(box.max.x-box.min.x,box.max.z-box.min.z)<Math.max(GROUND,1.5*wide) && box.intersectsBox(place)) found.push(()=>{ one.visible=false; return ()=>{ one.visible=true; }; });
  });
  return found;
}

/**
 * The dots of a picture that show this thing, as red, green, and blue in a row.
 * `take` draws the picture and gives all its dots. What grows between things
 * is left out, unless this is some of it.
 */
export function dotsOf(sight: Sight,scene: THREE.Scene,take: ()=>Uint8Array): number[] {
  const cover: THREE.Object3D[]=[];
  // Water is as low as a plant, and does not grow.
  const plant=sight.rank===1 && sight.wide<GROWN;
  if (!plant) scene.traverseVisible(one=>{ if (named(one)==="cover") cover.push(one); });
  for (const one of cover) one.visible=false;
  const all=take(), back=partsOf(sight,scene,plant).map(part=>part()), without=take(), dots: number[]=[];
  for (const one of back) one();
  for (const one of cover) one.visible=true;
  for (let i=0;i<all.length;i+=4) if (Math.abs(all[i]!-without[i]!)+Math.abs(all[i+1]!-without[i+1]!)+Math.abs(all[i+2]!-without[i+2]!)>12) dots.push(all[i]!,all[i+1]!,all[i+2]!);
  return dots;
}
