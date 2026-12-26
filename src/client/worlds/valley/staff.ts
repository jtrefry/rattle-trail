// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A walking stick with a rattlesnake carved round it, head up, as somebody would
// who has had time, a good knife, and a model that kept still.
import * as THREE from "three";
import { sawnPine } from "../../timber.ts";
import { loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { put, weld } from "../props.ts";

/** A snake cut from pale wood, that goes round a stick `out` thick from one height to another, and rests its head at the top. */
function carving(object: THREE.Object3D,from: number,to: number,turns: number,out: number) {
  const pale=sawnPine(0xdcb27c), dark=sawnPine(0x4e3017), skin=pale.clone(), steps=90;
  // Thin at the tail, and thickest where a hand would not go.
  const path=Array.from({length:steps+1},(_,i): Ring=>{
    const t=i/steps, a=t*turns*2*Math.PI, away=out+.006*t, fat=.0048+.0072*Math.sin(Math.PI*Math.min(1,t*1.25)**1.2*.86+.2);
    return {at:[away*Math.sin(a),from+(to-from)*t,away*Math.cos(a)],wide:fat,high:fat*.86};
  });
  const body=loft(path,{around:9,up:[0,1,0]}), at=body.attributes.position!, shades=new Float32Array(3*at.count);
  for (let i=0;i<at.count;i++) { const s=Math.floor(i/10)/steps*22%1, on=Math.abs(s-.5)*2+Math.abs((i%10)/9*2-1)*.7; const k=on<.55 ? .42 : on<.72 ? 1.25 : .92; shades.set([k,k,k],3*i); }
  body.setAttribute("color",new THREE.BufferAttribute(shades,3));
  skin.vertexColors=true;
  put(object,body,skin);
  const end=path[0]!.at;
  for (let i=0;i<6;i++) put(object,new THREE.SphereGeometry(.0072-.0006*i,10,7),pale,end[0]-.004*i,end[1]-.0085*i,end[2]+.001*i).scale.y=.62;
  return (x: number,y: number,z: number,turn: number,lift: number)=>{
    const head=new THREE.Group();
    put(head,loft([[-.026,.008,.007],[-.012,.0155,.01],[.004,.019,.0115],[.018,.0155,.0095],[.031,.009,.0065],[.036,.003,.003]].map(([z,wide,high]): Ring=>({at:[0,0,z!],wide:wide!,high:high!}))),pale);
    for (const s of [-1,1]) put(head,new THREE.SphereGeometry(.0028,8,6),dark,s*.0125,.0085,.011);
    head.position.set(x,y,z);
    head.rotation.set(lift,turn,0,"YXZ");
    object.add(head);
  };
}

/** Her own work, as she throws it. It stands on y = 0 and is `tall` meters high. */
export function carvedStaff(tall=1.36): THREE.Group {
  const object=new THREE.Group(), wood=sawnPine(0xa8733f), dark=sawnPine(0x4e3017);
  put(object,loft(Array.from({length:15},(_,i): Ring=>{ const t=i/14; return {at:[.006*Math.sin(t*9),t*tall,.005*Math.cos(t*7)],wide:.0125+.004*t,high:.0125+.004*t}; }),{up:[0,0,1],around:12}),wood);
  // Its head rests on the top, and its rattle is where the thumb finds it.
  carving(object,.2*tall,.92*tall,3.5,.019)(0,tall+.005,.006,0,-.18);
  put(object,new THREE.CylinderGeometry(.013,.011,.05,12),dark,0,.025,0);
  return weld(object);
}

/** The same snake on a hiker's own forked staff, from above the hand to the fork. */
export function carve(staff: THREE.Object3D): THREE.Object3D {
  const cut=new THREE.Group(), one=staff.clone();
  carving(cut,.155,.655,2.5,.0265)(0,.675,.034,0,-.5);
  one.add(weld(cut));
  return one;
}
