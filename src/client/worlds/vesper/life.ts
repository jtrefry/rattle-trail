// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything alive on Vesper that is not a snake.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Companion, Creature, Source } from "../painter.ts";
import { lump, matte, put } from "../props.ts";

/** A bell that swells with air when the light passes, and folds once it is empty. */
export function breathBell(object: THREE.Object3D): Source {
  const glass=object.getObjectByName("glass")!, high=glass.position.y;
  let size=1, was: boolean | null=null;
  return {object,show(full,{dt,time}) {
    if (was===null) size=full ? 1 : .42;
    was=full;
    size+=((full ? 1 : .42)-size)*Math.min(1,dt*1.5);
    const breath=size*(1+(full ? .035*Math.sin(time*1.6+object.position.x) : 0));
    glass.scale.set(breath,breath*.88,breath);
    glass.position.y=high*(.72+.28*size);
  }};
}

/** A walking tent with six legs and no hurry at all. */
export function pacer(): Creature {
  const object=new THREE.Group(), hide=matte(0x6e4a52), dark=matte(0x452c38);
  const body=new THREE.Group();
  put(body,lump(2.1,51,.1,3),hide,0,4.5,0).scale.set(.95,.62,1.55);
  // A sail along its back, for the light.
  for (let i=0;i<7;i++) {
    const fin=put(body,new THREE.CircleGeometry(.95-.13*Math.abs(i-3),12),matte(0x1d1620,{side:THREE.DoubleSide}),0,5.75-.1*Math.abs(i-3),-1.9+.63*i);
    fin.rotation.y=Math.PI/2;
  }
  const head=new THREE.Group();
  put(head,new THREE.CylinderGeometry(.28,.5,2,9),hide,0,-.4,.6).rotation.x=1.05;
  put(head,lump(.5,52,.1),hide,0,-.95,1.55).scale.set(.8,.75,1.35);
  for (const x of [-.3,.3]) put(head,new THREE.SphereGeometry(.075,8,6),matte(0xffd9a0,{emissive:0xffa050,emissiveIntensity:.8}),x,-.78,1.85);
  head.position.set(0,4.6,2.7);
  body.add(head);
  object.add(body);
  const legs=Array.from({length:6},(_,i)=>{
    const leg=new THREE.Group(), side=i%2 ? 1 : -1;
    put(leg,new THREE.CylinderGeometry(.34,.24,2.3,8),hide,side*.25,-1.05,0).rotation.z=side*.2;
    put(leg,new THREE.CylinderGeometry(.24,.3,2.2,8),dark,side*.47,-3.05,0);
    leg.position.set(side*1.35,4.1,-1.9+1.9*Math.floor(i/2));
    object.add(leg);
    return leg;
  });
  return {object,move({time},pace) {
    const stride=.24*Math.min(1,pace/.8);
    // Three feet are always on the ground.
    legs.forEach((leg,i)=>{ leg.rotation.x=stride*Math.sin(time*1.7+((i+Math.floor(i/2))%2)*Math.PI); });
    body.position.y=.07*stride*4*Math.sin(time*3.4);
    head.rotation.x=.12*Math.sin(time*.5);
  }};
}

/** A cloud of night moths that glow with the heat they keep. */
export function embers(): Creature {
  const count=60, object=new THREE.Group(), matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), way=new THREE.Euler(), spot=new THREE.Vector3(), size=new THREE.Vector3();
  const wings=new THREE.InstancedMesh(new THREE.CircleGeometry(.075,5),new THREE.MeshBasicMaterial({color:0xff9a4a,side:THREE.DoubleSide}),count);
  wings.frustumCulled=false;
  object.add(wings);
  const light=new THREE.PointLight(0xff8a3c,9,15,1.7);
  light.position.y=1.6;
  object.add(light);
  let near=0;
  return {object,move({time,you,focus,dt}) {
    // They come down to somebody who keeps still and low.
    const close=Math.hypot(focus.x-object.position.x,focus.z-object.position.z);
    const low=you.stance==="crouch" && close<8;
    near+=((low ? 1 : 0)-near)*Math.min(1,dt*.7);
    for (let i=0;i<count;i++) {
      const own=time*(.3+.4*speck(i,2))+i*2.4, out=(1+3.2*speck(i,3))*(1-.72*near);
      spot.set(out*Math.sin(own)+(focus.x-object.position.x)*near,.5+2.3*speck(i,4)*(1-.5*near)+.3*Math.sin(own*2.3),out*Math.cos(own*.9)+(focus.z-object.position.z)*near);
      way.set(Math.sin(time*13+i)*.8,own,0);
      wings.setMatrixAt(i,matrix.compose(spot,turn.setFromEuler(way),size.setScalar(.7+.6*speck(i,5))));
    }
    wings.instanceMatrix.needsUpdate=true;
  }};
}

/** It lives in your shadow, and is shy. */
export function shadeling(): Companion {
  const group=new THREE.Group(), ink=new THREE.MeshBasicMaterial({color:0x0d0a14,transparent:true,opacity:.82});
  const body=new THREE.Mesh(new THREE.SphereGeometry(.17,14,10),ink);
  body.scale.set(1,.5,1.25);
  body.position.y=.08;
  group.add(body);
  const eyes=[-.055,.055].map(x=>{
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.024,8,6),new THREE.MeshBasicMaterial({color:0xfff0c8}));
    eye.position.set(x,.13,.15);
    group.add(eye);
    return eye;
  });
  for (const x of [-.1,.1]) {
    const ear=new THREE.Mesh(new THREE.ConeGeometry(.035,.15,6),ink);
    ear.position.set(x,.2,-.02);
    ear.rotation.z=-x*3;
    group.add(ear);
  }
  return {group,fly:0,side:.45,tick(t,moving) {
    body.scale.y=.5+(moving ? .12*Math.sin(t*12) : .03*Math.sin(t*2));
    const blink=1-.9*rise(.97,1,Math.sin(t*.9));
    for (const eye of eyes) eye.scale.y=blink;
  }};
}
