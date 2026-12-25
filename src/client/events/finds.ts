// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the great events of the far worlds give, and the three who came to watch.
import * as THREE from "three";
import type { Companion } from "../worlds/painter.ts";
import { limb, matte, painted, put } from "../worlds/props.ts";
import { leaves } from "../worlds/cover.ts";
import { sail, sailcloth } from "../worlds/sailcloth.ts";
import { hummer } from "./hum.ts";

const make=(fill: (group: THREE.Group) => void)=>()=>{ const group=new THREE.Group(); fill(group); return group; };

export const finds: Record<string, () => THREE.Object3D>={
  sailscrap:make(group=>{
    // Torn along one side, with its great rib whole, and a silver twig that would not let go.
    const scrap=new THREE.Group(), bark=matte(0xa9a4a0,{roughness:.62});
    put(scrap,sail(5,true),sailcloth()).scale.x=1.25;
    put(scrap,limb([[-.02,-.1,-.05],[0,.3,-.03],[.01,.62,-.09],[.09,.8,-.12]],.017,.004,5,7),bark);
    put(scrap,limb([[0,.34,-.03],[.09,.47,-.06],[.13,.6,-.06]],.009,.002,4,4),bark);
    scrap.scale.setScalar(.42);
    scrap.position.y=-.2;
    scrap.rotation.set(-.1,0,.22);
    group.add(scrap);
  }),
  upseed:make(group=>{
    const gold=matte(0xffe9a0,{emissive:0xffc850,emissiveIntensity:.8,roughness:.4}), hair=matte(0xfff6dc,{emissive:0xfff0c0,emissiveIntensity:.3});
    put(group,new THREE.SphereGeometry(.055,14,10),gold,0,.07,0).scale.y=1.4;
    for (let i=0;i<13;i++) {
      const turn=i*2.4, arm=put(group,new THREE.CylinderGeometry(.002,.002,.2,3,1,true),hair,.05*Math.sin(turn),-.07,.05*Math.cos(turn));
      arm.rotation.set(-.5*Math.cos(turn),0,.5*Math.sin(turn));
      put(group,new THREE.IcosahedronGeometry(.016,0),hair,.1*Math.sin(turn),-.16,.1*Math.cos(turn));
    }
  }),
  wrongflower:make(group=>{
    const look=painted({side:THREE.DoubleSide,roughness:.55});
    put(group,new THREE.CylinderGeometry(.007,.01,.2,6),matte(0x5b8f42),0,-.08,0);
    const head=new THREE.Group();
    // Half of it dressed for spring, and half for winter.
    head.add(new THREE.Mesh(leaves({count:8,long:.14,wide:.08,rise:.3,root:0xc2476f,tip:0xffb3cf,belly:.6}),look),new THREE.Mesh(leaves({count:6,long:.1,wide:.05,rise:.62,root:0x86c4f0,tip:0xffffff,belly:.4,seed:5}),look));
    put(head,new THREE.SphereGeometry(.026,10,8),matte(0xffd34a),0,.03,0);
    head.position.y=.03;
    head.rotation.x=.75;
    group.add(head);
  }),
  hummer:make(group=>{ const one=hummer(); one.scale.setScalar(.52); one.position.y=-.1; group.add(one); }),
  lateletter:make(group=>{
    put(group,new THREE.BoxGeometry(.32,.21,.012),matte(0xf6eeda));
    for (let i=0;i<9;i++) for (const y of [-.1,.1]) put(group,new THREE.BoxGeometry(.024,.013,.015),matte(i%2 ? 0xd9952f : 0x3f6fb8),-.144+.036*i,y,0).rotation.z=.4;
    put(group,new THREE.BoxGeometry(.05,.062,.004),matte(0x3f6fb8),.11,.05,.008);
    put(group,new THREE.CircleGeometry(.017,14),matte(0xf0c46a),.11,.05,.0105);
    // Two postmarks, one from each side.
    for (const [x,y,color] of [[.045,.05,0x33507a],[.075,-.02,0xa8552a]] as const) put(group,new THREE.TorusGeometry(.03,.0035,5,20),matte(color),x,y,.008);
    for (const [y,wide] of [[.01,.13],[-.02,.1],[-.05,.12]] as const) put(group,new THREE.BoxGeometry(wide,.007,.003),matte(0x4a5a7a),-.13+wide/2,y,.007);
    group.rotation.set(-.15,.2,.1);
  }),
  lampword:make(group=>{
    const brass=matte(0xc9953e,{metalness:.55,roughness:.35});
    put(group,new THREE.CylinderGeometry(.07,.085,.03,18),brass,0,-.13,0);
    put(group,new THREE.CylinderGeometry(.065,.065,.15,18,1,true),matte(0xffe6b0,{transparent:true,opacity:.4,roughness:.1,side:THREE.DoubleSide,depthWrite:false}),0,-.04,0);
    put(group,new THREE.OctahedronGeometry(.036),matte(0xffd884,{emissive:0xffb03a,emissiveIntensity:2.4}),0,-.04,0).scale.y=1.7;
    for (let i=0;i<4;i++) put(group,new THREE.CylinderGeometry(.004,.004,.15,5),brass,.067*Math.sin(i*1.571+.4),-.04,.067*Math.cos(i*1.571+.4));
    put(group,new THREE.ConeGeometry(.08,.06,18),brass,0,.065,0);
    put(group,new THREE.TorusGeometry(.035,.006,7,18),brass,0,.125,0);
  }),
};

function beetle(color: number) {
  const one=new THREE.Group(), shell=matte(color,{roughness:.25,metalness:.25}), dark=matte(0x1a1716), arms: THREE.Object3D[]=[];
  put(one,new THREE.SphereGeometry(.12,14,10),shell,0,.13,-.03).scale.set(1,.8,1.2);
  put(one,new THREE.BoxGeometry(.006,.02,.24),dark,0,.222,-.05);
  put(one,new THREE.SphereGeometry(.062,12,9),dark,0,.14,.125);
  for (const side of [-1,1]) {
    put(one,new THREE.SphereGeometry(.018,8,6),matte(0xfff2d0,{emissive:0xffe0a0,emissiveIntensity:.4}),.034*side,.165,.172);
    for (const z of [-.08,.03]) put(one,new THREE.CylinderGeometry(.008,.006,.13,4),dark,.12*side,.05,z).rotation.z=.5*side;
    const arm=new THREE.Group();
    put(arm,new THREE.CylinderGeometry(.009,.007,.13,5),dark,0,.055,0);
    arm.position.set(.07*side,.12,.13);
    one.add(arm);
    arms.push(arm);
  }
  return {one,arms};
}

export const companions: Record<string, () => Companion>={
  /** They run after you in a row, sit down when you stop, and clap, whatever it was. */
  frontrow() {
    const group=new THREE.Group(), three=[0x2f8f6a,0xb0452f,0x3f6fb8].map((color,i)=>{
      const one=beetle(color);
      one.one.position.x=.32*(i-1);
      group.add(one.one);
      return one;
    });
    return {group,fly:0,side:1.05,tick(t,moving) {
      three.forEach(({one,arms},i)=>{
        const own=t*(moving ? 17 : 9)+i*1.7, clap=!moving && Math.sin(t*.9+i*.35)>-.2;
        one.position.y=moving ? .02*Math.abs(Math.sin(own)) : 0;
        one.rotation.x=moving ? 0 : -.32;
        arms.forEach((arm,k)=>{ arm.rotation.set(.5,0,(k ? 1 : -1)*(clap ? -.1+.42*Math.abs(Math.sin(own)) : .5)); });
      });
    }};
  },
};
