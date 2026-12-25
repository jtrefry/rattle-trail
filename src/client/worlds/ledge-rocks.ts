// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A rock with a flat top, as wind and frost leave one: hard beds that stand
// out, soft ones that are worn back, and joints that split it from top to
// bottom. On the side where a rope goes, a cleft leads up between two
// buttresses, and many boots have worn it smooth.
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import type { Ledge } from "../api.ts";
import type { LedgeLook } from "./ledge.ts";
import { hills, noise, phone, rise, speck } from "./painter.ts";

/** One ring of a surface that goes all the way round: how far out it is, and how high, in this direction. */
export type Ring=(turn: number,row: number) => [out: number, y: number];
export type Shade=(color: THREE.Color,turn: number,y: number,out: number,row: number) => void;

/**
 * A surface that goes all the way round. An edge that is sharper than `crease` stays sharp. Pictures lie on it by the
 * meter, or from above if it is `flat`. `at` can put the corners closer together where something narrow is.
 */
export function rings(rows: number,around: number,ring: Ring,shade: Shade,{flat=false,crease=.75,at=(i: number)=>2*Math.PI*i/around}={}): THREE.BufferGeometry {
  const spots: number[]=[], ways: number[]=[], shades: number[]=[], faces: number[]=[], color=new THREE.Color();
  let long=0, was: [number, number]=ring(0,0);
  const turns=Math.round(2*Math.PI*ring(0,rows>>1)[0]/3.2);
  for (let row=0;row<=rows;row++) {
    const now=ring(0,row);
    long+=Math.hypot(now[0]-was[0],now[1]-was[1]);
    was=now;
    for (let i=0;i<=around;i++) {
      const turn=at(i), [out,y]=ring(turn%(2*Math.PI),row), x=out*Math.sin(turn), z=out*Math.cos(turn);
      spots.push(x,y,z);
      if (flat) ways.push(x/3,z/3); else ways.push(turn/(2*Math.PI)*turns,long/3.2);
      shade(color.setRGB(1,1,1),turn%(2*Math.PI),y,out,row);
      shades.push(color.r,color.g,color.b);
      if (row<rows && i<around) { const a=row*(around+1)+i, b=a+around+1; faces.push(a,a+1,b, a+1,b+1,b); }
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(ways,2));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  return toCreasedNormals(shape,crease);
}

/** The angle from one direction to another, from -PI to PI. */
export const between=(turn: number,other: number)=>Math.atan2(Math.sin(turn-other),Math.cos(turn-other));

/** How far out the rock is behind a rope, so that boots find it. */
export const WAY=.3;
/** Where a hiker's shoulder is, no rock is farther out than this. The server keeps them this far from it. */
const SHOULDER=.5;

/** Pieces that broke off it, with flat sides and sharp edges. `where` says where each one lies, and how large it is. */
export function rubble(count: number,seed: number,look: LedgeLook,where: (i: number) => [x: number, z: number, size: number]): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[]=[], at=new THREE.Vector3(), bent=new THREE.Vector3(), shade=new THREE.Color(), dust=new THREE.Color(look.top);
  for (let i=0;i<count;i++) {
    const [x,z,size]=where(i), piece=new THREE.BoxGeometry(1,.45+.5*speck(i,seed+20),.6+.5*speck(i,seed+21),3,2,3), spots=piece.attributes.position!, shades: number[]=[];
    for (let k=0;k<spots.count;k++) {
      at.fromBufferAttribute(spots,k);
      // Corners are the first to go.
      at.multiplyScalar(size*(1-.24*Math.max(0,at.length()-.6))).add(bent.set(noise(at.x*3+i*3,at.y*3+seed),noise(at.z*3+i,at.x*3),noise(at.y*3+i*5,at.z*3)).multiplyScalar(size*.3));
      spots.setXYZ(k,at.x,at.y,at.z);
    }
    piece.rotateZ(.5*(speck(i,seed+22)-.5)).rotateX(.5*(speck(i,seed+23)-.5)).rotateY(6.28*speck(i,seed+24)).translate(x,size*.16,z);
    piece.computeVertexNormals();
    for (let k=0;k<spots.count;k++) {
      shade.set(look.layers[i%look.layers.length]!).multiplyScalar(.72+.3*speck(i,seed+25)).lerp(dust,.35*Math.max(0,piece.attributes.normal!.getY(k))).multiplyScalar(.6+.4*Math.min(1,spots.getY(k)/size/.25));
      shades.push(shade.r,shade.g,shade.b);
    }
    piece.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
    pieces.push(piece);
  }
  return toCreasedNormals(mergeGeometries(pieces),.7);
}

export function mesa({wide,high}: Ledge,look: LedgeLook,seed: number,side: number) {
  const colors=look.layers.map(one=>new THREE.Color(one)), dust=new THREE.Color(look.top), thick=look.thick ?? .55;
  // The beds, from the ground up. The hardest one is the lid.
  const beds: { low: number; high: number; hard: number; color: THREE.Color }[]=[], lid=high-.85;
  for (let low=0,i=0;low<lid;i++) {
    const to=low+thick*(.55+1.1*speck(i,seed+1));
    beds.push({low,high:lid-to<.3 ? lid : to,hard:i%2 ? .55+.45*speck(i,seed+2) : .4*speck(i,seed+2),color:colors[(i*2+Math.floor(3*speck(i,seed)))%colors.length]!});
    low=beds.at(-1)!.high;
  }
  beds.push({low:lid,high,hard:1,color:colors[1]!});
  // The joints. None is where somebody climbs, and none goes through the lid as deep as the shelf.
  const many=phone ? 8 : 11, joints=Array.from({length:many},(_,i)=>({
    turn:side+.62+(2*Math.PI-1.24)*(i+.2+.6*speck(i,seed+3))/many, wide:.05+.08*speck(i,seed+4), deep:.3+.95*speck(i,seed+5)**1.5, bends:.09*(speck(i,seed+6)-.2),
  }));
  const split=(turn: number,y: number)=>{
    let deep=0, block=0;
    joints.forEach((one,i)=>{
      const off=between(turn,one.turn+one.bends*noise(y*.8+i*7,seed));
      if (off>0) block=i+1;
      deep=Math.max(deep,one.deep*Math.max(0,1-Math.abs(off)/one.wide)**.8);
    });
    return {deep,block};
  };
  /** 1 where a rope hangs, and 0 a step to the side of it. */
  const worn=(turn: number)=>1-rise(.12,.25,Math.abs(between(turn,side)));
  const rows=beds.flatMap((bed,i)=>[.03,.3,.72,.97].map(part=>({y:bed.low+(bed.high-bed.low)*part,part,bed,i})));
  const surface=(turn: number,{y,part,bed,i}: typeof rows[number])=>{
    const off=Math.abs(between(turn,side)), near=worn(turn), top=i===beds.length-1, {deep,block}=split(turn,y);
    const x=Math.sin(turn)*wide, z=Math.cos(turn)*wide;
    let out=.26+.3*noise(Math.sin(turn)*1.3+seed,Math.cos(turn)*1.3)+.34*(bed.hard-.62);
    // Every block sits a little differently, and some of the lid has broken off.
    out+=(top ? .5 : .2)*(speck(block*3+i,seed+8)-.5)-(top ? .4 : 1)*deep;
    out+=.13*hills(x*.9+y*.4+seed,z*.9-y*1.7,3)-(bed.hard<.5 ? .1*Math.sin(Math.PI*part) : .1*(2*part-1)**4);
    // Two buttresses stand beside the way up, and what has crumbled lies at the bottom.
    out+=.52*rise(.2,.29,off)*(1-rise(.4,.6,off))*(1-rise(lid-.9,lid,y))+.4*(1-Math.min(1,y/1.3))**2;
    out=out*(1-near)+near*WAY;
    if (y<2.4) out=Math.min(out,SHOULDER+.12*noise(turn*9,y*2));
    if (top) out=Math.max(out,.12+.05*Math.sin(turn*19+seed));
    // Under the lid it is worn back, so that it throws a shadow.
    return {out:wide+out-(top ? .1*part**3 : 0),deep,near};
  };
  const around=phone ? 124 : 190, count=rows.length;
  const color=(shade: THREE.Color,turn: number,y: number,row: typeof rows[number])=>{
    const {bed,part,i}=row, {deep,near}=surface(turn,row), {block}=split(turn,y), top=i===beds.length-1;
    shade.copy(bed.color).multiplyScalar(.82+.34*speck(block+i*5,seed+9)+.12*noise(turn*13,y*3.1));
    // Dark in a joint and under an edge, and dark streaks where water comes down once in a hundred years.
    shade.multiplyScalar(1-.62*Math.min(1,deep*1.6));
    if (!top && part>.9 && (beds[i+1]?.hard ?? 0)>bed.hard+.2) shade.multiplyScalar(.66);
    shade.multiplyScalar(1-.34*rise(.1,.55,noise(turn*8.5+seed,y*.22))*(1-near)*rise(.6,2.4,y));
    shade.multiplyScalar(1-.3*Math.max(0,1-y/.8));
    // Boots and ropes have rubbed the way up pale.
    shade.lerp(dust,.5*near*(.55+.45*noise(turn*30,y*1.4)));
    if (top) shade.lerp(dust,.75*rise(high-.3,high,y));
  };
  const wall=rings(count,around,(turn,row)=>{
    // The last ring lies well under the floor, so that no gap shows.
    const at=rows[row];
    return at ? [surface(turn,at).out,at.y] : [wide-.3,high-.25];
  },(shade,turn,y,_,row)=>color(shade,turn,y,rows[Math.min(row,count-1)]!),{crease:.6});
  const last=rows[count-1]!, inward=[0,.04,.12,.3,.5,.7,.86,1];
  const floor=rings(inward.length-1,around,(turn,row)=>{
    const reach=surface(turn,last).out-.015, out=reach*(1-inward[row]!), x=out*Math.sin(turn), z=out*Math.cos(turn);
    return [out,high-(row ? 0 : .045)+.03*hills(x*1.1+seed,z*1.1,2)*Math.min(1,row/2)];
  },(shade,turn,_,out)=>{
    const x=out*Math.sin(turn), z=out*Math.cos(turn);
    shade.copy(dust).multiplyScalar(.8+.3*hills(x*.7+seed,z*.7,3));
  },{flat:true});
  // Most of what has fallen off is small, and lies close by. None of it is in the way.
  const fallen=rubble(phone ? 26 : 44,seed,look,i=>{
    const turn=side+.55+(2*Math.PI-1.1)*speck(i,seed+30), size=.1+.62*speck(i,seed+31)**4, out=wide+.45+size*.4+1.5*speck(i,seed+32)**2;
    return [out*Math.sin(turn),out*Math.cos(turn),size];
  });
  return [wall,floor,fallen];
}
