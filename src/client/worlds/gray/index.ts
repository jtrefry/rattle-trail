// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The empty world, for tests and for copying: about the least that a world
// can draw. `server/src/game/worlds/gray.rt` says what is in it.
import * as THREE from "three";
import { SIDES, stepped } from "../ends.ts";
import { hills, rise } from "../painter.ts";
import type { Painter } from "../painter.ts";
import { lump, matte, put } from "../props.ts";

export const gray: Painter={
  height:(x,z)=>.5*hills(x/22,z/22),
  soil(x,z,color) { color.setHex(0x84888a).multiplyScalar(1+.25*hills(x/5,z/5)); },
  trail:0xb9b3a5,
  light:()=>({
    sun:0xffffff,strength:2.2,from:[-30,13,0],
    sky:0x7c868c,horizon:0xa9afb1,fill:1.1,bounce:0x6b6b6b,
    haze:[25,110],
  }),
  ledges:{"gray-block":{shape:"mesa",layers:[0x8a8e90,0x74787a,0x9da1a3],top:0xa9adaf},"gray-hole":{shape:"sink",layers:[0x8a8e90,0x74787a,0x9da1a3],top:0xa9adaf}},
  models:{
    stone() {
      const stone=new THREE.Group();
      put(stone,lump(1,4),matte(0x9a9d9e),0,.5,0).scale.y=1.3;
      return stone;
    },
    tree() {
      const tree=new THREE.Group();
      put(tree,new THREE.CylinderGeometry(.16,.4,4.2,9),matte(0x6b6c6e),0,2.1,0);
      put(tree,lump(1.5,9,.5),matte(0x8d9193),0,4.7,0);
      return tree;
    },
  },
  // It goes up in three steps, and then nobody chose anything more.
  ends:{
    rise:(_side,out)=>6*stepped(rise(0,20,out),3),
    rows:[{kind:"stone",sides:SIDES,out:5,wander:1.5,apart:5.5,sizes:[1.2,2.8]},{kind:"tree",sides:SIDES,out:14,wander:5,apart:13,sizes:[.9,1.6]}],
  },
  creatures:{
    walker() {
      const object=new THREE.Group(), body=matte(0xc3c6c8);
      put(object,lump(.5,3),body,0,1.1,0);
      const legs=[-.25,.25].map(x=>put(object,new THREE.CylinderGeometry(.06,.05,1,6),body,x,.5,0));
      return {object,move({time},pace) {
        legs.forEach((leg,i)=>{ leg.rotation.x=.4*Math.min(1,pace)*Math.sin(time*6+i*Math.PI); });
      }};
    },
  },
};
