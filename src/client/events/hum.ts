// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Umbra: something out there hums, and every note is a ring on the ground.
// Whatever it is cannot be seen, but a ring has a middle.
import * as THREE from "three";
import { rise } from "../worlds/painter.ts";
import type { Stage } from "../worlds/painter.ts";
import { matte, put, rock, painted } from "../worlds/props.ts";
import { cry } from "../worlds/umbra/waves.ts";
import { counter, loudness, sparks } from "./stage.ts";
import type { Maker } from "./stage.ts";

/** How fast a note goes, how far, and how often there is one. The server says when. */
const FAST=13, REACH=44, BEAT=2.6;
/** One small tune, over and over. */
const TUNE=[147,165,196,165,220,196,165,147];
const ROUND=96;

/** A ring of light that can be laid over uneven ground. */
function ringOn(height: Stage["height"]) {
  const shape=new THREE.BufferGeometry(), clear: number[]=[], faces: number[]=[];
  for (let i=0;i<=ROUND;i++) {
    // Sharp in front and long behind, so that a glance says which way it goes.
    clear.push(1,1,1,0, 1,1,1,1, 1,1,1,0);
    if (i<ROUND) for (const k of [0,1]) { const a=3*i+k, b=a+3; faces.push(a,b,a+1, b,b+1,a+1); }
  }
  shape.setAttribute("position",new THREE.BufferAttribute(new Float32Array(9*(ROUND+1)),3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(clear,4));
  shape.setIndex(faces);
  const mesh=new THREE.Mesh(shape,new THREE.MeshBasicMaterial({color:0xbfe4ff,vertexColors:true,transparent:true,side:THREE.DoubleSide,depthWrite:false,fog:false}));
  mesh.frustumCulled=false;
  return {mesh,lay(x: number,z: number,out: number,strong: number) {
    mesh.visible=strong>.01;
    if (!mesh.visible) return;
    mesh.material.opacity=Math.min(1,strong);
    const spots=shape.attributes.position as THREE.BufferAttribute;
    for (let i=0;i<=ROUND;i++) {
      const turn=2*Math.PI*i/ROUND;
      [Math.max(0,out-1.5),out,out+.16].forEach((away,k)=>{
        const px=x+away*Math.sin(turn), pz=z+away*Math.cos(turn);
        spots.setXYZ(3*i+k,px,height(px,pz)+.09,pz);
      });
    }
    spots.needsUpdate=true;
  }};
}

/** What it was: a small round stone, very pleased with itself, until somebody looks. */
export function hummer() {
  const one=new THREE.Group();
  put(one,rock(.24,9,{color:0x4c4458,top:0x8a7fa6,cut:.2,detail:3}),painted(),0,.2,0);
  for (const side of [-1,1]) put(one,new THREE.SphereGeometry(.032,10,8),matte(0xd6f0ff,{emissive:0x9fd4ff,emissiveIntensity:1.6}),.08*side,.27,.2);
  const mouth=put(one,new THREE.TorusGeometry(.035,.011,6,14),matte(0x120d18),0,.17,.225);
  mouth.castShadow=false;
  return one;
}

export const hum: Maker=({group,height,sound})=>{
  const rings=Array.from({length:5},()=>ringOn(height)), it=hummer(), caught=sparks(group,0xbfe4ff), more=counter();
  for (const {mesh} of rings) group.add(mesh);
  group.add(it);
  it.visible=false;
  /** Seconds since the last note, and which one it was. */
  let since=0, note=0, wait=Infinity, x=NaN, z=0, met=9, metX=0, metZ=0;
  return (event,now,strong)=>{
    const {focus,dt,still}=now, [mote]=event.motes, got=more(event);
    if (got) {
      // It is where the last ring began. Now it can be seen, and it stops.
      met=0; metX=x; metZ=z;
      it.rotation.y=Math.atan2(focus.x-x,focus.z-z);
      caught.burst(x,height(x,z)+.3,z,18);
      sound.tone(330,.12,.05,"triangle",330);
      sound.tone(247,.5,.045,"triangle",131,.14);
    }
    met+=dt;
    it.visible=met<2.6;
    if (it.visible) {
      const down=rise(1.7,2.6,met), hop=still ? 0 : Math.max(0,Math.sin(Math.min(met,.6)/.6*Math.PI))*.7;
      it.position.set(metX,height(metX,metZ)+hop-.6*down,metZ);
    }
    caught.fly(dt);
    since+=dt;
    if (mote) {
      const next=mote[3];
      // The wait goes up again each time it hums.
      if (next>wait+400 || Number.isNaN(x)) {
        since=Number.isNaN(x) ? BEAT-next/1000 : 0;
        x=mote[1]; z=mote[2];
        const away=Math.hypot(x-focus.x,z-focus.z), loud=.2+.8*loudness(away,70), hz=TUNE[note++%TUNE.length]!;
        sound.tone(hz,1.9,.085*loud*strong,"sine",hz*1.01);
        sound.tone(hz*2,1.3,.02*loud*strong,"sine",hz*2);
        // In the dark it lights what it passes, as every sound here does.
        cry(x,z,REACH*.8,.75*strong);
      }
      wait=next;
    }
    rings.forEach((ring,i)=>{
      if (Number.isNaN(x) || !mote) return ring.lay(0,0,0,0);
      // For anyone who asked for less motion: rings that stay, brighter toward the middle.
      if (still) return ring.lay(mote[1],mote[2],5+7*i,strong*(.95-.17*i));
      const out=(since+BEAT*i)*FAST;
      ring.lay(x,z,out,i>1 || (i && (since+BEAT*i)*FAST>REACH) ? 0 : strong*1.1*(1-out/REACH));
    });
  };
};
