// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A ponderosa pine to draw from. The valley paints its pines on flat sheets, so
// that there can be thousands of them. This is one in the round: bare below,
// with bark in plates, and needles in brushes at the ends of its branches.
import * as THREE from "three";
import { limb, matte, put } from "../../src/client/worlds/props.ts";
import { rise, speck } from "../../src/client/worlds/painter.ts";

const HIGH=11, V=THREE.Vector3;
type Point=[x: number, y: number, z: number];

function trunk() {
  const bark=limb([[0,0,0],[.06,3,.03],[-.05,6.4,0],[.02,HIGH,0]],.42,.05,18,40), at=bark.getAttribute("position");
  const shades=new Float32Array(3*at.count), crack=new THREE.Color(0x4a2a18), plate=new THREE.Color(0xc97a48), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const y=at.getY(i), turn=Math.atan2(at.getX(i),at.getZ(i)), across=Math.abs(Math.sin(turn*4.5+.7*Math.sin(y*2.1)+1.7*Math.floor(y*1.3)));
    shade.lerpColors(crack,plate,rise(.12,.5,across)).toArray(shades,3*i);
  }
  bark.setAttribute("color",new THREE.BufferAttribute(shades,3));
  return bark;
}

/** Every needle of the tree is one thin triangle. */
function needles() {
  const spots: number[]=[], shades: number[]=[], old=new THREE.Color(0x24431f), young=new THREE.Color(0x86a452), shade=new THREE.Color();
  return {
    /** A brush of them, that points the way its branch grows. */
    brush(from: THREE.Vector3,way: THREE.Vector3,long: number,seed: number) {
      for (let i=0;i<46;i++) {
        const turn=i*2.4, open=.25+1.25*speck(seed+i,1), side=new V(Math.sin(turn),.35*Math.cos(turn)+.25,Math.cos(turn));
        const out=way.clone().multiplyScalar(Math.cos(open)).addScaledVector(side,Math.sin(open)).setLength(long*(.75+.4*speck(seed+i,2)));
        const wide=new V().crossVectors(out,way).setLength(long*.085);
        for (const point of [from.clone().add(wide),from.clone().sub(wide),from.clone().add(out)]) spots.push(...point.toArray());
        shade.lerpColors(old,young,THREE.MathUtils.clamp(.25+.5*speck(seed+i,3)+.5*out.y/long,0,1));
        for (let k=0;k<3;k++) shades.push(shade.r,shade.g,shade.b);
      }
    },
    shape() {
      const all=new THREE.BufferGeometry();
      all.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
      all.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
      all.computeVertexNormals();
      return all;
    },
  };
}

export function pine() {
  const tree=new THREE.Group(), wood=matte(0x7a4a30,{roughness:1}), {brush,shape}=needles();
  put(tree,trunk(),matte(0xffffff,{vertexColors:true,roughness:1}));
  for (let i=0;i<44;i++) {
    // The higher, the shorter. The lowest have had enough.
    const share=i/43, up=3.7+share*(HIGH-3.9), long=(.55+1.75*(1-share)**.7*(.72+.5*speck(i,4)))*(i<4 ? .75 : 1);
    const turn=i*2.399, away=new V(Math.sin(turn),0,Math.cos(turn)), aside=new V(away.z,0,-away.x);
    const along=(t: number)=>away.clone().multiplyScalar(long*t).setY(up-.34*long*Math.sin(t*2.2)*(1-share)+.3*long*t*t);
    put(tree,limb([0,.35,.7,1].map(t=>along(t).toArray() as Point),.075*(1.1-share),.02,6),wood);
    for (let k=0;k<5;k++) {
      const t=.42+.145*k, off=k===4 ? 0 : (k%2 ? 1 : -1)*.3*long*(1.15-t);
      brush(along(t).addScaledVector(aside,off).add(new V(0,.05,0)),away.clone().setY(.45+.5*share).normalize(),.36+.12*speck(i,5+k),i*300+k*47);
    }
  }
  brush(new V(0,HIGH,0),new V(0,1,0),.42,14000);
  put(tree,shape(),matte(0xffffff,{vertexColors:true,side:THREE.DoubleSide,roughness:1}));
  // Where there were branches once.
  for (const [up,turn] of [[2.2,.6],[2.9,3.4],[1.5,4.6]] as const) put(tree,limb([[0,up,0],[.55*Math.sin(turn),up+.05,.55*Math.cos(turn)]],.05,.02,5),wood);
  return tree;
}
