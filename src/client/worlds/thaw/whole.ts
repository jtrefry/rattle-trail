// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// An animal is made of many small parts, and a phone would rather draw few.
// So all the parts that move together become one shape. What each part looks
// like goes into the shape too: its color, how smooth it is, and its light.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** One look for all the shapes of one animal. `tint` and `rough` are for the parts that change their color. */
export function coatOf(tint=new THREE.Color(1,1,1)) {
  const uniforms={tint:{value:tint},rough:{value:.5},light:{value:0}}, material=new THREE.MeshStandardMaterial({vertexColors:true});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader="attribute vec3 feel; varying vec3 feels;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nfeels=feel;");
    shader.fragmentShader="uniform vec3 tint; uniform float rough, light; varying vec3 feels;\n"+shader.fragmentShader
      .replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,tint,feels.z);")
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(feels.x,rough,feels.z);")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(feels.y+light);");
  };
  material.customProgramCacheKey=()=>"whole";
  return {material,...uniforms};
}
export type Coat=ReturnType<typeof coatOf>;

/** Everything in `group`, as one mesh in its place. Parts made of `skin` take the color that the coat has at the time. */
export function whole(group: THREE.Object3D,coat: Coat,skin?: THREE.Material): THREE.Mesh {
  const shapes: THREE.BufferGeometry[]=[];
  group.updateMatrixWorld(true);
  const home=group.matrixWorld.clone().invert();
  group.traverse(node=>{
    const {isMesh,geometry,material,matrixWorld}=node as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    if (!isMesh) return;
    const shape=(geometry.index ? geometry.toNonIndexed() : geometry.clone()).applyMatrix4(matrixWorld.clone().premultiply(home)), count=shape.attributes.position!.count;
    for (const name of Object.keys(shape.attributes)) if (name!=="position" && name!=="normal") shape.deleteAttribute(name);
    const {r,g,b}=material.color, shades=new Float32Array(3*count), feels=new Float32Array(3*count);
    for (let i=0;i<3*count;i+=3) { shades.set([r,g,b],i); feels.set([material.roughness,material.emissive.r>0 ? material.emissiveIntensity : 0,Number(material===skin)],i); }
    shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
    shape.setAttribute("feel",new THREE.BufferAttribute(feels,3));
    shapes.push(shape);
  });
  const one=new THREE.Mesh(mergeGeometries(shapes),coat.material);
  one.castShadow=one.receiveShadow=true;
  group.clear();
  group.add(one);
  return one;
}
