// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The scoreboard of the Bet, and the marks all along the Sunstair: one for each
// evening. There has only been one evening, and they have argued about that
// too. Somebody with no hands and a great deal of time cut them.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { drawOn } from "../../draw-on.ts";
import { rise, speck } from "../painter.ts";
import type { Model } from "../painter.ts";
import { clad } from "../surfaces.ts";
import { BROAD, climb, DEEP, FLIGHT, FOOT, HALF, MIDDLE, RISE, spot, STARTS, SUMMIT, TREAD, WAY } from "./stair.ts";

/** The middle of the scoreboard, as the stair counts. */
const BOARD=STARTS[6]!+FLIGHT+DEEP[6]!/2;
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
/** Grit and old scratches on whatever is drawn already, so that it is a part of the rock. */
function weathered(pen: CanvasRenderingContext2D,wide: number,high: number,seed: number) {
  pen.save();
  pen.globalCompositeOperation="source-atop";
  for (let i=0,many=wide*high/52;i<many;i++) {
    const dark=speck(i,seed)<.62;
    pen.fillStyle=dark ? `rgba(66,20,8,${.1+.36*speck(i,seed+1)**2})` : `rgba(255,214,170,${.08+.3*speck(i,seed+1)**2})`;
    pen.beginPath(); pen.arc(wide*speck(i,seed+2),high*speck(i,seed+3),.7+2.6*speck(i,seed+4)**3,0,7); pen.fill();
  }
  for (let i=0;i<wide/22;i++) {
    const x=wide*speck(i,seed+5), y=high*speck(i,seed+6), long=20+70*speck(i,seed+7);
    pen.strokeStyle=`rgba(70,24,10,${.1+.2*speck(i,seed+8)})`; pen.lineWidth=1.2;
    pen.beginPath(); pen.moveTo(x,y); pen.lineTo(x+long,y+long*(speck(i,seed+9)-.5)); pen.stroke();
  }
  pen.restore();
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
      // There are none across the scoreboard.
      shades.push(1,1,1,row===0 || row===3 ? 0 : .82*rise(0,1,end)*rise(1.1,1.6,Math.abs(up-BOARD)));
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

/**
 * A sun beside each great step, and the edge of the rock across it: that is how
 * much of it one can see from there. On the first there is none, and at the top
 * there is all of it. Whoever cut them was patient, and wanted others to climb on.
 */
export function suns(): THREE.Mesh {
  const CELL=256, look=clad("vesper-rock","suns",()=>{
    const {sheet,pen}=canvas(3*CELL,3*CELL);
    for (let i=0;i<9;i++) {
      const x=(i%3+.5)*CELL, y=(Math.floor(i/3)+.5)*CELL, wide=CELL*.27, line=y+wide-2*wide*(1-i/8);
      pen.save();
      // The rock was rubbed smooth first.
      const smooth=pen.createRadialGradient(x,y,wide,x,y,CELL*.46);
      smooth.addColorStop(0,"rgba(188,108,72,.92)"); smooth.addColorStop(.6,"rgba(184,102,66,.75)"); smooth.addColorStop(1,"rgba(184,102,66,0)");
      pen.fillStyle=smooth;
      pen.fillRect(x-CELL/2,y-CELL/2,CELL,CELL);
      // What one sees of it is as bright as sand, and the rest is dug out.
      pen.beginPath(); pen.arc(x,y,wide,0,2*Math.PI); pen.clip();
      pen.fillStyle="rgba(58,24,16,.94)"; pen.fillRect(x-wide,y-wide,2*wide,2*wide);
      const shine=pen.createLinearGradient(0,y-wide,0,y+wide);
      shine.addColorStop(0,"#f7cf96"); shine.addColorStop(1,"#e0935a");
      if (i) {
        pen.fillStyle=shine;
        pen.beginPath(); pen.moveTo(x-wide,y-wide); pen.lineTo(x+wide,y-wide);
        for (let k=0;k<=8;k++) pen.lineTo(x+wide-wide*k/4,(i===8 ? y+wide : line)+(i===8 ? 4 : 7*(speck(k,i+300)-.5)));
        pen.fill();
      }
      pen.restore();
      cut(pen,()=>{ pen.arc(x,y,wide,0,2*Math.PI); },CELL*.026);
      for (let k=0;k<14;k++) {
        const turn=2*Math.PI*(k+.2*speck(k,i+310))/14, from=wide*1.16, to=wide*(1.34+.12*speck(k,i+320));
        // Only the rays that one would see.
        if (y-from*Math.cos(turn)<(i===8 ? Infinity : line)) cut(pen,()=>{ pen.moveTo(x+from*Math.sin(turn),y-from*Math.cos(turn)); pen.lineTo(x+to*Math.sin(turn),y-to*Math.cos(turn)); },CELL*.02);
      }
      if (i<8) cut(pen,()=>{ pen.moveTo(x-wide*1.35,line+5); pen.quadraticCurveTo(x-wide*.3,line-6,x,line+2); pen.quadraticCurveTo(x+wide*.5,line+8,x+wide*1.35,line-3); },CELL*.024);
    }
    weathered(pen,3*CELL,3*CELL,500);
    return carved(sheet,true);
  });
  const parts=STARTS.map((from,i)=>{
    const size=i===8 ? 1.5 : 1.05, up=from+FLIGHT+(i===8 ? 1.7 : Math.min(DEEP[i]!/2,.9)), {x,z}=spot(up,-(i===8 ? BROAD : HALF)+.02);
    // Over the scoreboard there is more room than beside it.
    const one=new THREE.PlaneGeometry(size,size), ways=one.attributes.uv!, high=RISE*10*(i+1)+(i===6 ? 2.95 : i===8 ? 1.75 : 1.5);
    for (let k=0;k<4;k++) ways.setXY(k,(i%3+ways.getX(k))/3,(2-Math.floor(i/3)+ways.getY(k))/3);
    one.setAttribute("color",new THREE.Float32BufferAttribute(new Float32Array(16).fill(1),4));
    // It looks across the steps to the open side.
    return one.rotateY(Math.atan2(WAY.z,-WAY.x)).translate(x-MIDDLE.x,high,z-MIDDLE.z);
  });
  const mesh=new THREE.Mesh(mergeGeometries(parts),look);
  mesh.renderOrder=1;
  return mesh;
}

/** SET, and NOT YET. It looks at +z, and its middle is over the step in front of it. */
export const scoreboard: Model=()=>{
  const one=new THREE.Group(), wide=2.5, high=1.56, dots=1024;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(wide,high).translate(0,1.55,.03),clad("vesper-rock","scoreboard",()=>{
    const {sheet,pen}=canvas(dots,dots*high/wide), down=sheet.height, seed=7;
    // Somebody has rubbed the rock smooth first, and drawn a line round it and down the middle.
    const smooth=pen.createLinearGradient(0,0,0,down);
    smooth.addColorStop(0,"rgba(198,122,82,.92)"); smooth.addColorStop(1,"rgba(172,94,60,.9)");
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
    weathered(pen,dots,down,520);
    return carved(sheet,false);
  }));
  mesh.material.userData.alone=true;
  one.add(mesh);
  return one;
};
