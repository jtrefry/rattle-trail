// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// One deer. Its walk is always the same, to the step. It goes by the server's
// clock, so that two people can stand there and agree. `deer_at` in
// `server/src/game/worlds/valley.rt` is the same walk: change both together.
import * as THREE from "three";
import { createAnimal } from "procedural-animals";
import type { Animal } from "procedural-animals";
import { trailTime } from "../../clock.ts";
import type { Build } from "./setting.ts";

const ROUND=104, STOPS: [x: number, z: number][]=[[96.4,20],[95.4,37],[99.4,60]];
/** How much of each part of the way it stands still, at the end of it, looking at nothing. */
const WAITS=.14;

/** Where it is `t` seconds into its round, and which way it faces. */
export function deerAt(t: number) {
  const turn=((t/ROUND)%1+1)%1, back=turn>=.5, way=back ? 4-turn*4 : turn*4, i=Math.min(1,Math.floor(back ? Math.ceil(way)-1 : way)), leg=back ? 1-(way-i) : way-i;
  const [a,b]=back ? [STOPS[Math.max(0,i)+1]!,STOPS[Math.max(0,i)]!] : [STOPS[i]!,STOPS[i+1]!], part=Math.min(1,leg/(1-WAITS));
  return {x:a[0]+(b[0]-a[0])*part,z:a[1]+(b[1]-a[1])*part,heading:Math.atan2(b[0]-a[0],b[1]-a[1]),walks:part<1};
}

export const deer: Build=(_,{scene,ground,warm})=>{
  const object=new THREE.Group(), at=new THREE.Vector3(), speed=new THREE.Vector3();
  let animal: Animal | null=null, asked=false, seen=false;
  return {object,reach:75,move(now) {
    if (!asked) {
      asked=true;
      const {x,z,heading}=deerAt(trailTime()/1000);
      createAnimal("deer",{variant:"summer",sex:"female",seed:4,quality:"low",ground,position:new THREE.Vector3(x,0,z),heading,castShadow:true,receiveShadow:true})
        .then(async one=>{ await warm(one.object); animal=one; scene.add(one.object); }).catch(error=>console.error("Could not build the deer",error));
    }
    if (!animal) return;
    const {x,z,heading,walks}=deerAt(trailTime()/1000), next=deerAt(trailTime()/1000+.5);
    animal.object.visible=now.away<now.camera.far && now.focus.x>0;
    // Its fur and its eyes are fine work, and nobody sees them from over there.
    const close=Math.hypot(now.focus.x-x,now.focus.z-z);
    for (const part of animal.object.children) if (part.name==="shells") part.visible=close<20; else if (part.name.startsWith("eye")) part.visible=close<30;
    if (!animal.object.visible) { seen=false; return; }
    at.set(x,ground(x,z),z);
    if (!seen) { seen=true; animal.position.copy(at); }
    speed.set(walks ? (next.x-x)*2 : 0,0,walks ? (next.z-z)*2 : 0);
    animal.follow(at,speed,{heading});
    animal.update(Math.min(.1,now.dt));
  },leave() { if (animal) animal.object.visible=false; }};
};
