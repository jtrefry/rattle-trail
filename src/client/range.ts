// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";
import { makeFlame } from "./flame.ts";

type Place = [x: number, y: number, z: number];

export function cookstove(cabin: THREE.Object3D) {
  const stove=new THREE.Group();
  stove.position.set(1.35,.08,-.55);
  cabin.add(stove);
  const iron=new THREE.MeshStandardMaterial({color:0x323737,metalness:.55,roughness:.57});
  const steel=new THREE.MeshStandardMaterial({color:0x767972,metalness:.66,roughness:.45});
  const copper=new THREE.MeshStandardMaterial({color:0xbc8249,metalness:.55});
  const coals=new THREE.MeshBasicMaterial({color:0xff7829});
  function part(shape: THREE.BufferGeometry,mat: THREE.Material,x: number,y: number,z: number) {
    const mesh=new THREE.Mesh(shape,mat);
    mesh.position.set(x,y,z);
    mesh.castShadow=true;
    stove.add(mesh);
    return mesh;
  }
  const box=(w: number,h: number,d: number,mat: THREE.Material,...pos: Place)=>part(new THREE.BoxGeometry(w,h,d),mat,...pos);
  const round=(r: number,h: number,mat: THREE.Material,...pos: Place)=>part(new THREE.CylinderGeometry(r,r,h,20),mat,...pos);
  for (const x of [-.43,.43]) for(const z of [-.26,.26]) round(.052,.21,iron,x,.1,z);
  box(1,.59,.64,iron,0,.47,0);
  for(const y of [.18,.75]) box(1.1,.066,.73,steel,0,y,0);
  box(.72,.36,.04,steel,0,.46,.332);
  box(.61,.26,.05,coals,0,.46,.34);
  const flame=makeFlame();
  flame.position.set(0,.46,.372);
  flame.scale.set(.82,.42,.6);
  stove.add(flame);
  for(let i=-3;i<=3;i++) box(.028,.31,.035,iron,i*.082,.46,.391);
  box(.14,.04,.06,copper,.4,.55,.37);
  round(.098,1.78,iron,.31,1.66,-.18);
  for(const y of [.83,1.56,2.47]) round(.115,.065,steel,.31,y,-.18);
  for(const x of [-.21,.24]) round(.19,.034,iron,x,.8,0);
  const pan=part(new THREE.CylinderGeometry(.254,.208,.071,24),steel,-.18,.86,.06);
  round(.24,.012,iron,-.18,.898,.06);
  box(.35,.045,.069,iron,-.56,.865,.06);
  // Enameled first-aid cup on its own bracket, away from the pan.
  box(.34,.035,.33,steel,.69,.76,.08);
  const enamel=new THREE.MeshStandardMaterial({color:0xe8e4cb});
  const mark=new THREE.MeshStandardMaterial({color:0x1e7965});
  part(new THREE.CylinderGeometry(.117,.085,.2,24),enamel,.69,.878,.08);
  round(.12,.014,copper,.69,.982,.08);
  round(.102,.014,mark,.69,.987,.08);
  box(.034,.115,.015,mark,.69,.89,.185);
  box(.106,.032,.015,mark,.69,.89,.185);
  part(new THREE.TorusGeometry(.067,.012,8,24),copper,.824,.898,.08);
  const meal=new THREE.Group();
  const flesh=new THREE.MeshStandardMaterial({color:0xed9965,roughness:.58});
  const fillet=new THREE.Mesh(new THREE.SphereGeometry(1,16,8),flesh);
  fillet.scale.set(.19,.036,.077);
  meal.add(fillet);
  meal.position.set(0,.059,0);
  pan.add(meal);
  return (active: boolean,t: number)=>{
    meal.visible=active;
    if (active) meal.rotation.y=.2+.04*Math.sin(t*9);
  };
}
