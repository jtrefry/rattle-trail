// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The doorstep of Bear cave. Every cave has a hollow (`rocks.ts`), and a hill
// that goes right through it. In this one somebody sleeps on something soft, so
// it needs a floor that is level.
import * as THREE from "three";
import { standardSurface } from "../../maps.ts";
import { loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { clearing } from "../../part.ts";
import { CAVE_DUSK, CAVE_FRONT, dusk, rockGeometry } from "../../rocks.ts";
import { step, STEP, weeds } from "./pit.ts";
import type { Forest } from "./setting.ts";

/** Give the cave nearest to here a level floor, out to its doorstep. */
export function openDen({surface,maps}: Forest,ground: (x: number,z: number)=>number,x: number,z: number) {
  const cave=surface.children.filter(one=>one.name==="cave").sort((a,b)=>Math.hypot(a.position.x-x,a.position.z-z)-Math.hypot(b.position.x-x,b.position.z-z))[0];
  if (!cave) return;
  const one=new THREE.Vector3();
  // Earth, where the doorstep is rounder than the hole in the hillside. It is level with the rock, or as low as the hill is there.
  const earth=new THREE.PlaneGeometry(2*STEP.wide+.3,2*STEP.long+.3,12,18).rotateX(-Math.PI/2).translate(STEP.x,0,STEP.z), under=earth.attributes.position!;
  for (let i=0;i<under.count;i++) {
    const wx=under.getX(i), wz=under.getZ(i);
    under.setXYZ(i,wx-cave.position.x,Math.min(ground(wx,wz)-.03-cave.position.y,-.05-.03*Math.sin(wx*9+wz*5)),wz-cave.position.z);
    earth.attributes.uv!.setXY(i,wx/2.2,wz/2.2);
  }
  earth.computeVertexNormals();
  const soil=new THREE.Mesh(earth,standardSurface(maps.ground,{color:0x9a9078,bumpScale:.1}));
  soil.receiveShadow=true;
  cave.add(soil);

  // A flat rock for a floor. It goes far down, because the hill does.
  step.value=1; step.high=cave.position.y;
  weeds(surface,[STEP])(true);
  // Whoever goes in and out has worn a way through the branches.
  clearing.nook.value.set(cave.position.x+.4,cave.position.y+.75,cave.position.z+1.85,1.45);
  const ledge: Ring[]=[], deepest=3.1;
  for (let i=0;i<=16;i++) {
    const t=i/16, y=-deepest*(1-t)**1.6, round=THREE.MathUtils.smoothstep(y,-.16,0);
    ledge.push({at:[0,y,STEP.z-cave.position.z],wide:STEP.wide+.2-.06*t-.1*round**2,high:STEP.long+.17-.05*t-.1*round**2,square:2.1});
  }
  const block=loft(ledge,{around:96,up:[0,0,1]}), corners=block.attributes.position!;
  for (let i=0;i<corners.count;i++) {
    one.fromBufferAttribute(corners,i);
    if (one.y>-.02) { corners.setY(i,one.y+.012*Math.sin(one.x*5+one.z*3)*Math.sin(one.z*4)); continue; }
    const rough=1+.045*Math.sin(one.y*3.1+one.x*2)+.03*Math.sin(one.x*7+one.y*5+one.z*6)+.016*Math.sin(one.y*17+one.z*3);
    corners.setX(i,one.x*rough);
    corners.setZ(i,(one.z-.5)*rough+.5);
  }
  block.computeVertexNormals();
  const floor=new THREE.Mesh(block,standardSurface(maps.rock,{bumpScale:.24,color:0xb4aea4}));
  floor.receiveShadow=true;
  cave.add(floor);
  // A few more rocks, where the hill would fall in.
  const front=cave.getObjectByName(CAVE_FRONT) as THREE.Mesh, stone=rockGeometry(Math.round(cave.position.x*7+cave.position.z*2));
  for (const [x,y,z,wide,high,long,turn] of [[1.74,.2,1.95,.74,.95,.95,2.1],[2.35,.55,1.7,1.05,1.7,.9,4.3],[1.4,.12,1.22,.6,.62,.95,.7]] as const) {
    const more=new THREE.Mesh(stone,front.material);
    more.castShadow=more.receiveShadow=true;
    more.position.set(x,y,z);
    more.scale.set(wide,high,long);
    more.rotation.y=turn;
    cave.add(more);
  }
  // The daylight gives up on this floor as well.
  cave.getObjectByName(CAVE_DUSK)?.removeFromParent();
  cave.add(dusk(cave.position,()=>cave.position.y));
}
