// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything alive on Hither and Yon that is not a snake.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Companion, Creature, Source } from "../painter.ts";
import { blades, leaves } from "../cover.ts";
import { limb, lump, matte, painted, put, rock, weld } from "../props.ts";
import { TWIN } from "./sky.ts";

/** Which way to turn, and to look up, to see the other world. */
const HOMEWARD=Math.atan2(TWIN.x,TWIN.z), UPWARD=Math.asin(TWIN.y);

/** Flowers from the other world. When they have air, every one of them faces home. */
export function garden(petal: number,heart: number): Source {
  const object=new THREE.Group(), stalk=matte(0x4f6b4a), leaf=painted({side:THREE.DoubleSide}), shine=painted({side:THREE.DoubleSide,emissive:petal,emissiveIntensity:.22,roughness:.55});
  const heads=Array.from({length:6},(_,i)=>{
    const turn=i*2.4, out=i ? .35+.55*speck(i,31) : 0, tall=.75+.75*speck(i,32), x=out*Math.sin(turn), z=out*Math.cos(turn);
    put(object,limb([[x*.6,0,z*.6],[x*.75+.05,tall*.5,z*.75],[x,tall,z]],.03,.016,5,6),stalk);
    put(object,leaves({count:4,long:.34,wide:.1,rise:.3,from:.05,to:tall*.55,root:0x2f5a44,tip:0x8fb878,seed:i}).translate(x*.72,0,z*.72),leaf).castShadow=false;
    // A long row of petals, a short row in front of it, and a heart full of seeds.
    const flower=new THREE.Group(), head=new THREE.Group();
    put(flower,leaves({count:13,long:.36,wide:.12,rise:.12,root:petal,tip:heart,seed:i}).rotateX(Math.PI/2),shine);
    put(flower,leaves({count:9,long:.21,wide:.1,rise:.34,root:heart,tip:petal,seed:i+9}).rotateX(Math.PI/2),shine,0,0,.02);
    put(flower,new THREE.SphereGeometry(.1,10,8),matte(heart,{emissive:heart,emissiveIntensity:.7}),0,0,.04).scale.z=.55;
    for (let k=0;k<14;k++) put(flower,new THREE.OctahedronGeometry(.014),stalk,.024*Math.sqrt(k)*Math.sin(k*2.4),.024*Math.sqrt(k)*Math.cos(k*2.4),.095-.0022*k);
    head.add(weld(flower));
    head.position.set(x,tall,z);
    head.rotation.order="YXZ";
    head.rotation.y=HOMEWARD+.25*(speck(i,33)-.5);
    object.add(head);
    return head;
  });
  for (let i=0;i<8;i++) put(object,rock(.19,i+70,{color:0x666c6a,top:0xa8b0a0,detail:1}),painted(),1.15*Math.sin(i*.785),.04,1.15*Math.cos(i*.785));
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
  const object=new THREE.Group(), body=new THREE.Group(), fur=painted({side:THREE.DoubleSide,roughness:1}), skin=matte(0x7a819c,{roughness:1}), dark=matte(0x20222e,{roughness:.2});
  const DARK=0x565c78, PALE=0xb9c0dc, BIB=0xe4e6f2, lock=(long: number,root: number,tip: number)=>blades({count:4,tall:long,wide:.045,spread:.05,lean:.3,root,tip,seed:7});
  // Fur over a body, all of it lying down and back. What is white hangs in front, like a napkin.
  const pelt=(parent: THREE.Object3D,many: number,[x,y,z]: [number, number, number],[wide,high,deep]: [number, number, number],long: number,where: (way: THREE.Vector3)=>"back" | "front" | "none")=>{
    const way=new THREE.Vector3(), hang=new THREE.Vector3(), tuft=new THREE.Group();
    for (let i=0;i<many;i++) {
      const up=1-2*(i+.5)/many, flat=Math.sqrt(1-up*up);
      way.set(flat*Math.sin(i*2.4),up,flat*Math.cos(i*2.4));
      const kind=where(way);
      if (kind==="none") continue;
      const one=put(tuft,lock(long*(.8+.5*speck(i,many)),kind==="front" ? 0xa8aec8 : DARK,kind==="front" ? BIB : PALE),fur,x+way.x*wide,y+way.y*high,z+way.z*deep);
      one.quaternion.setFromUnitVectors(UP,hang.copy(way).add({x:0,y:-1.1,z:-.12}).normalize());
      one.castShadow=false;
    }
    parent.add(weld(tuft));
  };
  put(body,new THREE.SphereGeometry(.5,18,14),skin,0,.95,0).scale.set(.95,1.25,1.05);
  put(body,new THREE.CylinderGeometry(.19,.4,.85,16),skin,0,1.58,.03);
  pelt(body,420,[0,.95,0],[.48,.63,.53],.17,way=>way.z>.55 && way.y>-.75 ? "front" : "back");
  pelt(body,120,[0,1.58,.03],[.3,.42,.3],.15,way=>way.z>.5 ? "front" : "back");
  object.add(body);
  const feet=[-.24,.24].map(x=>{ const foot=put(object,lump(.17,83,.1),dark,x,.14,.16); foot.scale.set(.9,.6,1.5); return foot; });
  const arms=[-1,1].map(side=>{
    const arm=new THREE.Group();
    put(arm,new THREE.CapsuleGeometry(.07,.45,4,8),skin,0,-.26,0);
    pelt(arm,46,[0,-.26,0],[.08,.32,.08],.12,()=>"back");
    for (const x of [-.04,0,.04]) put(arm,new THREE.CapsuleGeometry(.016,.07,3,6),dark,x,-.6,.02);
    arm.position.set(side*.47,1.3,.08);
    object.add(arm);
    return arm;
  });
  const head=new THREE.Group();
  put(head,new THREE.SphereGeometry(.35,18,14),skin,0,.12,0).scale.set(1.16,.9,.93);
  pelt(head,230,[0,.12,0],[.4,.31,.32],.12,way=>way.z>.52 ? "none" : "back");
  for (const x of [-.19,.19]) {
    // Each eye sits in a dish of short feathers, which gathers light as a dish does.
    const dish=leaves({count:26,long:.27,wide:.06,rise:.13,root:0xf4f2ff,tip:0x6a7090,seed:x>0 ? 2 : 5}).rotateX(Math.PI/2);
    put(head,dish,fur,x,.16,.27).castShadow=false;
    put(head,new THREE.SphereGeometry(.175,20,16),matte(0xf2b43c,{emissive:0xffb648,emissiveIntensity:.35,roughness:.08}),x,.16,.24);
    put(head,new THREE.TorusGeometry(.115,.012,6,22),matte(0x7a4a18),x,.165,.37);
    put(head,new THREE.SphereGeometry(.11,16,12),dark,x,.165,.325);
    put(head,new THREE.SphereGeometry(.03,8,6),matte(0xffffff,{emissive:0xffffff,emissiveIntensity:.8}),x+.035,.215,.425);
    // Tufts above, for whoever thinks that they are ears.
    for (let i=0;i<5;i++) put(head,lock(.26-.03*i,DARK,0xe4e6f2),fur,x*(1.3+.14*i),.38-.03*i,-.02).rotation.z=-x*(1.6+.7*i);
  }
  put(head,rock(.05,3,{color:0x2a2c38,top:0x50546a,cut:0,detail:1}),painted(),0,.03,.36).scale.set(.8,1.3,1);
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

const UP=new THREE.Vector3(0,1,0);

/** A tube that winds inward and out to one side, a little narrower with every turn, and striped where it stopped for the winter. */
function shellShape() {
  const steps=90, around=10, points=Array.from({length:26},(_,i): [number, number, number]=>{ const turn=i*.72-1.4, out=.31*(1-i/27)**.9; return [.02+.26*(i/25)**1.3,out*Math.cos(turn),-out*Math.sin(turn)]; });
  const shape=limb(points,.24,.02,around,steps), count=shape.attributes.position!.count, shades=new Float32Array(3*count), dark=new THREE.Color(0x6e3526), pale=new THREE.Color(0xf0c98c), shade=new THREE.Color();
  for (let i=0;i<count;i++) {
    const step=Math.floor(i/(around+1)), k=i%(around+1);
    shade.copy(dark).lerp(pale,.5+.5*Math.sin(step*1.15)*(.6+.4*Math.sin(k*1.9)));
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  return shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
}

/** A snail with somewhere to be. */
function snail(wide: number) {
  const object=new THREE.Group(), skin=matte(0xc9a878,{roughness:.45});
  const foot=put(object,new THREE.CapsuleGeometry(.2,1.05,6,14),skin,0,.13,.05);
  foot.rotation.x=Math.PI/2;
  foot.scale.set(1.1,1,.62);
  const neck=put(object,new THREE.CapsuleGeometry(.13,.3,5,12),skin,0,.34,.62);
  neck.rotation.x=.55;
  // Its skin is all small stones, and it has a frill to feel the way with.
  const rough=new THREE.Group();
  for (let i=0;i<34;i++) { const side=i%2 ? 1 : -1; put(rough,rock(.035+.02*speck(i,1),i,{color:0xb08a5c,top:0xe8cfa0,cut:0,detail:0}),painted(),side*(.12+.09*speck(i,2)),.1+.16*speck(i,3),-.6+1.2*speck(i,4)); }
  put(rough,leaves({count:30,long:.13,wide:.09,rise:-.15,out:.3,root:0xc9a878,tip:0x8f6a48,seed:4}).scale(.72,1,2.1),painted({side:THREE.DoubleSide}),0,.07,.05);
  object.add(weld(rough));
  put(object,shellShape(),painted({roughness:.35}),0,.55,-.12);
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
