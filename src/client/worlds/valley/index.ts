// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Small things in the valley and its mines that its story and its secrets
// need. `server/src/game/worlds/valley.rt` says what each one does.
import * as THREE from "three";
import type { Ground } from "../../actor.ts";
import { speck } from "../painter.ts";
import { lump, matte, put } from "../props.ts";

const RED=0xb5372c, WOOD=0x6e5036, PAPER=0xe9dfc4;

/** A mitten about as long as a hand, lying on its back. */
function mitten(color=RED) {
  const one=new THREE.Group(), wool=matte(color,{roughness:1});
  put(one,new THREE.SphereGeometry(.09,12,9),wool,0,.04,-.05).scale.set(.85,.4,1.35);
  put(one,new THREE.SphereGeometry(.04,8,7),wool,.09,.035,0).scale.set(1.1,.6,.9);
  put(one,new THREE.CylinderGeometry(.062,.062,.07,12),matte(0xf0e3cd,{roughness:1}),0,.04,.09).rotation.x=Math.PI/2;
  return one;
}

function notice() {
  const board=new THREE.Group();
  put(board,new THREE.CylinderGeometry(.04,.05,1.3,7),matte(WOOD),0,.65,0);
  put(board,new THREE.BoxGeometry(.5,.38,.03),matte(PAPER),0,1.2,.05);
  for (let i=0;i<4;i++) put(board,new THREE.BoxGeometry(.36-.09*(i%2),.022,.005),matte(0x3d3428),-.03*(i%2),1.31-.07*i,.07);
  const pinned=mitten();
  pinned.position.set(.31,1.1,.09);
  pinned.rotation.set(Math.PI/2,0,.2);
  board.add(pinned);
  return board;
}

function drawer() {
  const chest=new THREE.Group(), pine=matte(0x9b7146);
  put(chest,new THREE.BoxGeometry(.66,.62,.42),pine,0,.31,0);
  put(chest,new THREE.BoxGeometry(.58,.17,.3),matte(0x7d5936),0,.44,.24);
  for (let i=0;i<4;i++) {
    const one=mitten([RED,0x35608a,0x4f7a41,0xc99a35][i]);
    one.position.set(-.18+.12*i,.5+.02*(i%2),.24);
    one.rotation.y=2*speck(i,1);
    chest.add(one);
  }
  return chest;
}

/** Red wool from the grass to a hollow log. */
function thread(ground: Ground,x: number,z: number) {
  const points=Array.from({length:16},(_,i)=>{
    const px=x-2.6+.2*i, pz=z+.35*Math.sin(i*.9);
    return new THREE.Vector3(px-x,ground(px,pz)-ground(x,z)+.03,pz-z);
  });
  const object=new THREE.Group();
  put(object,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),40,.012,5),matte(RED,{roughness:1}));
  return object;
}

function nest() {
  const object=new THREE.Group();
  for (let i=0;i<46;i++) {
    const turn=i*2.4, leaf=put(object,new THREE.CircleGeometry(.11,5),matte([0x7a5530,0x8f6a3a,0x5f4529][i%3]!,{side:THREE.DoubleSide}),(.36+.16*speck(i,2))*Math.sin(turn),.05+.1*speck(i,4),(.36+.16*speck(i,2))*Math.cos(turn));
    leaf.rotation.set(-1.2+speck(i,5),turn,speck(i,6));
  }
  for (let i=0;i<11;i++) {
    const one=mitten([RED,0x35608a,0x4f7a41,0xc99a35,0x7a4f8c][i%5]);
    one.position.set(.2*Math.sin(i*2.1),.03+.012*i,.2*Math.cos(i*2.1));
    one.rotation.y=i*1.7;
    object.add(one);
  }
  return object;
}

/** The one dead bush among green ones. */
function deadBush() {
  const bush=new THREE.Group(), dry=matte(0x8a7f6d);
  for (let i=0;i<13;i++) {
    const tall=.6+.5*speck(i,7), twig=put(bush,new THREE.CylinderGeometry(.008,.024,tall,5),dry,0,tall/2,0);
    twig.geometry.translate(0,0,0);
    twig.position.set(.28*Math.sin(i*2.4)*tall,tall*.46,.28*Math.cos(i*2.4)*tall);
    twig.rotation.set(.62*Math.cos(i*2.4),0,-.62*Math.sin(i*2.4));
  }
  return bush;
}

function mailbox() {
  const box=new THREE.Group(), tin=matte(0x8d9aa2,{metalness:.5,roughness:.45});
  put(box,new THREE.BoxGeometry(.09,1,.09),matte(WOOD),0,.5,0);
  put(box,new THREE.BoxGeometry(.24,.15,.46),tin,0,1.07,0);
  put(box,new THREE.CylinderGeometry(.12,.12,.46,16,1,false,0,Math.PI),tin,0,1.145,0).rotation.set(Math.PI/2,Math.PI/2,0,"YXZ");
  put(box,new THREE.BoxGeometry(.015,.16,.05),matte(RED),.135,1.22,-.08);
  return box;
}

function canteen() {
  const one=new THREE.Group();
  put(one,new THREE.CylinderGeometry(.15,.15,.08,18),matte(0x6b7b52),0,1.25,0).rotation.x=Math.PI/2;
  put(one,new THREE.CylinderGeometry(.03,.03,.07,9),matte(0x33302a),0,1.43,0);
  put(one,new THREE.CylinderGeometry(.03,.05,1.7,7),matte(WOOD),0,.85,-.09);
  return one;
}

function lamp() {
  const one=new THREE.Group(), brass=matte(0xb98a3b,{metalness:.7,roughness:.35});
  put(one,new THREE.CylinderGeometry(.09,.11,.07,14),brass,0,.04,0);
  put(one,new THREE.CylinderGeometry(.07,.07,.16,14),new THREE.MeshStandardMaterial({color:0xffe2a8,emissive:0xffb656,emissiveIntensity:1.1}),0,.15,0);
  put(one,new THREE.CylinderGeometry(.04,.09,.06,14),brass,0,.26,0);
  put(one,new THREE.TorusGeometry(.08,.01,6,18),brass,0,.33,0);
  return one;
}

/** BACK IN FIVE MINUTES, on a chain. */
function sign() {
  const board=new THREE.Group(), canvas=document.createElement("canvas");
  canvas.width=256; canvas.height=128;
  const ink=canvas.getContext("2d")!;
  ink.fillStyle="#d9ceb0"; ink.fillRect(0,0,256,128);
  ink.fillStyle="#6b3a2c"; ink.font="bold 34px system-ui"; ink.textAlign="center";
  ink.fillText("BACK IN",128,54); ink.fillText("5 MINUTES",128,94);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  put(board,new THREE.BoxGeometry(.62,.31,.03),matte(WOOD),0,1.2,0);
  put(board,new THREE.PlaneGeometry(.58,.27),new THREE.MeshStandardMaterial({map,roughness:.9}),0,1.2,.017);
  for (const x of [-.24,.24]) put(board,new THREE.CylinderGeometry(.008,.008,.8,5),matte(0x4d5054),x,1.72,0);
  return board;
}

function crystal() {
  const one=new THREE.Group(), glass=new THREE.MeshStandardMaterial({color:0xbfe4ff,emissive:0x6fc4ff,emissiveIntensity:.7,roughness:.15});
  for (let i=0;i<6;i++) {
    const tall=.25+.4*speck(i,8), shard=put(one,new THREE.ConeGeometry(.06,tall,6),glass,.14*Math.sin(i*2.2),tall/2,.14*Math.cos(i*2.2));
    shard.rotation.set(.3*Math.cos(i*2.2),i,-.3*Math.sin(i*2.2));
  }
  return one;
}

/** One deer. Its walk is always the same, to the step. */
function deer(ground: Ground) {
  const one=new THREE.Group(), coat=matte(0x9c6b41), pale=matte(0xe8d9bd);
  put(one,new THREE.SphereGeometry(.3,14,10),coat,0,.95,0).scale.set(.8,.85,1.7);
  put(one,new THREE.CylinderGeometry(.09,.15,.6,9),coat,0,1.28,.5).rotation.x=.55;
  const head=put(one,new THREE.SphereGeometry(.13,12,9),coat,0,1.58,.72);
  head.scale.set(.8,.85,1.5);
  for (const x of [-.12,.12]) put(one,new THREE.ConeGeometry(.05,.2,6),coat,x,1.74,.62).rotation.z=-x*7;
  put(one,new THREE.SphereGeometry(.08,8,6),pale,0,1.05,-.52);
  const legs=[[-.14,.34],[.14,.34],[-.14,-.32],[.14,-.32]].map(([x,z])=>{
    const leg=new THREE.Group();
    put(leg,new THREE.CylinderGeometry(.045,.03,.85,6),coat,0,-.42,0);
    leg.position.set(x!,.85,z!);
    one.add(leg);
    return leg;
  });
  const stops: [x: number, z: number][]=[[96.4,20],[95.4,37],[99.4,60]];
  return {one,walk() {
    // Four minutes there and back, by the clock, so that everybody sees the same.
    const turn=Date.now()/240000%1, way=turn<.5 ? turn*4 : 4-turn*4, i=Math.min(1,Math.floor(way));
    // It stops at the same place each time, and looks at nothing.
    const part=Math.min(1,(way-i)*1.12), [ax,az]=stops[i]!, [bx,bz]=stops[i+1]!, x=ax+(bx-ax)*part, z=az+(bz-az)*part;
    one.position.set(x,ground(x,z),z);
    one.rotation.y=Math.atan2(bx-ax,bz-az)+(turn<.5 ? 0 : Math.PI);
    legs.forEach((leg,k)=>{ leg.rotation.x=part<1 ? .35*Math.sin(way*150+(k%3 ? Math.PI : 0)) : 0; });
  }};
}

/** Everything here, where it stands. The mines are far to the west, so one of these is only drawn when its own place is. */
export function valleyProps(surface: THREE.Object3D,scene: THREE.Scene,ground: Ground) {
  const stand=(parent: THREE.Object3D,object: THREE.Object3D,x: number,z: number,turn=0,lift=0)=>{
    object.position.set(x,ground(x,z)+lift,z);
    object.rotation.y=turn;
    parent.add(object);
    return object;
  };
  stand(surface,notice(),-75.4,37.7,-.4);
  stand(surface,drawer(),17.5,16.2,Math.PI/2,.08);
  stand(surface,thread(ground,14.6,33.9),14.6,33.9);
  stand(surface,nest(),70,53.6);
  stand(surface,deadBush(),-61,17);
  stand(surface,mailbox(),54.8,47.4,.5);
  stand(surface,numberedStone(),40.9,18.9);
  const {one: animal,walk}=deer(ground);
  surface.add(animal);
  const below=[
    stand(scene,canteen(),-459.3,36.3),
    stand(scene,sign(),-430,-78.4),
    stand(scene,lamp(),-701,94.6),
    stand(scene,crystal(),-734.6,37.4),
  ];
  /** Call for each frame. */
  return (x: number,z: number)=>{
    animal.visible=x>-150;
    if (animal.visible) walk();
    for (const one of below) one.visible=Math.hypot(one.position.x-x,one.position.z-z)<45;
  };
}

/** The stone with a number under it. */
function numberedStone() {
  const one=new THREE.Group();
  put(one,lump(.3,55,.2),matte(0x7d8583),0,.1,0).scale.y=.6;
  return one;
}
