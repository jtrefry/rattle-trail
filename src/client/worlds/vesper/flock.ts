// SPDX-License-Identifier: MIT

// Small animals are drawn as one shape, many times over. Each corner knows
// which part of the animal it is on, and about which point that part turns, so
// that the graphics card can move the head of one and the tail of another.
import * as THREE from "three";
import { speck } from "../painter.ts";

export type Shades=(x: number,y: number,z: number) => THREE.Color;
export type Point=readonly [x: number, y: number, z: number];

/** A shape with a color for each corner, and with what moves it: `joint` in the shader is the point it turns about, and in `w` the number of the part. */
export function piece(shape: THREE.BufferGeometry,part: number,pivot: Point,shades: Shades): THREE.BufferGeometry {
  const {position,normal}=shape.attributes as Record<"position" | "normal", THREE.BufferAttribute>, count=position.count, one=new THREE.BufferGeometry();
  const colors=new Float32Array(3*count), joints=new Float32Array(4*count);
  for (let i=0;i<count;i++) {
    colors.set(shades(position.getX(i),position.getY(i),position.getZ(i)).toArray(),3*i);
    joints.set([...pivot,part],4*i);
  }
  one.setAttribute("position",position);
  one.setAttribute("normal",normal);
  one.setAttribute("color",new THREE.BufferAttribute(colors,3));
  one.setAttribute("joint",new THREE.BufferAttribute(joints,4));
  one.setIndex(shape.index ?? Array.from({length:count},(_,i)=>i));
  return one;
}

/** Which way a hair lies at this spot of a part of an animal, and how long it is. */
export type Lies=(x: number,y: number,z: number,part: number) => readonly [x: number, y: number, z: number, long: number];

/**
 * The same shape with so many short hairs on it, so that its outline is soft.
 * Each is one thin triangle, `wide` at the root, that is seen from both sides,
 * and takes its color, its light and its joint from the skin under it.
 */
export function furred(skin: THREE.BufferGeometry,many: number,wide: number,lies: Lies): THREE.BufferGeometry {
  const {position,normal,color,joint}=skin.attributes as Record<"position" | "normal" | "color" | "joint", THREE.BufferAttribute>, index=skin.index!, faces=index.count/3;
  const corners=Array.from({length:3},()=>new THREE.Vector3()), up=new THREE.Vector3(), root=new THREE.Vector3(), way=new THREE.Vector3(), side=new THREE.Vector3(), tip=new THREE.Vector3();
  const corner=(face: number,k: number)=>corners[k]!.fromBufferAttribute(position,index.getX(3*face+k));
  // Large faces get more of them.
  const sizes=Array.from({length:faces},(_,face)=>{ const [a,b,c]=[0,1,2].map(k=>corner(face,k)); return side.subVectors(b!,a!).cross(way.subVectors(c!,a!)).length(); }), all=sizes.reduce((sum,one)=>sum+one,0);
  const spots=new Float32Array(9*many), normals=new Float32Array(9*many), colors=new Float32Array(9*many), joints=new Float32Array(12*many), more: number[]=[], first=position.count;
  let face=0, before=0;
  for (let i=0;i<many;i++) {
    const at=(i+speck(i,1))/many*all;
    while (face<faces-1 && before+sizes[face]!<at) before+=sizes[face++]!;
    const u=Math.sqrt(speck(i,2)), v=speck(i,3), shares=[1-u,u*(1-v),u*v], near=index.getX(3*face);
    root.set(0,0,0); up.set(0,0,0);
    shares.forEach((share,k)=>{ root.addScaledVector(corner(face,k),share); up.addScaledVector(side.fromBufferAttribute(normal,index.getX(3*face+k)),share); });
    up.normalize();
    const [x,y,z,long]=lies(root.x,root.y,root.z,joint.getW(near));
    way.set(x+.5*speck(i,4)-.25,y+.5*speck(i,5)-.25,z+.5*speck(i,6)-.25).addScaledVector(up,.55).normalize();
    // Turned any way round, or none would show at the edge.
    side.crossVectors(up,way).normalize().applyAxisAngle(way,Math.PI*speck(i,7)).multiplyScalar(wide);
    tip.copy(root).addScaledVector(way,long*(.7+.6*speck(i,8)));
    root.addScaledVector(up,-.3*wide);
    [root.clone().add(side),root.clone().sub(side),tip].forEach((spot,k)=>{
      spot.toArray(spots,9*i+3*k);
      up.toArray(normals,9*i+3*k);
      const light=(k===2 ? 1.25 : .8)*(.85+.3*speck(i,9));
      colors.set([color.getX(near)*light,color.getY(near)*light,color.getZ(near)*light],9*i+3*k);
      joints.set([joint.getX(near),joint.getY(near),joint.getZ(near),joint.getW(near)],12*i+4*k);
    });
    more.push(first+3*i,first+3*i+1,first+3*i+2,first+3*i,first+3*i+2,first+3*i+1);
  }
  const one=new THREE.BufferGeometry(), join=(old: THREE.BufferAttribute,added: Float32Array)=>{ const whole=new Float32Array(old.count*old.itemSize+added.length); whole.set(old.array.subarray(0,old.count*old.itemSize) as Float32Array); whole.set(added,old.count*old.itemSize); return new THREE.BufferAttribute(whole,old.itemSize); };
  one.setAttribute("position",join(position,spots));
  one.setAttribute("normal",join(normal,normals));
  one.setAttribute("color",join(color,colors));
  one.setAttribute("joint",join(joint,joints));
  one.setIndex([...index.array,...more]);
  return one;
}

/** Turns, in radians: up and down, round, and from side to side. */
export const TURNS=`
  mat3 across(float a){float s=sin(a),c=cos(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
  mat3 about(float a){float s=sin(a),c=cos(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
  mat3 beside(float a){float s=sin(a),c=cos(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
  `;

/** Many of one shape, each somewhere else. `place` says where one is, and `done` how many there are. */
export function flock(parent: THREE.Object3D,name: string,shape: THREE.BufferGeometry,material: THREE.Material,most: number) {
  const mesh=new THREE.InstancedMesh(shape,material,most), matrix=new THREE.Matrix4(), turned=new THREE.Quaternion(), way=new THREE.Euler(0,0,0,"YXZ"), spot=new THREE.Vector3(), size=new THREE.Vector3();
  mesh.name=name;
  mesh.count=0;
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  mesh.receiveShadow=true;
  parent.add(mesh);
  return {mesh,
    place(i: number,x: number,y: number,z: number,facing=0,scale=1,tips=0,leans=0) { mesh.setMatrixAt(i,matrix.compose(spot.set(x,y,z),turned.setFromEuler(way.set(tips,facing,leans)),size.setScalar(scale))); },
    done(many: number) {
      mesh.count=many;
      mesh.visible=many>0;
      if (many) mesh.instanceMatrix.needsUpdate=true;
    },
  };
}

/** The shortest way round from one direction to another, in radians. */
export const between=(from: number,to: number)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
