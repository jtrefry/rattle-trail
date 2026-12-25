// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Plume: the forest lets go of its seeds. The air is so thick that they are
// lighter than it, so they fall up.
import * as THREE from "three";
import { rise } from "../worlds/painter.ts";
import { matte, put } from "../worlds/props.ts";
import { counter, flecks, flock, sparks } from "./stage.ts";
import type { Maker } from "./stage.ts";

/** A seed, and the hairs that carry it. They hang below, because that is where the air comes from. */
function seed() {
  const one=new THREE.Group(), glow=matte(0xffe9a0,{emissive:0xffc850,emissiveIntensity:1.1,roughness:.4}), hair=matte(0xfff6dc,{emissive:0xfff0c0,emissiveIntensity:.5});
  put(one,new THREE.SphereGeometry(.13,14,10),glow,0,.12,0).scale.set(1,1.35,1);
  put(one,new THREE.ConeGeometry(.05,.16,8),matte(0x7a5a2c),0,.35,0);
  for (let i=0;i<11;i++) {
    const turn=2*Math.PI*i/11, arm=put(one,new THREE.CylinderGeometry(.005,.005,.46,3,1,true),hair,.13*Math.sin(turn),-.2,.13*Math.cos(turn));
    arm.rotation.set(-.55*Math.cos(turn),0,.55*Math.sin(turn));
    arm.castShadow=false;
    const tuft=put(one,new THREE.IcosahedronGeometry(.045,0),hair,.26*Math.sin(turn),-.4,.26*Math.cos(turn));
    tuft.castShadow=false;
  }
  return one;
}

export const seeds: Maker=({group,height,sound,phone})=>{
  const follow=flock(group,seed), caught=sparks(group,0xffe08a), more=counter();
  const cloud=flecks(group,{many:phone ? 260 : 700,color:0xfff0b8,size:.085,going:[.12,1.5,.08],wide:60,high:26,wander:1.1});
  let note=0;
  return (event,now,strong)=>{
    const {focus,dt,time}=now, {all,gone}=follow(event.motes,now), got=more(event);
    for (const {thing,x,z,up,age,mote} of all) {
      const sway=time*1.4+mote[0]*2;
      thing.position.set(x+.1*Math.sin(sway),height(x,z)+up+.07*Math.sin(sway*1.3),z+.1*Math.cos(sway));
      thing.rotation.set(.16*Math.sin(sway),sway*.4,.16*Math.cos(sway));
      thing.scale.setScalar(rise(0,.8,age)*strong);
    }
    if (got) for (const {x,z,up} of gone) if (Math.hypot(x-focus.x,z-focus.z)<4) {
      caught.burst(x,height(x,z)+up,z);
      [784,988,1319].forEach((hz,i)=>sound.tone(hz,.28,.035,"triangle",hz,.06*i));
    }
    cloud(now,focus.y-1.4,.85*strong);
    caught.fly(dt);
    note-=dt;
    // Each one that lets go makes a small note, and every note goes up.
    if (note<=0) {
      note=.35+.5*Math.random();
      const hz=[523,587,659,784,880][Math.floor(5*Math.random())]!;
      sound.tone(hz,.5,.009*strong,"sine",hz*1.5);
    }
  };
};
