// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What lies past the edge of the valley. Nobody can go there, but everybody can
// look, and somebody who stands at the edge is seen from out there. The ground
// goes on, and up a bank that hides where it ends. The same trees stand on it.
import * as THREE from "three";
import { FINISHES, MAX_X, MIN_X, STARTS } from "../layout.ts";
import type { Spot as Plant } from "../layout.ts";
import { mulberry32 } from "./maps.ts";

const NORTH=0, SOUTH=80, RIVER=40;
/** How far it goes on. The top of the bank is a little before that. */
const WIDE=28, TOP=25;
const {smoothstep,lerp}=THREE.MathUtils;

/** Meters past the edge, and 0 inside it. */
const past=(x: number,z: number)=>Math.hypot(Math.max(0,MIN_X-x,x-MAX_X),Math.max(0,NORTH-z,z-SOUTH));

/** How much higher the ground is out there. */
export function bank(x: number,z: number) {
  const out=past(x,z);
  if (!out || out>WIDE+2) return 0;
  const high=4.1+.8*Math.sin(.09*x+.13*z)+.5*Math.cos(.23*x-.17*z);
  // The river comes from behind it, and goes away behind it.
  const open=1-smoothstep(Math.abs(x-RIVER),5,11);
  return high*(lerp(smoothstep(out,4,TOP),smoothstep(out,15,TOP),open)-.3*smoothstep(out,TOP,WIDE));
}

/** The trails come from somewhere, and go on. How much of a trail there is at a point, from 0 to 1. */
function worn(x: number,z: number) {
  const gate=[...STARTS,...FINISHES].find(gate=>Math.abs(z-gate.z)<3 && (x-gate.x)*(gate.x-RIVER)>0);
  return gate ? (1-smoothstep(Math.abs(z-gate.z+.5*Math.sin(.35*(x-gate.x)))+.1*Math.sin(2.6*x+z),.5,1.42)) : 0;
}

/** Four strips and four corners, as points along the edge and which way is out. */
function walk() {
  const points: [x: number, z: number, ax: number, az: number][]=[];
  const side=(ax: number,az: number,from: [number, number],to: [number, number],step: number)=>{
    const many=Math.round(Math.hypot(to[0]-from[0],to[1]-from[1])/step);
    for (let i=0;i<=many;i++) points.push([lerp(from[0],to[0],i/many),lerp(from[1],to[1],i/many),ax,az]);
    // Round the corner after it.
    for (let i=1;i<6;i++) { const turn=i/6*Math.PI/2, c=Math.cos(turn), s=Math.sin(turn); points.push([...to,ax*c-az*s,az*c+ax*s]); }
  };
  side(0,-1,[MIN_X,NORTH],[MAX_X,NORTH],1.6);
  // Where the trails go through it, the points lie close enough to draw one.
  side(1,0,[MAX_X,NORTH],[MAX_X,SOUTH],.4);
  side(0,1,[MAX_X,SOUTH],[MIN_X,SOUTH],1.6);
  side(-1,0,[MIN_X,SOUTH],[MIN_X,NORTH],.4);
  points.push(points[0]!);
  return points;
}

/** The ground out there, in the valley's own surface. It begins just under the edge of the map. */
export function groundBeyond(material: THREE.Material,height: (x: number,z: number) => number,color: (x: number,z: number) => THREE.Color) {
  const group=new THREE.Group(), outs=[-.25,1,2.6,4.8,7.6,11,15,19.5,TOP,WIDE], points=walk(), EACH=150;
  group.name="beyond";
  // In pieces, so that only what is in view is drawn.
  for (let first=0;first<points.length-1;first+=EACH) {
    const some=points.slice(first,first+EACH+1), at: number[]=[], up: number[]=[], look: number[]=[], shade: number[]=[], masks: number[]=[], index: number[]=[];
    some.forEach(([ex,ez,ax,az],i)=>outs.forEach((out,k)=>{
      const x=ex+ax*out, z=ez+az*out, y=height(x,z), d=.2;
      at.push(x,y-(k ? 0 : .04),z);
      up.push(...new THREE.Vector3(height(x-d,z)-height(x+d,z),2*d,height(x,z-d)-height(x,z+d)).normalize());
      look.push(x/4.2+.1*Math.sin(z*.76),z/4.2+.08*Math.sin(x));
      shade.push(...color(x,z).toArray());
      masks.push(worn(x,z),0);
      if (i && k) { const a=i*outs.length+k, b=a-outs.length; index.push(b-1,a-1,a,b-1,a,b); }
    }));
    const shape=new THREE.BufferGeometry(), give=(name: string,values: number[],size: number)=>shape.setAttribute(name,new THREE.Float32BufferAttribute(values,size));
    give("position",at,3); give("normal",up,3); give("uv",look,2); give("color",shade,3); give("groundMasks",masks,2);
    shape.setIndex(index);
    const mesh=new THREE.Mesh(shape,material);
    mesh.receiveShadow=true;
    group.add(mesh);
  }
  return group;
}

/** Who grows there: trees, bushes, and grass near enough to be seen. */
export function growBeyond() {
  const rand=mulberry32(8020), pines: Plant[]=[], oaks: Plant[]=[], bushes: Plant[]=[], grass: Plant[]=[];
  const free=(x: number,z: number,room: number)=>(Math.abs(x-RIVER)>5+room || past(x,z)>TOP-5) && ![...STARTS,...FINISHES].some(gate=>Math.abs(z-gate.z)<room && Math.abs(x-RIVER)>Math.abs(gate.x-RIVER));
  const spot=(from: number,to: number)=>{
    for (;;) {
      const x=MIN_X-WIDE+rand()*(MAX_X-MIN_X+2*WIDE), z=NORTH-WIDE+rand()*(SOUTH-NORTH+2*WIDE), out=past(x,z);
      if (out>from && out<to) return {x,z,kind:rand(),scale:rand()};
    }
  };
  const trees: Plant[]=[];
  for (let i=0;i<1150;i++) {
    const one=spot(5.5,TOP);
    if (!free(one.x,one.z,2.6) || trees.some(other=>Math.hypot(one.x-other.x,one.z-other.z)<3.7)) continue;
    trees.push({...one,scale:.95+.75*one.scale});
  }
  for (const tree of trees) (tree.kind>.76 ? oaks : pines).push(tree);
  for (let i=0;i<520;i++) { const one=spot(.6,WIDE-4); if (free(one.x,one.z,1.8)) bushes.push({...one,scale:.8+.9*one.scale}); }
  for (let i=0;i<5200;i++) { const one=spot(.1,10); if (free(one.x,one.z,1.2)) grass.push({...one,scale:.55+.8*one.scale}); }
  return {pines,oaks,bushes,grass};
}
