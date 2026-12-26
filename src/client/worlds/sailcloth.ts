// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A leaf from Sail Wood, for those who meet one far from it: a tree that was
// planted in the valley, and a scrap in a pocket. The pictures that the wood
// itself wears are held only on Vesper, so this one is drawn here.
import * as THREE from "three";
import { noise, rise, speck } from "./painter.ts";
import { drawOn } from "../draw-on.ts";

/** Black cloth with ribs. It is thin at the edge, where the sun comes through. */
let cloth: THREE.MeshStandardMaterial | null=null;
export function sailcloth(): THREE.MeshStandardMaterial {
  if (cloth) return cloth;
  // A test that only measures has no page to draw on.
  if (typeof document==="undefined") return cloth=new THREE.MeshStandardMaterial({color:0x1d1822,side:THREE.DoubleSide});
  const side=512, face=document.createElement("canvas"), thin=document.createElement("canvas");
  face.width=face.height=thin.width=thin.height=side;
  const ink=drawOn(face), light=drawOn(thin);
  ink.fillStyle="#1d1822"; ink.fillRect(0,0,side,side);
  for (let i=0;i<5200;i++) {
    const x=side*speck(i,1), y=side*speck(i,2), shade=18+26*speck(i,3);
    ink.fillStyle=`rgba(${shade+12},${shade},${shade+14},.35)`;
    ink.fillRect(x,y,1+2*speck(i,4),4+16*speck(i,5));
  }
  light.fillStyle="#000"; light.fillRect(0,0,side,side);
  const edge=light.createRadialGradient(side/2,side*.52,side*.2,side/2,side*.52,side*.62);
  edge.addColorStop(0,"#000"); edge.addColorStop(.62,"#170603"); edge.addColorStop(1,"#8a3310");
  light.fillStyle=edge; light.fillRect(0,0,side,side);
  const rib=(ctx: CanvasRenderingContext2D,color: string,wide: number)=>{
    ctx.strokeStyle=color; ctx.lineCap="round";
    ctx.lineWidth=wide*2.2; ctx.beginPath(); ctx.moveTo(side/2,side); ctx.lineTo(side/2,0); ctx.stroke();
    for (let i=0;i<9;i++) for (const way of [-1,1]) {
      const y=side*(.95-.1*i), out=side*(.5+.1*speck(i,way+3));
      ctx.lineWidth=wide*(1.2-.07*i);
      ctx.beginPath(); ctx.moveTo(side/2,y); ctx.quadraticCurveTo(side/2+way*out*.5,y-side*.05,side/2+way*out,y-side*(.2+.05*speck(i,way+8))); ctx.stroke();
    }
  };
  rib(ink,"#4b3f4f",5); rib(ink,"#6c5b66",2); rib(light,"#000",7);
  const map=new THREE.CanvasTexture(face), glow=new THREE.CanvasTexture(thin);
  map.colorSpace=glow.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=glow.anisotropy=4;
  return cloth=new THREE.MeshStandardMaterial({map,emissiveMap:glow,emissive:0xffffff,emissiveIntensity:.55,roughness:.58,side:THREE.DoubleSide});
}

/** How wide a leaf is at this height, from its foot at 0 to its tip at 1. */
const broad=(v: number)=>Math.sin(Math.PI*Math.min(1,.05+.95*v))**.7*(1-.35*v*v)*rise(-.02,.13,v);

/** A leaf one meter tall, cupped like a sail with the wind in it, facing +z. Of a `torn` one, most of one side is missing. */
export function sail(seed: number,torn=false): THREE.BufferGeometry {
  const across=torn ? 24 : 14, up=torn ? 40 : 18, shape=new THREE.PlaneGeometry(1,1,across,up), at=shape.attributes.position!, uv=shape.attributes.uv!;
  for (let i=0;i<at.count;i++) {
    const v=at.getY(i)+.5;
    // It tore from rib to rib, so the tear has steps in it, and threads.
    const left=torn ? .16+.3*Math.abs(((v*7)%1)-.35)+.1*noise(v*23,seed)+.05*(speck(Math.round(v*up),seed)-.5) : 1;
    const s=Math.min(left,2*at.getX(i)), ragged=1-.05*Math.abs(s)*(1+noise(v*9+seed,s>0 ? 4 : 9));
    at.setXYZ(i,.36*s*broad(v)*ragged,v,.17*(s*broad(v))**2-.2*v*v+.02*noise(v*5+seed,s*3));
    uv.setX(i,.5+.5*s);
  }
  shape.computeVertexNormals();
  return shape;
}
