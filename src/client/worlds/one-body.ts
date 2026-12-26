// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A creature is built of many small pieces, each hung on the part of it that
// moves. Drawn like that, one animal asks the graphics card for a hundred
// pictures. Here the pieces become one skin over bones, which asks for one, and
// for one more for its shadow.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rework } from "../rework.ts";
import { grained } from "./props.ts";

type Piece=THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

/** One shape, where it is on the whole creature, with its color, its shine, and the bone that it hangs on. */
function skinned({geometry,material,matrixWorld}: Piece,bone: number) {
  const count=geometry.attributes.position!.count, own=geometry.attributes.color, part=new THREE.BufferGeometry();
  const shades=new Float32Array(3*count), shines=new Float32Array(4*count), bones=new Uint16Array(4*count), shares=new Float32Array(4*count);
  const {r,g,b}=material.color, lit=material.emissive, much=material.emissiveIntensity;
  for (let i=0;i<count;i++) {
    shades.set(own && material.vertexColors ? [r*own.getX(i),g*own.getY(i),b*own.getZ(i)] : [r,g,b],3*i);
    shines.set([lit.r*much,lit.g*much,lit.b*much,material.roughness],4*i);
    bones[4*i]=bone; shares[4*i]=1;
  }
  part.setAttribute("position",geometry.attributes.position!.clone());
  part.setAttribute("normal",geometry.attributes.normal!.clone());
  part.setAttribute("color",new THREE.BufferAttribute(shades,3));
  part.setAttribute("shine",new THREE.BufferAttribute(shines,4));
  part.setAttribute("skinIndex",new THREE.BufferAttribute(bones,4));
  part.setAttribute("skinWeight",new THREE.BufferAttribute(shares,4));
  part.setIndex(geometry.index ? geometry.index.clone() : Array.from({length:count},(_,i)=>i));
  return part.applyMatrix4(matrixWorld);
}
/** How it glows and how smooth it is come with the shape, so that eyes, horn, and hide are one material. */
const hide=()=>rework(rework(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide}),"grain",grained),"one-body",shader=>{
  shader.vertexShader="attribute vec4 shine;varying vec4 vShine;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvShine=shine;");
  shader.fragmentShader="varying vec4 vShine;\n"+shader.fragmentShader
    .replace("#include <roughnessmap_fragment>","float roughnessFactor=vShine.a;")
    .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=vShine.rgb;");
});

/**
 * Make all plain pieces of `creature` one skin. Every group in it goes on
 * moving as it did, and takes its pieces along. Call it once it is built, and
 * before it goes anywhere. What has a picture on it, or can be seen through,
 * stays as it is.
 */
export function oneBody<T extends THREE.Object3D>(creature: T): T {
  creature.updateMatrixWorld(true);
  const bones: THREE.Bone[]=[], parts: THREE.BufferGeometry[]=[], pieces: Piece[]=[], byGroup=new Map<THREE.Object3D, number>();
  creature.traverse(one=>{
    const mesh=one as Piece;
    if (mesh.isMesh && mesh.material.isMeshStandardMaterial && !mesh.material.map && !mesh.material.transparent) pieces.push(mesh);
  });
  for (const piece of pieces) {
    const group=piece.parent!;
    let bone=byGroup.get(group);
    if (bone===undefined) {
      byGroup.set(group,bone=bones.length);
      const joint=new THREE.Bone();
      group.add(joint);
      joint.updateMatrixWorld(true);
      bones.push(joint);
    }
    parts.push(skinned(piece,bone));
    group.remove(piece);
  }
  const shape=mergeGeometries(parts), mesh=new THREE.SkinnedMesh(shape,hide());
  for (const part of parts) part.dispose();
  mesh.bind(new THREE.Skeleton(bones),new THREE.Matrix4());
  mesh.castShadow=mesh.receiveShadow=true;
  // It moves its legs, so there is some room round it.
  shape.computeBoundingSphere();
  mesh.boundingSphere=shape.boundingSphere!.clone();
  mesh.boundingSphere.radius*=1.15;
  creature.add(mesh);
  return creature;
}
