// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Shapes with no plain boxes or balls in them: a skin drawn over a row of
// rings, as a boat is planked over its ribs. A mitten, a coat, and a robot's
// arm are all made this way.
import * as THREE from "three";

export interface Ring {
  at: [x: number, y: number, z: number];
  /** Half as wide, and half as high, as this ring is. */
  wide: number;
  high: number;
  /** 1 is round. Larger is more like a box with soft corners. */
  square?: number;
}

const across=new THREE.Vector3(), over=new THREE.Vector3(), along=new THREE.Vector3(), point=new THREE.Vector3();
const round=(value: number,square: number)=>Math.sign(value)*Math.abs(value)**(1/square);

/**
 * A skin over `rings`, from the first to the last, closed at both ends unless
 * it is `open`. Its picture is laid in meters, so that wool on a mitten and wool
 * on a coat have stitches of one size. `up` is where the high side of a ring points.
 */
export function loft(rings: Ring[],{around=20,open=false,up=[0,1,0]}: { around?: number; open?: boolean; up?: [number, number, number] }={}): THREE.BufferGeometry {
  const spots: number[]=[], uvs: number[]=[], faces: number[]=[];
  const centers=rings.map(ring=>new THREE.Vector3(...ring.at));
  let gone=0;
  rings.forEach(({wide,high,square=1},i)=>{
    if (i) gone+=Math.max(.0001,centers[i]!.distanceTo(centers[i-1]!));
    along.copy(centers[Math.min(i+1,rings.length-1)]!).sub(centers[Math.max(i-1,0)]!).normalize();
    across.set(...up).cross(along).normalize();
    over.crossVectors(along,across);
    const girth=Math.PI*(wide+high);
    for (let j=0;j<=around;j++) {
      const turn=j/around*2*Math.PI;
      point.copy(centers[i]!).addScaledVector(across,wide*round(Math.cos(turn),square)).addScaledVector(over,high*round(Math.sin(turn),square));
      spots.push(point.x,point.y,point.z);
      uvs.push(j/around*girth,gone);
      if (i && j) {
        const b=i*(around+1)+j, a=b-around-1;
        faces.push(a-1,a,b-1,a,b,b-1);
      }
    }
  });
  if (!open) for (const [i,flip] of [[0,true],[rings.length-1,false]] as const) {
    // The middle of an end, with a rim of its own so that its edge stays an edge.
    const start=spots.length/3, first=i*(around+1), {x,y,z}=centers[i]!;
    spots.push(x,y,z); uvs.push(0,0);
    for (let j=0;j<=around;j++) {
      const from=first+j;
      spots.push(spots[3*from]!,spots[3*from+1]!,spots[3*from+2]!);
      uvs.push(spots[3*from]!-x,spots[3*from+2]!-z);
      if (j) faces.push(...(flip ? [start,start+j+1,start+j] : [start,start+j,start+j+1]));
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  // The first and the last of each ring are one place, and must shine as one.
  const normal=shape.attributes.normal!;
  for (let i=0;i<rings.length;i++) {
    const a=i*(around+1), b=a+around;
    point.set(normal.getX(a)+normal.getX(b),normal.getY(a)+normal.getY(b),normal.getZ(a)+normal.getZ(b)).normalize();
    for (const k of [a,b]) normal.setXYZ(k,point.x,point.y,point.z);
  }
  return shape;
}

/** A tube as thick as a finger or a thread along a curve through these points. */
export function cord(points: THREE.Vector3[],thick: number,{steps=points.length*4,around=6}={}): THREE.TubeGeometry {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),steps,thick,around);
}

/** The same shape for the other hand. A mesh with a scale below zero is not drawn right by every graphics card. */
export function mirrored(shape: THREE.BufferGeometry): THREE.BufferGeometry {
  const other=shape.clone(), faces=other.index!;
  other.scale(-1,1,1);
  for (let i=0;i<faces.count;i+=3) {
    const a=faces.getX(i);
    faces.setX(i,faces.getX(i+1));
    faces.setX(i+1,a);
  }
  return other;
}
