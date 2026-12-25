// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Plume: the forest lets go of its seeds. The air is so thick that they are
// lighter than it, so they fall up.
import * as THREE from "three";
import { rise } from "../worlds/painter.ts";
import { looseSeed } from "../worlds/plume/vine.ts";
import { counter, flecks, flock, sparks } from "./stage.ts";
import type { Maker } from "./stage.ts";

/** More than are ever in the air near one place. */
const MOST=48;

export const seeds: Maker=({group,height,sound,phone})=>{
  const follow=flock(group,()=>new THREE.Object3D()), caught=sparks(group,0xffe08a), more=counter();
  const cloud=flecks(group,{many:phone ? 260 : 700,color:0xfff0b8,size:.085,going:[.12,1.5,.08],wide:60,high:26,wander:1.1});
  // They are all alike, so they are drawn at once.
  const {geometry,material,castShadow}=looseSeed(), herd=new THREE.InstancedMesh(geometry,material,MOST);
  herd.castShadow=castShadow;
  herd.frustumCulled=false;
  group.add(herd);
  let note=0;
  return (event,now,strong)=>{
    const {focus,dt,time}=now, {all,gone}=follow(event.motes,now), got=more(event);
    for (const {thing,x,z,up,age,mote} of all) {
      const sway=time*1.4+mote[0]*2;
      thing.position.set(x+.1*Math.sin(sway),height(x,z)+up+.07*Math.sin(sway*1.3),z+.1*Math.cos(sway));
      thing.rotation.set(.16*Math.sin(sway),sway*.4,.16*Math.cos(sway));
      thing.scale.setScalar(rise(0,.8,age)*strong);
      thing.updateMatrix();
    }
    herd.count=Math.min(MOST,all.length);
    for (let i=0;i<herd.count;i++) herd.setMatrixAt(i,all[i]!.thing.matrix);
    herd.instanceMatrix.needsUpdate=true;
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
