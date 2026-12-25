// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything that stands somewhere on Thaw. Whatever has a season is made
// with `grows`, and comes and goes without being asked.
import * as THREE from "three";
import type { Painter } from "../painter.ts";
import { matte, put, venomCup } from "../props.ts";
import { plants } from "./land.ts";
import { flatStone, kettle, relayRock } from "./secrets.ts";
import { alarm, longBed, spring, straws } from "./shift.ts";
import { oldestIce, rubble } from "./stair.ts";
import { sleeper } from "./sleepers.ts";
import { bunch, grows, season } from "./seasons.ts";

const WOOD=0x6b4e38, STONE=0x7b8088;

export const models: Painter["models"]={
  ...plants,
  "oldest-ice":oldestIce,"old-tracks":()=>new THREE.Group(),log:()=>new THREE.Group(),rubble,
  sleeper,straws,spring,alarm,kettle,
  "long-bed":longBed,"relay-rock":relayRock,"flat-stone":flatStone,
  // It leaves with whoever picks it, so its story draws it.
  "first-flower":()=>new THREE.Group(),
  cup:()=>venomCup(matte(STONE),matte(0xd9e4ea,{side:THREE.DoubleSide})),
};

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
