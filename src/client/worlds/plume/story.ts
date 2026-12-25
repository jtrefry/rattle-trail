// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the rattlesnakes of Plume have left lying about, and one ladder.
import * as THREE from "three";
import { faceWest, speck } from "../painter.ts";
import { lump, matte, put } from "../props.ts";
import { column, weld } from "./flora.ts";

const wood=matte(0x9a7146), pale=matte(0xecdcb8), dark=matte(0x3a2c20), cream=matte(0xf3ead2);

/** A board on a post, with lines of something written on it. */
function sign(parent: THREE.Object3D,x: number,z: number,lines: number) {
  put(parent,new THREE.CylinderGeometry(.04,.05,1.3,6),wood,x,.65,z);
  put(parent,new THREE.BoxGeometry(.9,.62,.05),pale,x,1.25,z+.05);
  for (let i=0;i<lines;i++) put(parent,new THREE.BoxGeometry(.72-.2*speck(i,4),.04,.02),dark,x,1.46-.13*i,z+.085);
}

/** A curl of body, as a tube along the ground. */
function curl(points: [number, number][],up: number,thick: number,material: THREE.Material) {
  const path=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,up,z)));
  return new THREE.Mesh(new THREE.TubeGeometry(path,28,thick,7),material);
}

function deckchair(size=1) {
  const chair=new THREE.Group();
  for (const z of [-.32,.32]) {
    put(chair,new THREE.BoxGeometry(1.25,.05,.05),wood,0,.36,z).rotation.z=.5;
    put(chair,new THREE.BoxGeometry(1.1,.05,.05),wood,0,.3,z).rotation.z=-.55;
  }
  for (let i=0;i<5;i++) put(chair,new THREE.BoxGeometry(1.12,.02,.125),matte(i%2 ? 0xe9dfc4 : 0x3f7a5c),0,.42,-.25+.125*i).rotation.z=.5;
  chair.scale.setScalar(size);
  return chair;
}

export const story: Record<string, () => THREE.Object3D>={
  landings() {
    const one=new THREE.Group(), dent=matte(0x5f5644), rim=matte(0xf4eedd);
    for (let i=0;i<9;i++) {
      // Neater every time.
      const mess=1-i/8, x=-3.2+3.2*(i%3), z=-2.4+2.3*Math.floor(i/3);
      const body=Array.from({length:7},(_,k): [number,number]=>[x-.9+.3*k+.5*mess*(speck(i,k)-.5),z+.28*Math.sin(k*1.9)*(1-.5*mess)+1.1*mess*(speck(k,i)-.5)]);
      const edge=curl(body,.03,.17,rim), hole=curl(body,.075,.13,dent);
      hole.scale.y=edge.scale.y=.8;
      one.add(edge,hole);
    }
    // The first has a fence round it.
    for (let i=0;i<14;i++) put(one,lump(.09,i+3,.3,1),matte(0x6f675c),-3.2+1.35*Math.sin(i*.449),.06,-2.4+.95*Math.cos(i*.449));
    return faceWest(weld(one));
  },
  tally() {
    const one=new THREE.Group();
    put(one,new THREE.BoxGeometry(2.3,2,.2),matte(0x6b4e34),0,1.05,0);
    for (const x of [-.55,.55]) put(one,new THREE.BoxGeometry(.8,.05,.02),pale,x,1.86,.11);
    // Ways down on the left, and the one way up on the right.
    for (let i=0;i<72;i++) put(one,new THREE.BoxGeometry(.05,.07,.02),pale,-.95+.1*(i%9),1.72-.16*Math.floor(i/9),.11).rotation.z=1.2*speck(i,2);
    put(one,new THREE.BoxGeometry(.5,.05,.02),pale,.45,1.7,.11);
    // It is read from the north, where the root is.
    one.rotation.y=Math.PI;
    return faceWest(weld(one));
  },
  scores() {
    const one=new THREE.Group(), marks=[9,9,4];
    marks.forEach((mark,i)=>{
      const x=(i-1)*1.25;
      put(one,lump(.5,70+i,.12),matte(0x77705f),x,.12,0).scale.y=.5;
      put(one,new THREE.CylinderGeometry(.025,.03,1.15,6),wood,x,.85,-.12);
      put(one,new THREE.BoxGeometry(.62,.62,.04),cream,x,1.5,-.12);
      figure(one,mark,x,1.5);
    });
    return faceWest(weld(one));
  },
  queue() {
    const one=new THREE.Group();
    put(one,column(46,3,1.8,8,18),matte(0x6d5238));
    const groove=Array.from({length:80},(_,i)=>new THREE.Vector3((3.02-.012*i)*Math.sin(i*.4),.25+.3*i,(3.02-.012*i)*Math.cos(i*.4)));
    put(one,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(groove),160,.13,5),matte(0xc99f6a,{roughness:.35})).castShadow=false;
    for (let i=0;i<7;i++) put(one,new THREE.CylinderGeometry(2.3-.18*i,1,.22,12),matte(0xf0b565,{emissive:0xff9a34,emissiveIntensity:.7}),2.4*Math.sin(i*2.2),4.5+2.6*i,2.4*Math.cos(i*2.2)).castShadow=false;
    sign(one,1.7,4.2,3);
    // The line to stand behind.
    put(one,new THREE.BoxGeometry(1.8,.05,.12),cream,-.4,.09,5);
    return faceWest(weld(one));
  },
  deckchair() {
    const one=deckchair(), pack=matte(0xd2553d);
    put(one,new THREE.BoxGeometry(.2,.13,.16),pack,.28,.07,.08);
    for (const x of [.22,.34]) put(one,new THREE.BoxGeometry(.02,.14,.17),cream,x,.07,.08);
    return faceWest(weld(one));
  },
  /** The garden on a very old snake's back. Its rattle is outside, where anybody can see it. */
  garden() {
    const one=new THREE.Group(), moss=matte(0x5f7a3a), scale=matte(0x49593a);
    for (let i=0;i<4;i++) put(one,new THREE.TorusGeometry(3.1-.85*i,.72,9,34),i%2 ? moss : scale,0,.32+.5*i,0).rotation.x=Math.PI/2;
    put(one,new THREE.SphereGeometry(1.5,16,8,0,2*Math.PI,0,1.5),moss,0,1.55,0).scale.y=.5;
    for (let i=0;i<9;i++) put(one,new THREE.SphereGeometry(.44-.03*i,10,8),matte(i%2 ? 0xc9a86a : 0xa98a5e),-3.7-.05*i,.5+.36*i,1.2).scale.y=.55;
    for (let i=0;i<40;i++) {
      const turn=i*2.4, out=1+2.6*speck(i,6);
      put(one,new THREE.ConeGeometry(.09,.4+.5*speck(i,7),5),matte(i%3 ? 0x7fa04a : 0xd8b4cc),out*Math.sin(turn),1.1+.9*(1-out/3.6)+.35,out*Math.cos(turn));
    }
    // Somebody very small has been here before you.
    const camp=new THREE.Group();
    put(camp,new THREE.ConeGeometry(.17,.2,4),matte(0xc9a468),-.25,.1,0);
    for (let i=0;i<9;i++) put(camp,new THREE.BoxGeometry(.04,.12,.04),matte(0x8a8478),.28+.17*Math.sin(i*.7),.06,.17*Math.cos(i*.7));
    const chair=deckchair(.16);
    chair.position.set(-.02,0,.32);
    camp.add(chair);
    camp.position.set(.35,2.3,-.7);
    one.add(camp);
    return faceWest(weld(one));
  },
  /** It leans on nothing. */
  ladder() {
    const one=new THREE.Group(), metal=matte(0xc4ccd0,{metalness:.5,roughness:.35});
    for (const x of [-.28,.28]) put(one,new THREE.BoxGeometry(.06,5.6,.09),metal,x,2.75,0);
    for (let i=0;i<12;i++) put(one,new THREE.BoxGeometry(.54,.05,.07),i===2 ? matte(0xe0a070,{metalness:.5,roughness:.35,emissive:0xff6a2c,emissiveIntensity:.5}) : metal,0,.35+.44*i,0);
    one.rotation.x=-.28;
    return faceWest(weld(one));
  },
  cup() {
    const one=new THREE.Group();
    put(one,lump(.4,17,.18),matte(0x81756c),0,.2,0);
    put(one,new THREE.CylinderGeometry(.13,.09,.16,14,1,true),matte(0xd9cbb4,{side:THREE.DoubleSide}),0,.62,0);
    return one;
  },
};

/** A 9 or a 4, in straight strokes. */
function figure(parent: THREE.Object3D,digit: number,x: number,y: number) {
  const strokes: [number,number,number,number][]=digit===9
    ? [[0,.18,.24,.06],[0,0,.24,.06],[-.1,.09,.06,.2],[.1,0,.06,.4],[0,-.18,.24,.06]]
    : [[0,0,.26,.06],[-.1,.1,.06,.2],[.1,0,.06,.42]];
  for (const [dx,dy,wide,tall] of strokes) put(parent,new THREE.BoxGeometry(wide,tall,.03),dark,x+dx,y+dy,-.09);
}
