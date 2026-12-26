// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Six small things that were heard.
import * as THREE from "three";
import { speck } from "../painter.ts";
import { lump, matte, put } from "../props.ts";

const make=(fill: (group: THREE.Group) => void)=>()=>{ const group=new THREE.Group(); fill(group); return group; };

export const finds: Record<string, () => THREE.Object3D>={
  humshard:make(group=>{
    const look=matte(0x9fb4ff,{roughness:.08,transparent:true,opacity:.85,emissive:0x3b4fc0,emissiveIntensity:.6});
    [[0,.3,0],[.07,.2,.5],[-.06,.17,-.45]].forEach(([x,tall,lean],i)=>{
      const shard=put(group,new THREE.CylinderGeometry(.004,.034,tall!,6),look,x!,tall!/2-.13,.02*i);
      shard.rotation.z=-lean!;
    });
  }),
  quietmoss:make(group=>{
    const moss=matte(0x4f8069,{roughness:1});
    for (let i=0;i<9;i++) put(group,lump(.045+.03*speck(i,1),i+90,.2,1),moss,.1*Math.sin(i*2.4)*Math.sqrt(i/9),.02*speck(i,2),.1*Math.cos(i*2.4)*Math.sqrt(i/9));
    // Where the sound went in.
    put(group,new THREE.SphereGeometry(.026,10,8),matte(0x07060c),0,.07,.02);
  }),
  tappertoe:make(group=>{
    const horn=matte(0xd9c7ae,{roughness:.4});
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.12,.1,0),new THREE.Vector3(-.03,.06,0),new THREE.Vector3(.05,-.03,0),new THREE.Vector3(.06,-.13,0)]);
    put(group,new THREE.TubeGeometry(curve,18,.024,8),horn);
    put(group,new THREE.SphereGeometry(.045,12,9),matte(0x7a6470,{roughness:.5}),.06,-.14,0).scale.y=.7;
    put(group,new THREE.TorusGeometry(.027,.007,6,14),matte(0x5d4c57),-.03,.06,0).rotation.y=Math.PI/2;
  }),
  smallpipe:make(group=>{
    const stone=matte(0x8d8399,{side:THREE.DoubleSide,roughness:.6});
    put(group,new THREE.CylinderGeometry(.045,.055,.32,14,1,true),stone);
    put(group,new THREE.TorusGeometry(.047,.012,7,18),matte(0xb8adc2),0,.16,0).rotation.x=Math.PI/2;
    put(group,new THREE.BoxGeometry(.05,.03,.02),matte(0x0a0810),0,-.08,.048);
  }),
  lastlight:make(group=>{
    put(group,new THREE.SphereGeometry(.09,20,14),matte(0x120d18,{roughness:.1}));
    put(group,new THREE.TorusGeometry(.098,.01,8,36),matte(0xffb56b,{emissive:0xff6a20,emissiveIntensity:1.6}));
    put(group,new THREE.SphereGeometry(.02,10,8),matte(0xffffff,{emissive:0xffe2b0,emissiveIntensity:2}),.07,.07,0);
  }),
  lastnote:make(group=>{
    put(group,new THREE.CylinderGeometry(.085,.095,.23,18),matte(0xcfe6f0,{transparent:true,opacity:.28,roughness:.06}));
    put(group,new THREE.CylinderGeometry(.06,.06,.05,14),matte(0x7a5436),0,.135,0);
    // Rings, like the ones on the ground.
    for (let i=0;i<4;i++) put(group,new THREE.TorusGeometry(.018+.016*i,.0035,6,24),matte(0x7dffd6,{emissive:0x35e0ae,emissiveIntensity:1.4-.25*i}),0,-.03,0).rotation.x=Math.PI/2;
    put(group,new THREE.OctahedronGeometry(.013),matte(0xffffff,{emissive:0xaaffe6,emissiveIntensity:2}),0,-.03,0);
  }),
};
