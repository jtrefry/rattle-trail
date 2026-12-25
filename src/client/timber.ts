// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mulberry32 } from "./maps.ts";
import { drawOn } from "./draw-on.ts";

// Broad strips of weathered pine. Bend the long grain around the knots
// before cutting a different strip for each timber. UVs stay inside the sheet.
function lumber(end: boolean) {
  const rand=mulberry32(end ? 121 : 415);
  const w=end ? 384 : 2048, h=end ? 384 : 1024;
  const canvas=document.createElement("canvas");
  canvas.width=w;
  canvas.height=h;
  const ctx=drawOn(canvas);
  const image=ctx.createImageData(w,h);
  const knots=Array.from({length:35},()=>({
    x:rand()*w, y:rand()*h, radius:6+rand()*12, lean:rand()*.34-.17,
  }));
  const grain=Float32Array.from({length:4096},()=>rand()-.5);
  const sample=(n: number)=>grain[Math.floor(n+4096)%4096];
  for (let y=0;y<h;y++) {
    const row=end ? [] : knots.filter(k=>Math.abs(k.y-y)<k.radius*4);
    for (let x=0;x<w;x++) {
      let v=y+3.6*Math.sin(.013*x+y*.019)+1.4*Math.sin(.037*x+.041*y);
      let knot=0;
      for (const k of row) {
        const dx=(x-k.x)/k.radius;
        if (Math.abs(dx)>6) continue;
        const dy=(y-k.y)/k.radius+dx*k.lean;
        const d=dx*dx*.52+dy*dy;
        v-=dy*k.radius*1.32/(1+d*.49);
        if (d<1) knot+=33+Math.cos(d*21)*12;
        else if (d<1.23) knot+=52;
      }
      if (end) {
        const r=Math.hypot(x-184,(y-199)*.94);
        v=r+1.4*Math.sin(x*.062+y*.025)+2*Math.sin(y*.089);
        knot+=39*Math.pow(Math.max(0,r/185),6);
      }
      const wave=Math.sin(.52*v+.6*Math.sin(.13*v));
      const latewood=Math.pow((1+wave)*.5,6);
      const streak=sample(v*1.7)*28+sample(v*.29)*14+sample(v*.07)*18;
      const value=132+streak-29*latewood+(rand()-.5)*43-knot;
      const silver=end ? 0 : 10+9*Math.sin(v*.043+x*.009);
      const i=4*(y*w+x);
      image.data[i]=value+6;
      image.data[i+1]=value*.8+silver*.65;
      image.data[i+2]=value*.58+silver;
      image.data[i+3]=255;
    }
  }
  ctx.putImageData(image,0,0);
  // Drying checks open near the cut ends and follow the wood fibers.
  for (let i=0;i<(end ? 9 : 690);i++) {
    const angle=rand()*Math.PI*2, len=end ? 18+rand()*110 : 25+rand()**3*610;
    const x=rand()*w,y=rand()*h;
    ctx.beginPath();
    for (let s=0;s<len;s+=3) {
      const jitter=rand()*.95;
      if (end) ctx.lineTo(192+Math.cos(angle)*(188-s)+jitter,192+Math.sin(angle)*(188-s)+jitter);
      else ctx.lineTo(x+s,y+2.6*Math.sin((x+s)*.013+y*.019)+jitter);
    }
    ctx.strokeStyle="rgba(37,23,14,"+(.2+rand()*.64)+")";
    ctx.lineWidth=end ? 1+rand()*2 : .4+rand()**4*2.6;
    ctx.stroke();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.anisotropy=8;
  map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map,bumpMap:map,bumpScale:end ? .004 : .018,roughness:.94,vertexColors:true,
  });
}

/** The merged boards of one side of a cabin: along the grain, and cut across it. */
interface Boards {
  logs: THREE.BufferGeometry[];
  ends: THREE.BufferGeometry[];
}

export type Side = "west" | "east" | "back" | "front" | "roof" | "deck";

type Vertices = Record<"position" | "uv", THREE.BufferAttribute>;

let surfaces: THREE.MeshStandardMaterial[] | undefined;
export function sawnPine(tint: number) {
  surfaces ||= [lumber(false),lumber(true)];
  const mat=surfaces[0]!.clone();
  mat.vertexColors=false;
  mat.color.setHex(tint);
  return mat;
}
export function logWalls(group: THREE.Object3D,seed: number) {
  surfaces ||= [lumber(false),lumber(true)];
  const rand=mulberry32(seed);
  // Keep the four walls separate so only the wall between the camera
  // and the player disappears. Floors stay visible from every angle.
  const parts={} as Record<Side, Boards>;
  const sections={} as Record<Side, THREE.Group>;
  for (const name of ["west","east","back","front","roof","deck"] as const) {
    parts[name]={logs:[],ends:[]};
    sections[name]=new THREE.Group();
    sections[name].name=name;
    group.add(sections[name]);
  }
  function color(geometry: THREE.BufferGeometry,tint: number,shade: (vertex: number) => number) {
    const position=geometry.attributes.position;
    const colors=new Float32Array(position.count*3);
    const base=new THREE.Color(tint);
    for (let i=0;i<position.count;i++) base.clone().multiplyScalar(shade(i)).toArray(colors,3*i);
    geometry.setAttribute("color",new THREE.BufferAttribute(colors,3));
    return geometry;
  }
  function log(length: number,x: number,y: number,z: number,alongZ=false,lintel=false) {
    const wall=alongZ ? x<0 ? "west" : "east" : z<0 ? "back" : "front";
    const {logs,ends}=parts[lintel ? "roof" : wall];
    const r=.142+rand()*.009;
    const taper=.01*(rand()-.5);
    const phase=rand()*6.28, bend=rand()*.018-.009;
    const u0=.02+rand()*.19, span=length*(.128+rand()*.035), v0=rand()*.69;
    const reverse=rand()<.5;
    const geometry=new THREE.CylinderGeometry(r+taper,r-taper,length,24,24,true);
    const {position,uv}=geometry.attributes as Vertices;
    const brightness=.64+rand()*.43;
    color(geometry,rand()<.35 ? 0xf4e1ca : 0xf2f1f0,(i: number)=>{
      const t=uv.getY(i), angle=uv.getX(i)*2*Math.PI;
      const swell=1+.025*Math.sin(phase+angle*3+t*6)+.011*Math.sin(11*angle+17*t);
      const dx=position.getX(i)*swell + bend*Math.sin(t*Math.PI);
      const dz=position.getZ(i)*swell;
      position.setX(i,dx);
      position.setZ(i,dz);
      uv.setXY(i,u0+span*(reverse ? 1-t : t),v0+.29*uv.getX(i));
      const vertical=(alongZ ? -dz : dx)/r;
      const shade=1-.54*Math.pow(Math.min(1,Math.abs(vertical)),4);
      return brightness*shade*(.95+.09*Math.sin(t*10+phase));
    });
    geometry.computeVertexNormals();
    if (alongZ) geometry.rotateX(Math.PI/2);
    else geometry.rotateZ(Math.PI/2);
    logs.push(geometry.translate(x,y,z));
    for (const side of [-1,1]) {
      const face=new THREE.CircleGeometry(r+(alongZ ? side : -side)*taper,24);
      color(face,0xe3c49f,()=>brightness);
      face.rotateZ(rand()*Math.PI*2);
      face.rotateY(alongZ ? (side<0 ? Math.PI : 0) : side*Math.PI/2);
      const offset=side*length*.5;
      ends.push(face.translate(x+(alongZ ? 0 : offset),y,z+(alongZ ? offset : 0)));
    }
  }
  for (let i=0;i<8;i++) {
    const y=.15+i*.26;
    // Alternating ends project through the opposing wall at the corners.
    const overhang=.19+rand()*.09;
    log(4.2+2*overhang,0,y,-1.7);
    for (const side of [-1,1]) log(1.56+overhang,side*(1.32+overhang/2),y,1.7);
    // The overhead beam lifts with the roof for a clear threshold.
    if (i===7) log(1.08,0,y,1.7,false,true);
  }
  for (let i=0;i<9;i++) {
    for (const side of [-1,1]) log(3.80+rand()*.15,side*2.1,.02+i*.26,0,true);
  }

  // Cut vertical boards to the roof pitch. Recess seams with a dark backing.
  for (const side of [-1,1]) {
    for (let i=-10;i<=10;i++) {
      const x=i*.2, u0=rand()*.73, v0=rand()*.89;
      const plank=new THREE.BoxGeometry(.191,1,.085,2,1,1);
      const {position,uv}=plank.attributes as Vertices;
      const tone=.51+.35*rand();
      color(plank,0xe1ddd5,(k: number)=>{
        const px=position.getX(k);
        const h=position.getY(k)>0 ? 1.27*(1-Math.abs(x+px)/2.1) : 0;
        position.setY(k,h);
        uv.setXY(k,u0+h*.18,v0+px*.22+.025);
        return tone*(h===0 ? .83 : .63);
      });
      plank.computeVertexNormals();
      parts.roof.logs.push(plank.translate(x,2.05,side*(1.71+rand()*.008)));
    }
    for (const edge of [-1,1]) {
      const trim=new THREE.BoxGeometry(2.50,.12,.105);
      const {uv}=trim.attributes as Vertices;
      const v=rand()*.9;
      for(let i=0;i<uv.count;i++) uv.setXY(i,.11+.61*uv.getX(i),v+.045*uv.getY(i));
      color(trim,0xba9b7c,()=>.75);
      trim.rotateZ(-edge*Math.atan2(1.27,2.1)).translate(edge*1.05,2.65,side*1.785);
      parts.roof.logs.push(trim);
    }
  }
  // Work in the board's local frame so the grain runs along each brace.
  function board(w: number,h: number,d: number,x: number,y: number,z: number,angle=0,yaw=0) {
    const piece=new THREE.BoxGeometry(w,h,d);
    const {position,uv}=piece.attributes as Vertices;
    const u=rand()*.28, v=.07+rand()*.84, value=.35+rand()*.23;
    color(piece,0xc3aa95,(i: number)=>{
      uv.setXY(i,u+.14*(position.getX(i)+w*.5),v+.22*(position.getY(i)+position.getZ(i)));
      return value;
    });
    piece.rotateZ(angle).rotateY(yaw).translate(x,y,z);
    parts[y<.25 ? "deck" : y>2 ? "roof" : "front"].logs.push(piece);
  }
  for (let i=0;i<7;i++) board(4.4,.11,.192,0,.17,1.66+i*.2);
  board(4.24,.17,.19,0,2.05,2.68);
  for (const side of [-1,1]) {
    board(1.81,.19,.19,side*1.84,1.11,2.68,Math.PI/2);
    board(.81,.11,.12,side*1.52,1.69,2.68,side*Math.PI/4);
    board(1.78,.115,.32,side*.52,.92,1.7,Math.PI/2);
  }
  // Hinge the door to the right jamb and leave the walkable opening clear.
  const yaw=1.5;
  for (let i=0;i<5;i++) {
    const r=.092+i*.182;
    board(1.58,.18,.064,.485-r*Math.cos(yaw),1.035,1.83+r*Math.sin(yaw),Math.PI/2,yaw);
  }
  for (const y of [.43,1.4]) board(.92,.096,.04,.50,y,2.285,0,yaw);

  for (const name of Object.keys(parts) as Side[]) {
    const {logs,ends}=parts[name];
    for (const [i,batch] of [logs,ends].entries()) {
      if (!batch.length) continue;
      const mesh=new THREE.Mesh(mergeGeometries(batch),surfaces[i]!);
      mesh.name=i ? "end-grain" : "hewn-pine";
      mesh.castShadow=mesh.receiveShadow=true;
      sections[name].add(mesh);
    }
  }
  return sections;
}
