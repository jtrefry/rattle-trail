// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The scoreboard of the Bet, and the marks all along the Sunstair: one for each
// evening. There has only been one evening, and they have argued about that
// too. Somebody with no hands and a great deal of time cut them.
import * as THREE from "three";
import { drawOn } from "../../draw-on.ts";
import { rise, speck } from "../painter.ts";
import type { Model } from "../painter.ts";
import { clad } from "../surfaces.ts";
import { climb, FOOT, HALF, MIDDLE, RISE, spot, SUMMIT, TREAD } from "./stair.ts";

/** One picture of marks is this large on the wall, in meters. */
const WIDE=4.2, HIGH=2.1, DOTS=1024;

/** A cut in the rock: dark on the side the sun comes from, and pale on the other. */
function cut(pen: CanvasRenderingContext2D,line: () => void,wide: number) {
  for (const [off,style,more] of [[wide*.42,"rgba(255,226,190,.85)",1],[0,"rgba(38,16,12,.92)",1],[-wide*.16,"rgba(20,8,8,.5)",.5]] as const) {
    pen.save();
    pen.translate(off,off*.5);
    pen.strokeStyle=style;
    pen.lineWidth=wide*more;
    pen.beginPath(); line(); pen.stroke();
    pen.restore();
  }
}
/** Four strokes and one across them. `x` and `y` are its lower left corner. */
function five(pen: CanvasRenderingContext2D,x: number,y: number,tall: number,seed: number,many=5) {
  const lean=(use: number)=>speck(seed,use)-.5;
  for (let i=0;i<Math.min(4,many);i++) {
    const a=x+tall*(.27*i+.07*lean(i)), high=tall*(.9+.24*lean(i+5));
    cut(pen,()=>{ pen.moveTo(a,y); pen.quadraticCurveTo(a+.1*tall*lean(i+9),y-high/2,a+.14*tall*lean(i+13),y-high); },tall*.085);
  }
  if (many>4) cut(pen,()=>{ pen.moveTo(x-.2*tall,y-.2*tall); pen.quadraticCurveTo(x+.4*tall,y-.45*tall,x+1.02*tall,y-(.76+.1*lean(3))*tall); },tall*.085);
}
function canvas(wide: number,high: number) {
  const sheet=document.createElement("canvas"), pen=drawOn(sheet);
  sheet.width=wide; sheet.height=high;
  pen.lineCap="round";
  return {sheet,pen};
}
function carved(sheet: HTMLCanvasElement,around: boolean) {
  const map=new THREE.CanvasTexture(sheet);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  if (around) map.wrapS=map.wrapT=THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({map,transparent:true,vertexColors:around,roughness:.95,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
}

/** All along the closed wall, from the first step to the last, as high as somebody can read and a snake can reach from the step above. */
export function tallies(phone: boolean): THREE.Mesh {
  const look=clad("vesper-rock","tallies",()=>{
    const {sheet,pen}=canvas(DOTS,DOTS/2), rows=13;
    for (let row=0;row<rows;row++) for (let i=0,x=.012*DOTS;x<DOTS*.965;i++) {
      const tall=DOTS/2/rows*(.62+.12*speck(i,row)), seed=row*101+i;
      five(pen,x,DOTS/2*(row+.86)/rows,tall,seed,speck(seed,40)<.04 ? 1+Math.floor(4*speck(seed,41)) : 5);
      x+=tall*(1.42+.3*speck(seed,42));
    }
    return carved(sheet,true);
  });
  const spots: number[]=[], ways: number[]=[], shades: number[]=[], faces: number[]=[], rows=[0,.12,.88,1], step=phone ? 2 : 1;
  const count=Math.floor((SUMMIT-FOOT-1)/TREAD);
  for (let i=0;i<=count;i+=step) {
    const up=FOOT+.4+TREAD*i, {x,z}=spot(up,-HALF+.012), end=Math.min(1,i/6,(count-i)/6);
    // It follows the stair, and not each step.
    let low=0;
    for (let k=-3;k<=3;k++) low+=climb(Math.min(SUMMIT-.1,Math.max(FOOT,up+.35*k)))/7;
    rows.forEach((t,row)=>{
      const y=low+RISE*1.5+(1.72+.3*speck(Math.floor(i/3),43))*t;
      spots.push(x-MIDDLE.x,y,z-MIDDLE.z);
      ways.push(up/WIDE,y/HIGH);
      shades.push(1,1,1,row===0 || row===3 ? 0 : .82*rise(0,1,end));
      if (i && row) { const a=spots.length/3-1; faces.push(a-1,a-5,a-4, a-1,a-4,a); }
    });
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(ways,2));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,4));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return new THREE.Mesh(shape,look);
}

/** SET, and NOT YET. It looks at +z, and its middle is over the step in front of it. */
export const scoreboard: Model=()=>{
  const one=new THREE.Group(), wide=2.5, high=1.56, dots=1024;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(wide,high).translate(0,1.55,.03),clad("vesper-rock","scoreboard",()=>{
    const {sheet,pen}=canvas(dots,dots*high/wide), down=sheet.height, seed=7;
    // Somebody has rubbed the rock smooth first, and drawn a line round it and down the middle.
    const smooth=pen.createLinearGradient(0,0,0,down);
    smooth.addColorStop(0,"rgba(214,158,118,.9)"); smooth.addColorStop(1,"rgba(190,130,96,.9)");
    pen.fillStyle=smooth;
    pen.beginPath(); pen.roundRect(18,18,dots-36,down-36,34); pen.fill();
    cut(pen,()=>{ pen.roundRect(30,30,dots-60,down-60,26); },9);
    cut(pen,()=>{ pen.moveTo(dots*.46,52); pen.quadraticCurveTo(dots*.468,down*.3,dots*.458,down*.56); },8);
    // Letters by somebody without hands: each in one or two sweeps.
    const letters: Record<string, number[][]>={
      S:[[.85,.12,.4,-.05,.12,.2,.45,.48],[.45,.48,.95,.72,.7,1.05,.1,.9]],E:[[.85,.05,.15,.02,.12,.5,.14,.98],[.14,.98,.4,1,.6,.98,.86,.95],[.14,.5,.4,.52,.5,.5,.72,.47]],
      T:[[.02,.06,.4,.02,.6,.08,.98,.04],[.5,.05,.46,.4,.52,.7,.48,1]],N:[[.12,1,.1,.6,.16,.3,.12,.02],[.12,.02,.4,.4,.6,.7,.86,.98],[.86,.98,.9,.6,.84,.3,.88,.02]],
      O:[[.5,.02,-.12,.1,-.02,1.02,.5,.98],[.5,.98,1.08,.96,1.04,.02,.5,.02]],Y:[[.06,.02,.2,.3,.3,.4,.48,.5],[.94,.02,.8,.3,.6,.42,.48,.5],[.48,.5,.5,.7,.46,.85,.5,1]],
    };
    const word=(text: string,x: number,y: number,tall: number)=>[...text].forEach((letter,i)=>{
      if (letter===" ") return;
      const lean=.08*(speck(i,seed+text.length)-.5), left=x+i*tall*.82, w=tall*.6, dip=tall*.1*(speck(i,seed+3)-.5);
      for (const [a,b,c,d,e,f,g,h] of letters[letter] as [number, number, number, number, number, number, number, number][]) {
        const px=(u: number,v: number)=>left+w*u+lean*tall*(1-v), py=(v: number)=>y+dip+tall*v;
        cut(pen,()=>{ pen.moveTo(px(a,b),py(b)); pen.bezierCurveTo(px(c,d),py(d),px(e,f),py(f),px(g,h),py(h)); },tall*.13);
      }
    });
    word("SET",dots*.115,down*.12,down*.125);
    word("NOT YET",dots*.53,down*.12,down*.112);
    // Nobody has won so far.
    for (const [x,lean] of [[.25,-.06],[.73,.05]] as const) cut(pen,()=>{ pen.ellipse(dots*x,down*.43,down*.082,down*.118,lean,0.2,6.42); },down*.032);
    for (let row=0;row<5;row++) for (let i=0,x=dots*.07;x<dots*.9;i++) { const tall=down*.058*(1+.2*speck(i,row+50)); five(pen,x,down*(.665+.066*row),tall,row*77+i+900); x+=tall*(1.45+.25*speck(i,row+60)); }
    return carved(sheet,false);
  }));
  mesh.material.userData.alone=true;
  one.add(mesh);
  return one;
};
