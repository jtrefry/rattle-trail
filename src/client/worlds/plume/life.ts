// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything alive on Plume that is not a snake.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Companion, Creature, Now, Source } from "../painter.ts";
import { lump, matte, put } from "../props.ts";
import { weld } from "./flora.ts";

/** How far out the forest has breathed: 0 with the fog low, and 1 with it high. */
export const breathedOut=({there}: Pick<Now,"there">)=>THREE.MathUtils.clamp((22-(there.dials[0] ?? 22))/15,0,1);

/** One Drifter, five times as long as it is deep. `fine` is for one close by. */
export function drifterBody(fine: boolean): THREE.Group {
  const body=new THREE.Group(), skin=matte(0x9fb08a,{roughness:.55,emissive:0x4a5c34,emissiveIntensity:.35}), belly=matte(0xe6e2c0,{roughness:.6,emissive:0x8a8450,emissiveIntensity:.4});
  const gas=put(body,new THREE.SphereGeometry(1,fine ? 30 : 10,fine ? 18 : 6),skin);
  gas.scale.set(2.1,1.6,5.4);
  put(body,new THREE.SphereGeometry(1,fine ? 26 : 8,fine ? 12 : 4),belly,0,-.32,.2).scale.set(1.75,1.42,4.9);
  if (!fine) return body;
  // Seams, as on a balloon.
  for (let i=0;i<7;i++) {
    const z=-3.9+1.3*i, k=Math.sqrt(1-(z/5.4)**2);
    put(body,new THREE.TorusGeometry(1,.035,6,30),matte(0x74875f),0,0,z).scale.set(2.12*k,1.62*k,1);
  }
  // It combs the air with its lip.
  for (let i=0;i<13;i++) {
    const turn=(i-6)*.17;
    put(body,new THREE.CylinderGeometry(.025,.012,1.6+.5*Math.cos(turn),4),matte(0xf4eccb),1.35*Math.sin(turn),-1.75,4+.75*Math.cos(turn)).rotation.x=-.3;
  }
  for (const x of [-1,1]) put(body,new THREE.SphereGeometry(.16,10,8),matte(0x1c1a14,{roughness:.2}),x*1.28,-.15,4.05);
  return body;
}

/** It goes up with the wind and comes down with it, and is never in a hurry. */
export function drifter(): Creature {
  const object=new THREE.Group(), swims=weld(drifterBody(true)), fin=matte(0x82946b,{side:THREE.DoubleSide,roughness:.6});
  object.add(swims);
  const fins=[-1,1].map(side=>{
    const arm=new THREE.Group(), blade=put(arm,new THREE.CircleGeometry(1.5,14),fin,side*1.35,0,0);
    blade.scale.set(1,.55,1);
    blade.rotation.x=-Math.PI/2;
    arm.position.set(side*1.7,-.4,1.2);
    swims.add(arm);
    return arm;
  });
  const tail=put(swims,new THREE.CircleGeometry(1.7,14),fin,0,0,-6.2);
  tail.scale.set(.9,.8,1);
  tail.rotation.x=-Math.PI/2;
  return {object,move(now) {
    const {time}=now;
    swims.position.y=6+8*breathedOut(now)+.35*Math.sin(time*.5);
    swims.rotation.z=.09*Math.sin(time*.31);
    fins.forEach((arm,i)=>{ arm.rotation.z=(i ? 1 : -1)*(.15+.4*Math.sin(time*.8)); });
    tail.rotation.x=-Math.PI/2+.3*Math.sin(time*.8-1);
  }};
}

/** A blind crab, as wide as a table, that sweeps. */
export function snowherd(): Creature {
  const object=new THREE.Group(), shell=matte(0xcfc3ab,{roughness:.75}), leg=matte(0xa58f78), bristle=matte(0xf2ead6);
  put(object,lump(.95,81,.1,3),shell,0,.72,0).scale.set(1.15,.42,.85);
  // It carries a little of its own field about.
  put(object,lump(.6,82,.2),matte(0xf0e9d8),0,1.02,-.1).scale.set(1.2,.3,.9);
  for (let i=0;i<4;i++) put(object,new THREE.ConeGeometry(.05,.3,5),matte(0xd8b4cc),-.35+.24*i,1.3,-.1);
  const legs=Array.from({length:6},(_,i)=>{
    const side=i%2 ? 1 : -1, limb=new THREE.Group();
    put(limb,new THREE.CylinderGeometry(.07,.06,.75,6),leg,side*.28,.05,0).rotation.z=side*-1.1;
    put(limb,new THREE.CylinderGeometry(.06,.03,.7,6),leg,side*.68,-.14,0).rotation.z=side*.25;
    limb.position.set(side*.78,.55,-.5+.45*Math.floor(i/2));
    object.add(limb);
    return limb;
  });
  const brooms=[-1,1].map(side=>{
    const arm=new THREE.Group();
    put(arm,new THREE.CylinderGeometry(.08,.07,.8,6),leg,0,0,.35).rotation.x=Math.PI/2-.35;
    for (let i=0;i<9;i++) put(arm,new THREE.CylinderGeometry(.018,.008,.42,4),bristle,(i-4)*.075,-.36,.78).rotation.x=-.25;
    arm.position.set(side*.55,.6,.55);
    object.add(arm);
    return arm;
  });
  return {object,move({time},pace) {
    const step=.3*Math.min(1,pace/.6);
    legs.forEach((limb,i)=>{ limb.rotation.y=step*Math.sin(time*5+(i%3)*2.1); });
    brooms.forEach((arm,i)=>{ arm.rotation.y=.5*Math.sin(time*2.4+i*Math.PI); });
  }};
}

/** Three bladders of clean air on one stem. Full, they float. Empty, they lie down. */
export function breathPod(): Source {
  const object=new THREE.Group(), skin=matte(0xbfe6c4,{transparent:true,opacity:.62,roughness:.15,emissive:0x4fa878,emissiveIntensity:.5});
  put(object,lump(.3,91,.25,1),matte(0x6f7a48),0,.05,0);
  const pods=Array.from({length:3},(_,i)=>{
    const thread=new THREE.Group(), turn=i*2.1, high=1.5+.42*i;
    put(thread,new THREE.CylinderGeometry(.015,.022,high,5),matte(0xa8b070),0,high/2,0);
    const bladder=put(thread,new THREE.SphereGeometry(.36,16,12),skin,0,high+.3,0);
    put(bladder,new THREE.SphereGeometry(.09,8,6),matte(0xfff1c4,{emissive:0xffd884,emissiveIntensity:1.1}),0,-.1,0);
    thread.rotation.order="YXZ";
    thread.rotation.y=turn;
    object.add(thread);
    return {thread,bladder};
  });
  let size=1, was: boolean | null=null;
  return {object,show(full,{dt,time}) {
    if (was===null) size=full ? 1 : 0;
    was=full;
    size+=((full ? 1 : 0)-size)*Math.min(1,dt*1.4);
    pods.forEach(({thread,bladder},i)=>{
      thread.rotation.x=.16+1.24*(1-size)+.05*Math.sin(time*.9+i*2+object.position.x);
      bladder.scale.set(.4+.6*size,(.2+.95*size),.4+.6*size);
    });
  }};
}

/** A small hunter that swims through the air with four broad fins. It is only here for shiny things. */
export function flit(): Companion {
  const group=new THREE.Group(), back=matte(0x3f8f86,{roughness:.35}), front=matte(0xf2e2b0), fin=matte(0x7fd0b8,{side:THREE.DoubleSide,transparent:true,opacity:.8});
  put(group,new THREE.SphereGeometry(.13,14,10),back).scale.set(.75,.7,1.6);
  put(group,new THREE.SphereGeometry(.11,12,8),front,0,-.03,.04).scale.set(.75,.7,1.5);
  for (const x of [-.06,.06]) put(group,new THREE.SphereGeometry(.035,8,6),matte(0x161410,{roughness:.1}),x,.05,.15);
  const fins=[0,1,2,3].map(i=>{
    const arm=new THREE.Group(), side=i%2 ? 1 : -1;
    const blade=put(arm,new THREE.CircleGeometry(.14,10),fin,side*.13,0,0);
    blade.rotation.x=-Math.PI/2;
    blade.scale.set(1,.6,1);
    arm.position.set(side*.07,.02,i<2 ? .08 : -.1);
    group.add(arm);
    return arm;
  });
  return {group,fly:1.25,side:.6,tick(t,moving) {
    fins.forEach((arm,i)=>{ arm.rotation.z=(i%2 ? 1 : -1)*.6*Math.sin(t*(moving ? 11 : 5)+(i<2 ? 0 : 1.4)); });
    group.rotation.x=.12*rise(-1,1,Math.sin(t*.7));
  }};
}
