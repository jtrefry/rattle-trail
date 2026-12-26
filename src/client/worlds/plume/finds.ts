// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Six small things that came down, and never quite landed.
import * as THREE from "three";
import { lump, matte, put, weld } from "../props.ts";

const make=(fill: (group: THREE.Group) => void)=>()=>{ const group=new THREE.Group(); fill(group); return weld(group); };
const TWO=THREE.DoubleSide;

export const finds: Record<string, () => THREE.Object3D>={
  driftdown:make(group=>{
    const fluff=matte(0xf6f2dc,{emissive:0x8a8458,emissiveIntensity:.25});
    put(group,lump(.05,83,.3),matte(0xb8c49a),0,-.05,0);
    for (let i=0;i<22;i++) {
      const turn=i*2.4, lean=.25+.9*(i/22), hair=put(group,new THREE.CylinderGeometry(.0025,.0045,.2,4),fluff,.09*Math.sin(turn)*lean,.05,.09*Math.cos(turn)*lean);
      hair.rotation.set(lean*Math.cos(turn),0,-lean*Math.sin(turn));
    }
  }),
  leafsail:make(group=>{
    const blade=put(group,new THREE.SphereGeometry(.16,14,8,0,2*Math.PI,0,.9),matte(0x86b04a,{side:TWO,roughness:.5}),0,-.05,0);
    blade.scale.set(.8,.9,1.25);
    for (let i=0;i<5;i++) put(group,new THREE.CylinderGeometry(.003,.004,.15,4),matte(0xd8e09a),(i-2)*.035,.055,0).rotation.x=Math.PI/2;
    put(group,new THREE.CylinderGeometry(.005,.008,.14,5),matte(0x7d7a4a),0,.02,-.17).rotation.x=1.1;
  }),
  combfan:make(group=>{
    for (let i=0;i<11;i++) {
      const lean=(i-5)*.2, long=.26-.0022*(i-5)**2;
      put(group,new THREE.CylinderGeometry(.004,.008,long,5),matte(i%2 ? 0xc56a4e : 0xe9a884),Math.sin(lean)*long/2,-.1+Math.cos(lean)*long/2,0).rotation.z=-lean;
    }
    put(group,new THREE.SphereGeometry(.035,10,8),matte(0x8c5a48),0,-.1,0);
  }),
  skydrop:make(group=>{
    put(group,new THREE.SphereGeometry(.13,22,16),matte(0xaedcf0,{transparent:true,opacity:.5,roughness:.03,emissive:0x2f7098,emissiveIntensity:.3}),0,0,0).scale.y=.9;
    put(group,new THREE.SphereGeometry(.03,10,8),matte(0xffffff,{emissive:0xffffff,emissiveIntensity:.5}),-.05,.05,.08);
    // A very small piece of sky, still in it.
    put(group,new THREE.SphereGeometry(.06,10,8),matte(0x4f9fd0,{transparent:true,opacity:.6}),.02,-.03,0).scale.y=.5;
  }),
  whistlestem:make(group=>{
    const pipe=put(group,new THREE.CylinderGeometry(.034,.028,.36,12,1,true),matte(0x9db562,{side:TWO,roughness:.4}),0,0,0);
    pipe.rotation.z=.5;
    for (let i=0;i<4;i++) put(pipe,new THREE.SphereGeometry(.009,7,5),matte(0x20200f),0,-.09+.055*i,.031);
    put(pipe,new THREE.TorusGeometry(.036,.008,6,16),matte(0xe9dc9a),0,.18,0).rotation.x=Math.PI/2;
  }),
  smallchute:make(group=>{
    for (let i=0;i<8;i++) {
      put(group,new THREE.SphereGeometry(.15,4,8,i*Math.PI/4,Math.PI/4,0,1.25),matte(i%2 ? 0xf3ead2 : 0xd2553d,{side:TWO}),0,.02,0);
      const turn=i*Math.PI/4, cord=put(group,new THREE.CylinderGeometry(.002,.002,.21,3),matte(0xe9dfc4),.07*Math.sin(turn),-.03,.07*Math.cos(turn));
      cord.rotation.set(.72*Math.cos(turn),0,-.72*Math.sin(turn));
    }
    put(group,new THREE.BoxGeometry(.05,.04,.04),matte(0x3f7a5c),0,-.13,0);
  }),
};
