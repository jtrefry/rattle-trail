// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A world as the journal paints it, on a wide sheet of paper, for the website.
// globes.mjs asks for them. The brush is the journal's own, so a world has the
// same seas and ice here as on its page.
import type { Body } from "../../src/client/api.ts";
import { createPainter } from "../../src/client/book/brush.ts";
import type { Seen } from "../../src/client/book/planets.ts";

/** How a world hangs there: where its suns are, on the map, and which side of it we see. */
export interface Pose {
  world: string;
  /** The way to each sun, and its colors. It is drawn there as well, as large as this. */
  suns: { id: string; x: number; z: number; light: string; dark: string; at: [x: number, y: number, size: number] }[];
  tilt: number;
  turned: number;
  warm?: number;
}

const WIDE=1600, HIGH=900, TAU=2*Math.PI, PEN="#2b2317", SOFT="#5d4e36";
/** The middle of it is in the middle of the sheet, as a phone cuts off both sides. */
const X=850, Y=440, SIZE=372;
const painter=createPainter(()=>document.createElement("canvas"));

/** The same number from 0 to 1 for the same count. */
function chance(n: number) {
  const x=Math.sin(n*127.1+311.7)*43758.5453;
  return x-Math.floor(x);
}

function hang(pen: CanvasRenderingContext2D,body: Body,x: number,y: number,radius: number,seen: Omit<Seen,"radius" | "yaw">) {
  const sheet=painter(body,{radius,yaw:0,...seen});
  if (!sheet) throw new Error("nothing to paint with");
  pen.drawImage(sheet,x-sheet.width/2,y-sheet.height/2);
}
const body=(id: string,shape: Body["shape"],light="#ffffff",dark="#000000")=>({id,shape,light,dark}) as Body;

/** What a sun has round it. */
function shine(pen: CanvasRenderingContext2D,light: string,x: number,y: number,r: number) {
  const glow=pen.createRadialGradient(x,y,r*.6,x,y,r*3);
  glow.addColorStop(0,light+"aa"); glow.addColorStop(1,light+"00");
  pen.fillStyle=glow;
  pen.fillRect(x-3*r,y-3*r,6*r,6*r);
  pen.strokeStyle=PEN; pen.lineWidth=2;
  for (let i=0;i<32;i++) {
    const a=TAU*(i+.5*chance(i))/32, from=r*(1.14+.05*chance(i+50)), to=from+r*(.14+.22*chance(i+90));
    pen.beginPath(); pen.moveTo(x+from*Math.cos(a),y+from*Math.sin(a)); pen.lineTo(x+to*Math.cos(a+.03),y+to*Math.sin(a+.03)); pen.stroke();
  }
}

/** Other people's suns. */
function farStars(pen: CanvasRenderingContext2D) {
  pen.strokeStyle=pen.fillStyle=SOFT; pen.lineWidth=1.5;
  for (let i=0;i<90;i++) {
    const x=chance(i)*WIDE, y=chance(i+100)*HIGH, r=1+2*chance(i+200);
    pen.globalAlpha=.35+.35*chance(i+300);
    pen.beginPath();
    if (i%6) { pen.arc(x,y,r,0,TAU); pen.fill(); } else { pen.moveTo(x-3*r,y); pen.lineTo(x+3*r,y); pen.moveTo(x,y-3*r); pen.lineTo(x,y+3*r); pen.stroke(); }
  }
  pen.globalAlpha=1;
}

function paint({world,suns,tilt,turned,warm=0}: Pose) {
  const canvas=document.createElement("canvas"), pen=canvas.getContext("2d")!;
  canvas.width=WIDE; canvas.height=HIGH;
  const paper=pen.createRadialGradient(X,Y,200,X,Y,1100);
  paper.addColorStop(0,"#f5ecd6"); paper.addColorStop(1,"#dccba3");
  pen.fillStyle=paper;
  pen.fillRect(0,0,WIDE,HIGH);
  farStars(pen);
  for (const {id,light,dark,at:[x,y,size]} of suns) {
    shine(pen,light,x,y,size);
    hang(pen,body(id,"sun",light,dark),x,y,size,{tilt:0,turned:0,suns:[],warm:0});
  }
  hang(pen,body(world,"world"),X,Y,SIZE,{tilt,turned,warm,suns:suns.map(({x,z,light})=>({x,z,light}))});
  return canvas;
}

/** One of them as a picture file, as wide as this. */
async function file(pose: Pose,wide: number,quality: number) {
  const canvas=new OffscreenCanvas(wide,wide*HIGH/WIDE), pen=canvas.getContext("2d")!;
  pen.imageSmoothingQuality="high";
  pen.drawImage(paint(pose),0,0,canvas.width,canvas.height);
  let text="";
  for (const byte of new Uint8Array(await (await canvas.convertToBlob({type:"image/webp",quality})).arrayBuffer())) text+=String.fromCharCode(byte);
  return btoa(text);
}
Object.assign(globalThis,{file});
