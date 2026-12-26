// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the family on Hither has left lying about: a curtain, so that the day
// shift can sleep, and a stone that everybody has been measured against.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { noise, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { leaves } from "../cover.ts";
import { overland, parade, stranger } from "../parade.ts";
import { layered, limb, matte, painted, put } from "../props.ts";
import { rework } from "../../rework.ts";
import { WIND } from "../wind.ts";
import { arrow, at, INK, picture, planet, scrawl, snake } from "./paper.ts";
import type { Pen } from "./paper.ts";
import { turnOf } from "./sky.ts";

/** The dark side of the curtain, where the beds are: this far across, and this far behind it. */
const BEDS=Array.from({length:8},(_,i)=>({x:-2.4+1.6*(i%4)+.18*Math.sin(i*5),z:1.15+1.1*Math.floor(i/4)}));
/** Whoever is late every morning. */
const LATE=1;
/** How far the hay in a bed is above the ground. */
const BED=.09;
/** How high the curtain hangs, how wide it is, and how far it is drawn aside in the middle. */
const POLE=2.55, WIDE=3.25, OPEN=.95;

/** A shed skin, with its scales, and the two clear caps that were over the eyes. The head hangs at the top. */
function shed(pen: Pen) {
  const wide=128, high=1024;
  /** Half its width, this far down. */
  const half=(y: number)=>y<70 ? 20+22*Math.sin(Math.PI*Math.min(1,y/64)) : y<110 ? 26+(y-70)*.18 : (34+22*Math.sin(Math.PI*Math.min(1,(y-110)/760)))*(1-rise(760,1010,y)*.88);
  pen.beginPath();
  for (let y=0;y<=high-10;y+=6) pen.lineTo(wide/2-half(y),y);
  for (let y=high-10;y>=0;y-=6) pen.lineTo(wide/2+half(y),y);
  pen.closePath(); pen.clip();
  pen.fillStyle="#d3d2bd"; pen.fillRect(0,0,wide,high);
  // The pattern is still in it, very faint, as it is in life.
  pen.fillStyle="#8d8e7a88";
  for (let y=150;y<940;y+=58) { pen.beginPath(); pen.moveTo(wide/2,y-24); pen.lineTo(wide/2+30,y); pen.lineTo(wide/2,y+24); pen.lineTo(wide/2-30,y); pen.fill(); }
  pen.strokeStyle="#6f705e"; pen.lineWidth=1.6;
  for (let y=0,k=0;y<high;y+=9,k++) for (let x=(k%2)*6;x<wide;x+=12) { pen.beginPath(); pen.moveTo(x-6,y); pen.quadraticCurveTo(x,y+11,x+6,y); pen.stroke(); }
  pen.fillStyle="#f6f4e6"; pen.strokeStyle="#4c4d40"; pen.lineWidth=3;
  for (const x of [-17,17]) { pen.beginPath(); pen.arc(wide/2+x,40,8,0,7); pen.fill(); pen.stroke(); }
  const edge=pen.createLinearGradient(0,0,wide,0);
  edge.addColorStop(.1,"#fff0"); edge.addColorStop(.42,"#ffffff66"); edge.addColorStop(.9,"#fff0");
  pen.fillStyle=edge; pen.fillRect(0,0,wide,high);
}

/** Bed time, also for whoever cannot read: somebody asleep in a mask, and the other world, which is on. */
function bedtime(pen: Pen) {
  pen.fillStyle="#3b2f27"; pen.fillRect(0,0,512,380);
  pen.fillStyle="#efe3c4"; pen.fillRect(12,12,488,356);
  at(pen,388,104,.92,0,()=>planet(pen,INK.yon,true));
  pen.strokeStyle=INK.red; pen.lineWidth=11; pen.beginPath(); pen.moveTo(316,176); pen.lineTo(462,34); pen.stroke();
  at(pen,140,226,1.75,0,()=>{
    snake(pen,INK.hither);
    // Its mask is over the eye it has on this side.
    pen.fillStyle="#4b3a78"; pen.strokeStyle="#2b2932"; pen.lineWidth=2.4;
    pen.beginPath(); pen.ellipse(9,-91,13,8,.1,0,7); pen.fill(); pen.stroke();
    pen.beginPath(); pen.moveTo(-3,-92); pen.lineTo(-12,-94); pen.stroke();
    pen.strokeStyle="#fff"; pen.beginPath(); pen.arc(10,-94,6,.5,2.6); pen.stroke();
  });
  for (const [x,y,tall] of [[236,96,30],[262,66,40],[292,30,52]] as const) scrawl(pen,"z",x,y,tall,INK.plain,1e4,tall);
  scrawl(pen,"DAY SHIFT ASLEEP.",36,276,42,INK.plain);
  scrawl(pen,"THE NEIGHBORS LEAVE THEIR WORLD ON ALL NIGHT.",36,316,27,INK.red,470);
}

/** Two hundred shed skins, to keep the neighbors' light out. Somebody has drawn them aside in the middle, to look in. */
export function curtain() {
  const one=new THREE.Group(), pole=matte(0x55483a), string=matte(0x8a6a42), hay=painted({side:THREE.DoubleSide});
  for (const x of [-WIDE,WIDE]) put(one,limb([[x,-.2,0],[x+.04,1.3,.03],[x,POLE+.18,0]],.075,.055,7),pole);
  put(one,limb([[-WIDE-.25,POLE,0],[0,POLE-.07,.02],[WIDE+.25,POLE+.02,0]],.035,.035,6,12),pole);
  const skins: THREE.BufferGeometry[]=[], count=44;
  for (let i=0;i<count;i++) {
    const side=i<count/2 ? -1 : 1, k=i%(count/2), from=side*(.12+(WIDE-.3)*k/(count/2-1)), long=2.18+.22*speck(i,2), row=i%3;
    const sheet=new THREE.PlaneGeometry(.21,long,2,14), spot=sheet.attributes.position!;
    for (let j=0;j<spot.count;j++) {
      const x=spot.getX(j), down=.5-spot.getY(j)/long, tie=Math.sin(Math.PI*Math.min(1,down/.62)/2)**2;
      // They hang from the pole, and a cord holds the middle ones back on each side.
      const held=side*Math.max(Math.abs(from),OPEN+.42*(Math.abs(from)/WIDE)*1.2), out=from+(held-from)*(down<.62 ? tie : 1-.12*rise(.62,1,down));
      spot.setXYZ(j,out+x*(1-.3*tie*(Math.abs(from)<OPEN ? 1 : 0)),POLE-.02-down*long,.035*(row-1)+.05*Math.sin(from*9)*(.4+down)+.55*x*Math.sin(i*2.1)+.02*noise(down*7,i));
    }
    sheet.computeVertexNormals();
    // Each is a little yellower or grayer than the next one.
    const tint=new THREE.Color([0xffffff,0xe6eee9,0xfff3d8,0xd5dfe0][i%4]!);
    sheet.setAttribute("color",new THREE.Float32BufferAttribute(Array.from({length:spot.count},()=>[tint.r,tint.g,tint.b]).flat(),3));
    skins.push(sheet);
  }
  const skin=new THREE.MeshStandardMaterial({map:picture(128,1024,shed),vertexColors:true,alphaTest:.5,side:THREE.DoubleSide,roughness:.45,emissive:0x6f6a50,emissiveIntensity:.22});
  rework(skin,"hung",shader=>{
    shader.uniforms.breeze=WIND.breeze;
    shader.vertexShader="uniform float breeze;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      float low=${POLE.toFixed(2)}-position.y;
      transformed.z+=.022*low*low*(sin(breeze*1.1+position.x*1.7)+.4*sin(breeze*2.7+position.x*6.));`);
  });
  put(one,mergeGeometries(skins),skin);
  for (const x of [-1,1]) { const cord=put(one,new THREE.TorusGeometry(.17,.02,6,16),string,x*(OPEN+.16),1.03,0); cord.rotation.x=Math.PI/2-.12; cord.scale.set(1.5,.75,1); }
  // The sign hangs where somebody would come in.
  const board=put(one,new THREE.BoxGeometry(1.22,.92,.04),pole,-2.05,1.56,-.2);
  board.rotation.z=.05;
  const face=put(one,new THREE.PlaneGeometry(1.18,.876),new THREE.MeshStandardMaterial({map:picture(512,380,bedtime),roughness:.9}),-2.05,1.56,-.225);
  face.rotation.set(0,Math.PI,-.05);
  face.castShadow=false;
  for (const x of [-.4,.4]) put(one,limb([[-2.05+x,2.01+.05*x,-.2],[-2.05+x*.9,POLE,-.02]],.008,.008,4),string);
  // A bed is grass, wound round and round, and worn hollow.
  BEDS.forEach(({x,z},i)=>{
    for (let k=0;k<2;k++) { const ring=put(one,new THREE.TorusGeometry(.43-.03*k,.05,6,26),matte([0x8d7a4e,0x6f6440,0xa28c58][(i+k)%3]!),x,.04+.05*k,z); ring.rotation.set(Math.PI/2+.04*Math.sin(i+k),0,i+k); }
    put(one,leaves({count:46,long:.4,wide:.05,rise:.02,root:0xd8c98e,tip:0xb9a766,seed:i}),hay,x,BED,z).castShadow=false;
    put(one,new THREE.CylinderGeometry(.4,.42,BED,20),matte(0xc4b47a),x,BED/2,z);
  });
  return one;
}

/** The day shift comes home at dusk, one after another, and goes out to work at dawn. One of them has slept in. */
export function lateShift(stage: Stage,middle: { x: number; z: number }) {
  const {group,height,sound}=stage, SIZE=2.5, beds=BEDS.map(({x,z})=>({x:middle.x+x,z:middle.z+z}));
  const looks=beds.map((_,i)=>stranger(i+410,"hither")), sleepers=parade(stage,looks,{middle,size:SIZE,near:8});
  const ways=beds.map(({x,z},i)=>overland((a,b)=>height(a,b)+BED*(1-rise(.3,.6,Math.hypot(a-x,b-z))),[[x+(i%4-1.5)*2.2,z+8+i%3],[x+(i%4-1.5)*.8,z+3.4],[x,z,"coil"],[x+(i%4-1.5)*1.6,z+7]],SIZE));
  // Cloth over both eyes, with a closed eye sewn on each side of it, so that nobody knocks.
  const cloth=matte(0x4b3a78,{roughness:.8}), thread=matte(0xf4eefc,{emissive:0xf4eefc,emissiveIntensity:.25});
  const masks=beds.map(()=>{
    const mask=new THREE.Group();
    const band=put(mask,new THREE.CylinderGeometry(.05,.054,.05,20,1,true,-Math.PI*.6,Math.PI*1.2),cloth.clone(),0,.03,.102);
    // Over the top of the head, and down each side of it.
    band.rotation.x=-Math.PI/2;
    band.scale.set(1.08,1,.82);
    (band.material as THREE.MeshStandardMaterial).side=THREE.DoubleSide;
    for (const side of [-1,1]) {
      const lid=put(mask,new THREE.TorusGeometry(.014,.0032,5,12,Math.PI),thread,side*.0565,.036,.102);
      lid.rotation.set(0,side*Math.PI/2,Math.PI);
    }
    mask.visible=false;
    group.add(mask);
    return mask;
  });
  const nose=new THREE.Vector3(), looksAt=new THREE.Vector3();
  let snored=0;
  return (now: Now)=>{
    if (Math.hypot(now.you.x-middle.x,now.you.z-middle.z)>70) { masks.forEach(mask=>{ mask.visible=false; }); sleepers.draw(now); return; }
    const hour=turnOf(now);
    beds.forEach(({x,z},i)=>{
      const way=ways[i]!, rest=way.rests[0]!, long=sleepers.long(i), late=i===LATE, turn=2.4+i*1.9;
      // Home from sunset on, and out from sunrise on, each when it is ready.
      const home=rise(.5+.006*i,.52+.006*i,hour), out=late ? 0 : hour<.5 ? rise(.004*i,.02+.004*i,hour) : 0;
      const at=late || hour<.5 ? rest+(way.long+long-rest)*out : -.2+(rest+.2)*home;
      const asleep=late ? 1 : hour<.5 ? 1-rise(0,.08,out) : rise(.97,1,home);
      if (out>=1 || (!late && hour>=.5 && home<=0)) { masks[i]!.visible=false; return; }
      const breath=Math.max(0,Math.sin(now.time*.8+i*1.7))**6;
      looksAt.set(x+4*Math.cos(turn),height(x,z)+.1,z+4*Math.sin(turn));
      sleepers.put(i,{way,at,neck:.02+.1*(1-asleep),tail:.1+.03*breath,looks:asleep>.5 ? looksAt : null,rattles:.35*breath*asleep});
      sleepers.head(i,nose);
      const mask=masks[i]!;
      mask.visible=asleep>.5;
      mask.position.copy(nose);
      mask.lookAt(looksAt);
      // They snore, and there is only one thing to do it with.
      if (late && breath>.6 && now.time-snored>4) { snored=now.time; const away=Math.hypot(now.you.x-x,now.you.z-z); if (away<9) sound.shake(.12*(1-away/9),0,.5); }
    });
    sleepers.draw(now);
  };
}

/** Everybody's length, every year. Half of the family stops at one line. */
function measures(pen: Pen) {
  const LEFT=72, STEP=94, FLOOR=930, EVENING=520, chalk="#e9eef0";
  /** Somebody stretched out against the stone, from the rattle at the bottom to the nose. */
  const stretched=(x: number,top: number,color: string,faint: boolean)=>{
    pen.globalAlpha=faint ? .5 : 1;
    pen.strokeStyle=color; pen.lineWidth=17;
    if (faint) pen.setLineDash([22,26]);
    pen.beginPath();
    for (let y=FLOOR-46;y>=top+20;y-=8) pen.lineTo(x+7*Math.sin(y/27),y);
    pen.stroke(); pen.setLineDash([]);
    pen.fillStyle=color;
    pen.beginPath(); pen.ellipse(x,top+16,14,22,0,0,7); pen.fill();
    pen.fillStyle="#10202c"; for (const e of [-6,6]) { pen.beginPath(); pen.arc(x+e,top+12,3,0,7); pen.fill(); }
    pen.fillStyle="#e8cf96"; for (let i=0;i<5;i++) { pen.beginPath(); pen.ellipse(x+7*Math.sin((FLOOR-46)/27),FLOOR-38+9*i,10-1.1*i,5,0,0,7); pen.fill(); }
    pen.globalAlpha=1;
  };
  for (let i=0;i<8;i++) {
    const gone=i%2===1, x=LEFT+STEP*i, color=gone ? "#eab045" : "#63b5ec", top=gone ? EVENING : 178+60*speck(i,4);
    stretched(x,top,color,gone);
    pen.strokeStyle=chalk; pen.lineCap="round";
    // One mark for each year, beside each of them.
    for (let y=FLOOR-70-20*speck(i,2),k=0;y>top;y-=34+14*speck(i,k+9),k++) { pen.lineWidth=5; pen.beginPath(); pen.moveTo(x+24,y); pen.lineTo(x+(k%5===4 ? 58 : 46),y-2); pen.stroke(); }
    pen.lineWidth=7; pen.beginPath(); pen.moveTo(x-22,top-6); pen.lineTo(x+56,top-9); pen.stroke();
  }
  pen.strokeStyle=chalk; pen.lineWidth=6; pen.beginPath(); pen.moveTo(24,FLOOR+6); pen.lineTo(1000,FLOOR); pen.stroke();
  // The evening they went, and where to.
  pen.strokeStyle="#f0b64a"; pen.lineWidth=7; pen.setLineDash([4,20]); pen.beginPath(); pen.moveTo(24,EVENING-12); pen.lineTo(985,EVENING-20); pen.stroke(); pen.setLineDash([]);
  at(pen,888,EVENING-52,1,0,()=>arrow(pen,150,"#f0b64a",17));
  at(pen,888,206,1.7,0,()=>planet(pen,"#d39a35"));
  for (const [x,y,turn] of [[-54,-118,-.45],[14,-112,.12],[74,-76,.75]] as const) at(pen,888+x*.92,206+y*.92,.5,turn,()=>snake(pen,"#eab045"));
  scrawl(pen,"MOVED",806,EVENING+44,50,"#f0b64a");
}

export function familyStone() {
  const one=new THREE.Group(), slab=new THREE.BoxGeometry(2.7,2.95,.5,14,14,3), spots=slab.attributes.position!;
  for (let i=0;i<spots.count;i++) {
    const x=spots.getX(i), y=spots.getY(i), front=spots.getZ(i)>.2, edge=Math.max(Math.abs(x)/1.35,Math.abs(y)/1.47), rough=edge>.9 ? .1 : front ? .006 : .06;
    spots.setXYZ(i,x*(1-.045*Math.max(0,y))+rough*noise(3*y,x+4),y+rough*noise(3*x+2,y)+(y>1.4 ? .12*Math.sin(x*1.7+.4) : 0),spots.getZ(i)+rough*noise(3*x+8,3*y));
  }
  slab.computeVertexNormals();
  put(one,layered(slab,[0x3d4c58,0x475763,0x354350],.42,6),painted(),0,1.38,0);
  const face=put(one,new THREE.PlaneGeometry(2.42,2.6),new THREE.MeshStandardMaterial({map:picture(1024,1024,measures),transparent:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}),0,1.42,.268);
  face.castShadow=false;
  // Rubbed smooth at the bottom, by everybody who has stood here being told to keep still.
  put(one,new THREE.BoxGeometry(2.9,.16,.75,6,1,2),matte(0x5c6b74),0,.03,.2);
  return one;
}
