// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything that stands somewhere on Thaw. Whatever has a season is made
// with `grows`, and comes and goes without being asked.
import * as THREE from "three";
import { speck } from "../painter.ts";
import type { Painter, Source } from "../painter.ts";
import { lump, matte, put, venomCup, weld } from "../props.ts";
import { plants } from "./land.ts";
import { flatStone, kettle, relayRock } from "./secrets.ts";
import { alarm, longBed, spring, straws } from "./shift.ts";
import { logEnd, oldestIce, rubble } from "./stair.ts";
import { sleeper } from "./sleepers.ts";
import { bunch, grows, isFrozen, season } from "./seasons.ts";

const WOOD=0x6b4e38, STONE=0x7b8088;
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

export const models: Painter["models"]={
  ...plants,
  "oldest-ice":oldestIce,"old-tracks":()=>new THREE.Group(),log:logEnd,rubble,
  sleeper,straws,spring,alarm,kettle,
  "long-bed":longBed,"relay-rock":relayRock,"flat-stone":flatStone,
  "first-flower"() {
    const one=new THREE.Group();
    soft(one,bunch(flower(0,0,.42,.75,0xfff6fb,7)),grows(season.first,{vertexColors:true,side:THREE.DoubleSide,emissive:0x5a4a55}));
    return one;
  },
  cup:()=>venomCup(matte(STONE),matte(0xd9e4ea,{side:THREE.DoubleSide})),
};

/** A block of old ice. While it has air for this player it fizzes. In summer it is a puddle. */
export function airBlock(): Source {
  const object=new THREE.Group(), pieces=new THREE.Group();
  put(pieces,lump(.62,27,.18),ice(0x4fa4dc,.8),0,.5,0).scale.set(1,1.25,.9);
  put(pieces,lump(.4,28,.2),ice(0x9ad2ee,.8),.6,.22,.2);
  const block=weld(pieces);
  object.add(block);
  const puddle=put(object,new THREE.CircleGeometry(.8,20),matte(0x3f7f94,{roughness:.05}),0,.07,0);
  puddle.rotation.x=-Math.PI/2;
  const fizz=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),matte(0xffffff,{emissive:0xbfefff,emissiveIntensity:.8,transparent:true,opacity:.85}),10), bubble=new THREE.Matrix4();
  fizz.frustumCulled=false;
  object.add(fizz);
  return {object,show(full,{time}) {
    block.visible=isFrozen();
    puddle.visible=!block.visible && season.bloom.value<.9;
    // Once its air is gone it slumps.
    block.scale.y=full ? 1 : .55;
    fizz.visible=full;
    if (!full) return;
    for (let i=0;i<fizz.count;i++) {
      const up=(speck(i,4)+time*(.12+.1*speck(i,5)))%1, size=.035+.03*speck(i,1);
      fizz.setMatrixAt(i,bubble.makeScale(size,size,size).setPosition(.5*Math.sin(i*2.4)*(1-.4*up),.3+1.9*up,.5*Math.cos(i*2.4)*(1-.4*up)));
    }
    fizz.instanceMatrix.needsUpdate=true;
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
