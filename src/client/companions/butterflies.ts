// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A ribbon of three butterflies: a monarch, a blue one, and a rose one with
// tails. Each has four wings with veins, a dark border, and spots, so that one
// also knows them apart without colors.
import * as THREE from "three";
import { cord, loft } from "../worlds/loft.ts";
import { oneBody } from "../worlds/one-body.ts";
import type { Companion, Grounds } from "../worlds/painter.ts";
import { phone } from "../worlds/painter.ts";
import { matte, painted, put } from "../worlds/props.ts";
import { flutter, roomy } from "./flutter.ts";

/** One kind: what its wings look like, and how long the tails on them are. */
interface Kind { wing: number; root: number; border: number; spot: number; veins: number; edge: number; tail: number }
export const KINDS: readonly Kind[]=[
  {wing:0xff8a1c,root:0xd9650c,border:0x17100c,spot:0xfff4dc,veins:.85,edge:.17,tail:0},
  {wing:0x3d9bff,root:0x7fd2ff,border:0x0d1220,spot:0xdff2ff,veins:.18,edge:.24,tail:0},
  {wing:0xff8fc4,root:0xffd3e6,border:0x4b1733,spot:0xffe9a6,veins:.4,edge:.1,tail:.55},
];
const soft=THREE.MathUtils.smoothstep;
/** How far a wing reaches from its root, by the angle from straight ahead, both as shares: the front wing is long and pointed, the back one round. */
const FRONT=[.3,.62,.98,1,.86,.7,.55], BACK=[.5,.66,.74,.76,.74,.66,.4];
/** From which angle to which each goes, and how long it is, in meters. */
const WINGS=[{reach:FRONT,from:.35,to:1.72,long:.142,rise:.0012,back:false},{reach:BACK,from:1.5,to:2.86,long:.118,rise:0,back:true}] as const;

/** One wing on the right side, lying flat, with its root at the middle. */
function wing({reach,from,to,long,rise,back}: typeof WINGS[number],kind: Kind) {
  const steps=phone ? 14 : 26, rings=phone ? 6 : 11, shape=new THREE.PlaneGeometry(1,1,steps,rings), spots=shape.attributes.position!, shades=new Float32Array(3*spots.count);
  const tint=new THREE.Color(), inside=new THREE.Color(kind.wing), root=new THREE.Color(kind.root), border=new THREE.Color(kind.border), dot=new THREE.Color(kind.spot);
  for (let i=0;i<spots.count;i++) {
    const along=spots.getX(i)+.5, out=.5-spots.getY(i), place=along*(reach.length-1), at=Math.min(reach.length-2,Math.floor(place)), share=soft(place-at,0,1);
    const scallop=1+.028*Math.cos(along*7*2*Math.PI), tail=back ? kind.tail*Math.exp(-(((along-.62)/.055)**2)) : 0;
    const far=long*out*((reach[at]!*(1-share)+reach[at+1]!*share)*scallop+tail*out**5), angle=from+(to-from)*along;
    // Wings are not flat: they bend a little up between the veins and down at the edge.
    spots.setXYZ(i,Math.sin(angle)*far,rise+.004*Math.sin(out*Math.PI)-.004*out**3,Math.cos(angle)*far);
    const vein=soft(Math.abs(Math.cos(along*7*Math.PI)),.9,.99)*kind.veins*soft(out,.1,.3), rim=soft(out,1-kind.edge-.05,1-kind.edge+.02);
    const spotted=soft(Math.cos(along*14*Math.PI),.1,.5)*(1-soft(Math.abs(out-(1-kind.edge*.48)),kind.edge*.14,kind.edge*.3));
    tint.copy(root).lerp(inside,soft(out,.05,.6)).lerp(border,Math.max(vein,rim)).lerp(dot,spotted);
    shades.set([tint.r,tint.g,tint.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  return shape;
}

export function butterfly(kind: Kind) {
  const one=new THREE.Group(), fur=matte(0x241a14,{roughness:.9}), scales=painted({side:THREE.DoubleSide,roughness:.62,emissive:kind.wing,emissiveIntensity:.13});
  put(one,loft([[.034,.0025],[.03,.0052],[.021,.0045],[.014,.0072],[0,.0068],[-.008,.0045],[-.03,.0052],[-.052,.0022]].map(([z,wide])=>({at:[0,0,z!],wide:wide!,high:wide!})),{around:phone ? 6 : 9}),fur);
  const wings=[-1,1].map(side=>{
    const hinge=new THREE.Group();
    hinge.position.set(side*.004,.004,0);
    for (const look of WINGS) {
      const shape=wing(look,kind);
      if (side<0) { shape.scale(-1,1,1); shape.computeVertexNormals(); }
      put(hinge,shape,scales);
    }
    put(one,cord([[.002,.002,.032],[.012,.012,.056],[.024,.017,.082]].map(([x,y,z])=>new THREE.Vector3(side*x!,y,z)),.0009,{steps:5,around:3}),fur);
    put(one,new THREE.SphereGeometry(.0023,5,4),fur,side*.024,.017,.082);
    one.add(hinge);
    return {hinge,side};
  });
  return {one,wings};
}

export function butterflies(grounds: Grounds): Companion {
  const group=new THREE.Group(), flock=KINDS.map((kind,i)=>({...butterfly(kind),...flutter(i,KINDS.length,{wide:.72,high:1.2,turns:.13,sits:9,flies:7},grounds),beat:i*2,i}));
  for (const {one} of flock) group.add(one);
  roomy(oneBody(group),.9,2.2);
  return {group,fly:0,side:0,tick() {},lives(now) {
    const {owner,dt,time,still}=now;
    const floor=grounds.ground(owner.x,owner.z);
    group.position.set(owner.x,floor,owner.z);
    for (const each of flock) {
      const {one,wings,me,i}=each;
      each.fly(now);
      const climbs=THREE.MathUtils.clamp(me.going.y,-1,1);
      each.beat+=dt*(still ? 5 : 50+22*climbs+10*Math.sin(time*2.3+i*2));
      // Down on the ground it folds its wings over its back, and opens them now and then to warm them.
      const air=.42+.82*Math.sin(each.beat), rests=1.32-1.02*soft(Math.sin(time*(still ? 0 : .9)+i*1.7),.2,.9), lift=air+(rests-air)*me.down;
      for (const {hinge,side} of wings) hinge.rotation.z=side*lift;
      one.position.set(me.at.x-owner.x,me.at.y-floor+.012*me.down-(still ? 0 : .016*Math.sin(each.beat)*(1-me.down)),me.at.z-owner.z);
      one.rotation.set(-.42*(1-me.down)-.3*climbs*(1-me.down),me.way,0,"YXZ");
    }
  }};
}
