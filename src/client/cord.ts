// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Something long and round that bends: a hose, or the tail of a Drifter. Its
// shape is made once, and laid along a new line for each frame.
import * as THREE from "three";

const LONG=20, ROUND=7;
/** Every ring lies on a point of the line. The ones at the ends go `past` it, so that nobody ever looks into a tube. */
const RINGS=[{on:0,past:-1},{on:0,past:-.7},...Array.from({length:LONG+1},(_,on)=>({on,past:0})),{on:LONG,past:.7},{on:LONG,past:1}];

export interface Cord {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  /** Lay it along a line. `at` sets `out` to the point this far along it, from 0 to 1. It may be as `thick` as it is now. */
  lay(at: (along: number,out: THREE.Vector3) => void,thick?: (along: number) => number): void;
}

/** `thick` is how far it is from the middle to the skin, in meters, all the way along. */
export function makeCord(look: THREE.Material,thick: (along: number) => number): Cord {
  const shape=new THREE.BufferGeometry(), count=RINGS.length*(ROUND+1);
  const spots=new THREE.BufferAttribute(new Float32Array(3*count),3), normals=new THREE.BufferAttribute(new Float32Array(3*count),3);
  const marks=new Float32Array(2*count), faces: number[]=[];
  for (let i=0;i<RINGS.length;i++) for (let k=0;k<=ROUND;k++) {
    const n=i*(ROUND+1)+k;
    marks.set([k/ROUND,RINGS[i]!.on/LONG],2*n);
    if (i<RINGS.length-1 && k<ROUND) faces.push(n,n+1,n+ROUND+1, n+1,n+ROUND+2,n+ROUND+1);
  }
  shape.setAttribute("position",spots);
  shape.setAttribute("normal",normals);
  shape.setAttribute("uv",new THREE.BufferAttribute(marks,2));
  shape.setIndex(faces);
  const mesh=new THREE.Mesh(shape,look);
  // Its ends move, so where it was last says nothing about where it is.
  mesh.frustumCulled=false;
  const line=Array.from({length:LONG+1},()=>new THREE.Vector3());
  const way=new THREE.Vector3(), side=new THREE.Vector3(), over=new THREE.Vector3(), out=new THREE.Vector3();
  return {mesh,lay(at,now=thick) {
    line.forEach((point,i)=>at(i/LONG,point));
    RINGS.forEach(({on:i,past},ring)=>{
      const point=line[i]!, open=Math.sqrt(1-past*past);
      way.copy(line[Math.min(LONG,i+1)]!).sub(line[Math.max(0,i-1)]!).normalize();
      // Any direction across it will do, if the next one is nearly the same.
      side.set(Math.abs(way.y)>.94 ? 1 : 0,Math.abs(way.y)>.94 ? 0 : 1,0).cross(way).normalize();
      over.crossVectors(way,side);
      const wide=now(i/LONG);
      for (let k=0;k<=ROUND;k++) {
        const turn=2*Math.PI*k/ROUND, n=ring*(ROUND+1)+k;
        out.copy(side).multiplyScalar(open*Math.cos(turn)).addScaledVector(over,open*Math.sin(turn)).addScaledVector(way,past);
        normals.setXYZ(n,out.x,out.y,out.z);
        spots.setXYZ(n,point.x+wide*out.x,point.y+wide*out.y,point.z+wide*out.z);
      }
    });
    spots.needsUpdate=normals.needsUpdate=true;
  }};
}
