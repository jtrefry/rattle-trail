// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Six small things from one whole year.
import * as THREE from "three";
import { speck } from "../painter.ts";
import { lump, matte, put } from "../props.ts";

const make=(fill: (group: THREE.Group) => void)=>()=>{ const group=new THREE.Group(); fill(group); return group; };

export const finds: Record<string, () => THREE.Object3D>={
  haulerwool:make(group=>{
    const wool=matte(0x8a6244,{roughness:1});
    for (let i=0;i<7;i++) put(group,new THREE.TorusGeometry(.05+.05*speck(i,1),.017,6,16),wool,.1*(speck(i,2)-.5),.1*(speck(i,3)-.5),.08*(speck(i,4)-.5)).rotation.set(3*speck(i,5),3*speck(i,6),0);
  }),
  snowseed:make(group=>{
    put(group,lump(.06,81,.15),matte(0x5b3d25),0,-.03,0).scale.y=1.5;
    for (let i=0;i<14;i++) {
      const down=put(group,new THREE.ConeGeometry(.012,.13,5),matte(0xf6fbff),.07*Math.sin(i*2.4),.06+.05*speck(i,2),.07*Math.cos(i*2.4));
      down.rotation.set(.8*Math.cos(i*2.4),0,-.8*Math.sin(i*2.4));
    }
  }),
  shortstraw:make(group=>{
    const straw=matte(0xe0bb5c);
    put(group,new THREE.CylinderGeometry(.02,.02,.24,10,1,true),straw,0,0,0).rotation.z=.5;
    put(group,new THREE.TorusGeometry(.022,.006,6,12),matte(0xb2452f),.025,-.045,0).rotation.set(Math.PI/2,.5,0);
  }),
  skyslice:make(group=>{
    [0x1d4f7c,0x3f86b4,0x86bfda,0xc6e6f2].forEach((color,i)=>put(group,new THREE.BoxGeometry(.26-.02*i,.055,.16),matte(color,{roughness:.1,transparent:true,opacity:.86}),.01*(i%2),-.085+.056*i,0));
    for (let i=0;i<8;i++) put(group,new THREE.SphereGeometry(.008,6,5),matte(0xffffff),.2*(speck(i,1)-.5),.2*(speck(i,2)-.5),.083);
  }),
  springstone:make(group=>{
    put(group,lump(.12,91,.2,3),matte(0x4b3f3a),0,0,0).scale.set(1.2,.7,1);
    for (let i=0;i<5;i++) put(group,new THREE.SphereGeometry(.022,8,6),matte(0xff9a4a,{emissive:0xff6a1f,emissiveIntensity:.9}),.1*Math.sin(i*2.4),.055,.07*Math.cos(i*2.4)).scale.y=.5;
  }),
  firstdrop:make(group=>{
    const water=matte(0x9fe0ff,{roughness:.03,transparent:true,opacity:.75,emissive:0x2f8fc0,emissiveIntensity:.5});
    put(group,new THREE.SphereGeometry(.09,20,14),water,0,-.04,0);
    put(group,new THREE.ConeGeometry(.072,.17,20,1,true),water,0,.1,0);
    // There is a flower in it, waiting.
    for (let i=0;i<5;i++) put(group,new THREE.SphereGeometry(.018,8,6),matte(0xffd45e),.026*Math.sin(i*1.257),-.04,.026*Math.cos(i*1.257));
  }),
};
