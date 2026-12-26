// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The chopping block on the river bank, and the axe and the knife that stand in
// it. A hiker carries the same two in the hand, so both have their handle along
// y and their edge toward +z.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { standardSurface } from "../../maps.ts";
import type { WorldMaps } from "../../maps.ts";
import { picture } from "../ink.ts";
import { loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { speck } from "../painter.ts";
import { matte, put, weld } from "../props.ts";

const TOP=.6, WIDE=.31;

/** Sawn wood with a ring for each year, and a cut for each time that somebody did not hit what was on it. */
const sawn=()=>picture(512,512,pen=>{
  pen.fillStyle="#c39a66"; pen.fillRect(0,0,512,512);
  for (let year=42;year>0;year--) {
    pen.beginPath();
    for (let i=0;i<=72;i++) {
      const a=i/72*Math.PI*2, r=year*6.2*(1+.045*Math.sin(a*2+year*.1)+.025*Math.cos(a*5+1));
      pen.lineTo(246+Math.cos(a)*r,262+Math.sin(a)*r);
    }
    pen.lineWidth=1.2+1.8*speck(year,3);
    pen.strokeStyle=`rgba(110,68,34,${(.12+.24*speck(year,5)).toFixed(2)})`;
    pen.stroke();
  }
  for (let i=0;i<19;i++) {
    const x=256+(speck(i,1)-.5)*250, y=256+(speck(i,2)-.5)*250, a=.9+speck(i,3)*.7, long=14+26*speck(i,4)**2;
    pen.lineCap="round"; pen.lineWidth=3.4; pen.strokeStyle="#7a512d";
    pen.beginPath(); pen.moveTo(x-long*Math.cos(a),y-long*Math.sin(a)); pen.lineTo(x+long*Math.cos(a),y+long*Math.sin(a)); pen.stroke();
    pen.lineWidth=1.6; pen.strokeStyle="#dcbb88";
    pen.beginPath(); pen.moveTo(x-long*Math.cos(a)+4,y-long*Math.sin(a)-1); pen.lineTo(x+long*Math.cos(a)+4,y+long*Math.sin(a)-1); pen.stroke();
  }
});

/** The block, with chips round it. */
export function choppingBlock(maps: WorldMaps) {
  const object=new THREE.Group(), bark=standardSurface(maps.bark,{bumpScale:.14});
  const body=new THREE.CylinderGeometry(WIDE,WIDE+.07,TOP+.12,36,8,true), spots=body.attributes.position!;
  for (let i=0;i<spots.count;i++) {
    const x=spots.getX(i), y=spots.getY(i), z=spots.getZ(i), a=Math.atan2(z,x), low=THREE.MathUtils.smoothstep(-y,-.02,.36);
    // Ridges go up and down, and it stands on the beginnings of five roots.
    const out=1+.028*Math.sin(a*13+y*3)+.018*Math.sin(a*29+y*7)+low*.3*Math.max(0,Math.cos(a*5+.6))**3;
    spots.setXYZ(i,x*out,y,z*out);
  }
  body.computeVertexNormals();
  put(object,body,bark,0,TOP/2-.06,0);
  const top=new THREE.CircleGeometry(WIDE*1.03,36).rotateX(-Math.PI/2);
  put(object,top,matte(0xffffff,{map:sawn(),roughness:.88}),0,TOP,0);
  const chip=matte(0xd9b27c,{roughness:.8}), chips=Array.from({length:22},(_,i)=>{
    const a=i*2.39996, far=.42+.5*speck(i,1);
    return new THREE.BoxGeometry(.03+.05*speck(i,2),.008,.018+.02*speck(i,3)).rotateX(.5*(speck(i,4)-.5)).rotateY(i*1.7).translate(far*Math.cos(a),.012,far*Math.sin(a));
  });
  put(object,mergeGeometries(chips),chip);
  return weld(object);
}

const steel=()=>new THREE.MeshStandardMaterial({vertexColors:true,metalness:.72,roughness:.36});
/** Dark where it was forged, and bright where it was ground. */
function ground(shape: THREE.BufferGeometry,bright: (y: number,z: number) => number) {
  const spots=shape.attributes.position!, colors: number[]=[], dark=new THREE.Color(0x4d565b), light=new THREE.Color(0xe4e8ea), one=new THREE.Color();
  for (let i=0;i<spots.count;i++) one.lerpColors(dark,light,THREE.MathUtils.clamp(bright(spots.getY(i),spots.getZ(i)),0,1)).toArray(colors,colors.length);
  shape.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  return shape;
}

export function axe(maps: WorldMaps) {
  const object=new THREE.Group(), haft: Ring[]=[], hickory=standardSurface(maps.wood,{bumpScale:.05,color:0xd9a566,roughness:.55});
  // The end is thicker, so that it stays in the hand.
  for (const [y,z,wide,high] of [[-.146,.02,.012,.017],[-.14,.02,.0165,.026],[-.12,.017,.017,.027],[-.09,.009,.0135,.021],[-.02,-.002,.014,.0205],[.12,-.006,.0145,.021],[.3,-.003,.0145,.0215],[.46,.001,.0145,.0225],[.55,.002,.0145,.024],[.612,.002,.0135,.0235]] as const) haft.push({at:[0,y,z],wide,high,square:1.25});
  put(object,loft(haft,{around:16,up:[0,0,1]}),hickory);
  // Whoever chops here put new cord on it.
  const cord=matte(0x5a3524,{roughness:.95});
  for (let i=0;i<9;i++) put(object,new THREE.TorusGeometry(.0185,.0036,6,18).rotateX(Math.PI/2+.12).scale(.86,1,1.18),cord,0,-.055+.0072*i,0);
  put(object,new THREE.BoxGeometry(.004,.006,.036),matte(0xe9cf9d),0,.612,.002);
  const head=loft(([[-.062,.019,.03,0],[-.058,.024,.035,0],[-.02,.026,.037,0],[.02,.026,.037,0],[.055,.0185,.036,-.002],[.095,.0125,.043,-.008],[.135,.0085,.062,-.014],[.17,.0048,.082,-.018],[.2,.0008,.094,-.02]] as const).map(([z,wide,high,y]): Ring=>({at:[0,.565+y,z],wide,high,square:3.2})),{around:32});
  const spots=head.attributes.position!;
  // The edge is a part of a circle.
  for (let i=0;i<spots.count;i++) { const z=spots.getZ(i), y=spots.getY(i)-.547; if (z>.1) spots.setZ(i,z-(z-.1)*28*y*y); }
  head.computeVertexNormals();
  put(object,ground(head,(y,z)=>(z+2.8*(y-.547)**2-.158)/.02),steel());
  return weld(object);
}

export function knife(maps: WorldMaps) {
  const object=new THREE.Group(), grip: Ring[]=[], antler=standardSurface(maps.wood,{bumpScale:.06,color:0x9a6a3e,roughness:.6}), brass=matte(0xc79a4b,{metalness:.7,roughness:.35});
  for (const [y,wide,high] of [[-.132,.009,.013],[-.126,.0135,.019],[-.09,.0135,.0195],[-.04,.0125,.0165],[.02,.014,.019],[.09,.0135,.018],[.118,.012,.0165]] as const) grip.push({at:[0,y,.002*Math.sin(y*22)],wide,high,square:1.5});
  put(object,loft(grip,{around:14,up:[0,0,1]}),antler);
  put(object,loft([[.114,.0145,.022],[.118,.0155,.024],[.13,.0155,.024],[.134,.0145,.022]].map(([y,wide,high]): Ring=>({at:[0,y!,0],wide:wide!,high:high!,square:1.6})),{around:16,up:[0,0,1]}),brass);
  for (const y of [-.07,.05]) put(object,new THREE.CylinderGeometry(.0036,.0036,.0295,10).rotateZ(Math.PI/2),brass,0,y,0);
  const blade=loft(([[.13,.0032,.0185,0],[.27,.003,.0185,0],[.33,.0027,.0165,-.002],[.375,.0021,.0115,-.007],[.405,.0013,.006,-.0125],[.418,.0004,.001,-.017]] as const).map(([y,wide,high,z]): Ring=>({at:[0,y,z],wide,high,square:1.15})),{around:16,up:[0,0,1]});
  put(object,ground(blade,(_,z)=>.45+(z-.002)/.012),steel());
  return weld(object);
}
