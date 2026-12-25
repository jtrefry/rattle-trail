// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A leaf as wide as a door and as long as a boat, that somebody can hang from.
import * as THREE from "three";
import { noise, rise } from "./painter.ts";
import { limb, matte, painted, put } from "./props.ts";

const WIDE=1.25, LONG=1.95;
const GOLD=new THREE.Color(0xd9a044), RED=new THREE.Color(0x9a4a24), VEIN=new THREE.Color(0xf2d08a);

/** Half of it, from the rib in the middle out to one side. Out there it hangs down a little. */
function half(side: 1 | -1) {
  const shape=new THREE.PlaneGeometry(1,2*LONG,8,16), at=shape.attributes.position!, shades=new Float32Array(3*at.count), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const u=at.getX(i)+.5, v=at.getY(i)/LONG;
    // A round heel, a long tip, and teeth along the edge.
    const wide=WIDE*Math.sqrt(Math.max(0,1-v*v))*(1+.22*v*(v<0 ? -1 : -1.6))*(1-.05*u*Math.abs(Math.sin(v*24)));
    const vein=1-rise(.03,.16,Math.abs(((v*4.5-u*.9)%1+1.5)%1-.5));
    shade.copy(GOLD).lerp(RED,.55*rise(.55,1,u)+.35*rise(-.2,.6,noise(u*3+9*side,v*4))).lerp(VEIN,.5*vein*(1-.6*u));
    shades.set([shade.r,shade.g,shade.b],3*i);
    at.setXYZ(i,side*u*wide,-.26*u*u*wide-.16*v*v+.02*vein,v*LONG);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  if (side<0) shape.index!.array.reverse();
  shape.computeVertexNormals();
  return shape;
}
const halves=[half(1),half(-1)] as const;

/** It lies along z, with its tip toward +z and its middle at 0. `beat` moves its two sides: up is 1 and down is -1. */
export function greatLeaf() {
  const object=new THREE.Group(), skin=painted({side:THREE.DoubleSide,roughness:.55,emissive:0x5a3410,emissiveIntensity:.35}), rib=matte(0xc79a56);
  const sides=halves.map(shape=>{ const wing=new THREE.Group(); put(wing,shape,skin); object.add(wing); return wing; });
  put(object,limb([[0,-.13,LONG*.92],[0,.02,LONG*.4],[0,.03,-LONG*.3],[0,-.12,-LONG],[0,-.3,-LONG-.55]],.02,.055,6,12),rib);
  // Two strong side ribs, where the hands go.
  for (const side of [-1,1]) put(object,limb([[0,.01,-.28],[side*.3,-.1,.06],[side*.72,-.13,.5]],.035,.015,5,7),rib);
  let now=0;
  const beat=(lift: number)=>{ now=lift; sides.forEach((wing,i)=>{ wing.rotation.z=(i ? -1 : 1)*lift; }); };
  // It never opens or folds at once.
  return {object,beat,ease(lift: number) { beat(now+(lift-now)*.22); }};
}
/** Where the hands hold it. */
export const HOLDS=[new THREE.Vector3(.3,-.1,.06),new THREE.Vector3(-.3,-.1,.06)] as const;
