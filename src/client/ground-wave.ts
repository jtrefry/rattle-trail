// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A sound, as a snake feels it: a ring that runs along the ground, from where
// it was made and on past whoever hears it. It lies on the ground everywhere,
// so a snake is always on top of it.
import * as THREE from "three";

const AROUND=144, WIDE=.34, SPEED=15;

interface Wave { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; x: number; z: number; reach: number; age: number }

/** `still` is for people who asked for less motion: the ring stands close to them, and fades. */
export function createGroundWaves(scene: THREE.Scene,ground: (x: number,z: number) => number,still: boolean) {
  let waves: Wave[]=[];
  /** Lay the ring this far out. */
  function lay({mesh,x,z}: Wave,far: number) {
    const at=mesh.geometry.attributes.position!;
    for (let i=0;i<AROUND;i++) {
      const a=2*Math.PI*i/AROUND, across=Math.sin(a), along=Math.cos(a);
      for (const edge of [0,1]) {
        const out=Math.max(0,far+(edge-.5)*WIDE), px=x+across*out, pz=z+along*out;
        at.setXYZ(2*i+edge,px,ground(px,pz)+.03,pz);
      }
    }
    at.needsUpdate=true;
  }
  return {
    /** From this place, and as far as `reach` meters. */
    start(x: number,z: number,reach: number) {
      const shape=new THREE.BufferGeometry(), faces: number[]=[];
      shape.setAttribute("position",new THREE.BufferAttribute(new Float32Array(6*AROUND),3));
      for (let i=0;i<AROUND;i++) { const a=2*i, b=2*((i+1)%AROUND); faces.push(a,b,a+1,b,b+1,a+1); }
      shape.setIndex(faces);
      const wave: Wave={mesh:new THREE.Mesh(shape,new THREE.MeshBasicMaterial({color:0xfaffd8,transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false})),x,z,reach,age:0};
      wave.mesh.frustumCulled=false;
      wave.mesh.renderOrder=4;
      if (still) lay(wave,reach*.8);
      scene.add(wave.mesh);
      waves.push(wave);
    },
    tick(dt: number) {
      waves=waves.filter(one=>{
        one.age+=dt;
        const part=one.age*SPEED/one.reach, {material,geometry}=one.mesh;
        if (part>=1) { scene.remove(one.mesh); geometry.dispose(); material.dispose(); return false; }
        if (!still) lay(one,one.reach*part);
        material.opacity=.9*Math.min(1,part*8)*Math.min(1,(1-part)*3);
        return true;
      });
    },
  };
}
