// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// One long face of rock or ice along the end of a world, too steep for anybody.
// It is made in pieces whose edges meet, so that a piece out of sight costs
// nothing. The ground behind it is as high as its top: see `ends.ts`.
import * as THREE from "three";
import type { Side } from "./ends.ts";
import { rework } from "../rework.ts";
import { noise, phone, speck } from "./painter.ts";
import { painted } from "./props.ts";

export interface Face {
  side: Side;
  /** From where to where along that side: x in the north and south, and z in the others. */
  from: number;
  to: number;
  /** How far beyond the edge its foot is, and how far back its top leans. The ground may only climb behind all that: from `out+leans+deep` on, over three meters. */
  out: number;
  leans: number;
  /** How high it stands over its foot here, in meters. 0 is no face at all. */
  high(along: number): number;
  /** How far apart its cracks are, and how deep they go in. */
  cracks: number;
  deep: number;
  /** How many beds it has, one on the other, each a step further back. */
  beds: number;
  /** The colors of the beds from the foot up, the color inside a crack, and that of the top. `tone` changes them from place to place. */
  colors: readonly number[];
  inside: number;
  top: number;
  seed: number;
  tone?(along: number,color: THREE.Color): void;
  look(): THREE.Material;
}

/** How long one piece is, in meters. */
const LONG=28;
/** What ice wears that has a little light of its own, so that it can be seen in the dark: most of it on the sides that look up, and least in the cracks. */
export const icy=(emissive: number,emissiveIntensity: number,roughness=.2)=>rework(painted({roughness,emissive,emissiveIntensity}),"icy",shader=>{
  shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    totalEmissiveRadiance*=vColor.rgb*1.7*(.3+.9*max(0.,dot(normal,normalize((viewMatrix*vec4(.45,.8,.3,0.)).xyz))));`);
});
type Dot=[x: number, y: number, z: number];

/** Lay it along the edge of this ground. Each piece has its middle in `userData.middle`, so that those far away can be left out. */
export function front(ground: readonly number[],height: (x: number,z: number) => number,face: Face): THREE.Mesh[] {
  const {side,from,to,out,leans,high,cracks,deep,beds,colors,inside,top,seed,tone}=face, look=face.look(), pieces: THREE.Mesh[]=[];
  const [west,east,north,south]=ground as [number, number, number, number], flat=side==="north" || side==="south", rows=beds*2;
  const steps=Math.max(1,Math.round((to-from)/(phone ? 2.4 : 1.3))), each=(to-from)/steps, many=Math.round(LONG/each);
  const place=(along: number,away: number): [x: number, z: number]=>flat ? [along,side==="north" ? north-away : south+away] : [side==="west" ? west-away : east+away,along];
  const middle=(i: number)=>i+.2+.6*speck(i,seed);
  // A crack is a narrow place where the face goes back. No two are alike, and no two as far apart.
  const cracked=(along: number)=>{
    const at=along/cracks, i=Math.floor(at);
    let much=0;
    for (const k of [i-1,i,i+1]) much=Math.max(much,(1-Math.min(1,Math.abs(at-middle(k))*cracks/(.9+1.3*speck(k,seed+1))))*(.35+.65*speck(k,seed+2)));
    return much;
  };
  // Between two cracks stands one block, a little further out or back than the next, and a little higher or lower.
  const block=(along: number)=>{ const i=Math.floor(along/cracks); return speck(along/cracks>middle(i) ? i : i-1,seed+3)-.5; };

  /** The dots of the face at one place along it, from its foot up. Two rows are one bed: its foot, and its upper edge. The last dot is behind the top. */
  const column=(along: number)=>{
    const crack=cracked(along), own=block(along), tall=high(along)*(1+.3*own)*(1-.3*crack), foot=height(...place(along,out))-.6, dots: Dot[]=[];
    for (let row=0;row<=rows;row++) {
      const bed=Math.floor(row/2), share=Math.min(1,(row%2 ? bed+1 : bed)/beds);
      const back=leans*bed/beds+deep*crack*(.4+.6*share)-1.1*own+.5*noise(along/2.3+seed,row*1.7)+.35*noise(along/7+row,seed);
      const [x,z]=place(along+.35*noise(along/1.9,row+seed),out+Math.max(-1.2,back));
      dots.push([x,foot+(tall+.6)*share+(row===rows ? .5*noise(along/1.4,seed+7)*Math.min(1,tall/4) : 0),z]);
    }
    const [x,z]=place(along,out+leans+deep+3);
    dots.push([x,Math.max(height(x,z),dots[rows]![1])-.3,z]);
    return {along,crack,dots,stands:high(along)>.3};
  };

  const shades=colors.map(one=>new THREE.Color(one)), hollow=new THREE.Color(inside), crest=new THREE.Color(top), shade=new THREE.Color();
  let last=column(from);
  for (let first=0;first<steps;first+=many) {
    const spots: number[]=[], tints: number[]=[];
    for (let i=first;i<Math.min(steps,first+many);i++) {
      const next=column(from+(i+1)*each), a=last, b=next, crack=Math.max(a.crack,b.crack);
      last=next;
      if (!a.stands && !b.stands) continue;
      for (let row=0;row<=rows;row++) {
        const [p,q,r,t]=[a.dots[row]!,b.dots[row]!,b.dots[row+1]!,a.dots[row+1]!], over=row===rows, bed=shades[Math.min(shades.length-1,Math.floor(row/(rows+1)*shades.length))]!;
        for (const dot of side==="north" || side==="east" ? [p,q,r,p,r,t] : [p,r,q,p,t,r]) spots.push(...dot);
        for (const half of [0,1]) {
          // Each side of a stone caught another light when it broke, and dust lies wherever it can lie.
          shade.copy(bed).lerp(crest,over ? 1 : row%2 ? .6 : 0).lerp(hollow,Math.min(1,1.2*crack)*(over ? .3 : 1)).multiplyScalar(.9+.2*speck(i*2+half,row+seed));
          tone?.(a.along,shade);
          for (let k=0;k<3;k++) tints.push(shade.r,shade.g,shade.b);
        }
      }
    }
    if (!spots.length) continue;
    const shape=new THREE.BufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    shape.setAttribute("color",new THREE.Float32BufferAttribute(tints,3));
    // Every dot belongs to one triangle only, so it breaks along sharp lines.
    shape.computeVertexNormals();
    const piece=new THREE.Mesh(shape,look), [x,z]=place(from+(first+many/2)*each,out);
    piece.receiveShadow=true;
    piece.name="front";
    piece.userData.middle={x,z};
    pieces.push(piece);
  }
  return pieces;
}
