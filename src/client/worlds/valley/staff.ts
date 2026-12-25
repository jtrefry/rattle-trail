// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A walking stick with a rattlesnake carved round it, head up, as somebody would
// who has had time, a good knife, and a model that kept still.
import * as THREE from "three";
import { sawnPine } from "../../timber.ts";
import { loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { put, weld } from "../props.ts";

/** It stands on y = 0 and is `tall` meters high. */
export function carvedStaff(tall=1.36): THREE.Group {
  const object=new THREE.Group(), wood=sawnPine(0xa8733f), pale=sawnPine(0xdcb27c), dark=sawnPine(0x4e3017);
  put(object,loft(Array.from({length:15},(_,i): Ring=>{ const t=i/14; return {at:[.006*Math.sin(t*9),t*tall,.005*Math.cos(t*7)],wide:.0125+.004*t,high:.0125+.004*t}; }),{up:[0,0,1],around:12}),wood);
  // Three and a half times round, thin at the tail, and thickest where a hand would not go.
  const turns=3.5, path=Array.from({length:91},(_,i): Ring=>{
    const t=i/90, y=(.2+.72*t)*tall, a=t*turns*2*Math.PI, out=.019+.006*t, fat=.0048+.0072*Math.sin(Math.PI*Math.min(1,t*1.25)**1.2*.86+.2);
    return {at:[out*Math.sin(a),y,out*Math.cos(a)],wide:fat,high:fat*.86};
  });
  const body=loft(path,{around:9,up:[0,1,0]}), at=body.attributes.position!, shades=new Float32Array(3*at.count);
  for (let i=0;i<at.count;i++) { const s=Math.floor(i/10)/90*22%1, on=Math.abs(s-.5)*2+Math.abs((i%10)/9*2-1)*.7; const k=on<.55 ? .42 : on<.72 ? 1.25 : .92; shades.set([k,k,k],3*i); }
  body.setAttribute("color",new THREE.BufferAttribute(shades,3));
  const skin=pale.clone();
  skin.vertexColors=true;
  put(object,body,skin);
  // Its head rests on the top, and its rattle is where the thumb finds it.
  const head=put(object,loft([[-.026,.008,.007],[-.012,.0155,.01],[.004,.019,.0115],[.018,.0155,.0095],[.031,.009,.0065],[.036,.003,.003]].map(([z,wide,high]): Ring=>({at:[0,0,z!],wide:wide!,high:high!}))),pale,0,tall+.005,.006);
  head.rotation.x=-.18;
  for (const s of [-1,1]) put(object,new THREE.SphereGeometry(.0028,8,6),dark,s*.0125,tall+.0125,.017);
  const end=path[0]!.at;
  for (let i=0;i<6;i++) put(object,new THREE.SphereGeometry(.0072-.0006*i,10,7),pale,end[0]-.004*i,end[1]-.0085*i,end[2]+.001*i).scale.y=.62;
  put(object,new THREE.CylinderGeometry(.013,.011,.05,12),dark,0,.025,0);
  return weld(object);
}
