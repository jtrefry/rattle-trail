// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Six small things from both sides of the evening.
import * as THREE from "three";
import { speck } from "../painter.ts";
import { lump, matte, put } from "../props.ts";

const make=(fill: (group: THREE.Group) => void)=>()=>{ const group=new THREE.Group(); fill(group); return group; };

function jar(group: THREE.Group) {
  put(group,new THREE.CylinderGeometry(.09,.1,.22,16),matte(0xd6ecf4,{transparent:true,opacity:.3,roughness:.08}),0,0,0);
  put(group,new THREE.CylinderGeometry(.06,.06,.05,14),matte(0x8a5f3a),0,.13,0);
}

export const finds: Record<string, () => THREE.Object3D>={
  mirrorwing:make(group=>{
    const shell=put(group,new THREE.SphereGeometry(.13,18,12,0,Math.PI),matte(0xf2f5f8,{metalness:.95,roughness:.08}),0,0,0);
    shell.scale.set(.75,1.25,.5);
    put(group,new THREE.TorusGeometry(.12,.008,6,24),matte(0x9a6a4a,{metalness:.6,roughness:.3}),0,0,0).scale.set(.78,1.3,1);
  }),
  frostfern:make(group=>{
    put(group,new THREE.BoxGeometry(.2,.28,.05),matte(0xbfe0f0,{transparent:true,opacity:.35,roughness:.06}),0,0,0);
    for (let i=0;i<9;i++) for (const side of [-1,1]) {
      const leaf=put(group,new THREE.ConeGeometry(.009,.09-.007*i,4),matte(0xffffff,{emissive:0x9fd0ff,emissiveIntensity:.4}),side*(.035-.002*i),-.1+.023*i,0);
      leaf.rotation.z=-side*1.05;
    }
  }),
  sailseed:make(group=>{
    put(group,lump(.06,61,.2),matte(0x6b4a35),0,-.08,0).scale.y=1.5;
    const sail=put(group,new THREE.CircleGeometry(.12,14),matte(0x17131a,{side:THREE.DoubleSide,roughness:.4}),0,.08,0);
    sail.scale.set(.62,1.2,1);
    put(group,new THREE.CylinderGeometry(.005,.007,.26,5),matte(0xb7b1a8),0,.05,.004);
  }),
  flareglass:make(group=>{
    const glass=matte(0x4fae72,{transparent:true,opacity:.75,roughness:.05,emissive:0x1c5a34,emissiveIntensity:.5});
    put(group,lump(.12,71,.55,3),glass,0,0,0).scale.set(1.1,.7,.8);
    put(group,lump(.055,72,.5),glass,.13,.05,.02);
  }),
  icelens:make(group=>{
    const lens=put(group,new THREE.SphereGeometry(.13,24,16),matte(0xcfeaff,{transparent:true,opacity:.6,roughness:.03,emissive:0x2f6fa0,emissiveIntensity:.35}),0,0,0);
    lens.scale.z=.38;
    put(group,new THREE.TorusGeometry(.13,.014,8,28),matte(0x7fb0d6,{roughness:.2}),0,0,0);
  }),
  firststar:make(group=>{
    jar(group);
    for (let i=0;i<9;i++) put(group,new THREE.OctahedronGeometry(i ? .008 : .032),new THREE.MeshBasicMaterial({color:i ? 0xbfd4ff : 0xffffff}),.12*(speck(i,1)-.5)*(i ? 1 : 0),.15*(speck(i,2)-.5)*(i ? 1 : 0),.12*(speck(i,3)-.5)*(i ? 1 : 0));
  }),
};
