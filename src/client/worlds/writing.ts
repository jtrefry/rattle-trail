// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Cards, signs, and words cut in stone that a player can read where they stand.
// Whoever made them had no hands, so no two letters are quite straight.
import * as THREE from "three";
import { oneSided } from "./ink.ts";
import { speck } from "./painter.ts";
import { drawOn } from "../draw-on.ts";

export interface Writing {
  /** The size of it, in meters. */
  wide: number;
  high: number;
  /** One color for the letters, and one for the paper. Without paper there are only letters. */
  ink?: string;
  paper?: string;
  /** How crooked the letters are. 0 is print. */
  crooked?: number;
  seed?: number;
  /** How well it can be read in the shade, from 0 to 1. */
  lit?: number;
  /** Anything else that is on it. The pen counts in pixels: `scale` of them are a meter. */
  also?: (pen: CanvasRenderingContext2D,scale: number) => void;
}

/** Words on a flat piece of something, looking at +z. Each line is as large as will fit. */
export function writing(lines: readonly string[],{wide,high,ink="#3a2c20",paper,crooked=1,seed=1,lit=0,also}: Writing): THREE.Mesh {
  const scale=512/Math.max(wide,high), canvas=document.createElement("canvas"), across=canvas.width=Math.round(wide*scale), down=canvas.height=Math.round(high*scale), pen=drawOn(canvas);
  if (paper) {
    pen.fillStyle=paper;
    pen.fillRect(0,0,across,down);
    // It has been out in the weather for a while.
    for (let i=0;i<260;i++) {
      pen.globalAlpha=.05*speck(i,seed);
      pen.fillStyle=i%2 ? "#000" : "#fff";
      pen.beginPath(); pen.arc(across*speck(i,seed+1),down*speck(i,seed+2),4+34*speck(i,seed+3)**3,0,7); pen.fill();
    }
    pen.globalAlpha=1;
  }
  also?.(pen,scale);
  pen.fillStyle=ink;
  pen.textBaseline="middle";
  pen.textAlign="center";
  const tall=.84*down/Math.max(1,lines.length);
  lines.forEach((line,row)=>{
    pen.font=`800 ${tall*.86}px ui-rounded,"Comic Sans MS","Chalkboard SE",system-ui,sans-serif`;
    const letters=[...line], room=letters.map(letter=>pen.measureText(letter).width), all=room.reduce((sum,one)=>sum+one,0), fit=Math.min(1,.88*across/Math.max(1,all));
    let x=(across-all*fit)/2;
    letters.forEach((letter,i)=>{
      pen.save();
      pen.translate(x+room[i]!*fit/2,.08*down+tall*(row+.5)+crooked*tall*fit*.09*(speck(i,row+seed)-.5));
      pen.rotate(crooked*.16*(speck(i*3,row+seed)-.5));
      pen.scale(fit,fit*(1+crooked*.12*(speck(i,row*5+seed)-.5)));
      pen.fillText(letter,0,0);
      pen.restore();
      x+=room[i]!*fit;
    });
  });
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const look=new THREE.MeshStandardMaterial({map,roughness:.95,...lit ? {emissive:0xffffff,emissiveMap:map,emissiveIntensity:lit} : {},...paper ? {} : {transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(wide,high),paper ? oneSided(look,paper) : look);
  mesh.receiveShadow=true;
  return mesh;
}
