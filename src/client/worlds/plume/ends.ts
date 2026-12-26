// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where Plume ends. On the floor the roots of the next trees grow into each
// other, higher than anybody climbs, with the fog between them. Up on the roof
// the leaves come to an end. The last boughs hang out over nothing, and below
// them lies the fog, with the tops of other trees in it.
import { ragged } from "../ends.ts";
import type { Ends } from "../ends.ts";
import { hills, noise, phone, rise, speck } from "../painter.ts";
import type { Model, Now, Painter, Stage } from "../painter.ts";
import * as THREE from "three";
import { foliage, limb, matte, painted, put } from "../props.ts";
import { AIR, HEAVEN } from "../haze.ts";
import { ROOF, X, height } from "./ground.ts";

const FLOOR=["west","north","south"] as const, seed={west:3,east:6,north:11,south:16};
/** How much of a point along a side belongs to the roof: none on the floor. */
const roofed=(side: string,along: number)=>side==="east" ? 1 : side==="west" ? 0 : rise(ROOF-4,ROOF+26,along);

export const ends: Ends={
  rise(side,out,along) {
    const roof=roofed(side,along), n=seed[side];
    // Every root runs down to the edge as a ridge of its own.
    const rib=Math.abs(Math.sin(along/7.5+1.4*noise(along/19,n)+.05*out))**.7, bank=ragged(along,n)*(7.5*rise(0,17,out)+3.4*(1-rib)*rise(.4,5,out)*(1-rise(11,20,out)))+.5*hills(along/5,out/5)*rise(1,5,out);
    return bank*(1-roof)-roof*24*rise(.7,8,out+1.8*noise(along/7,n)*rise(0,2,out));
  },
  rows:[
    {kind:"great-root",sides:FLOOR,out:4.2,wander:.9,apart:10.5,sizes:[.8,1.35],wide:2.2,faces:true,where:x=>x<ROOF-14 ? 1 : 0},
    {kind:"trunk",sides:FLOOR,out:12,wander:2.5,apart:14,sizes:[.8,1.45],wide:5,where:x=>x<ROOF-12 ? 1 : 0},
    {kind:"trunk",sides:FLOOR,out:27,wander:5,apart:21,sizes:[1.1,1.7],wide:5,where:x=>x<ROOF-12 ? 1 : 0},
    {kind:"last-bough",sides:["east","north","south"],out:1.1,wander:.6,apart:6.2,sizes:[.8,1.5],wide:.4,faces:true,where:x=>x>ROOF+14 || x<8000 ? 1 : 0},
    {kind:"crown",sides:["east","north","south"],out:33,wander:9,apart:27,sizes:[4.2,5.8],wide:2,where:x=>x>ROOF+16 || x<8000 ? .8 : 0},
  ],
  grows:.5,
};

/** Roots as thick as a cottage, that have grown over one another. Its front is +z. */
const greatRoot=(seed: number): Model=>()=>{
  const all=(near: boolean)=>{
    const one=new THREE.Group(), skin=[matte(0x6d5238),matte(0x5a4530),matte(0x7a6244)], moss=painted();
    for (let i=0;i<4;i++) {
      const lean=(speck(i,seed)-.5)*5, tall=2.2+2.6*speck(i,seed+1)-.35*i, deep=1.5-.9*i, long=7.5+3*speck(i,seed+2), points: [number, number, number][]=[[-long,-1.2,deep-1.4],[-.5*long+lean,.62*tall,deep-.3*speck(i,5)],[lean*.6,tall,deep-1],[.55*long,.5*tall,deep-.4],[long,-1.3,deep-1.6]];
      put(one,limb(points,.95-.1*i,along=>.62-.2*Math.abs(along-.5),near ? 9 : 5,near ? (phone ? 14 : 22) : 8),skin[i%3]!);
      // Whatever lies still long enough here is a garden.
      if (near) for (let k=0;k<(phone ? 2 : 3);k++) put(one,foliage(.55+.35*speck(k,i+seed),k*3+i+seed*7,0x33491c,0x93ac48,{flat:.4,cards:10,detail:1}),moss,lean*.6+(k-1)*2.1,tall*(k===1 ? 1 : .86)+.42,deep-1+.12*k).castShadow=false;
    }
    return one;
  };
  const whole=all(true);
  whole.userData.far=all(false);
  return whole;
};

/** The end of a bough, with its leaves in the sun, and nothing under it. It hangs away from the world, whose side is +z. */
const lastBough=(seed: number): Model=>()=>{
  const all=(near: boolean)=>{
    const one=new THREE.Group(), wood=matte(0x5f4730), leafy=painted({side:THREE.DoubleSide,emissive:0x1d3a0c,emissiveIntensity:.3}), [dark,bright]=([[0x2c5a24,0x9cc850],[0x235030,0x74b45a],[0x3c5c20,0xc4cc58]] as const)[seed%3]!;
    for (let i=0;i<3;i++) {
      const way=(i-1)*.62+.3*(speck(i,seed)-.5), long=2.6+1.8*speck(i,seed+1), dips=1.1+1.6*speck(i,seed+2);
      const at=(share: number): [number, number, number]=>[long*share*Math.sin(way),.12+.5*Math.sin(Math.PI*Math.min(1,share*1.15))-dips*share*share,1-long*share*Math.cos(way)];
      put(one,limb([at(0),at(.35),at(.7),at(1)],.15,.03,near ? 6 : 3,near ? 8 : 3),wood);
      for (let k=0;k<4;k++) {
        const [x,y,z]=at(.42+.19*k);
        put(one,foliage(.92-.14*k,k+i*4+seed*13,dark,bright,{flat:.42,cards:near ? (phone ? 12 : 20) : 6,long:.52,detail:near ? 1 : 0}),leafy,x+.4*(speck(k,i+seed)-.5),y+.1,z);
      }
    }
    return one;
  };
  const whole=all(true);
  whole.userData.far=all(false);
  return whole;
};
export const endModels: Painter["models"]={"great-root":[greatRoot(1),greatRoot(2),greatRoot(3)],"last-bough":[lastBough(1),lastBough(2),lastBough(3)]};

/** How far below the roof the fog lies. */
export const SUNK=8;
/** The sea of fog round the roof. It has the color of the sky where the two meet, so nobody can say where that is. */
export function seaOfFog({realm,group}: Stage) {
  const [,east,north,south]=realm.ground as [number, number, number, number], drift={value:0}, sheets=new THREE.Group();
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...AIR,drift},
    vertexShader:"varying vec3 at;void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:`${HEAVEN}uniform float drift;varying vec3 at;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5);}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        vec2 p=vec2(at.x-${X}.,at.z)*.045+at.y*.9,roll=vec2(soft(p*.7+drift),soft(p*.7+9.-drift*.8));
        float curl=.55*soft(p+1.8*roll)+.3*soft(p*2.7+2.*roll-drift)+.15*soft(p*6.3+drift), lit=curl-(.55*soft(p+1.8*roll+vec2(.3,.2))+.3*soft(p*2.7+2.*roll-drift+.4)+.07);
        float away=distance(at,cameraPosition),far=smoothstep(60.,170.,away);
        // None of it is inside the world, and none over the floor of the forest.
        float out_=max(at.x-${east.toFixed(1)},max(${north.toFixed(1)}-at.z,at.z-${south.toFixed(1)})),here=smoothstep(1.,7.,out_)*smoothstep(${ROOF+4}.,${ROOF+34}.,at.x);
        vec3 low=horizon(normalize(at-cameraPosition));
        gl_FragColor=vec4(low*mix(.86+.3*curl+.75*lit,1.,far),here*mix(smoothstep(.12,.6,curl),1.,far));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const level=height(east-4,north+4)-SUNK;
  for (let i=0;i<(phone ? 2 : 3);i++) {
    const sheet=new THREE.Mesh(new THREE.PlaneGeometry(760,900).rotateX(-Math.PI/2),material);
    sheet.position.set(ROOF+380,level-1.1*i,(north+south)/2);
    sheet.renderOrder=3-i;
    sheets.add(sheet);
  }
  group.add(sheets);
  return ({focus,time}: Now)=>{ sheets.visible=focus.x>ROOF; drift.value=time*.02; };
}
