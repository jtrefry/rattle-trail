// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Yon looks: high, dry, and gold, and every tree in it leans one way.
// `server/src/game/worlds/yon.rt` says what is where.
import * as THREE from "three";
import { faceWest, hills, noise, rise, speck } from "../painter.ts";
import type { Now, Painter, Stage } from "../painter.ts";
import { lump, matte, put } from "../props.ts";
import { HITHER, noticeStone } from "../hither/index.ts";
import { garden, slowPost } from "../hither/life.ts";
import { SERPENT } from "../hither/sign.ts";
import { camp, light, raise, TWIN } from "../hither/sky.ts";

/** The server's middle of Yon. */
const X=21000;
const MIRROR={x:X+160,z:0,wide:56}, POST={x:X+470,z:-20}, DIAL={x:X+146,z:22};

const DUST=new THREE.Color(0xc08a45), STRAW=new THREE.Color(0xd9b25e), SALT=new THREE.Color(0xe6eff2);

/** From 0 beyond the edge of the Mirror to 1 on it. */
const mirror=(x: number,z: number)=>1-rise(MIRROR.wide-6,MIRROR.wide+1,Math.hypot(x-MIRROR.x,z-MIRROR.z)+4*noise(x/8,z/8));

/** Salt dries into plates with raised edges, and most of them have six sides. */
function plateEdge(x: number,z: number) {
  let near=9, next=9;
  const i=Math.floor(x/5), j=Math.floor(z/5);
  for (let a=i-1;a<=i+1;a++) for (let b=j-1;b<=j+1;b++) {
    const away=Math.hypot(x/5-a-.2-.6*speck(a,b),z/5-b-.2-.6*speck(b,a));
    if (away<near) { next=near; near=away; } else if (away<next) next=away;
  }
  return 1-rise(.02,.13,next-near);
}

export const yon: Painter={
  height(x,z) {
    const roll=2.4*hills(x/40,z/40)+.2*noise(x/5,z/5);
    return roll*rise(6,26,Math.hypot(x-X,z))*rise(8,24,Math.hypot(x-POST.x,z-POST.z))*rise(0,24,Math.hypot(x-MIRROR.x,z-MIRROR.z)-MIRROR.wide+4);
  },
  soil(x,z,color) {
    color.copy(DUST).lerp(STRAW,.5+.5*noise(x/11,z/11)).multiplyScalar(1+.26*hills(x/3.5,z/3.5));
    const salt=mirror(x,z);
    if (salt) color.lerp(SALT,salt).multiplyScalar(1-.4*salt*plateEdge(x,z));
  },
  trail:0xe3cfa0,
  light:now=>light(now,{
    day:0x3f78b8,dayEdge:0xf2ddb0, dusk:0x7a4f7c,duskEdge:0xff9a5c, night:0x0f0d2a,nightEdge:0x382f55,
    bounce:0xb5854a,shine:0x9fd0ff,
  }),
  models:{
    "lean-tree"() {
      const tree=new THREE.Group(), bark=matte(0x7a5638), lean=new THREE.Group();
      put(lean,new THREE.CylinderGeometry(.13,.27,4.4,8),bark,0,2.1,0);
      // Flat trays of leaves, each one tipped to catch the other world's light.
      for (let i=0;i<4;i++) {
        const tray=put(lean,lump(1.25-.2*i,60+i,.22),matte(i%2 ? 0xe0ac3e : 0xc8892e,{roughness:.8}),.35*(i%2 ? 1 : -1),2.7+.62*i,.25*(i%3-1));
        tray.scale.y=.2;
      }
      lean.rotation.set(.62*Math.cos(HOMEWARD),0,-.62*Math.sin(HOMEWARD));
      tree.add(lean);
      return faceWest(tree);
    },
    spire() {
      const one=new THREE.Group();
      // Old seabed, in stripes. The sea is on Hither now.
      for (let i=0;i<6;i++) {
        const wide=1.25-.13*i+.18*speck(i,3);
        put(one,new THREE.CylinderGeometry(wide*.92,wide,.95,9),matte(i%2 ? 0xd9a15a : 0xa8623a),.12*Math.sin(i*2),.42+.92*i,.12*Math.cos(i*3)).rotation.y=i;
      }
      put(one,lump(1.05,77,.25),matte(0x8f5233),.1,5.9,0).scale.y=.45;
      return one;
    },
    stone() { const one=new THREE.Group(); put(one,lump(.85,15),matte(0xa8784a),0,.28,0); return one; },
    tuft() {
      const one=new THREE.Group();
      for (let i=0;i<6;i++) {
        const blade=put(one,new THREE.ConeGeometry(.025,.55+.3*speck(i,4),4),matte(i%2 ? 0xe6c46a : 0xcfa049),.11*Math.sin(i*2.4),.28,.11*Math.cos(i*2.4));
        blade.rotation.set(.35*Math.cos(i*2.4),0,-.35*Math.sin(i*2.4));
        blade.castShadow=false;
      }
      return one;
    },
    notes:()=>noticeStone(0xa9794c),
    postbox() {
      const one=new THREE.Group(), red=matte(0xa8323a,{roughness:.5});
      put(one,new THREE.CylinderGeometry(.06,.08,1.1,8),matte(0x5f4a38),0,.55,0);
      put(one,new THREE.BoxGeometry(.5,.42,.62),red,0,1.25,0);
      put(one,new THREE.CylinderGeometry(.25,.25,.62,18,1,false,-Math.PI/2,Math.PI),red,0,1.46,0).rotation.x=-Math.PI/2;
      put(one,new THREE.BoxGeometry(.32,.035,.02),matte(0x1f1512),0,1.38,-.32);
      return one;
    },
    stump() {
      const one=new THREE.Group(), bark=matte(0x7a5638,{side:THREE.DoubleSide});
      put(one,new THREE.CylinderGeometry(.62,.8,1.1,14,1,true,.45,2*Math.PI-.9),bark,0,.5,0);
      for (let i=0;i<22;i++) {
        const letter=put(one,new THREE.BoxGeometry(.3,.012,.2),matte(i%4 ? 0xf3ead2 : 0xdfe8ea),.75*(speck(i,1)-.5),.12+.022*i,.75*(speck(i,2)-.5));
        letter.rotation.set(.3*(speck(i,3)-.5),i*1.7,.3*(speck(i,4)-.5));
      }
      for (let i=0;i<3;i++) put(one,new THREE.BoxGeometry(.3,.012,.2),matte(0xf3ead2),.5*(i-1),.05,1.1+.2*(i%2)).rotation.y=i*1.1;
      return one;
    },
    // Too bright to be salt, and too neat to be an accident.
    "mirror-sign"() {
      const one=new THREE.Group(), bright=matte(0xffffff,{emissive:0xffe3a0,emissiveIntensity:1.1,metalness:.4,roughness:.1});
      for (const [x,y] of SERPENT) put(one,new THREE.CylinderGeometry(.26,.3,.14,6),bright,8*x,.07,-8*y).castShadow=false;
      return one;
    },
    "dial-stone"() {
      const one=new THREE.Group();
      put(one,new THREE.CylinderGeometry(1.5,1.6,.1,36),matte(0xb9a98c),0,.05,0);
      for (let i=0;i<12;i++) put(one,new THREE.BoxGeometry(.07,.03,.26),matte(0x5f4a38),1.25*Math.sin(i*Math.PI/6),.11,1.25*Math.cos(i*Math.PI/6)).rotation.y=i*Math.PI/6;
      return one;
    },
  },
  camp:()=>camp(0xd9a85a),
  source:()=>garden(0x4f9fe0,0xe4f6ff),
  creatures:{"slow-post":slowPost},
  // Dry gold over whatever they were born with.
  finishes:{yon:{dark:0x8a4a0c,light:0xffd56a,share:.65}},
  build,
};
const HOMEWARD=Math.atan2(TWIN.x,TWIN.z);

function build(stage: Stage) {
  const sky=raise(stage,HITHER,44);
  // Nobody casts it.
  const third=new THREE.Group(), ink=new THREE.MeshBasicMaterial({color:0x1a1410,transparent:true,opacity:0,depthWrite:false});
  for (const [x,y] of SERPENT) {
    const dot=new THREE.Mesh(new THREE.CircleGeometry(.2,12),ink);
    dot.rotation.x=-Math.PI/2;
    dot.position.set(1.9*x,0,-1.9*y);
    third.add(dot);
  }
  third.position.set(DIAL.x+.6,yon.height(DIAL.x,DIAL.z)+.13,DIAL.z+1.9);
  stage.group.add(third);
  return (now: Now)=>{
    sky(now);
    const scene=now.there.scenes.find(one=>one.id==="third-shadow");
    third.visible=Boolean(scene);
    if (scene) ink.opacity=.6*rise(0,.8,scene.age)*(1-rise(3.6,4.8,scene.age));
  };
}
