// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Pictures drawn with a pen, by somebody without hands. The two halves of the
// family cannot agree on a word, so most of the post between them is drawings.
import * as THREE from "three";
import { speck } from "../painter.ts";
import { drawOn } from "../../draw-on.ts";

export type Pen=CanvasRenderingContext2D;
/** The ink of each world's half of the family. */
export const INK={hither:"#2f6fae",yon:"#c98a1e",plain:"#3b3a44",red:"#b8382c"} as const;

/** Something drawn, for as long as somebody can see it. */
export function picture(wide: number,high: number,draw: (pen: Pen) => void): THREE.CanvasTexture {
  const canvas=document.createElement("canvas"), pen=drawOn(canvas);
  canvas.width=wide; canvas.height=high;
  pen.lineCap=pen.lineJoin="round";
  draw(pen);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

/** Do this with the pen moved, turned, and made larger. */
export function at(pen: Pen,x: number,y: number,size: number,turn: number,draw: () => void) {
  pen.save();
  pen.translate(x,y);
  pen.rotate(turn);
  pen.scale(size,size);
  draw();
  pen.restore();
}

/** Words in a hand that has never had a hand. Whole words, and they go on to the next line by themselves. */
export function scrawl(pen: Pen,text: string,x: number,y: number,tall: number,color: string,wide=1e4,seed=1) {
  let along=0, line=0, k=0;
  pen.fillStyle=color;
  pen.font=`italic 600 ${tall}px "Bradley Hand","Segoe Print","Comic Sans MS",cursive`;
  for (const word of text.split(" ")) {
    const long=pen.measureText(word).width;
    if (along && along+long>wide) { along=0; line+=tall*1.35; }
    for (const letter of word) {
      pen.save();
      pen.translate(x+along,y+line+tall*.13*(speck(k,seed)-.5));
      pen.rotate(.26*(speck(k,seed+1)-.5));
      pen.fillText(letter,0,0);
      pen.restore();
      along+=pen.measureText(letter).width*(1+.08*speck(k++,seed+2));
    }
    along+=tall*.36;
  }
  return line+tall*1.35;
}

/** Lines of writing that are too small to read. */
export function lines(pen: Pen,x: number,y: number,wide: number,count: number,gap: number,color: string,seed=1) {
  pen.strokeStyle=color;
  pen.lineWidth=gap*.14;
  for (let i=0;i<count;i++) {
    const end=x+wide*(i===count-1 ? .55 : .85+.15*speck(i,seed));
    pen.beginPath();
    for (let at_=x,k=0;at_<end;at_+=gap*.3,k++) pen[k ? "lineTo" : "moveTo"](at_,y+gap*i+gap*.2*(speck(k,seed+i)-.5));
    pen.stroke();
  }
}

/** A snake, sitting up in its coil, with its rattle beside it. It is 100 tall, and sits on 0,0. */
export function snake(pen: Pen,color: string,{cross=false,looks=1}: { cross?: boolean; looks?: number }={}) {
  pen.save();
  pen.scale(looks,1);
  const body=(draw: () => void)=>{ for (const [width,shade] of [[17,"#2b2932"],[12,color]] as const) { pen.lineWidth=width; pen.strokeStyle=shade; pen.beginPath(); draw(); pen.stroke(); } };
  body(()=>pen.ellipse(0,-10,42,11,0,0,2*Math.PI));
  body(()=>pen.ellipse(2,-25,30,9,0,0,2*Math.PI));
  body(()=>{ pen.moveTo(-14,-35); pen.bezierCurveTo(-34,-58,14,-54,4,-80); });
  // The bands go over it, as they do.
  pen.strokeStyle="#2b2932"; pen.lineWidth=3;
  for (let i=0;i<7;i++) { const turn=.35+i*.4, x=42*Math.cos(turn), y=-10+11*Math.sin(turn); pen.beginPath(); pen.moveTo(x*.86,y-6); pen.lineTo(x*1.12,y+6); pen.stroke(); }
  // Its rattle is up.
  pen.fillStyle="#e8cf96"; pen.lineWidth=2.4;
  for (let i=0;i<5;i++) { pen.beginPath(); pen.ellipse(-48-1.5*i,-20-8*i,7-.6*i,5,-.2,0,2*Math.PI); pen.fill(); pen.stroke(); }
  pen.fillStyle=color; pen.lineWidth=2.8;
  pen.beginPath(); pen.moveTo(-8,-78); pen.bezierCurveTo(-14,-100,10,-104,28,-92); pen.bezierCurveTo(38,-86,30,-78,18,-78); pen.closePath(); pen.fill(); pen.stroke();
  pen.fillStyle="#fff"; pen.beginPath(); pen.arc(10,-91,5.4,0,2*Math.PI); pen.fill(); pen.stroke();
  pen.fillStyle="#2b2932"; pen.beginPath(); pen.arc(11.5,-91,2.3,0,2*Math.PI); pen.fill();
  if (cross) { pen.beginPath(); pen.moveTo(2,-101); pen.lineTo(17,-97); pen.stroke(); }
  pen.strokeStyle=INK.red; pen.lineWidth=2;
  pen.beginPath(); pen.moveTo(33,-86); pen.lineTo(43,-86); pen.lineTo(47,-90); pen.moveTo(43,-86); pen.lineTo(47,-82); pen.stroke();
  pen.restore();
}

/** A planet, 100 across, with weather. */
export function planet(pen: Pen,color: string,rays=false) {
  pen.strokeStyle="#2b2932"; pen.lineWidth=3; pen.fillStyle=color;
  pen.beginPath(); pen.arc(0,0,50,0,2*Math.PI); pen.fill(); pen.stroke();
  pen.save();
  pen.clip();
  pen.strokeStyle="#fffaf0"; pen.lineWidth=7;
  for (const [y,x] of [[-22,-8],[2,14],[24,-14]] as const) { pen.beginPath(); pen.moveTo(x-30,y); pen.quadraticCurveTo(x,y-10,x+30,y+3); pen.stroke(); }
  pen.restore();
  if (rays) { pen.strokeStyle="#e0a32e"; pen.lineWidth=5; for (let i=0;i<12;i++) { const turn=i*Math.PI/6; pen.beginPath(); pen.moveTo(62*Math.cos(turn),62*Math.sin(turn)); pen.lineTo((i%2 ? 74 : 82)*Math.cos(turn),(i%2 ? 74 : 82)*Math.sin(turn)); pen.stroke(); } }
}

export function heart(pen: Pen,x: number,y: number,size: number) {
  pen.fillStyle=INK.red;
  pen.beginPath(); pen.moveTo(x,y+size*.45); pen.bezierCurveTo(x-size,y-size*.2,x-size*.45,y-size*.75,x,y-size*.25); pen.bezierCurveTo(x+size*.45,y-size*.75,x+size,y-size*.2,x,y+size*.45); pen.fill();
}

/** An arrow, `long` from its tail to its tip, going up. */
export function arrow(pen: Pen,long: number,color: string,width=6) {
  pen.strokeStyle=color; pen.lineWidth=width;
  pen.beginPath(); pen.moveTo(0,0); pen.lineTo(0,-long); pen.moveTo(-long*.2,-long*.74); pen.lineTo(0,-long); pen.lineTo(long*.2,-long*.74); pen.stroke();
}

/** A stamp, with a planet on it, cut round the edge. */
export function stamp(pen: Pen,color: string) {
  pen.fillStyle="#fbf5e4"; pen.fillRect(-34,-42,68,84);
  pen.fillStyle="#2b293244";
  for (let i=0;i<8;i++) for (const x of [-34,34]) { pen.beginPath(); pen.arc(x,-38+11*i,2.6,0,7); pen.fill(); }
  pen.strokeStyle="#2b2932"; pen.lineWidth=2; pen.strokeRect(-26,-34,52,68);
  at(pen,0,-4,.38,0,()=>planet(pen,color));
  // Its mark, across the corner.
  pen.strokeStyle="#3b3a4499"; pen.lineWidth=3;
  for (let i=0;i<3;i++) { pen.beginPath(); pen.moveTo(-50,14+11*i); pen.bezierCurveTo(-20,2+11*i,0,26+11*i,40,12+11*i); pen.stroke(); }
}

/** Paper, a little yellow at the edges, and folded once. */
export function paper(pen: Pen,x: number,y: number,wide: number,high: number,color="#f4ecd6") {
  pen.fillStyle=color; pen.fillRect(x,y,wide,high);
  const edge=pen.createLinearGradient(x,y,x,y+high);
  edge.addColorStop(0,"#fff8"); edge.addColorStop(.49,"#fff0"); edge.addColorStop(.5,"#7a5a2a2a"); edge.addColorStop(.53,"#7a5a2a00"); edge.addColorStop(1,"#7a5a2a22");
  pen.fillStyle=edge; pen.fillRect(x,y,wide,high);
  pen.strokeStyle="#a98f5e55"; pen.lineWidth=2; pen.strokeRect(x+1,y+1,wide-2,high-2);
}
