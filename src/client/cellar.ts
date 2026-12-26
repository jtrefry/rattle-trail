// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";
import { CABINS, PORCH_EDGE } from "../layout.ts";
import { hatch } from "../pack.ts";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Boxes of wood, iron, and brass. Each board gets a patch of the wood of its own, and `finish` joins them. */
export function carpentry(parent: THREE.Object3D,wood: THREE.Material,stone?: THREE.Material) {
  const iron=new THREE.MeshStandardMaterial({color:0x403a33,metalness:.72,roughness:.48});
  const brass=new THREE.MeshStandardMaterial({color:0xe7bb66,metalness:.4,roughness:.46,emissive:0x573615});
  const pieces=new Map<THREE.Material, THREE.BufferGeometry[]>();
  let serial=0;
  function box(mat: THREE.Material,x: number,y: number,z: number,w: number,h: number,d: number,tilt=0) {
    const geo=new THREE.BoxGeometry(w,h,d).rotateZ(tilt).translate(x,y,z);
    // Cut a different patch for each board and block, with the grain
    // following the longest dimension of posts and ladder rails.
    const uv=geo.attributes.uv!;
    const stonework=mat===stone;
    const u0=(++serial*.317)%1, v0=(serial*.671)%1;
    for(let i=0;i<uv.count;i++) {
      const upright=h>w || d>w && mat===wood;
      const u=upright ? uv.getY(i) : uv.getX(i);
      const v=upright ? uv.getX(i) : uv.getY(i);
      const span=stonework ? .46 : Math.min(.96,Math.max(w,h,d)*.24);
      uv.setXY(i,u0*(1-span)+u*span,v0*.75+v*(stonework ? .23 : .07));
    }
    if(!pieces.has(mat)) pieces.set(mat,[]);
    pieces.get(mat)!.push(geo);
  }
  function finish() {
    for (const [mat,list] of pieces) {
      const mesh=new THREE.Mesh(mergeGeometries(list),mat);
      mesh.castShadow=mesh.receiveShadow=true;
      parent.add(mesh);
      for (const part of list) part.dispose();
    }
  }
  return {iron,brass,wood,stone,box,finish};
}

export function trapdoor(group: THREE.Object3D,wood: THREE.Material) {
  const {box,finish,iron,brass}=carpentry(group,wood);
  const {x,z}=hatch;
  box(iron,x,.084,z,1.17,.018,1.17);
  for(let i=-2;i<=2;i++) box(wood,x+i*.215,.099,z,.208,.03,1.065);
  for(const side of [-1,1]) {
    box(iron,x,.125,z+side*.34,1.08,.025,.075);
    box(brass,x-.53,.145,z+side*.34,.068,.06,.14);
    box(brass,x+.36,.157,z+side*.095,.045,.083,.036);
  }
  box(brass,x+.36,.202,z,.05,.035,.225);
  box(wood,0,.165,PORCH_EDGE-.072,4.42,.12,.166);
  box(brass,0,.23,PORCH_EDGE-.025,4.4,.018,.055);
  finish();
}

// A cutaway room keeps both ladders visible at every camera angle.
export function cellarRoom(wood: THREE.Material,stone: THREE.Material) {
  const room=new THREE.Scene();
  room.background=new THREE.Color(0x0c1313);
  room.add(new THREE.HemisphereLight(0xfce1bf,0x877d69,1.35));
  const {box,finish,iron,brass}=carpentry(room,wood,stone);
  for(let i=-9;i<=9;i++) box(wood,0,-.075,i*.235,6,.15,.229);
  box(iron,0,-.19,0,6,.1,4.5);
  for(let i=0;i<8;i++) {
    for(let j=-3;j<=3;j++) box(stone,j*.97+(i%2)*.45,.183+i*.375,-2.35,.962,.367,.28);
    for(const side of [-1,1]) for(let j=-2;j<=2;j++)
      box(stone,side*3,.183+i*.375,j*.94,.28,.367,.93);
  }
  for (const x of [-2.75,0,2.75]) {
    box(wood,x,1.57,-2.05,.205,3.14,.185);
    for(const y of [.23,2.6]) box(iron,x,y,-2.05,.22,.09,.208);
  }
  box(wood,0,2.95,-2,5.8,.24,.25);
  CABINS.forEach((_,i)=>{
    const x=(i-(CABINS.length-1)/2)*2.92;
    for(const side of [-1,1]) {
      box(wood,x+side*.41,1.52,-1.84,.094,3.04,.134);
      for(let j=0;j<3;j++) box(iron,x+side*.41,.48+j*1.12,-2,.115,.06,.42);
    }
    for(let j=0;j<10;j++) box(wood,x,.23+j*.294,-1.84,.79,.068,.095);
    box(iron,x,2.88,-1.84,1.19,.085,.67);
    box(brass,x,2.83,-1.53,1.15,.03,.045);
    const glow=new THREE.PointLight(i ? 0xffb453 : 0xb5d7ff,7,5);
    glow.position.set(x,2.47,-1.34);
    room.add(glow);
  });
  for(const x of [-2.76,2.76]) {
    box(iron,x,1.68,-.12,.28,.4,.28);
    box(brass,x,1.68,.035,.19,.28,.04);
    const lamp=new THREE.PointLight(0xffb458,4.8,5);
    lamp.position.set(x*.87,1.69,.19);
    room.add(lamp);
  }
  finish();
  return room;
}
