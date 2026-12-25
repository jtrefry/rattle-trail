// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything alive on Thaw that is not a flower, and one thing that is
// supposed to be awake.
import * as THREE from "three";
import { noise, rise, speck } from "../painter.ts";
import type { Companion, Creature } from "../painter.ts";
import { limb, lump, matte, painted, put, weld } from "../props.ts";
import { grows, isFrozen, season } from "./seasons.ts";

/** Wool: dark below, rust on the sides, and pale over the back, where the sun has been at it. */
function shaggy(shape: THREE.BufferGeometry) {
  const at=shape.attributes.position!, shades=new Float32Array(3*at.count), low=new THREE.Color(0x3a261a), side=new THREE.Color(0x74482c), back=new THREE.Color(0xc09a6c), shade=new THREE.Color();
  shape.computeBoundingBox();
  const {min,max}=shape.boundingBox!;
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), z=at.getZ(i), up=(at.getY(i)-min.y)/(max.y-min.y), tuft=noise(x*4+z,z*2.2+up*6);
    at.setXYZ(i,x*(1+.05*tuft),at.getY(i)*(1+.03*tuft),z*(1+.03*tuft));
    shade.copy(low).lerp(side,rise(.1,.55,up+.12*tuft)).lerp(back,.8*rise(.72,1,up+.16*tuft));
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  return shape;
}
/** One lock of wool, hanging down from its root, with a kink in it. */
function lock(long: number,wide: number,seed: number) {
  const shape=new THREE.ConeGeometry(wide,long,4,2,true).rotateX(Math.PI).translate(0,-long/2,0), at=shape.attributes.position!, shades=new Float32Array(3*at.count);
  const root=new THREE.Color([0x5a3822,0x6b442a,0x4c3020][seed%3]!), tip=new THREE.Color([0x8a5e3c,0xa87a4e,0x74492c][seed%3]!), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const down=-at.getY(i)/long;
    at.setX(i,at.getX(i)+.06*Math.sin(down*5+seed)*down);
    shade.copy(root).lerp(tip,down);
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  return shape;
}

/** A hill of wool that clears its own path. */
export function hauler(): Creature {
  const object=new THREE.Group(), body=new THREE.Group(), wool=matte(0x6f4c34,{roughness:1}), dark=matte(0x3a2a20), horn=matte(0xd9cbb0,{roughness:.5});
  put(body,shaggy(lump(1.5,61,.12,5).scale(.85,.85,1.35)),painted({roughness:1}),0,2.1,0);
  put(body,shaggy(lump(1,62,.14,4).scale(.85,.7,1)),painted({roughness:1}),0,2.9,.75);
  // The skirt hangs almost to the ground, one layer over the other.
  const skirt=new THREE.Group();
  for (let row=0;row<4;row++) for (let i=0;i<46;i++) {
    const turn=2*Math.PI*(i+.5*(row%2)+.4*speck(i,row))/46, long=1.05-.12*row+.45*speck(i,row+2), out=1.02+.045*row, up=2.5-.08*row-.12*row*row;
    const tress=put(skirt,lock(long,.1+.03*speck(i,row+6),i+row*46),painted({roughness:1}),1.02*out*Math.sin(turn),up-.35*Math.abs(Math.cos(turn)),1.7*out*Math.cos(turn));
    tress.rotation.set(-.24,turn,0,"YXZ");
  }
  body.add(weld(skirt));
  // Snow stays on its back, because its wool lets no warmth out.
  put(body,lump(1.2,63,.12).scale(.7,.2,1.15).translate(0,3.35,.2),grows(season.snow,{color:0xf0f6fc}));
  const head=new THREE.Group();
  put(head,lump(.62,64,.1),wool,0,0,.2).scale.set(.85,1.05,1);
  put(head,lump(.36,65,.08),dark,0,-.35,.7).scale.set(.95,.8,1);
  for (const side of [-1,1]) {
    // Two flat horns that curve down in front, like shovels.
    const curve=new THREE.CatmullRomCurve3([[.35,.35,.2],[.85,.1,.35],[.8,-.6,.75],[.4,-.85,1.15]].map(([x,y,z])=>new THREE.Vector3(side*x!,y,z)));
    put(head,new THREE.TubeGeometry(curve,14,.1,7),horn);
    put(head,new THREE.SphereGeometry(.05,8,6),matte(0x120d0a,{roughness:.2}),side*.36,.02,.68);
  }
  // A pale muzzle, a beard, and ears that are mostly fur.
  put(head,lump(.24,69,.06),matte(0xb89a80),0,-.5,.94).scale.set(1.05,.7,.7);
  for (const x of [-.09,.09]) put(head,new THREE.SphereGeometry(.035,7,5),matte(0x1a1210),x,-.45,1.11);
  for (let i=0;i<13;i++) put(head,lock(.6+.3*speck(i,4),.07,i),painted({roughness:1}),.36*(i/6-1),-.42,.42+.1*speck(i,5));
  for (const side of [-1,1]) for (let i=0;i<4;i++) put(head,lock(.34,.07,i+20),painted({roughness:1}),side*(.52+.03*i),.2,.05-.06*i).rotation.z=side*.7;
  head.position.set(0,2.2,2.1);
  body.add(head);
  put(body,limb([[0,2.6,-1.9],[0,2.2,-2.2],[0,1.5,-2.25]],.1,.05,6),dark);
  object.add(body);
  const legs=[[-.6,1.05],[.6,1.05],[-.6,-1.05],[.6,-1.05]].map(([x,z])=>{
    const leg=new THREE.Group();
    put(leg,new THREE.CylinderGeometry(.24,.2,1.3,8),dark,0,-.65,0);
    leg.position.set(x!,1.35,z!);
    object.add(leg);
    return leg;
  });
  return {object,move({time},pace) {
    const stride=.4*Math.min(1,pace/.5);
    legs.forEach((leg,i)=>{ leg.rotation.x=stride*Math.sin(time*2+(i===0 || i===3 ? 0 : Math.PI)); });
    body.position.y=.05*Math.sin(time*(1+stride));
    // Side to side, to push the snow away.
    head.rotation.y=.35*Math.sin(time*.8);
    head.rotation.x=.12+.1*Math.sin(time*.5);
  }};
}

function frog() {
  const group=new THREE.Group(), skin=new THREE.MeshStandardMaterial({color:0x5c9a3c,roughness:.35});
  put(group,lump(.16,66,.06),skin,0,.15,0).scale.set(1,.8,1.15);
  put(group,lump(.12,67,.05),skin,0,.27,.1).scale.set(1.15,.7,1);
  put(group,new THREE.SphereGeometry(.09,10,8),matte(0xe9e6b8),0,.19,.13).scale.set(1,.7,.7);
  for (const side of [-1,1]) {
    put(group,new THREE.SphereGeometry(.045,10,8),matte(0xf6d24a),side*.09,.35,.13);
    put(group,new THREE.SphereGeometry(.024,8,6),matte(0x14110c,{roughness:.1}),side*.105,.355,.165);
    put(group,lump(.09,68,.05),skin,side*.17,.1,-.05).scale.set(.7,.8,1.4);
    put(group,new THREE.CylinderGeometry(.018,.024,.17,6),skin,side*.1,.08,.15);
  }
  const thawed=new THREE.Color(0x5c9a3c), glass=new THREE.Color(0xa6dbe6);
  return {group,/** 1 is hard as glass. */ freeze(hard: number) {
    skin.color.copy(thawed).lerp(glass,.72*hard);
    skin.roughness=.4-.36*hard;
  }};
}

/** A frog that is a glass ornament for half the year. It is a small crowd in summer. */
export function clink(): Creature {
  const object=new THREE.Group();
  const frogs=Array.from({length:5},(_,i)=>{
    const one=frog();
    one.group.scale.setScalar(i ? .8 : 1.35);
    one.group.position.set(i ? 1.4*Math.sin(i*2.4) : 0,0,i ? 1.4*Math.cos(i*2.4) : 0);
    one.group.rotation.y=i;
    object.add(one.group);
    return one;
  });
  return {object,move({time}) {
    const hard=isFrozen() ? 1 : 0;
    frogs.forEach(({group,freeze},i)=>{
      freeze(hard);
      group.position.y=hard ? 0 : .45*Math.max(0,Math.sin(time*3.2+i*1.3));
    });
  }};
}

/** Ping. It freezes now and then, and is always surprised. */
export function ping(): Companion {
  const {group,freeze}=frog();
  return {group,fly:0,side:.55,tick(t,moving) {
    const hard=moving ? 0 : rise(.55,.7,Math.sin(t*.35));
    freeze(hard);
    group.position.y=moving ? .16*Math.abs(Math.sin(t*7)) : .02*Math.sin(t*3)*(1-hard);
  }};
}

/** Fifteen meters of rattlesnake: a long coil, a raised neck, and a rattle that stands clear. */
export function oversleeper() {
  const group=new THREE.Group(), points: THREE.Vector3[]=[];
  // Nine meters of it lie in the coil. The rest is neck and tail.
  points.push(new THREE.Vector3(2.35,1,-.9),new THREE.Vector3(2.1,.45,-.55));
  for (let i=0;i<=20;i++) {
    const turn=i*.44, out=1.5-.045*i;
    points.push(new THREE.Vector3(out*Math.cos(turn),.24+.034*i,out*Math.sin(turn)));
  }
  points.push(new THREE.Vector3(-.7,1.5,.3),new THREE.Vector3(-.2,2.6,0),new THREE.Vector3(-.4,3.7,0),new THREE.Vector3(-1,4.4,0));
  const curve=new THREE.CatmullRomCurve3(points), rings=260, sides=12, shape=new THREE.TubeGeometry(curve,rings,.34,sides);
  const at=shape.attributes.position!, colors=new Float32Array(at.count*3), shade=new THREE.Color(), middle=new THREE.Vector3(), spot=new THREE.Vector3();
  for (let i=0;i<=rings;i++) {
    const s=i/rings;
    curve.getPointAt(s,middle);
    // Thin at the tail, and a little thinner at the neck.
    const thick=Math.min(1,.3+4*s)*(1-.3*rise(.88,1,s));
    for (let k=0;k<=sides;k++) {
      const n=i*(sides+1)+k;
      spot.fromBufferAttribute(at,n).sub(middle).multiplyScalar(thick).add(middle);
      at.setXYZ(n,spot.x,spot.y,spot.z);
      const diamond=Math.abs((s*24)%1-.5)+Math.abs((2*k/sides)%1-.5);
      shade.setHex(diamond<.36 ? 0x34465e : diamond<.46 ? 0xffffff : 0xb4c8d8);
      shade.toArray(colors,n*3);
    }
  }
  shape.setAttribute("color",new THREE.BufferAttribute(colors,3));
  shape.computeVertexNormals();
  const skin=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6});
  put(group,shape,skin);
  const head=new THREE.Group(), pale=matte(0xc3d3df,{roughness:.6});
  put(head,new THREE.SphereGeometry(.42,18,12),pale,-.3,0,0).scale.set(1.45,.6,1.05);
  put(head,new THREE.SphereGeometry(.24,14,10),pale,-.78,-.04,0).scale.set(1.2,.62,1.1);
  const lids=[-1,1].map(side=>{
    put(head,new THREE.SphereGeometry(.095,12,9),matte(0xf3b52e,{emissive:0x7a4a00,emissiveIntensity:.6}),-.5,.13,side*.33);
    put(head,new THREE.BoxGeometry(.03,.13,.04),matte(0x100c08),-.555,.13,side*.4);
    return put(head,new THREE.SphereGeometry(.12,12,9),pale,-.5,.17,side*.33);
  });
  head.position.set(-1.1,4.5,0);
  head.scale.setScalar(1.35);
  group.add(head);
  const rattle=new THREE.Group();
  for (let i=0;i<11;i++) put(rattle,new THREE.SphereGeometry(.2-.009*i,12,9),matte(i%2 ? 0xa07a48 : 0xdcc08a),0,.14*i,0).scale.y=.55;
  rattle.position.set(2.35,1,-.9);
  rattle.rotation.z=-.25;
  group.add(rattle);
  return {group,/** `woke` goes from 0, asleep, to 1. */ stir(woke: number,time: number) {
    group.scale.y=.35+.65*woke;
    for (const lid of lids) lid.scale.setScalar(1-.45*rise(.5,.9,woke));
    head.rotation.y=.5*Math.sin(time*.9)*woke;
    rattle.rotation.x=.22*Math.sin(time*46)*rise(.7,1,woke);
  }};
}

/** A mound. It is a little nearer than last year. */
export function mound(): Creature {
  const object=new THREE.Group(), hill=new THREE.Group(), sleeper=oversleeper();
  put(hill,lump(2.7,72,.12,3),matte(0x5b7a40),0,.1,0).scale.set(1.25,.62,1);
  put(hill,lump(2.75,72,.12,3).scale(1.25,.64,1).translate(0,.12,0),grows(season.snow,{color:0xeef5fc}));
  // Nobody has asked what this is, or why it is above the snow.
  const tip=new THREE.Group();
  for (let i=0;i<8;i++) put(tip,new THREE.SphereGeometry(.17-.009*i,12,9),matte(i%2 ? 0xa07a48 : 0xdcc08a),0,.12*i,0).scale.y=.55;
  tip.position.set(2.9,.85,-1);
  tip.rotation.z=-.3;
  hill.add(tip);
  object.add(hill,sleeper.group);
  return {object,move({there,time}) {
    const scene=there.scenes.find(one=>one.id==="wake");
    const woke=scene ? rise(1,7,scene.age)*(1-rise(scene.lasts-8,scene.lasts-1,scene.age)) : 0;
    sleeper.group.visible=woke>.02;
    hill.visible=woke<.98;
    hill.scale.setScalar(1-.75*woke);
    sleeper.stir(woke,time);
    // It breathes. You could take it for the wind.
    if (!scene) hill.scale.y=1+.025*Math.sin(time*.6);
  }};
}
