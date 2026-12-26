// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The stone where anybody may leave a note, and everybody has. There is one on
// each world, and the large notice in the middle of it is the same drawing on
// both, the other way round. Only one of them can be right.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { faceWest, noise, speck } from "../painter.ts";
import { layered, painted, put } from "../props.ts";
import { arrow, at, heart, INK, lines, paper, picture, planet, scrawl, snake, stamp } from "./paper.ts";
import type { Pen } from "./paper.ts";
import { oneSided } from "../ink.ts";

/** The notice takes the left half of the picture, and eight small notes the right half. */
const SIDE=1024, NOTICE={wide:512,high:640};

/** How high the drawing is, and how much smaller it is on the notice, so that the words fit over it and under it. */
const DRAWN=540, SMALLER=.68;
/** What the notice says, the same on both worlds, from either side of it. */
const SAYS={
  hither:{head:"TO WHOM IT MAY CONCERN, UP THERE.",rest:"You are upside down. We thought that somebody should tell you. Please do not get up. Yours, the right way up."},
  yon:{head:"THANK YOU FOR YOUR LETTER, DOWN THERE.",rest:"We have checked, and it is you. Please turn your world off in the evenings. Some of us work nights. P.S. Are you eating?"},
};
/** Two worlds, one over the other, and somebody at home on each. Turn it round, and it is the same drawing. */
function notice(pen: Pen,ours: string,theirs: string) {
  const {wide}=NOTICE;
  for (const [color,turn] of [[ours,0],[theirs,Math.PI]] as const) at(pen,wide/2,DRAWN/2,1,turn,()=>{
    pen.save();
    pen.beginPath(); pen.rect(8-wide/2,0,wide-16,DRAWN/2-8); pen.clip();
    pen.fillStyle=color+"77"; pen.strokeStyle="#2b2932"; pen.lineWidth=5;
    pen.beginPath(); pen.arc(0,DRAWN/2+300,372,0,2*Math.PI); pen.fill(); pen.stroke();
    // Grass, on both.
    pen.lineWidth=3;
    for (let i=0;i<9;i++) { const x=-200+50*i, y=DRAWN/2+300-Math.sqrt(372*372-x*x); pen.beginPath(); pen.moveTo(x-5,y-12); pen.lineTo(x,y); pen.lineTo(x+6,y-14); pen.stroke(); }
    pen.restore();
    at(pen,-8,DRAWN/2-68,1.5,0,()=>snake(pen,color,{cross:turn>0}));
  });
  // Whoever this is about has a ring round them, and an arrow, for how to put it right.
  pen.strokeStyle=INK.red; pen.lineWidth=8;
  pen.beginPath(); pen.ellipse(wide/2,136,132,100,0,-.5,5.6); pen.stroke();
  pen.beginPath(); pen.arc(wide/2+118,258,64,-1.3,1.25); pen.stroke();
  pen.beginPath(); pen.moveTo(wide/2+166,312); pen.lineTo(wide/2+134,320); pen.lineTo(wide/2+146,288); pen.stroke();
}

function small(pen: Pen,which: number,ours: string,theirs: string,home: boolean) {
  paper(pen,6,6,244,200,["#f4ecd6","#e9e2cc","#e4ebee","#f3e3cf"][which%4]);
  const line=INK.plain;
  if (which===0) { at(pen,86,150,.95,0,()=>snake(pen,theirs)); at(pen,190,60,.95,Math.PI,()=>snake(pen,theirs)); arrow3(pen,150,160); }
  if (which===1) { lines(pen,26,40,200,6,20,line,3); arrowUp(pen,214,182); }
  // Please turn your world off.
  if (which===2) { at(pen,84,86,.95,0,()=>planet(pen,theirs,true)); at(pen,186,170,.8,0,()=>snake(pen,ours,{cross:true,looks:-1})); pen.strokeStyle=INK.red; pen.lineWidth=9; pen.beginPath(); pen.moveTo(24,150); pen.lineTo(146,24); pen.stroke(); }
  if (which===3) home ? rock_(pen,ours,theirs) : supper(pen);
  if (which===4) { at(pen,206,60,.8,.06,()=>stamp(pen,theirs)); lines(pen,26,60,130,3,20,line,8); lines(pen,26,132,200,3,20,line,9); }
  if (which===5) { scrawl(pen,home ? "Dear UP THERE," : "Dear DOWN THERE,",24,52,27,line,215); lines(pen,26,112,196,4,20,line,12); }
  if (which===6) rock_(pen,ours,theirs);
  if (which===7) { scrawl(pen,"copy "+(home ? "1" : "2"),140,186,24,INK.red); lines(pen,26,36,200,3,20,line,21); at(pen,70,176,.6,0,()=>snake(pen,ours)); }
}
const arrowUp=(pen: Pen,x: number,y: number)=>at(pen,x,y,1,0,()=>arrow(pen,70,INK.red,8));
const arrow3=(pen: Pen,x: number,y: number)=>at(pen,x,y,1,-.9,()=>arrow(pen,72,INK.red,7));
/** It was about a rock. */
function rock_(pen: Pen,ours: string,theirs: string) {
  pen.fillStyle="#9a958a"; pen.strokeStyle="#2b2932"; pen.lineWidth=4;
  pen.beginPath(); pen.moveTo(84,168); pen.lineTo(94,120); pen.lineTo(130,104); pen.lineTo(168,124); pen.lineTo(174,168); pen.closePath(); pen.fill(); pen.stroke();
  at(pen,46,170,.72,0,()=>snake(pen,ours,{cross:true})); at(pen,212,170,.72,0,()=>snake(pen,theirs,{cross:true,looks:-1}));
  scrawl(pen,"MINE",22,56,24,ours); scrawl(pen,"MINE",166,56,24,theirs);
}
/** Are you eating? */
function supper(pen: Pen) {
  pen.strokeStyle="#2b2932"; pen.lineWidth=4; pen.fillStyle="#fffaf0";
  pen.beginPath(); pen.ellipse(118,140,78,30,0,0,7); pen.fill(); pen.stroke();
  pen.fillStyle="#b89a7a"; pen.beginPath(); pen.ellipse(118,126,36,20,0,0,7); pen.fill(); pen.stroke();
  pen.beginPath(); pen.arc(92,112,10,0,7); pen.fill(); pen.stroke();
  pen.beginPath(); pen.moveTo(152,130); pen.bezierCurveTo(190,140,176,100,206,112); pen.stroke();
  scrawl(pen,"eating??",120,58,28,INK.yon); heart(pen,44,60,24);
}

/** `home` is Hither, where the writing of letters began. */
export const noticeStone=(home: boolean)=>()=>{
  const ours=home ? INK.hither : INK.yon, theirs=home ? INK.yon : INK.hither, one=new THREE.Group();
  const map=picture(SIDE,SIDE,pen=>{
    paper(pen,0,0,NOTICE.wide,NOTICE.high);
    const {head,rest}=SAYS[home ? "hither" : "yon"];
    scrawl(pen,head,20,44,33,INK.red,480);
    at(pen,14,86,SMALLER,0,()=>notice(pen,ours,theirs));
    at(pen,NOTICE.wide-72,180,1.1,.08,()=>stamp(pen,theirs));
    scrawl(pen,rest,20,86+DRAWN*SMALLER+32,26,INK.plain,476);
    for (let i=0;i<8;i++) at(pen,512+256*(i%2),256*Math.floor(i/2),1,0,()=>small(pen,i,ours,theirs,home));
  });
  // The stone, split along its own layers.
  const slab=new THREE.BoxGeometry(2.9,2.25,.42,14,12,2), spots=slab.attributes.position!;
  for (let i=0;i<spots.count;i++) {
    const x=spots.getX(i), y=spots.getY(i), edge=Math.max(Math.abs(x)/1.45,Math.abs(y)/1.12), rough=edge>.86 ? .09 : .012;
    spots.setXYZ(i,x*(1-.05*Math.max(0,y))+rough*noise(3*y,x+7),y+rough*1.3*noise(3*x+9,y),spots.getZ(i)+rough*noise(3*x,3*y+4));
  }
  slab.computeVertexNormals();
  put(one,layered(slab,home ? [0x55626f,0x66747f,0x4b5762] : [0x9a6a42,0xb07c50,0x85583a],.34,home ? 3 : 8),painted(),0,1.06,0);
  const sheets: THREE.BufferGeometry[]=[];
  /** One note: where it hangs, how wide it is, and its part of the picture. */
  const pin=(x: number,y: number,wide: number,high: number,turn: number,out: number,[u,v,w,h]: number[])=>{
    const sheet=new THREE.PlaneGeometry(wide,high,3,4), uv=sheet.attributes.uv!, spot=sheet.attributes.position!;
    for (let i=0;i<uv.count;i++) {
      uv.setXY(i,(u!+w!*uv.getX(i))/SIDE,1-(v!+h!*(1-uv.getY(i)))/SIDE);
      // It is pinned at the top, and the wind has been at the rest.
      const low=.5-spot.getY(i)/high;
      spot.setZ(i,.05*Math.min(.6,wide)*low*low*(1+Math.sin(5*spot.getX(i)/wide+out*70)));
    }
    sheet.computeVertexNormals();
    sheets.push(sheet.rotateZ(turn).translate(x,y,.225+out));
  };
  for (let i=0;i<22;i++) {
    const row=Math.floor(i/6), which=Math.floor(8*speck(i,home ? 2 : 5));
    pin(-1.2+.465*(i%6)+.09*(speck(i,5)-.5),1.86-.43*row+.08*(speck(i,7)-.5),.46,.375,.34*(speck(i,6)-.5),.004+.003*(i%5),[512+256*(which%2)+6,256*Math.floor(which/2)+6,244,200]);
  }
  pin(.04,1.13,1.04,1.3,home ? -.035 : .03,.07,[0,0,NOTICE.wide,NOTICE.high]);
  const board=put(one,mergeGeometries(sheets),oneSided(new THREE.MeshStandardMaterial({map,roughness:.85})));
  board.castShadow=false;
  // So that nobody has to look for a way to hold it up: one good stone, and one thorn in each note.
  put(one,mergeGeometries([[-.4,1.72],[.46,1.7]].map(([x,y])=>new THREE.ConeGeometry(.018,.09,5).rotateX(Math.PI/2).translate(x!,y!,.285))),painted().clone(),0,0,0).castShadow=false;
  return faceWest(one);
};
