// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything alive on Vesper that is not a snake.
import * as THREE from "three";
import { legSkin, makeLegs } from "../legs.ts";
import type { LegLook } from "../legs.ts";
import { noise, phone, rise, speck, underfoot } from "../painter.ts";
import type { Companion, Creature } from "../painter.ts";
import { oneBody } from "../one-body.ts";
import { foliage, limb, lump, matte, painted, put } from "../props.ts";
import { makeTread } from "../tread.ts";
import type { Gait } from "../tread.ts";

/** A walking tent with six legs and no hurry at all. */
export function pacer(): Creature {
  const object=new THREE.Group(), body=new THREE.Group(), hide=painted(), dark=matte(0x452c38), horn=matte(0xcdb6a4,{roughness:.6});
  put(body,hided(lump(2.1,51,.1,5).scale(.95,.62,1.55)),hide,0,4.5,0);
  // A sail along its back, for the light, with a bone in each fin.
  for (let i=0;i<9;i++) {
    const tall=1.5-.24*Math.abs(i-4), z=-2.2+.55*i;
    put(body,fin(tall),painted({side:THREE.DoubleSide,roughness:.5}),0,5.45-.09*Math.abs(i-4),z);
    put(body,new THREE.CylinderGeometry(.018,.05,tall*1.05,5),horn,0,5.4-.09*Math.abs(i-4)+tall/2,z-.12).rotation.x=-.16;
  }
  // Plates down each side, and moss that got on and never got off.
  for (const side of [-1,1]) for (let i=0;i<6;i++) {
    const plate=put(body,new THREE.SphereGeometry(.42,9,5,0,2*Math.PI,0,1.2),dark,side*(1.55-.07*(i-2.5)**2),5.05-.05*(i-2.5)**2,-1.9+.76*i);
    plate.scale.set(.5,.5,.9);
    plate.rotation.z=-side*1;
  }
  for (let i=0;i<7;i++) put(body,foliage(.34,i+3,0x3a1822,0xb84a4c,{flat:.4,cards:8}),painted({side:THREE.DoubleSide}),1.5*(speck(i,4)-.5),5.66-.2*Math.abs(speck(i,4)-.5),3*(speck(i,5)-.5)).castShadow=false;
  const head=new THREE.Group();
  put(head,limb([[0,.35,-.5],[0,.1,.3],[0,-.5,1],[0,-.9,1.4]],.62,.3,9),matte(0x6e4a52));
  put(head,hided(lump(.5,52,.1,3).scale(.8,.75,1.35)),hide,0,-.95,1.6);
  put(head,lump(.3,54,.08).scale(.9,.55,1),matte(0x8f6466),0,-1.12,2.08);
  for (const side of [-1,1]) {
    put(head,new THREE.SphereGeometry(.095,10,8),matte(0xffd9a0,{emissive:0xffa050,emissiveIntensity:.8}),side*.31,-.78,1.86);
    put(head,new THREE.SphereGeometry(.14,10,6,0,2*Math.PI,0,1.3),dark,side*.28,-.74,1.82).rotation.z=-side*.7;
    // It feels its way with these.
    put(head,limb([[side*.14,-1.1,2.3],[side*.3,-1.5,2.55],[side*.36,-2.1,2.5]],.04,.012,4),dark).castShadow=false;
    put(head,limb([[side*.3,-.6,1.5],[side*.65,-.3,1.3],[side*.8,.1,.9]],.09,.02,5),horn);
  }
  head.position.set(0,4.6,2.7);
  body.add(head);
  put(body,limb([[0,4.5,-2.9],[0,4.1,-3.8],[.1,3.4,-4.4]],.45,.08,7),matte(0x6e4a52));
  object.add(body);
  oneBody(object);
  const tread=makeTread(object,PACES), legs=makeLegs(LEGS,legSkin(),{shape:claw(),look:matte(0x7d6656,{roughness:.62}),many:3},!phone);
  object.add(legs.object);
  return {object,move({time,there}) {
    const feet=tread.step(there.phase,underfoot.height ?? (()=>0)), walked=2*Math.PI*tread.gone/tread.stride;
    // Three feet are always on the ground, and the other three go ahead of them.
    body.position.y=.05*Math.sin(2*walked)+.03*Math.sin(time*.9);
    body.rotation.z=.012*Math.sin(walked);
    legs.bend(feet,body.position.y);
    head.rotation.x=.12*Math.sin(time*.5);
  }};
}

/** How a Pacer walks: on three feet, and then on the other three. */
const PACES: Gait={stride:2,stands:.62,lift:.42,feet:Array.from({length:6},(_,i)=>[i%2 ? 1.85 : -1.85,-1.9+1.9*Math.floor(i/2),(i+Math.floor(i/2))%2/2] as const),print:{wide:.36,toes:3}};
const LEGS: LegLook={hips:PACES.feet.map(([x,z])=>[.68*x,4.35,z]),thigh:2.2,shin:2.05,thick:[.52,.27,.29,.255,.17],foot:.34,skin:0x6e4a52,band:0x40262f,sole:0x33202a};

/** A blunt hoof of a toe, as long as a hand, flat below and worn off in front. */
function claw() {
  const shape=new THREE.SphereGeometry(.1,phone ? 8 : 14,phone ? 6 : 10), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const z=Math.min(.15,at.getZ(i)*2), thin=1-.34*rise(-.05,.17,z), y=at.getY(i)*(1.15-.75*rise(-.06,.16,z));
    at.setXYZ(i,at.getX(i)*thin*.9,Math.max(-.035,y),z);
  }
  shape.computeVertexNormals();
  return shape;
}

/** Skin in the colors of the evening: dark on top, warm underneath, in bands. */
function hided(shape: THREE.BufferGeometry) {
  const at=shape.attributes.position!, shades=new Float32Array(3*at.count), top=new THREE.Color(0x3c2430), side=new THREE.Color(0x7d525a), under=new THREE.Color(0xc08a78), shade=new THREE.Color();
  shape.computeBoundingBox();
  const {min,max}=shape.boundingBox!;
  for (let i=0;i<at.count;i++) {
    const up=(at.getY(i)-min.y)/(max.y-min.y), band=rise(-.1,.35,Math.sin(at.getZ(i)*4.4+1.6*noise(at.getX(i)*1.4,up*3)));
    shade.copy(under).lerp(side,rise(.1,.45,up)).lerp(top,rise(.5,.85,up)*(.35+.65*band));
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  return shape;
}

/** One black fin, red where the light comes through. */
function fin(tall: number) {
  const shape=new THREE.CircleGeometry(.5,12), at=shape.attributes.position!, shades=new Float32Array(3*at.count), black=new THREE.Color(0x1a1218), wine=new THREE.Color(0x8c3430), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i)+.5;
    shade.copy(black).lerp(wine,.8*rise(.3,.5,Math.hypot(x,y-.5)));
    shades.set([shade.r,shade.g,shade.b],3*i);
    // It leans back, and comes to a point.
    at.setXYZ(i,0,y*tall,-x*(1.25-.7*y)-.25*y*y);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  return shape;
}

// No picture on the website yet: vesper-ember. See NOT_YET in tools/pictures/shots.mjs.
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
