// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything alive on Hither and Yon that is not a snake.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Companion, Creature, Source } from "../painter.ts";
import { lump, matte, put } from "../props.ts";
import { TWIN } from "./sky.ts";

/** Which way to turn, and to look up, to see the other world. */
const HOMEWARD=Math.atan2(TWIN.x,TWIN.z), UPWARD=Math.asin(TWIN.y);

/** Flowers from the other world. When they have air, every one of them faces home. */
export function garden(petal: number,heart: number): Source {
  const object=new THREE.Group(), stalk=matte(0x4f6b4a), leaf=matte(petal,{side:THREE.DoubleSide,emissive:petal,emissiveIntensity:.28,roughness:.55});
  const heads=Array.from({length:6},(_,i)=>{
    const turn=i*2.4, out=i ? .35+.55*speck(i,31) : 0, tall=.75+.75*speck(i,32), x=out*Math.sin(turn), z=out*Math.cos(turn);
    put(object,new THREE.CylinderGeometry(.018,.03,tall,5),stalk,x,tall/2,z);
    const head=new THREE.Group();
    for (let k=0;k<9;k++) {
      const one=put(head,new THREE.CircleGeometry(.13,7),leaf,.2*Math.sin(k*.698),.2*Math.cos(k*.698),.03);
      one.scale.set(.55,1.25,1);
      one.rotation.set(0,0,-k*.698);
    }
    put(head,new THREE.SphereGeometry(.1,10,8),matte(heart,{emissive:heart,emissiveIntensity:.7}),0,0,.05).scale.z=.5;
    head.position.set(x,tall,z);
    head.rotation.order="YXZ";
    head.rotation.y=HOMEWARD+.25*(speck(i,33)-.5);
    object.add(head);
    return head;
  });
  for (let i=0;i<8;i++) put(object,lump(.16,i+70,.3,1),matte(0x7c7f7a),1.15*Math.sin(i*.785),.04,1.15*Math.cos(i*.785));
  // Good air shimmers, as it does everywhere.
  const column=new THREE.CylinderGeometry(.7,1,2.6,18,1,true), up=column.attributes.position!;
  // It fades to nothing at the top.
  column.setAttribute("color",new THREE.Float32BufferAttribute(Array.from({length:up.count*3},(_,i)=>up.getY(Math.floor(i/3))>0 ? 0 : 1),3));
  const shimmer=new THREE.Mesh(column,new THREE.MeshBasicMaterial({color:petal,vertexColors:true,transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  shimmer.position.y=1.4;
  object.add(shimmer);
  let awake=-1;
  return {object,show(full,{dt,time}) {
    awake=awake<0 ? Number(full) : awake+(Number(full)-awake)*Math.min(1,dt*1.5);
    heads.forEach((head,i)=>{
      head.rotation.x=THREE.MathUtils.lerp(1.15,-UPWARD,awake)+.05*Math.sin(time*1.3+i);
      head.scale.setScalar(.6+.4*awake);
    });
    shimmer.visible=awake>.05;
    shimmer.material.opacity=awake*(.07+.02*Math.sin(time*1.7));
  }};
}

/** As tall as a door, all eyes, and not looking at you. */
export function looker(): Creature {
  const object=new THREE.Group(), fur=matte(0x8c93ad,{roughness:1}), pale=matte(0xc9cde0,{roughness:1}), dark=matte(0x20222e,{roughness:.2});
  const body=put(object,new THREE.SphereGeometry(.52,20,16),fur,0,.95,0);
  body.scale.set(.95,1.25,1.05);
  put(object,new THREE.SphereGeometry(.4,18,14),pale,0,.9,.2).scale.set(.8,1.25,.9);
  put(object,new THREE.CylinderGeometry(.19,.4,.85,18),fur,0,1.58,.03);
  const feet=[-.24,.24].map(x=>{ const foot=put(object,lump(.17,83,.1),fur,x,.14,.16); foot.scale.set(.9,.75,1.5); return foot; });
  const arms=[-1,1].map(side=>{
    const arm=new THREE.Group();
    put(arm,new THREE.CapsuleGeometry(.075,.45,4,8),fur,0,-.26,0);
    arm.position.set(side*.47,1.3,.08);
    object.add(arm);
    return arm;
  });
  const head=new THREE.Group();
  put(head,new THREE.SphereGeometry(.36,20,16),fur,0,.12,0).scale.set(1.18,.92,.95);
  for (const x of [-.19,.19]) {
    put(head,new THREE.SphereGeometry(.185,18,14),matte(0xf6edc6,{emissive:0xffe8a8,emissiveIntensity:.35,roughness:.12}),x,.16,.23);
    put(head,new THREE.SphereGeometry(.105,14,10),dark,x,.17,.335);
    put(head,new THREE.SphereGeometry(.03,8,6),matte(0xffffff,{emissive:0xffffff,emissiveIntensity:.8}),x+.035,.215,.43);
    put(head,new THREE.ConeGeometry(.075,.2,7),fur,x*1.45,.45,-.03).rotation.z=-x*2.2;
  }
  put(head,new THREE.SphereGeometry(.035,8,6),dark,0,.02,.35);
  head.position.set(0,1.95,.08);
  head.rotation.order="YXZ";
  object.add(head);
  return {object,move({there,time,dt},pace) {
    const night=1-rise(-.05,.1,there.dials[0] ?? 0), wave=there.scenes.some(one=>one.id==="wave");
    // At night the whole animal turns to face the other world.
    if (night>.5) object.rotation.y+=Math.sin(HOMEWARD-object.rotation.y)*Math.min(1,dt*1.5);
    head.rotation.x=-UPWARD*night+.05*Math.sin(time*.7+object.position.x);
    head.rotation.y=(1-night)*.5*Math.sin(time*.4);
    const stride=Math.min(1,pace/.5);
    feet.forEach((foot,i)=>{ foot.position.z=.16+.2*stride*Math.sin(time*5+i*Math.PI); foot.position.y=.14+.08*stride*Math.max(0,Math.cos(time*5+i*Math.PI)); });
    arms.forEach((arm,i)=>{ arm.rotation.z=(i ? 1 : -1)*(.12+(wave && i ? 2.5+.35*Math.sin(time*6) : 0)); });
  }};
}

/** A snail with somewhere to be. */
function snail(wide: number) {
  const object=new THREE.Group(), skin=matte(0xc9a878,{roughness:.45}), shell=matte(0x8a4f38,{roughness:.4}), band=matte(0xe2b777,{roughness:.4});
  const foot=put(object,new THREE.CapsuleGeometry(.2,1.05,6,12),skin,0,.13,.05);
  foot.rotation.x=Math.PI/2;
  foot.scale.set(1.1,1,.62);
  const neck=put(object,new THREE.CapsuleGeometry(.13,.3,5,10),skin,0,.34,.62);
  neck.rotation.x=.55;
  // Each turn of the shell is smaller, and a little farther out to the side.
  for (let i=0;i<5;i++) for (const side of i ? [-1,1] : [0]) {
    const turn=put(object,new THREE.TorusGeometry(.3-.065*i,.17-.026*i,10,24),i%2 ? band : shell,side*.045*i,.55,-.12);
    turn.rotation.y=Math.PI/2;
  }
  // The post, tied on with string.
  const letter=put(object,new THREE.BoxGeometry(.42,.03,.3),matte(0xf3ead2),0,1.03,-.12);
  letter.rotation.z=.08;
  put(object,new THREE.BoxGeometry(.03,.04,.31),matte(0xa8323a),0,1.035,-.12).rotation.z=.08;
  put(object,new THREE.CylinderGeometry(.05,.05,.02,10),matte(0xa8323a),.1,1.06,-.06);
  const eyes=[-1,1].map(side=>{
    const eye=new THREE.Group();
    put(eye,new THREE.CylinderGeometry(.018,.028,.3,6),skin,0,.15,0);
    put(eye,new THREE.SphereGeometry(.05,10,8),matte(0x2a211c,{roughness:.2}),0,.32,0);
    eye.position.set(side*.08,.5,.74);
    eye.rotation.set(.3,0,-side*.3);
    object.add(eye);
    return eye;
  });
  object.scale.setScalar(wide);
  return {object,crawl(time: number,moving: boolean) {
    const push=moving ? .05*Math.sin(time*3) : 0;
    foot.scale.y=1+push;
    neck.position.z=.62+push;
    eyes.forEach((eye,i)=>{ eye.rotation.x=.3+.15*Math.sin(time*1.1+i*2); });
  }};
}

export function slowPost(): Creature {
  const {object,crawl}=snail(1.15);
  return {object,move({time},pace) { crawl(time,pace>.05); }};
}

/** A very small one, who keeps up somehow. */
export function postSnail(): Companion {
  const {object,crawl}=snail(.34), group=new THREE.Group();
  group.add(object);
  return {group,fly:0,side:.6,tick:crawl};
}
