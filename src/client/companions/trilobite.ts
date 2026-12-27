// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Trilly the trilobite, whose family has not been seen for 250 million years. A
// broad shield with two high eyes, ten ribs that slide over each other, a tail,
// and a pair of legs under each. It scuttles, and when nothing happens for a
// while it rolls itself up, as they all did.
import * as THREE from "three";
import { cord, loft } from "../worlds/loft.ts";
import { oneBody } from "../worlds/one-body.ts";
import type { Companion, Grounds } from "../worlds/painter.ts";
import { phone, speck } from "../worlds/painter.ts";
import { matte, painted, put } from "../worlds/props.ts";
import { roomy } from "./flutter.ts";
import { keepHeel } from "./heel.ts";
import type { Walker } from "./heel.ts";

/** How many ribs it has between its head and its tail, and how long each is, in meters. */
const RIBS=9, RIB=.027;
/** The head and the tail are longer. */
const HEAD=.115, TAIL=.075;
/** Half as wide as the head is, and how high the middle of its back. */
const WIDE=.13, HIGH=.056;
/** And so much larger than all that it is, or nobody would see its eyes. */
const SIZE=1.25;
/** After so many seconds of rest it rolls up, and it takes about so many to do it. */
const ROLLS_AFTER=9, ROLLS=1.1;
const SHELL=new THREE.Color(0x8d5a33), DARK=new THREE.Color(0x43281a), RIM=new THREE.Color(0xe0b67c);
const soft=THREE.MathUtils.smoothstep, clamp=THREE.MathUtils.clamp;

/** How high the back is across the body, from the middle to the edge: a high lobe, a furrow, and a flank that falls away. */
const across=(u: number)=>u<.32 ? 1-.3*(u/.32)**2 : .62+.1*soft(u,.32,.5)-.66*soft(u,.42,1.02);

/** A piece of the shell. `half` is how wide it is at each place from its front, 0, to its back, 1, and `over` how much higher than the back of the animal. */
function plate(front: number,back: number,half: (v: number) => number,over: (v: number,u: number) => number,sweep: number,seed: number) {
  const wide=phone ? 14 : 22, long=Math.max(3,Math.round((front-back)/(phone ? .014 : .008))), shape=new THREE.PlaneGeometry(1,1,wide,long), spots=shape.attributes.position!, shades=new Float32Array(3*spots.count), tint=new THREE.Color();
  for (let i=0;i<spots.count;i++) {
    const u=2*spots.getX(i), v=.5-spots.getY(i), far=Math.abs(u), w=half(v);
    // The edge bends down, so that nobody sees under it.
    const y=HIGH*across(far)*over(v,far)*Math.min(1,w/WIDE+.15)+.006;
    spots.setXYZ(i,u*w,y,front+(back-front)*v-sweep*far**2.4);
    const edge=Math.max(soft(far,.86,.97),soft(v,.82,.97)), groove=1-soft(Math.abs(far-.34),0,.07);
    tint.copy(SHELL).lerp(DARK,.75*groove+.35*speck(Math.round(far*9),seed*7+Math.round(v*3))).lerp(RIM,.75*edge);
    shades.set([tint.r,tint.g,tint.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  // What was the front of the sheet looks down now.
  shape.index!.array.reverse();
  shape.computeVertexNormals();
  return shape;
}

/** All of it, in as many parts as move by themselves. */
export function trilly() {
  const group=new THREE.Group(), horn=painted({roughness:.42}), leg=matte(0xd59a62,{roughness:.6}), parts: THREE.Group[]=[], legs: { hinge: THREE.Group; side: number; i: number }[]=[], feelers: THREE.Group[]=[];
  const part=()=>{ const one=new THREE.Group(); parts.push(one); group.add(one); return one; };

  const head=part();
  // From its middle joint forward: a half moon, with the forehead standing out in the middle.
  put(head,plate(HEAD,-.012,v=>WIDE*Math.sqrt(clamp(1-(1-v)**2.3,.004,1)),(v,u)=>(.35+.75*soft(v,0,.45))*(1+.3*(1-soft(u,.18,.34))*soft(v,.08,.3)*(1-soft(v,.7,.98))),.018,1),horn);
  for (const side of [-1,1]) {
    // The corners of the shield run out into two long spines.
    put(head,cord([[.118,.014,.012],[.139,.013,-.03],[.143,.011,-.085],[.136,.008,-.14]].map(([x,y,z])=>new THREE.Vector3(side*x!,y,z)),.0056,{steps:8,around:5}),matte(0xd9ab70,{roughness:.45}));
    // Eyes like small towers, which see everything around.
    put(head,loft([{at:[side*.06,.028,.05],wide:.014,high:.021},{at:[side*.062,.047,.048],wide:.013,high:.019},{at:[side*.061,.057,.047],wide:.009,high:.013}],{around:10,up:[0,0,1]}),matte(0x120f0e,{roughness:.1,emissive:0x2fbfae,emissiveIntensity:.035}));
    const feeler=new THREE.Group();
    feeler.position.set(side*.028,.016,HEAD-.012);
    put(feeler,cord([[0,0,0],[.02,.02,.05],[.052,.026,.105],[.095,.016,.15]].map(([x,y,z])=>new THREE.Vector3(side*x!,y,z)),.0026,{steps:10,around:4}),leg);
    head.add(feeler);
    feelers.push(feeler);
  }
  const width=(i: number)=>WIDE*(.97-.026*i-.0016*i*i);
  for (let i=0;i<=RIBS;i++) {
    const rib=i<RIBS ? part() : null, at=rib ?? part(), w=width(i);
    if (rib) put(rib,plate(RIB*.62,-RIB*.78,v=>w*(1-.03*v),v=>.93+.13*v,.02,i+2),horn);
    // The tail is one piece, and one still sees the ribs that it was made of.
    else put(at,plate(RIB*.6,-TAIL,v=>w*Math.sqrt(clamp(1-(v*1.0)**2.6,.004,1)),(v,u)=>(1-.72*v**1.6)*(1+.09*Math.sin(v*26)*(1-soft(u,.7,.95))),.006,20),horn);
    if (i<RIBS) for (const side of [-1,1]) {
      const hinge=new THREE.Group();
      hinge.position.set(side*.03,.02,0);
      put(hinge,cord([[0,0,0],[w*.45,-.002,.004],[w*.8,-.0125,.002],[w*1.07,-.0195,-.012]].map(([x,y,z])=>new THREE.Vector3(side*x!,y,z)),.0042,{steps:7,around:4}),leg);
      at.add(hinge);
      legs.push({hinge,side,i});
    }
  }
  return {group,parts,legs,feelers};
}

/** How far each part is behind the one before it, in meters. */
export const GAPS=[0,RIB*.95,...Array.from({length:RIBS},()=>RIB)];

export function trilobite({ground,water,free}: Grounds): Companion {
  const {group,parts,legs,feelers}=trilly(), me: Walker={x:0,z:0,vx:0,vz:0}, heel=keepHeel({side:.72,ahead:.35,leash:1.6,heavy:.13},free);
  const spine=parts.map(()=>new THREE.Vector3()), ways=parts.map(()=>0);
  roomy(oneBody(group),0,.6);
  group.scale.setScalar(SIZE);
  /** Along the bottom, or just under the surface: it is the only one of the ten that was born in the sea. */
  const floor=(x: number,z: number)=>Math.max(ground(x,z),(water(x,z) ?? -Infinity)-.09);
  let way=0, beat=0, curl=0;
  return {group,fly:0,side:0,tick() {},lives({owner,dt,time,still}) {
    const {rest,jumped}=heel(owner,me,dt);
    me.x+=me.vx*dt;
    me.z+=me.vz*dt;
    const pace=Math.hypot(me.vx,me.vz);
    if (jumped) way=owner.heading;
    else if (pace>.15) { const off=Math.atan2(me.vx,me.vz)-way; way+=Math.atan2(Math.sin(off),Math.cos(off))*(1-Math.exp(-dt*9)); }
    if (jumped) { ways.fill(way); curl=0; }
    curl+=clamp((rest>ROLLS_AFTER ? 1 : 0)-curl,-dt*2.5/ROLLS,dt/ROLLS);
    const rolled=soft(curl,0,1), turn=rolled*2*Math.PI*.86/parts.length;

    // The head goes first, and every part where the one before it has been.
    let pitch=0, lowest=Infinity;
    for (const [i,part] of parts.entries()) {
      if (!i) spine[0]!.set(me.x,floor(me.x,me.z),me.z);
      else {
        const before=spine[i-1]!, gap=GAPS[i]!*SIZE, off=ways[i-1]!-ways[i]!;
        ways[i]!+=Math.atan2(Math.sin(off),Math.cos(off))*Math.min(1,dt*(pace*18+1));
        pitch+=turn;
        const x=before.x-Math.sin(ways[i]!)*gap*Math.cos(pitch), z=before.z-Math.cos(ways[i]!)*gap*Math.cos(pitch);
        spine[i]!.set(x,rolled>0 ? THREE.MathUtils.lerp(floor(x,z),before.y-gap*Math.sin(pitch),rolled) : floor(x,z),z);
      }
      if (!i) ways[0]=way;
      const slope=i ? Math.atan2(spine[i-1]!.y-spine[i]!.y,Math.max(.001,Math.hypot(spine[i-1]!.x-spine[i]!.x,spine[i-1]!.z-spine[i]!.z))) : Math.atan2(floor(me.x+Math.sin(way)*.06,me.z+Math.cos(way)*.06)-floor(me.x-Math.sin(way)*.06,me.z-Math.cos(way)*.06),.12);
      part.position.copy(spine[i]!);
      part.rotation.set(-(1-rolled)*slope-rolled*pitch,ways[i]!,0,"YXZ");
      // Outside a bend there is more to cover, so the ribs slide apart.
      if (i && i<parts.length-1) part.scale.z=1+.9*rolled;
      lowest=Math.min(lowest,spine[i]!.y);
    }
    // Rolled up it lies on its back plates, and not in the ground.
    const lift=rolled*(spine[0]!.y-lowest);
    group.position.copy(spine[0]!);
    group.position.y+=lift+(still ? 0 : .002*Math.sin(beat*2)*Math.min(1,pace));
    for (const part of parts) part.position.sub(spine[0]!).divideScalar(SIZE);

    beat+=dt*(still ? 0 : Math.min(26,pace*11));
    for (const {hinge,side,i} of legs) {
      const step=beat-i*.75+(side>0 ? Math.PI : 0), goes=Math.min(1,pace*2);
      hinge.rotation.set(0,side*-.34*Math.sin(step)*goes,side*(.05*Math.max(0,Math.cos(step))*goes-1.1*rolled));
      hinge.scale.setScalar(1-.9*rolled);
    }
    for (const [i,feeler] of feelers.entries()) feeler.rotation.set(rolled*2.2+(still ? 0 : .16*Math.sin(time*2.3+i*2)),(still ? 0 : .22*Math.sin(time*1.7+i*1.3)),0);
  }};
}
