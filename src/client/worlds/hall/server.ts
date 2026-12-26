// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// One server, as wide as every rack here is made for. The robot has a great
// many of them, the trolley has a few, and once in a while a hiker has one.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { picture } from "../ink.ts";
import { speck } from "../painter.ts";
import { matte, put, weld } from "../props.ts";

/** Half its width, half its height, and half its length, in meters. */
export const SIZE={wide:.235,high:.044,long:.27};
const METAL={roughness:.42,metalness:.22};
let front: THREE.MeshStandardMaterial | null=null, top: THREE.MeshStandardMaterial | null=null;

/** Drives, a row of small holes, and a label that somebody wrote by hand. */
export function face(label="no. 680") {
  return picture(1024,192,pen=>{
    const box=(color: string,x: number,y: number,w: number,h: number)=>{ pen.fillStyle=color; pen.fillRect(x,y,w,h); };
    box("#1b2125",0,0,1024,192);
    for (let i=0;i<8;i++) {
      const x=150+88*i;
      box("#0a0d0f",x,20,82,152);
      const bay=pen.createLinearGradient(0,24,0,168);
      bay.addColorStop(0,"#4a545a"); bay.addColorStop(.5,"#343c41"); bay.addColorStop(1,"#272e32");
      pen.fillStyle=bay; pen.fillRect(x+3,24,76,144);
      for (let v=0;v<9;v++) for (let u=0;u<4;u++) box("#0d1113",x+12+15*u,38+10*v,8,5);
      box("#8d989e",x+8,136,54,7); box("#8d989e",x+56,136,7,24);
    }
    box("#d9dfe1",26,30,98,44);
    pen.fillStyle="#22272a"; pen.font="600 26px 'Segoe Print','Comic Sans MS',cursive"; pen.fillText(label,30,62);
    for (let i=0;i<7;i++) box("#0a0d0f",30+13*i,100,7,52);
    // A place where the paint has come off, from hands.
    for (const x of [866,892]) box("#59646a",x,24,14,144);
    box("#0a0d0f",930,56,58,34); box("#0a0d0f",930,104,58,34);
  });
}

function lid() {
  return picture(512,512,pen=>{
    pen.fillStyle="#a9b2b6"; pen.fillRect(0,0,512,512);
    for (let i=0;i<900;i++) { pen.fillStyle=`rgba(${speck(i,1)>.5 ? "255,255,255" : "60,70,76"},${.03+.05*speck(i,2)})`; pen.fillRect(512*speck(i,3),512*speck(i,4),30+90*speck(i,5),1.4); }
    pen.strokeStyle="#6d787e"; pen.lineWidth=3;
    pen.beginPath(); pen.moveTo(0,118); pen.lineTo(512,118); pen.moveTo(0,392); pen.lineTo(512,392); pen.stroke();
    for (let i=0;i<13;i++) for (let k=0;k<4;k++) { pen.fillStyle="#3a4348"; pen.beginPath(); pen.arc(62+32*i,152+18*k,5.4,0,7); pen.fill(); }
    for (const [x,y] of [[24,24],[488,24],[24,488],[488,488],[24,256],[488,256]] as const) { pen.fillStyle="#d5dadc"; pen.beginPath(); pen.arc(x,y,8,0,7); pen.fill(); pen.fillStyle="#6d787e"; pen.fillRect(x-6,y-1.5,12,3); }
    // The arrow is always wrong.
    pen.fillStyle="#e8b13c"; pen.fillRect(300,250,150,96); pen.fillStyle="#26221c"; pen.font="700 23px system-ui,sans-serif";
    for (const [i,line] of ["WARM.","TWO HANDS.","NO SNAKES."].entries()) pen.fillText(line,310,278+27*i);
  });
}

/** Its front looks along -z, so whoever pushes it in sees the lights. It lies with its middle at y = 0. */
export function rackServer() {
  const object=new THREE.Group(), body=new THREE.Group(), {wide,high,long}=SIZE;
  const steel=matte(0x9aa4a9,METAL), dark=matte(0x23292d,METAL);
  put(body,new RoundedBoxGeometry(wide*2-.03,high*2-.006,long*2-.02,2,.006),steel,0,0,.008);
  // The rails it slides on, and two handles.
  for (const s of [-1,1]) {
    put(body,new THREE.BoxGeometry(.012,.022,long*1.7),matte(0xcbd2d5,METAL),s*(wide-.012),0,.03);
    const handle=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0,-.026,0],[0,-.024,-.024],[0,0,-.031],[0,.024,-.024],[0,.026,0]].map(p=>new THREE.Vector3(...p as [number, number, number]))),14,.0052,8);
    put(body,handle,steel,s*(wide-.014),0,-long+.004);
  }
  put(body,new RoundedBoxGeometry(wide*2,high*2,.018,2,.005),dark,0,0,-long+.01);
  object.add(weld(body));
  const plate=put(object,new THREE.PlaneGeometry(wide*2-.05,high*2-.014),front??=new THREE.MeshStandardMaterial({map:face(),roughness:.5}),0,0,-long-.0005);
  plate.rotation.y=Math.PI;
  const cover=put(object,new THREE.PlaneGeometry(wide*2-.05,long*2-.05),top??=new THREE.MeshStandardMaterial({map:lid(),roughness:.45}),0,high-.0022,.01);
  cover.rotation.set(-Math.PI/2,0,Math.PI);
  plate.castShadow=cover.castShadow=false;
  const glow=new THREE.MeshBasicMaterial({color:0x59f08f,toneMapped:false}), warm=new THREE.MeshBasicMaterial({color:0xffb04a,toneMapped:false}), lamp=new THREE.CylinderGeometry(.0052,.0052,.004,10).rotateX(Math.PI/2);
  // Two green ones on its front, and one on its lid, so that whoever has it in their arms can see how it is.
  const green=mergeGeometries([lamp,lamp.clone().translate(0,-.024,0),new THREE.CylinderGeometry(.009,.009,.004,14).translate(.17-wide+.068,high+.001,.131+long)]);
  put(object,green,glow,wide-.068,0,-long-.001).castShadow=false;
  put(object,lamp,warm,wide-.068,.024,-long-.001).castShadow=false;
  return {object,
    /** What its lights say: "on", "off", "busy" for one that blinks, and "bad". */
    say(what: "on" | "off" | "busy" | "bad",time: number) {
      const beat=what==="busy" ? (time*1.7%1<.5 ? 1 : .12) : what==="off" ? .1 : 1;
      glow.color.setHex(what==="bad" ? 0xff4a34 : what==="busy" ? 0xffb04a : 0x59f08f).multiplyScalar(beat);
      warm.color.setHex(0xffb04a).multiplyScalar(what==="off" ? .1 : time*1.7%1<.5 ? 1 : .2);
    }};
}
