// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A few racks have a window, with a small world in it that turns. They are the
// worlds that a player has just walked across, and the ones before those,
// which did not work out.
import * as THREE from "three";
import { picture } from "../ink.ts";
import { speck } from "../painter.ts";
import type { Now } from "../painter.ts";
import { lump, matte, put, weld } from "../props.ts";
import { HIGH, panel, paper } from "./racks.ts";

export interface Shown {
  object: THREE.Object3D;
  /** For each frame while it can be seen. `away` is how far the player is from it, in meters. */
  tick?(now: Now,away: number): void;
}

type Pen=CanvasRenderingContext2D;
const TALL=1.42, ROUND=.235;

/** A picture that goes once round a ball, 512 by 256. */
function skin(ground: string,draw: (pen: Pen)=>void,glow=.28) {
  const map=picture(512,256,pen=>{ pen.fillStyle=ground; pen.fillRect(0,0,512,256); draw(pen); });
  return new THREE.MeshStandardMaterial({map,roughness:.85,emissive:0xffffff,emissiveMap:map,emissiveIntensity:glow});
}
/** Marks of many sizes, all over it, fewer toward the ends, and none cut off at the seam. */
function spots(pen: Pen,seed: number,count: number,colors: string[],size: number,flat=.5) {
  for (let i=0;i<count;i++) {
    const x=512*speck(i,seed), y=22+212*speck(i,seed+1), r=size*(.3+speck(i,seed+2)), turn=Math.PI*speck(i,seed+3)*.3;
    pen.fillStyle=colors[Math.floor(colors.length*speck(i,seed+4))]!;
    for (const over of [-512,0,512]) { pen.beginPath(); pen.ellipse(x+over,y,r,r*flat,turn,0,7); pen.fill(); }
  }
}
const ball=(radius: number,look: THREE.Material)=>{ const one=new THREE.Mesh(new THREE.SphereGeometry(radius,40,28),look); one.castShadow=one.receiveShadow=false; return one; };

/** Each small world, built the first time that somebody comes by. */
const SMALL: Record<string, ()=>THREE.Object3D>={
  // One side is all day, and the other is all night.
  vesper() {
    const one=ball(ROUND,skin("#b8623a",pen=>{
      for (let i=0;i<60;i++) { const y=30+200*speck(i,3); pen.strokeStyle=i%3 ? "#d98a4e55" : "#8d432b66"; pen.lineWidth=2+4*speck(i,4); pen.beginPath(); for (let x=-10;x<=520;x+=26) pen.lineTo(x,y+7*Math.sin(x*Math.PI*2/512*(2+i%4)+i)); pen.stroke(); }
      spots(pen,40,16,["#7a3a28aa","#e3a15baa"],15);
      const night=pen.createLinearGradient(0,0,512,0);
      for (const [at,dark] of [[0,.86],[.2,.1],[.5,0],[.8,.1],[1,.86]] as const) night.addColorStop(at,`rgba(18,10,26,${dark})`);
      pen.fillStyle=night; pen.fillRect(0,0,512,256);
    },.4));
    return one;
  },
  // Islands over a cloud that has no floor.
  plume() {
    const one=new THREE.Group();
    one.add(ball(ROUND*.84,skin("#e9dcd0",pen=>{ spots(pen,60,120,["#ffffff88","#d9c3bd77","#f3e6d588","#c8b7c277"],36,.32); },.5)));
    const green=matte(0x5f9a63), stone=matte(0x9a8a80);
    for (let i=0;i<9;i++) {
      const up=-.7+1.4*speck(i,71), round=2*Math.PI*(i+speck(i,72)*.5)/9, isle=new THREE.Group(), wide=.024+.022*speck(i,73);
      put(isle,new THREE.ConeGeometry(wide,wide*1.6,8).rotateX(Math.PI),stone,0,-wide*.8,0); put(isle,lump(wide,i,.2,2).scale(1,.42,1),green);
      const flat=Math.sqrt(1-up*up); isle.position.set(ROUND*1.03*flat*Math.cos(round),ROUND*1.03*up,ROUND*1.03*flat*Math.sin(round));
      isle.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),isle.position.clone().normalize());
      one.add(isle);
    }
    return one;
  },
  thaw:()=>ball(ROUND,skin("#dfeaf0",pen=>{
    spots(pen,80,70,["#ffffffaa","#b9d3e2aa","#c9dde8aa"],30);
    pen.strokeStyle="#5f9cc0"; pen.lineWidth=2.2;
    for (let i=0;i<22;i++) { let x=512*speck(i,81), y=40+176*speck(i,82); pen.beginPath(); pen.moveTo(x,y); for (let k=0;k<7;k++) pen.lineTo(x+=26*(speck(i,90+k)-.4),y+=26*(speck(i,100+k)-.5)); pen.stroke(); }
  },.42)),
  // Whoever looks for a long time sees one light on it.
  umbra() {
    const one=ball(ROUND,skin("#0b0a12",pen=>{ spots(pen,110,26,["#14121f","#181526"],30); pen.fillStyle="#ffd58a"; pen.beginPath(); pen.arc(300,118,2.4,0,7); pen.fill(); for (let i=0;i<14;i++) { pen.fillStyle=i%2 ? "#5fe0c066" : "#b98cff55"; pen.fillRect(512*speck(i,112),60+130*speck(i,113),1.6,1.6); } },1));
    const rim=ball(ROUND*1.025,new THREE.MeshBasicMaterial({color:0x6f5aa8,side:THREE.BackSide,toneMapped:false}));
    one.add(rim);
    return one;
  },
  // A pair, and each is most of the other one's sky.
  hither() {
    const one=new THREE.Group(), near=ball(ROUND*.62,skin("#6d8f5a",pen=>{ spots(pen,120,50,["#8fae6a99","#4e6d4a99","#c8b67a88"],34); spots(pen,125,10,["#4b86a8cc"],22); })), far=ball(ROUND*.42,skin("#b98a5c",pen=>{ spots(pen,130,46,["#d9ae7a99","#94663f99","#7f9a6a88"],30); }));
    near.position.x=-ROUND*.44; far.position.x=ROUND*.72;
    const line=new THREE.Mesh(new THREE.CylinderGeometry(.0016,.0016,ROUND*1.16,5).rotateZ(Math.PI/2),new THREE.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:.6}));
    line.position.x=ROUND*.14;
    one.add(near,far,line);
    return one;
  },
  // A valley, a river, and a great many pines.
  earth() {
    const one=ball(ROUND,skin("#4d7aa0",pen=>{
      spots(pen,140,16,["#6f8a4c","#7d9355","#a58d5b"],62,.62); spots(pen,144,90,["#40603a88","#8b7b4d77","#5b7b45aa"],12);
      spots(pen,150,12,["#ffffff77"],44,.2); pen.fillStyle="#f4f7f8"; pen.fillRect(0,0,512,16); pen.fillRect(0,240,512,16);
    }));
    return one;
  },
  // The first try. The snakes kept to the middle.
  flat() {
    const one=new THREE.Group(), top=picture(256,256,pen=>{ pen.fillStyle="#7d9355"; pen.fillRect(0,0,256,256); spots(pen,160,40,["#a58d5b88","#4d6b3f88"],26,.8); pen.strokeStyle="#4d86a8"; pen.lineWidth=9; pen.beginPath(); pen.moveTo(120,0); pen.bezierCurveTo(60,80,190,150,140,256); pen.stroke(); });
    const plate=put(one,new THREE.CylinderGeometry(ROUND*1.12,ROUND*1.02,.03,48),matte(0x8a7455)); plate.castShadow=false;
    const land=put(one,new THREE.CircleGeometry(ROUND*1.1,48),new THREE.MeshStandardMaterial({map:top,roughness:.9,emissive:0xffffff,emissiveMap:top,emissiveIntensity:.3}),0,.0155,0);
    land.rotation.x=-Math.PI/2;
    // The river does what a river does at an edge.
    put(one,new THREE.BoxGeometry(.02,.16,.006),matte(0x8fc4dc,{roughness:.3}),.012,-.065,ROUND*1.1).castShadow=false;
    one.rotation.x=.42;
    const holds=new THREE.Group(); holds.add(one);
    return holds;
  },
  cube() {
    const look=skin("#8a6fa0",pen=>{ spots(pen,170,60,["#a78bbd99","#6d5684aa","#d0b4d977"],30,.9); }), one=new THREE.Mesh(new THREE.BoxGeometry(.33,.33,.33),look), holds=new THREE.Group();
    one.castShadow=false; one.rotation.set(.5,0,.35); holds.add(one);
    return holds;
  },
  // With places for mice to look out of. A mouse does.
  cheese() {
    const look=skin("#e9b949",pen=>{ spots(pen,180,34,["#c98f2c","#bd8226"],19,.92); }), one=ball(ROUND,look), mouse=new THREE.Group(), gray=matte(0x8b7d72);
    put(mouse,lump(.026,3,.05,2).scale(1,.92,1.25),gray);
    for (const s of [-1,1]) { put(mouse,new THREE.SphereGeometry(.012,10,8).scale(1,1,.4),matte(0xc9a79a),s*.018,.022,-.004); put(mouse,new THREE.SphereGeometry(.0035,6,5),matte(0x141010,{roughness:.2}),s*.01,.006,.026); }
    mouse.position.set(0,.05,ROUND*.985);
    one.add(mouse);
    return one;
  },
};

const LABEL={size:140,wide:.46,high:.27,color:"#f3efe4"};
/** A rack with one of them behind its glass, and a label that somebody wrote. */
export function smallWorld(which: string,label: string,seed: number): Shown {
  const object=new THREE.Group(), box=new THREE.Group(), steel=matte(0x59636a,{roughness:.45,metalness:.25});
  put(box,new THREE.PlaneGeometry(.8,HIGH),matte(0x20262a),0,HIGH/2,.003);
  put(box,new THREE.PlaneGeometry(.68,.68),matte(which==="umbra" ? 0x050409 : 0x0b1013),0,TALL,.006);
  for (const [x,y,w,h] of [[0,TALL+.355,.74,.03],[0,TALL-.355,.74,.03],[.355,TALL,.03,.74],[-.355,TALL,.03,.74]] as const) put(box,new THREE.BoxGeometry(w,h,.3),steel,x,y,.15);
  for (let i=0;i<6;i++) put(box,new THREE.PlaneGeometry(.6,.05),matte(i%3===1 ? 0x59636a : 0x171c1f),0,.2+.085*i,.006);
  for (let i=0;i<5;i++) put(box,new THREE.PlaneGeometry(.6,.05),matte(i%3===0 ? 0x59636a : 0x171c1f),0,2.02+.1*i,.006);
  for (const one of box.children) one.castShadow=false;
  object.add(weld(box));
  const small=SMALL[which]!();
  small.position.set(0,TALL,.17);
  object.add(small);
  paper(object,label,{...LABEL,y:TALL-.545,lean:.03*(speck(seed,1)-.5)});
  const glass=panel(object,picture(8,8,pen=>{ pen.fillStyle="#ffffff"; pen.fillRect(0,0,8,8); }),.68,.68,0,TALL,.302);
  Object.assign(glass.material,{transparent:true,opacity:.05,depthWrite:false});
  return {object,tick({time}) { small.rotation.y=(which==="vesper" ? 2.2+.25*Math.sin(time*.1) : seed+time*.16); }};
}
