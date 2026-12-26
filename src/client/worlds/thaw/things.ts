// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything that stands somewhere on Thaw. Whatever has a season is made
// with `grows`, and comes and goes without being asked.
import * as THREE from "three";
import { supplies } from "../camp.ts";
import type { Painter } from "../painter.ts";
import { matte, put, tent, venomCup, weld } from "../props.ts";
import { plants } from "./land.ts";
import { flatStone, kettle, relayRock } from "./secrets.ts";
import { alarm, longBed, spring, straws } from "./shift.ts";
import { oldestIce, rubble } from "./stair.ts";
import { sleeper } from "./sleepers.ts";
import { nightLight } from "./tucked.ts";
import { bunch, grows, season } from "./seasons.ts";

const STONE=0x7b8088;

export const models: Painter["models"]={
  ...plants,
  "oldest-ice":oldestIce,"old-tracks":()=>new THREE.Group(),log:()=>new THREE.Group(),rubble,
  sleeper,"night-light":nightLight,straws,spring,alarm,kettle,
  "long-bed":longBed,"relay-rock":relayRock,"flat-stone":flatStone,
  // It leaves with whoever picks it, so its story draws it.
  "first-flower":()=>new THREE.Group(),
  cup:()=>venomCup(matte(STONE),matte(0xd9e4ea,{side:THREE.DoubleSide})),
};

/** How deep the snow is once it lies all round the tent, from 0 to 1. The house is built from it after that. */
const PACKED=.35;
/** Snow gathers against the tent, and its edge comes outward. It is where `camps.rt` says that nobody can stand. */
const GATHERS=`float lies=min(now/${PACKED},1.), out_=length(transformed.xz), part=(out_-1.3)/1.28;
  transformed.xz*=mix(1.3,max(1.5,2.88*lies-.3),part)/out_; transformed.y*=lies;`;
/** Then one row of bricks after another. `middle` is that of a brick, and its row. */
const LAID={needs:"attribute vec4 middle;\n",how:`transformed=mix(middle.xyz,transformed,clamp((now-${PACKED})*${(6/(1-PACKED)).toFixed(3)}-middle.w,0.,1.));`};

/** A tent in a meadow. In winter it is inside a house of snow. The server knows where both of them are, from `camps.rt`. */
export function snowHouse(): THREE.Object3D {
  const camp=new THREE.Group(), house=new THREE.Group(), bricks: [THREE.BufferGeometry, number][]=[];
  for (let row=0;row<6;row++) {
    const lift=row*.26, count=Math.max(4,17-3*row);
    for (let i=0;i<count;i++) {
      const turn=2*Math.PI*(i+.5*(row%2))/count;
      // The door looks at the middle of the camp.
      if (row<3 && Math.cos(turn-1)>.93) continue;
      const brick=new THREE.BoxGeometry(2*Math.PI*2.1*Math.cos(lift)/count*.96,.52,.34).translate(0,0,2.1).rotateX(-lift).rotateY(turn), points=brick.attributes.position!.count;
      const [x,y,z]=[2.1*Math.cos(lift)*Math.sin(turn),2.1*Math.sin(lift),2.1*Math.cos(lift)*Math.cos(turn)];
      brick.setAttribute("middle",new THREE.Float32BufferAttribute(Array.from({length:points},()=>[x,y,z,row]).flat(),4));
      bricks.push([brick,(i+row)%3 ? 0xe8f2fb : 0xd2e4f4]);
    }
  }
  put(house,bunch(bricks),grows(season.snow,{vertexColors:true},0,LAID)).castShadow=false;
  house.position.set(-4.8,.15,-3.4);
  house.scale.setScalar(1.1);
  const bank=new THREE.LatheGeometry([[1.3,.3],[1.7,.4],[2.05,.36],[2.35,.2],[2.58,-.1]].map(([r,h])=>new THREE.Vector2(r,h)),48), at=bank.attributes.position!;
  // Somebody has cleared the way to the door.
  for (let i=0;i<at.count;i++) if (Math.cos(Math.atan2(at.getX(i),at.getZ(i))-1)>.95) at.setY(i,at.getY(i)*.3);
  bank.computeVertexNormals();
  const snow=new THREE.Group();
  put(snow,bank,grows(season.snow,{color:0xe6eff8},0,{how:GATHERS})).castShadow=false;
  snow.position.set(-4.8,0,-3.4);
  snow.name="snow-house";
  house.name="snow-house";
  // Its door, like that of the house, looks at the middle of the camp.
  const home=weld(tent(0xc9a468));
  home.position.set(-4.8,0,-3.4);
  home.rotation.y=1;
  home.scale.setScalar(.85);
  const rest=supplies();
  rest.name="supplies";
  camp.add(house,snow,home,rest);
  return camp;
}
