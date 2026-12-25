// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything in the valley that somebody has knitted.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cord, loft, mirrored } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { speck } from "../painter.ts";
import { matte, put, weld } from "../props.ts";
import { drawOn } from "../../draw-on.ts";

export const RED=0xb0322b, CREAM=0xeadfc6;
/** The yarns she has used, red first. */
export const YARNS=[RED,0x33597f,0x51773f,0xc4912f,0x74497f,0xb9653a,0x3f7f80];

/** Eight stitches each way, and how wide that is in meters. */
const TILE=.075;
let sheet: { map: THREE.Texture; bumpMap: THREE.Texture } | null=null;
/** Rows of small V shapes, which is what stocking stitch is. */
function stitches() {
  if (sheet) return sheet;
  const side=256, step=side/8, paint=(bumps: boolean)=>{
    const canvas=document.createElement("canvas"), ink=drawOn(canvas);
    canvas.width=canvas.height=side;
    ink.fillStyle=bumps ? "#000" : "#6d6d6d";
    ink.fillRect(0,0,side,side);
    ink.lineCap="round";
    for (let i=-1;i<=8;i++) for (let j=-1;j<=8;j++) for (const lean of [-1,1]) {
      const x=(i+.5+lean*.23)*step, y=(j+.5)*step, tone=.86+.14*speck((i+8)%8+9*lean,(j+8)%8);
      // Each half of a V is a strand with light along its middle.
      for (const [wide,gray] of bumps ? [[.42,90],[.3,170],[.14,255]] : [[.44,150],[.34,214],[.12,250]] as const) {
        ink.strokeStyle=`rgb(${gray*tone},${gray*tone},${gray*tone})`;
        ink.lineWidth=wide*step;
        ink.beginPath();
        ink.moveTo(x+lean*step*.17,y-step*.44);
        ink.lineTo(x-lean*step*.1,y+step*.4);
        ink.stroke();
      }
    }
    const map=new THREE.CanvasTexture(canvas);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.repeat.setScalar(1/TILE);
    map.anisotropy=4;
    if (!bumps) map.colorSpace=THREE.SRGBColorSpace;
    return map;
  };
  return sheet={map:paint(false),bumpMap:paint(true)};
}

const wools=new Map<number, THREE.MeshStandardMaterial>();
/** Knitted wool of one color. For shapes whose picture is laid in meters. */
export function wool(color: number): THREE.MeshStandardMaterial {
  let one=wools.get(color);
  if (!one) wools.set(color,one=new THREE.MeshStandardMaterial({color,roughness:1,bumpScale:1.2,envMapIntensity:.35,...stitches()}));
  return one;
}
/** The same, for something with an inside that shows. */
export const cloth=(color: number): THREE.MeshStandardMaterial=>Object.assign(wool(color).clone(),{side:THREE.DoubleSide});
/** Wool whose shape brings its own colors. */
export function patterned(): THREE.MeshStandardMaterial {
  let one=wools.get(-1);
  if (!one) wools.set(-1,one=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,bumpScale:1.2,envMapIntensity:.35,side:THREE.DoubleSide,...stitches()}));
  return one;
}

/** Many small things of wool that never move apart, as one piece. The colors go from the wool into the shapes. */
export function together(many: THREE.Object3D): THREE.Group {
  many.traverse(node=>{
    const mesh=node as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>, {material}=mesh;
    if (!mesh.isMesh || wools.get(material.color.getHex())!==material) return;
    const shape=mesh.geometry.clone(), shades=new Float32Array(3*shape.attributes.position!.count);
    for (let i=0;i<shades.length;i+=3) material.color.toArray(shades,i);
    shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
    mesh.geometry=shape;
    mesh.material=patterned();
  });
  return weld(many);
}

/** The bag of a mitten from the wrist to the tip, `z` away from the wearer. */
const HAND: [z: number, wide: number, high: number][]=[[0,.036,.017],[.025,.044,.021],[.055,.05,.023],[.09,.05,.022],[.12,.045,.02],[.143,.034,.016],[.155,.019,.01],[.159,.004,.003]];
const THUMB: [x: number, z: number, wide: number][]=[[.026,.02,.017],[.048,.036,.0175],[.063,.056,.017],[.07,.073,.013],[.073,.082,.005]];
let shapes: Record<"right" | "left" | "tucked" | "cuff", THREE.BufferGeometry> | null=null;
function mittenShapes() {
  if (shapes) return shapes;
  const bag=(thumb: typeof THUMB)=>mergeGeometries([
    loft(HAND.map(([z,wide,high]): Ring=>({at:[0,.022,z],wide,high,square:1.25}))),
    loft(thumb.map(([x,z,wide]): Ring=>({at:[x,.021,z],wide:wide*.95,high:wide*.95})),{around:12}),
  ]);
  // The cuff has ribs, and rolls out a little at its edge.
  const ribs=48, cuff=loft([[-.062,.041],[-.06,.044],[-.052,.043],[-.03,.0385],[-.006,.0375],[.006,.038]].map(([z,wide]): Ring=>({at:[0,.022,z!],wide:wide!,high:wide!*.53,square:1.2})),{around:ribs,open:true});
  const at=cuff.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const out=1+(i%(ribs+1)%4<2 ? .035 : -.045);
    at.setXY(i,at.getX(i)*out,.022+(at.getY(i)-.022)*out);
  }
  cuff.computeVertexNormals();
  const right=bag(THUMB);
  return shapes={right,left:mirrored(right),cuff,tucked:bag([[.022,.03,.014],[.034,.05,.013],[.03,.068,.012],[.014,.078,.01],[.004,.08,.004]])};
}

/** One mitten, lying on its back with its wrist toward -z. `left` puts the thumb on the other side, and a tucked thumb can catch on nobody. */
export function mitten(color=RED,{left=false,tucked=false}={}): THREE.Group {
  const one=new THREE.Group(), all=mittenShapes();
  put(one,all[tucked ? "tucked" : left ? "left" : "right"],wool(color));
  put(one,all.cuff,wool(CREAM));
  return one;
}

/** Yarn on the ground through these points. */
export function yarn(points: THREE.Vector3[],color=RED,thick=.0075): THREE.Mesh {
  const line=new THREE.Mesh(cord(points,thick,{steps:points.length*6,around:5}),new THREE.MeshStandardMaterial({color,roughness:1,envMapIntensity:.3}));
  line.castShadow=line.receiveShadow=true;
  return line;
}

/** A ball of yarn: thread wound round and round, each time a little to the side. One on a shelf at the back needs less thread. */
export function ball(color: number,radius: number,{far=false}={}): THREE.Mesh {
  const turns=17, steps=turns*22, points: THREE.Vector3[]=[], way=new THREE.Vector3();
  for (let i=0;i<=steps;i++) {
    const t=i/steps*turns*2*Math.PI, lean=Math.floor(i/steps*4)*.9;
    way.set(Math.cos(t),Math.sin(t)*.94,Math.sin(t)*.34).applyAxisAngle(THREE.Object3D.DEFAULT_UP,t/turns*3.1+lean).applyAxisAngle(new THREE.Vector3(0,0,1),lean*1.3);
    points.push(way.clone().normalize().multiplyScalar(radius*(.94+.06*Math.sin(t*3.7))));
  }
  const wound=cord(points,radius*.105,far ? {steps,around:4} : {steps:steps*2,around:5}), core=new THREE.IcosahedronGeometry(radius*.93,3);
  core.setIndex(Array.from({length:core.attributes.position!.count},(_,i)=>i));
  const mesh=new THREE.Mesh(mergeGeometries([wound,core]),matte(color,{roughness:1}));
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}
