// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What comes up when somebody sows the shape that the Mirror shows: one plant
// for each white stone, from the rattle to the head, and every one of them is a
// lamp. From Yon it is a small bright drawing, straight overhead.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { leaves } from "../cover.ts";
import { limb, matte, painted, swarm } from "../props.ts";
import { playing } from "../scene.ts";
import type { Dot } from "./sign.ts";

/** Half as wide as a bed is, in meters. */
export const BED=3.6;
/** How many come up in a second. The lights on Yon's sky keep the same time. */
export const EACH_SECOND=4.6;
const NOTES=[523,587,659,784,880,1046];

export function crop({group,height,sound}: Stage,bed: { x: number; z: number },dots: readonly Dot[]) {
  const whole=new THREE.Group(), leaf=painted({side:THREE.DoubleSide,emissive:0x2f8f6a,emissiveIntensity:.5});
  const stalk=swarm(whole,leaves({count:5,long:.24,wide:.075,rise:.35,from:.02,to:.2,root:0x3f8f6a,tip:0xb8f0c8,seed:3}),leaf,dots.length);
  const stem=swarm(whole,limb([[0,0,0],[.03,.2,.01],[0,.44,0]],.02,.012,5,6),matte(0x7fd8a0,{emissive:0x3fbf80,emissiveIntensity:.6}),dots.length);
  // A bell of light, with a brighter one inside it.
  const bell=swarm(whole,new THREE.SphereGeometry(.085,12,9),matte(0xbfffe0,{emissive:0x6dffc0,emissiveIntensity:1.9}),dots.length);
  const halo=swarm(whole,mergeGeometries([0,1,2].map(i=>new THREE.CircleGeometry(.34,18).rotateY(i*Math.PI/3))),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    vertexShader:"varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec2 v;void main(){float d=max(0.,1.-length(v));gl_FragColor=vec4(vec3(.25,1.,.66)*d*d*.34,1.);}",
  }),dots.length);
  const seeds=swarm(whole,new THREE.OctahedronGeometry(.035),matte(0xfff0b0,{emissive:0xffd870,emissiveIntensity:1.4}),dots.length);
  for (const one of [stalk,stem,bell,halo,seeds]) one.mesh.castShadow=false;
  whole.visible=false;
  group.add(whole);
  const spots=dots.map(([x,y])=>{ const at={x:bed.x+BED*x,z:bed.z-BED*y}; return {...at,y:height(at.x,at.z)}; });
  let before=-1, from={x:bed.x,z:bed.z};
  return (now: Now)=>{
    const play=playing(now,"sown");
    whole.visible=Boolean(play) && Math.hypot(now.you.x-bed.x,now.you.z-bed.z)<120;
    if (!play || !whole.visible) { before=-1; return; }
    if (before<0 || play.age<before-1) { before=play.age<2 ? 0 : play.age; if (play.mine) from={x:now.you.x,z:now.you.z}; }
    const up=play.since("up"), out=play.ending(4), was=up-(play.age-before);
    before=Math.max(before,play.age);
    // A light runs from the rattle to the head, as if somebody were stroking it.
    const run=((now.still ? -9 : up*9)%(dots.length+26))-6;
    spots.forEach(({x,y,z},i)=>{
      const age=up-i/EACH_SECOND, grown=(age<=0 ? 0 : 1-Math.exp(-3.2*age)*Math.cos(age*7))*out, size=.85+.35*speck(i,61), turn=6*speck(i,62), bright=1+.6*Math.exp(-(((i-run)/2.6)**2));
      stalk.place(i,x,y,z,grown*size,turn);
      stem.place(i,x,y,z,grown*size,turn);
      const lift=y+.47*grown*size;
      bell.place(i,x,lift,z,grown*size*(.8+.3*bright));
      halo.place(i,x,lift,z,grown*size*bright,turn);
      // The seeds fly out of one hand, and each goes to its own place.
      const fly=rise(.1+.012*i,.62+.012*i,play.since("sown"));
      seeds.place(i,from.x+(x-from.x)*fly,y+.4*(1-fly)+.9*fly*(1-fly)+.03,from.z+(z-from.z)*fly,age>.3 ? 0 : fly>0 ? 1 : 0,turn);
      if (i%4===0 && was<i/EACH_SECOND && up>=i/EACH_SECOND) sound.tone(NOTES[(i/4)%NOTES.length]!,.7,.02,"triangle");
    });
    if (was<-1.1 && up>=-1.1) sound.rustle(.7,.04,2200);
  };
}
