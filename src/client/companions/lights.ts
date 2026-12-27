// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Soft lights in the air, all drawn at once. A light that is black is out.
import * as THREE from "three";

export function lights(dot: THREE.Texture,many: number,wide: number) {
  const place=new Float32Array(3*many), tint=new Float32Array(3*many), shape=new THREE.BufferGeometry(), color=new THREE.Color();
  shape.setAttribute("position",new THREE.BufferAttribute(place,3));
  shape.setAttribute("color",new THREE.BufferAttribute(tint,3));
  const points=new THREE.Points(shape,new THREE.PointsMaterial({map:dot,size:wide,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
  points.frustumCulled=false;
  return {points,set(i: number,x: number,y: number,z: number,hex: number,strong: number) {
    color.set(hex);
    place.set([x,y,z],3*i);
    tint.set([color.r*strong,color.g*strong,color.b*strong],3*i);
    shape.attributes.position!.needsUpdate=shape.attributes.color!.needsUpdate=true;
  },dispose() { shape.dispose(); points.material.dispose(); }};
}
