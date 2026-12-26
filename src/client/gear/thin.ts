// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The same thing with fewer triangles, for whoever is not close to it. A
// corner is only ever left out, so its color, its cloth and its bones are
// still true, and a sharp edge stays a sharp one.
import * as THREE from "three";
import { simplify } from "../../snake-model/simplify.ts";

/** No more triangles than this are left, and a piece may be this small, in meters, before nobody misses it. */
export type Thinner=readonly [most: number, least: number];

const V=THREE.Vector3;

/** The faces of each version of a shape, as corners of the shape itself. */
export function thinned(shape: THREE.BufferGeometry,versions: readonly Thinner[]): Uint32Array[] {
  const spot=shape.attributes.position!, way=shape.attributes.normal!, index=shape.index, many=index?.count ?? spot.count, corner=(i: number)=>index ? index.getX(i) : i;
  // Corners in one place are one corner.
  const known=new Map<string, number>(), spots: number[]=[], here: number[][]=[], place=new Uint32Array(spot.count);
  for (let i=0;i<spot.count;i++) {
    const key=Math.round(spot.getX(i)*2e4)+","+Math.round(spot.getY(i)*2e4)+","+Math.round(spot.getZ(i)*2e4);
    let at=known.get(key);
    if (at===undefined) { known.set(key,at=here.length); here.push([]); spots.push(spot.getX(i),spot.getY(i),spot.getZ(i)); }
    here[at]!.push(i);
    place[i]=at;
  }
  const faces: number[]=[];
  for (let i=0;i<many;i+=3) {
    const a=place[corner(i)]!, b=place[corner(i+1)]!, c=place[corner(i+2)]!;
    if (a!==b && b!==c && c!==a) faces.push(a,b,c);
  }
  const pieces=apart(faces,here.length), size=pieces.sizes(spots);
  const a=new V(), b=new V(), c=new V(), face=new V(), look=new V();
  return versions.map(([most,least])=>{
    const kept: number[]=[];
    for (let i=0;i<faces.length;i+=3) if (size[pieces.of[faces[i]!]!]!>=least) kept.push(faces[i]!,faces[i+1]!,faces[i+2]!);
    let left: ArrayLike<number>=kept.length/3>most ? simplify(spots,kept,[most])[0]! : kept;
    // Many small pieces cannot get any simpler, so then the smallest have to go.
    while (left.length/3>most*1.15) {
      const sizes=[...new Set(Array.from(left,corner=>size[pieces.of[corner]!]!))].sort((a,b)=>a-b);
      if (sizes.length<2) break;
      const few: number[]=[];
      for (let i=0;i<left.length;i+=3) if (size[pieces.of[left[i]!]!]!>sizes[0]!) few.push(left[i]!,left[i+1]!,left[i+2]!);
      left=few;
    }
    for (let cell=Math.max(.002,least/2);left.length/3>most*1.3;cell*=1.25) left=gathered(spots,left,cell);
    const out=new Uint32Array(left.length);
    for (let i=0;i<left.length;i+=3) {
      const three=[left[i]!,left[i+1]!,left[i+2]!] as const;
      [a,b,c].forEach((one,k)=>one.fromArray(spots,3*three[k]!));
      face.subVectors(b,a).cross(look.subVectors(c,a)).normalize();
      // Of all corners in this place, the one that looks the way of this face.
      three.forEach((at,k)=>{
        let best=here[at]![0]!, most=-2;
        for (const one of here[at]!) { const much=look.fromBufferAttribute(way,one).dot(face); if (much>most) { most=much; best=one; } }
        out[i+k]=best;
      });
    }
    return out;
  });
}

/** The last resort, for a coil of rope and the like: all corners in one small box become one. */
function gathered(spots: readonly number[],faces: ArrayLike<number>,cell: number): number[] {
  const first=new Map<string, number>(), seen=new Set<string>(), out: number[]=[];
  const one=(corner: number)=>{
    const key=[0,1,2].map(k=>Math.round(spots[3*corner+k]!/cell)).join(), found=first.get(key) ?? corner;
    first.set(key,found);
    return found;
  };
  for (let i=0;i<faces.length;i+=3) {
    const three=[one(faces[i]!),one(faces[i+1]!),one(faces[i+2]!)] as const, [a,b,c]=three, low=three.indexOf(Math.min(...three));
    // The same three corners the other way round are the other side of something thin.
    const key=[three[low],three[(low+1)%3],three[(low+2)%3]].join();
    if (a===b || b===c || c===a || seen.has(key)) continue;
    seen.add(key);
    out.push(a,b,c);
  }
  return out;
}

/** Which corners hang together, and how large each such piece is. */
function apart(faces: readonly number[],many: number) {
  const up=Uint32Array.from({length:many},(_,i)=>i), root=(i: number)=>{ while (up[i]!==i) i=up[i]=up[up[i]!]!; return i; };
  for (let i=0;i<faces.length;i+=3) { const a=root(faces[i]!); up[root(faces[i+1]!)]=a; up[root(faces[i+2]!)]=a; }
  const of=Uint32Array.from({length:many},(_,i)=>root(i));
  return {of,sizes(spots: readonly number[]) {
    const low=new Map<number, number[]>();
    for (let i=0;i<many;i++) {
      const box=low.get(of[i]!) ?? [Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
      for (let k=0;k<3;k++) { box[k]=Math.min(box[k]!,spots[3*i+k]!); box[3+k]=Math.max(box[3+k]!,spots[3*i+k]!); }
      low.set(of[i]!,box);
    }
    const out=new Float32Array(many);
    for (const [one,box] of low) out[one]=Math.hypot(box[3]!-box[0]!,box[4]!-box[1]!,box[5]!-box[2]!);
    return out;
  }};
}

/** A shape, and the faces of each of its versions, the finest first. */
export interface Several { shape: THREE.BufferGeometry; faces: Uint32Array[] }

/** Make lighter versions, and keep only the corners that any of them uses. */
export function several(shape: THREE.BufferGeometry,versions: readonly Thinner[]): Several {
  const faces=thinned(shape,versions), place=new Map<number, number>(), used: number[]=[];
  for (const version of faces) version.forEach((old,i)=>{
    let at=place.get(old);
    if (at===undefined) { place.set(old,at=used.length); used.push(old); }
    version[i]=at;
  });
  const out=new THREE.BufferGeometry();
  for (const [name,one] of Object.entries(shape.attributes)) {
    const size=one.itemSize, from=(one as THREE.BufferAttribute).array, few=new (from.constructor as Float32ArrayConstructor)(used.length*size);
    used.forEach((old,i)=>{ for (let k=0;k<size;k++) few[i*size+k]=from[old*size+k]!; });
    out.setAttribute(name,new THREE.BufferAttribute(few,size));
  }
  return {shape:out,faces};
}
