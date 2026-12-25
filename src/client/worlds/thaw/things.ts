// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything that stands somewhere on Thaw. Whatever has a season is made
// with `grows`, and comes and goes without being asked.
import * as THREE from "three";
import { faceWest, speck } from "../painter.ts";
import type { Source } from "../painter.ts";
import { lump, matte, put } from "../props.ts";
import { bunch, grows, isFrozen, season } from "./seasons.ts";

const SNOW=0xeef5fc, WOOD=0x6b4e38, STONE=0x7b8088, ICE=0xb5dcee, OLD_ICE=0x7db9d8;
const snowy=grows(season.snow,{color:SNOW,roughness:.8});
const leafy=grows(season.bloom,{vertexColors:true,side:THREE.DoubleSide},.35);
const ice=(color: number,opacity=.88)=>matte(color,{roughness:.12,transparent:true,opacity,emissive:0x123c5c,emissiveIntensity:.3});

/** One flower: a stem, some leaves, and a head of petals that looks at the sun. */
function flower(x: number,z: number,tall: number,wide: number,color: number,petals: number): [THREE.BufferGeometry, number][] {
  const parts: [THREE.BufferGeometry, number][]=[[new THREE.CylinderGeometry(.03*wide,.045*wide,tall,4,1,true).translate(x,tall/2,z),0x4f7f35]];
  for (let i=0;i<petals;i++) {
    const petal=new THREE.CircleGeometry(.34*wide,6).scale(.6,1.2,1).translate(0,.44*wide,0).rotateX(.3).rotateZ(2*Math.PI*i/petals);
    parts.push([petal.rotateX(-1).rotateY(2.6).translate(x,tall,z),color]);
  }
  parts.push([new THREE.IcosahedronGeometry(.17*wide,1).scale(1,.6,1).translate(x,tall+.04*wide,z),0xf6c945]);
  return parts;
}

/** Only for the way it looks: nothing that small needs a shadow. */
function soft(group: THREE.Group,shape: THREE.BufferGeometry,material: THREE.Material) {
  const mesh=put(group,shape,material);
  mesh.castShadow=false;
  return mesh;
}

export const models: Record<string, () => THREE.Object3D>={
  larch() {
    const tree=new THREE.Group(), needles: [THREE.BufferGeometry, number][]=[], load: THREE.BufferGeometry[]=[];
    put(tree,new THREE.CylinderGeometry(.05,.24,6.4,8),matte(WOOD),0,3.2,0);
    for (let i=0;i<15;i++) {
      const up=1.7+.31*i, long=2.1-.115*i, turn=i*2.4;
      const branch=put(tree,new THREE.CylinderGeometry(.015,.05,long,5),matte(WOOD),.45*long*Math.sin(turn),up-.06*long,.45*long*Math.cos(turn));
      branch.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(Math.sin(turn),-.14,Math.cos(turn)).normalize());
      const x=.6*long*Math.sin(turn), z=.6*long*Math.cos(turn);
      needles.push([lump(.44*long,i+3,.4,1).scale(1,.42,1).translate(x,up-.12,z),i%3 ? 0x7fae45 : 0x98bf52]);
      load.push(new THREE.IcosahedronGeometry(.26*long,1).scale(1,.24,1).translate(x*.9,up+.03,z*.9));
    }
    put(tree,bunch(needles),leafy).castShadow=false;
    put(tree,bunch(load.map(one=>[one,SNOW])),grows(season.snow,{vertexColors:true})).castShadow=false;
    return tree;
  },
  boulder() {
    const one=new THREE.Group();
    put(one,lump(1,5,.3),matte(STONE),0,.35,0).scale.set(1.1,.95,.95);
    put(one,lump(.86,6,.15).scale(1.05,.35,.92).translate(0,1.02,0),snowy);
    return one;
  },
  "giant-flower"() {
    const one=new THREE.Group();
    soft(one,bunch([
      ...flower(0,0,2.7,1.25,0xef6f5e,7),...flower(.5,.35,2.1,1,0xf3a7c4,6),...flower(-.45,.3,1.6,.9,0xf7e3a1,6),
      ...[0,1,2,3].map((i): [THREE.BufferGeometry, number]=>[new THREE.CircleGeometry(.5,6).scale(.4,1.3,1).translate(0,.6,0).rotateX(.7).rotateY(i*1.6),0x5f9440]),
    ]),leafy);
    return one;
  },
  flowers() {
    const one=new THREE.Group(), colors=[0xf4f0ff,0xe2679a,0xf5cf4b,0x7f7be0];
    soft(one,bunch(colors.flatMap((color,i)=>flower(.42*Math.sin(i*2.1),.42*Math.cos(i*2.1),.3+.14*speck(i,4),.42,color,4))),leafy);
    return one;
  },
  fern() {
    const one=new THREE.Group();
    // The spring keeps these green all year.
    const fronds=Array.from({length:7},(_,i): [THREE.BufferGeometry, number]=>[new THREE.CircleGeometry(.4,5).scale(.3,1.3,1).translate(0,.45,0).rotateX(.75).rotateY(i*.9),i%2 ? 0x3f8a4a : 0x5da552]);
    soft(one,bunch(fronds),matte(0xffffff,{vertexColors:true,side:THREE.DoubleSide}));
    return one;
  },
  seedhead() {
    const one=new THREE.Group(), stalks: [THREE.BufferGeometry, number][]=[];
    for (let i=0;i<4;i++) {
      const x=.2*Math.sin(i*2.4), z=.2*Math.cos(i*2.4), tall=.6+.4*speck(i,8);
      stalks.push([new THREE.CylinderGeometry(.01,.016,tall,3,1,true).translate(x,tall/2,z),0x8a6b45],[new THREE.IcosahedronGeometry(.06,0).translate(x,tall,z),0x6e4a2c]);
    }
    soft(one,bunch(stalks),matte(0xffffff,{vertexColors:true}));
    return one;
  },
  drift() {
    const one=new THREE.Group();
    put(one,lump(1.6,12,.18,3).scale(1.5,.3,.8),snowy).castShadow=false;
    return faceWest(one);
  },
  "blue-ice"() {
    const one=new THREE.Group();
    for (let i=0;i<4;i++) {
      const tall=1.2+1.9*speck(i,2), turn=i*2.2, slab=put(one,lump(.62,i+90,.2,1).scale(1,tall,.8),ice(i%2 ? ICE : OLD_ICE,.93),.55*Math.sin(turn),tall*.4,.55*Math.cos(turn));
      slab.rotation.set(.2*Math.cos(turn),i,-.2*Math.sin(turn));
    }
    return one;
  },
  "oldest-ice"() {
    const one=new THREE.Group();
    put(one,lump(.75,33,.22),ice(0x1c5f9c,.8),0,.35,0).scale.set(1.25,.9,1);
    // Something warm, a very long way in.
    put(one,new THREE.SphereGeometry(.11,10,8),matte(0xffb35c,{emissive:0xff8a2c,emissiveIntensity:1.6}),0,.45,0);
    return one;
  },
  "old-tracks"() {
    const one=new THREE.Group();
    for (const z of [-.35,.35]) put(one,new THREE.BoxGeometry(3,.03,.13),matte(0x0b2c4c),0,.07,z).castShadow=false;
    put(one,new THREE.BoxGeometry(3.3,.12,1.5),ice(0x5fb0e0,.5),0,.1,0).castShadow=false;
    return faceWest(one);
  },
  log() {
    const one=new THREE.Group();
    // Layer on layer, each with its two words.
    for (let i=0;i<14;i++) {
      const wide=2.5-.06*i;
      put(one,new THREE.BoxGeometry(wide,.23,.7),matte(new THREE.Color(0x174a7c).lerp(new THREE.Color(0xc4e6f4),i/13).getHex(),{roughness:.2}),.05*(speck(i,3)-.5),.235*i-1.2,0);
      for (let k=0;k<5;k++) put(one,new THREE.BoxGeometry(.05,.11,.02),matte(i===5 ? 0xffb35c : 0xffffff),-.32+.11*k+(k>2 ? .12 : 0),.235*i-1.2,-.36).rotation.z=.25*(speck(k,i)-.5);
    }
    // It faces whoever comes down the stair.
    one.rotation.y=Math.PI;
    const turned=new THREE.Group();
    turned.add(one);
    return faceWest(turned);
  },
  straws() {
    const one=new THREE.Group();
    put(one,lump(.75,24,.12),matte(STONE),0,.2,0).scale.set(1.5,.5,.9);
    for (let i=0;i<9;i++) {
      const long=i===6 ? .16 : .42;
      put(one,new THREE.CylinderGeometry(.018,.018,long,7),matte(0xe0bb5c),-.65+.16*i,.6,long/2-.2).rotation.x=Math.PI/2;
    }
    const drool=put(one,new THREE.CircleGeometry(.1,14),matte(0xbfe4f2,{roughness:.05}),.31,.6,.18);
    drool.rotation.x=-Math.PI/2;
    return faceWest(one);
  },
  beds() {
    const one=new THREE.Group(), moss=matte(0x55773a), dent=matte(0x3d3426);
    const fur=[0x9a7048,0xb58a55,0x6f6a62,0xc9b18a], sleepers: [THREE.BufferGeometry, number][]=[];
    for (let row=0;row<4;row++) for (let k=0;k<7;k++) {
      const x=(k-3)*1.25, z=(row-1.5)*1.3;
      put(one,new THREE.TorusGeometry(.42,.09,6,14),moss,x,.12,z).rotation.x=Math.PI/2;
      const floor=put(one,new THREE.CircleGeometry(.4,14),dent,x,.13,z);
      floor.rotation.x=-Math.PI/2;
      floor.castShadow=false;
      const color=fur[(row*7+k)%4]!;
      // A ball of fur, two ears, and a tail over the nose.
      sleepers.push([lump(.28,row*7+k,.12,2).scale(1.1,.75,1).translate(x,.3,z),color]);
      for (const side of [-.09,.09]) sleepers.push([new THREE.ConeGeometry(.05,.12,5).translate(x+side,.53,z-.12),color]);
      sleepers.push([new THREE.TorusGeometry(.2,.055,6,12,3.6).rotateX(Math.PI/2).translate(x,.36,z),0xf1e6d2]);
    }
    put(one,bunch(sleepers),grows(season.snow,{vertexColors:true,roughness:1}));
    return faceWest(one);
  },
  "long-bed"() {
    const one=new THREE.Group(), moss=matte(0x4d6f35), dent=matte(0x352d21);
    put(one,new THREE.BoxGeometry(15,.06,1.5),dent,0,.12,0).castShadow=false;
    for (let i=0;i<20;i++) for (const z of [-.95,.95]) put(one,lump(.5,i%5+60,.25,1),moss,-7.6+.8*i,.16,z).scale.set(1,.65,.6);
    put(one,lump(.75,71,.08),matte(0xe9e2d2,{roughness:1}),-6.9,.3,0).scale.set(.75,.38,1);
    put(one,new THREE.BoxGeometry(.4,.02,.28),matte(0xf6edd2),-6.9,.62,0).rotation.z=.12;
    return faceWest(one);
  },
  spring() {
    const one=new THREE.Group(), pool=new THREE.Group();
    const water=put(pool,new THREE.CircleGeometry(5,40),matte(0x37a7a0,{roughness:.08,emissive:0x0d4f4c,emissiveIntensity:.6}),0,.12,0);
    water.rotation.x=-Math.PI/2;
    [0xe2a24a,0xd2773a].forEach((color,i)=>{
      const rim=put(pool,new THREE.RingGeometry(4.6+.5*i,5.5+.5*i,40),matte(color),0,.115-.02*i,0);
      rim.rotation.x=-Math.PI/2;
    });
    // The side by the trail is open, for coming and going.
    for (let i=0;i<15;i++) if (i!==7 && i!==8) put(pool,lump(.45+.3*speck(i,2),i+80,.25),matte(STONE),5.7*Math.sin(i*.42),.12,5.7*Math.cos(i*.42));
    one.add(pool);
    // Only in winter: the Regular, up to its chin, and its rattle, which is off duty.
    const scales=grows(season.snow,{vertexColors:true});
    const neck=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.5,0,0],[-.2,.12,.1],[0,.42,0],[.02,.72,0]].map(([x,y,z])=>new THREE.Vector3(x,y,z))),14,.12,9);
    const head: [THREE.BufferGeometry, number][]=[[neck,0xc99b5c],[new THREE.SphereGeometry(.2,14,10).scale(1.45,.62,1.05).translate(.16,.8,0),0xc99b5c]];
    for (const z of [-.13,.13]) head.push([new THREE.SphereGeometry(.04,8,6).translate(.3,.87,z),0x17130e]);
    head.push([new THREE.BoxGeometry(.3,.09,.24).translate(.08,.96,0),0xf7f4ec],[new THREE.BoxGeometry(.31,.03,.06).translate(.08,.98,0),0xc0392b]);
    for (let i=0;i<7;i++) head.push([new THREE.SphereGeometry(.085-.007*i,9,7).scale(1,.6,1).translate(-1.3,.2+.075*i,.35),i%2 ? 0xa8875a : 0xd9bd88]);
    put(one,bunch(head),scales,1.1,.05,-1.6);
    put(one,new THREE.CylinderGeometry(.03,.04,1.1,6),matte(WOOD),5.6,.6,2.6);
    put(one,new THREE.BoxGeometry(.08,.45,.9),matte(0xb98a5c),5.6,1.15,2.6);
    return faceWest(one);
  },
  alarm() {
    const one=new THREE.Group(), brass=matte(0xc9973a,{metalness:.75,roughness:.28,side:THREE.DoubleSide});
    const line=[[.08,1.35],[.3,1.32],[.42,1.1],[.48,.7],[.62,.35],[.86,.12],[.84,.05]].map(([r,y])=>new THREE.Vector2(r,y));
    put(one,new THREE.LatheGeometry(line,28),brass,0,.32,0);
    put(one,new THREE.SphereGeometry(.13,12,9),matte(0x7a5a24,{metalness:.6}),0,.36,0);
    for (const x of [-1.15,1.15]) put(one,new THREE.CylinderGeometry(.07,.1,2.1,8),matte(WOOD),x,1.05,0);
    put(one,new THREE.CylinderGeometry(.07,.07,2.6,8),matte(WOOD),0,1.98,0).rotation.z=Math.PI/2;
    put(one,new THREE.CylinderGeometry(.025,.025,.35,6),brass,0,1.82,0);
    // The card, on a string.
    put(one,new THREE.BoxGeometry(.4,.28,.02),matte(0xf6edd2),.55,.75,.72).rotation.set(-.2,.25,.08);
    return faceWest(one);
  },
  "relay-rock"() {
    const one=new THREE.Group();
    put(one,lump(1.3,44,.16,3),matte(0x6d6f78),0,1.3,0).scale.set(1.15,1.35,.6);
    // Every summer's marks, the oldest lowest and most worn.
    const marks: [THREE.BufferGeometry, number][]=[];
    for (let i=0;i<90;i++) {
      const row=Math.floor(i/10), fade=new THREE.Color(0x8b8d96).lerp(new THREE.Color(0xf4e6c8),row/8).getHex();
      marks.push([new THREE.BoxGeometry(.03,.09+.05*speck(i,2),.02).rotateZ(2*speck(i,1)-1).translate(-.6+.13*(i%10),.42+.24*row,.9-.045*Math.abs(row-3.5)),fade]);
    }
    put(one,bunch(marks),matte(0xffffff,{vertexColors:true}));
    return faceWest(one);
  },
  kettle() {
    const one=new THREE.Group(), iron=matte(0x2f3338,{metalness:.5,roughness:.45});
    for (let i=0;i<3;i++) {
      const leg=put(one,new THREE.CylinderGeometry(.025,.03,1.5,6),matte(WOOD),.3*Math.sin(i*2.09),.7,.3*Math.cos(i*2.09));
      leg.rotation.set(-.4*Math.cos(i*2.09),0,.4*Math.sin(i*2.09));
    }
    put(one,new THREE.SphereGeometry(.24,16,12),iron,0,.48,0).scale.y=.85;
    put(one,new THREE.CylinderGeometry(.03,.05,.26,8),iron,.26,.55,0).rotation.z=-.9;
    put(one,new THREE.TorusGeometry(.2,.016,6,16,Math.PI),iron,0,.62,0);
    for (let i=0;i<6;i++) put(one,lump(.08,i+50,.3,1),matte(i%2 ? 0x2a2320 : 0xff7a35,i%2 ? {} : {emissive:0xff5a1c,emissiveIntensity:1.2}),.13*Math.sin(i),.06,.13*Math.cos(i));
    return one;
  },
  "flat-stone"() { const one=new THREE.Group(); put(one,lump(.8,19,.08),matte(0x969ba3),0,.02,0).scale.set(1,.28,1); return one; },
  "first-flower"() {
    const one=new THREE.Group();
    soft(one,bunch(flower(0,0,.42,.75,0xfff6fb,7)),grows(season.first,{vertexColors:true,side:THREE.DoubleSide,emissive:0x5a4a55}));
    return one;
  },
  cup() {
    const one=new THREE.Group();
    put(one,lump(.4,17,.18),matte(STONE),0,.2,0);
    put(one,new THREE.CylinderGeometry(.13,.09,.16,14,1,true),matte(0xd9e4ea,{side:THREE.DoubleSide}),0,.62,0);
    return one;
  },
};

/** A block of old ice. While it has air for this player it fizzes. In summer it is a puddle. */
export function airBlock(): Source {
  const object=new THREE.Group(), block=new THREE.Group();
  put(block,lump(.62,27,.18),ice(0x4fa4dc,.8),0,.5,0).scale.set(1,1.25,.9);
  put(block,lump(.4,28,.2),ice(0x9ad2ee,.8),.6,.22,.2);
  object.add(block);
  const puddle=put(object,new THREE.CircleGeometry(.8,20),matte(0x3f7f94,{roughness:.05}),0,.07,0);
  puddle.rotation.x=-Math.PI/2;
  const fizz=Array.from({length:10},(_,i)=>{
    const bubble=put(object,new THREE.SphereGeometry(.035+.03*speck(i,1),8,6),matte(0xffffff,{emissive:0xbfefff,emissiveIntensity:.8,transparent:true,opacity:.85}));
    bubble.castShadow=false;
    return bubble;
  });
  return {object,show(full,{time}) {
    block.visible=isFrozen();
    puddle.visible=!block.visible && season.bloom.value<.9;
    // Once its air is gone it slumps.
    block.scale.y=full ? 1 : .55;
    fizz.forEach((bubble,i)=>{
      bubble.visible=full;
      const up=(speck(i,4)+time*(.12+.1*speck(i,5)))%1;
      bubble.position.set(.5*Math.sin(i*2.4)*(1-.4*up),.3+1.9*up,.5*Math.cos(i*2.4)*(1-.4*up));
    });
  }};
}

/** A snow house in winter. In summer, a meadow with a lamp in it. */
export function snowHouse(): THREE.Object3D {
  const camp=new THREE.Group(), house=new THREE.Group(), bricks: [THREE.BufferGeometry, number][]=[];
  for (let row=0;row<6;row++) {
    const lift=row*.26, count=Math.max(4,17-3*row);
    for (let i=0;i<count;i++) {
      const turn=2*Math.PI*(i+.5*(row%2))/count;
      // The door looks at the middle of the camp.
      if (row<3 && Math.cos(turn-1)>.93) continue;
      const brick=new THREE.BoxGeometry(2*Math.PI*2.1*Math.cos(lift)/count*.96,.52,.34).translate(0,0,2.1).rotateX(-lift).rotateY(turn);
      bricks.push([brick,(i+row)%3 ? 0xe8f2fb : 0xd2e4f4]);
    }
  }
  put(house,bunch(bricks),grows(season.snow,{vertexColors:true})).castShadow=false;
  house.position.set(-4.8,.15,-3.4);
  camp.add(house);
  put(camp,new THREE.CylinderGeometry(.05,.07,2.6,7),matte(WOOD),3.4,1.3,-3.2);
  put(camp,new THREE.SphereGeometry(.17,12,9),new THREE.MeshStandardMaterial({color:0xffdda0,emissive:0xffb656,emissiveIntensity:2.6}),3.4,2.62,-3.2).castShadow=false;
  put(camp,new THREE.BoxGeometry(.9,.55,.6),matte(WOOD),4.2,.28,-2.3).rotation.y=.4;
  return camp;
}
