// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Four sunshades that touch are a roof. `server/src/game/roof.rt` has the rule,
// and this is the cloth of it: hems let down from each canopy, tied to the
// next, and drawn up over the middle, so that there is one shadow and no gap.
import * as THREE from "three";
import type { Now, Sound } from "./painter.ts";
import { sailcloth } from "./sailcloth.ts";

export interface Pole { x: number; z: number }
/** How many make a roof, how far apart two poles may stand, and how far the cloth hangs over. The server has the same. */
const MAKES=4, TOUCH=3.2, HANGS=1.3;

/** Which of these poles hold up a roof together. */
export function roofs(poles: Pole[]): Pole[][] {
  let loose=[...poles];
  const all: Pole[][]=[];
  while (loose.length) {
    const roof=[loose.pop()!];
    for (;;) {
      const joins=(one: Pole)=>roof.some(({x,z})=>Math.hypot(one.x-x,one.z-z)<=TOUCH), more=loose.filter(joins);
      if (!more.length) break;
      loose=loose.filter(one=>!joins(one));
      roof.push(...more);
    }
    if (roof.length>=MAKES) all.push(roof);
  }
  return all;
}

/** The outer ones, in order round them, as a string pulled tight round all would touch them. */
export function outline(poles: Pole[]): Pole[] {
  const sorted=[...poles].sort((a,b)=>a.x-b.x || a.z-b.z), cross=(o: Pole,a: Pole,b: Pole)=>(a.x-o.x)*(b.z-o.z)-(a.z-o.z)*(b.x-o.x);
  const half=(all: Pole[])=>{
    const chain: Pole[]=[];
    for (const one of all) {
      while (chain.length>1 && cross(chain[chain.length-2]!,chain[chain.length-1]!,one)<=0) chain.pop();
      chain.push(one);
    }
    chain.pop();
    return chain;
  };
  return [...half(sorted),...half(sorted.reverse())];
}

/** Rings of corners from the middle to the hem, and how many there are in each. */
const RINGS=5, ROUND=32, TOP=2.42, LOW=2.02;

interface Cloth { mesh: THREE.Mesh<THREE.BufferGeometry>; open: number; poles: Pole[]; x: number; z: number }

/** Draw every roof near the player. Call what it returns for each frame, with everybody's open sunshades. */
export function roofing(group: THREE.Group,height: (x: number,z: number)=>number,sound: Sound) {
  const all: Cloth[]=[];
  const faces: number[]=[];
  for (let ring=0;ring<RINGS;ring++) for (let i=0;i<ROUND;i++) { const a=ring*(ROUND+1)+i, b=a+ROUND+1; faces.push(a,b,a+1, a+1,b,b+1); }
  function cloth(): Cloth["mesh"] {
    const shape=new THREE.BufferGeometry(), uv: number[]=[];
    for (let ring=0;ring<=RINGS;ring++) for (let i=0;i<=ROUND;i++) { const turn=2*Math.PI*i/ROUND, out=.5*ring/RINGS; uv.push(.5+out*Math.sin(turn),.48+out*Math.cos(turn)); }
    shape.setAttribute("position",new THREE.BufferAttribute(new Float32Array(3*(RINGS+1)*(ROUND+1)),3));
    shape.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
    shape.setIndex(faces);
    const mesh=new THREE.Mesh(shape,sailcloth());
    // Its own shadow would lie on it in steps, and its lower side is dark without one.
    mesh.castShadow=true;
    mesh.frustumCulled=false;
    // The camera goes through it, as through one that somebody holds.
    mesh.raycast=()=>{};
    mesh.name="roof";
    group.add(mesh);
    return mesh;
  }
  function stretch(one: Cloth,time: number) {
    const {mesh,poles,open}=one, edge=outline(poles), at=mesh.geometry.attributes.position!, ground=height(one.x,one.z);
    // Out from the middle to the hem, for each way round.
    const reach=(turn: number)=>{
      const dx=Math.sin(turn), dz=Math.cos(turn);
      let far=0;
      // The hem is as far out as the farthest corner is in that direction, less where a side runs between two.
      edge.forEach((a,i)=>{
        const b=edge[(i+1)%edge.length]!, ex=b.x-a.x, ez=b.z-a.z, px=a.x-one.x, pz=a.z-one.z, det=dx*ez-dz*ex;
        if (Math.abs(det)<1e-6) return;
        const t=(px*ez-pz*ex)/det, s=(px*dz-pz*dx)/det;
        if (t>0 && s>=-.001 && s<=1.001) far=Math.max(far,t);
      });
      return far;
    };
    for (let i=0;i<=ROUND;i++) {
      const turn=2*Math.PI*(i%ROUND)/ROUND, far=reach(turn)+HANGS-.35, dx=Math.sin(turn), dz=Math.cos(turn);
      const post=Math.min(...edge.map(({x,z})=>Math.abs(Math.atan2(Math.sin(Math.atan2(x-one.x,z-one.z)-turn),Math.cos(Math.atan2(x-one.x,z-one.z)-turn)))));
      for (let ring=0;ring<=RINGS;ring++) {
        const out=ring/RINGS, sag=Math.min(1,post*1.6)*out*(1-.3*out);
        // Tied up at each pole, and hanging a little between two.
        const y=TOP-(TOP-LOW)*out**2.2-.2*sag+.025*out*Math.sin(time*2.6+turn*3+one.x);
        at.setXYZ(ring*(ROUND+1)+i,one.x+dx*far*out*open,ground+LOW-.1+(y-LOW+.1)*open,one.z+dz*far*out*open);
      }
    }
    at.needsUpdate=true;
    mesh.geometry.computeVertexNormals();
  }
  return ({time,dt,still}: Now,poles: Pole[])=>{
    const stands=roofs(poles).map(poles=>({poles,x:poles.reduce((sum,one)=>sum+one.x,0)/poles.length,z:poles.reduce((sum,one)=>sum+one.z,0)/poles.length})), left=new Set(stands);
    for (const one of all) {
      const same=[...left].find(({x,z})=>Math.hypot(x-one.x,z-one.z)<2.5);
      if (same) { left.delete(same); one.poles=same.poles; one.x+=(same.x-one.x)*Math.min(1,dt*6); one.z+=(same.z-one.z)*Math.min(1,dt*6); }
      one.open+=((same ? 1 : 0)-one.open)*Math.min(1,dt*(still ? 20 : 5));
      if (!same && one.open<.03) { one.mesh.removeFromParent(); one.mesh.geometry.dispose(); one.open=-1; } else stretch(one,time);
    }
    for (let i=all.length-1;i>=0;i--) if (all[i]!.open<0) all.splice(i,1);
    for (const {poles,x,z} of left) {
      all.push({mesh:cloth(),open:.03,poles,x,z});
      // Four pieces of cloth pull tight, one after the other.
      for (let i=0;i<4;i++) { sound.rustle(.09,.12,1500+260*i,.07*i); sound.tone(150+14*i,.12,.07,"triangle",90,.07*i); }
    }
  };
}
