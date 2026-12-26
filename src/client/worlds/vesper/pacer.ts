// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A Pacer, the walking tent of Vesper. Its skin hangs over three long bones,
// as canvas does over masts, and comes down on both sides in a hem that keeps
// the wind out. So whoever walks beneath it is indoors. Its neck is as long as
// its legs, because the bells grow on the ground and it does not kneel. What it
// has eaten goes on shining in its belly.
//
// All of it but the legs is one skin over a few bones: tail, body, neck, head.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rework } from "../../rework.ts";
import { makeLegs } from "../legs.ts";
import type { LegLook } from "../legs.ts";
import { noise, phone, rise, speck, underfoot } from "../painter.ts";
import type { Creature, Now } from "../painter.ts";
import { limb, matte } from "../props.ts";
import { clad, surface } from "../surfaces.ts";
import { starlit } from "../thin.ts";
import { makeTread } from "../tread.ts";
import type { Along, Gait, Walk } from "../tread.ts";
import { WIND, WINDY } from "../wind.ts";
import { awed, toSun } from "./awe.ts";
import { BITES, CHEWS, eats, walkBy } from "./meals.ts";
import type { Eater, Meal } from "./meals.ts";

/** Three feet are always on the ground, and the other three go ahead of them. */
const PACES: Gait={stride:2,stands:.62,lift:.42,feet:Array.from({length:6},(_,i)=>[i%2 ? 1.85 : -1.85,-1.9+1.9*Math.floor(i/2),(i+Math.floor(i/2))%2/2] as const),print:{wide:.36,toes:3}};
const LEGS: LegLook={hips:PACES.feet.map(([x,z])=>[.68*x,4.35,z]),thigh:2.2,shin:2.05,thick:[.52,.27,.29,.255,.17],foot:.34,skin:0xb27e78,band:0x5a3540,sole:0x4a323a};

// ---- Its shape ----

/** Where the three masts are, from the back to the front, and how high their tips are. */
const MASTS=[-1.95,0,1.95] as const, TIPS=[6.35,6.85,6.6] as const;
/** The height of the hem, where the roof ends, and how far the roof hangs through between two masts. */
const EAVE=4.42, SAG=5.72;
/** Where the body ends and the neck begins, how long the neck is, and how long the head. */
const FRONT=2.95, BACK=-2.95, NECK=3.25, HEAD=1.12, HIGH=4.72;

const PLUM=new THREE.Color(0x4b2734), ROSE=new THREE.Color(0xa87068), DUSK=new THREE.Color(0x7a4a50), CREAM=new THREE.Color(0xd9ab92), WINE=new THREE.Color(0x8c2f2c), HORN=new THREE.Color(0xd8c4ae), INK=new THREE.Color(0x120c10), STRAW=new THREE.Color(0xc07a44), SPARK=new THREE.Color(0xfff4e6);

/** How each point of the skin is: how loose it hangs, how much light comes through, which stripe it is in, and how much the bells in the belly light it up. */
interface Skin { loose?: number; thin?: number; stripe?: number; lit?: number; /** How smooth it is, and 1 for what has no hide on it. */ rough?: number; bare?: number }

/** Points on a grid, and all that the skin needs to know about each. */
function cloth(across: number,along: number,point: (i: number,j: number) => { at: readonly [number, number, number]; uv: readonly [number, number]; color: THREE.Color; skin?: Skin },bones: (z: number) => Joint,shut=false) {
  const count=(across+1)*(along+1), spots=new Float32Array(3*count), uvs=new Float32Array(2*count), shades=new Float32Array(3*count), lay=new Float32Array(4*count), make=new Float32Array(2*count), index=new Uint16Array(4*count), share=new Float32Array(4*count), faces: number[]=[];
  for (let j=0;j<=along;j++) for (let i=0;i<=across;i++) {
    const n=j*(across+1)+i, {at,uv,color,skin={}}=point(i,j), [a,b,much]=bones(at[2]);
    spots.set(at,3*n); uvs.set(uv,2*n); shades.set([color.r,color.g,color.b],3*n);
    lay.set([skin.loose ?? 0,skin.thin ?? 0,skin.stripe ?? 0,skin.lit ?? 0],4*n);
    make.set([skin.rough ?? .82,skin.bare ?? 0],2*n);
    index.set([a,b],4*n); share.set([1-much,much],4*n);
    if (i<across && j<along) { const up=n+across+1; faces.push(n,up,n+1, n+1,up,up+1); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.BufferAttribute(uvs,2));
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.setAttribute("lay",new THREE.BufferAttribute(lay,4));
  shape.setAttribute("make",new THREE.BufferAttribute(make,2));
  shape.setAttribute("skinIndex",new THREE.BufferAttribute(index,4));
  shape.setAttribute("skinWeight",new THREE.BufferAttribute(share,4));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  // The first and the last point of a ring are one, and light must not see where it was closed.
  if (shut) {
    const ways=shape.attributes.normal!;
    for (let j=0;j<=along;j++) {
      const a=j*(across+1), b=a+across, x=ways.getX(a)+ways.getX(b), y=ways.getY(a)+ways.getY(b), z=ways.getZ(a)+ways.getZ(b), long=Math.hypot(x,y,z) || 1;
      for (const n of [a,b]) ways.setXYZ(n,x/long,y/long,z/long);
    }
  }
  return shape;
}
/** Two bones, and how much of the second. */
type Joint=readonly [first: number, second: number, much: number];

/** Any small shape, as a part of the skin that hangs on one bone. */
function piece(shape: THREE.BufferGeometry,bone: number,color: THREE.Color | null,skin: Skin | ((x: number,y: number,z: number) => Skin)={}) {
  const part=new THREE.BufferGeometry(), at=shape.attributes.position!, count=at.count, own=shape.attributes.color, uv=shape.attributes.uv;
  const uvs=new Float32Array(2*count), shades=new Float32Array(3*count), lay=new Float32Array(4*count), make=new Float32Array(2*count), index=new Uint16Array(4*count), share=new Float32Array(4*count);
  for (let i=0;i<count;i++) {
    const one=typeof skin==="function" ? skin(at.getX(i),at.getY(i),at.getZ(i)) : skin;
    if (uv) uvs.set([uv.getX(i),uv.getY(i)],2*i);
    shades.set(color ? [color.r,color.g,color.b] : [own!.getX(i),own!.getY(i),own!.getZ(i)],3*i);
    lay.set([one.loose ?? 0,one.thin ?? 0,one.stripe ?? 0,one.lit ?? 0],4*i);
    make.set([one.rough ?? .8,one.bare ?? 1],2*i);
    index[4*i]=bone; share[4*i]=1;
  }
  part.setAttribute("position",at.clone());
  part.setAttribute("uv",new THREE.BufferAttribute(uvs,2));
  part.setAttribute("color",new THREE.BufferAttribute(shades,3));
  part.setAttribute("lay",new THREE.BufferAttribute(lay,4));
  part.setAttribute("make",new THREE.BufferAttribute(make,2));
  part.setAttribute("skinIndex",new THREE.BufferAttribute(index,4));
  part.setAttribute("skinWeight",new THREE.BufferAttribute(share,4));
  part.setIndex(shape.index ? shape.index.clone() : Array.from({length:count},(_,i)=>i));
  part.setAttribute("normal",shape.attributes.normal!.clone());
  return part;
}

/** How high the roof is over a place along the back: up to each mast in a curve, as cloth goes, and through between them. */
function roof(z: number) {
  let high=SAG-.55*rise(1.9,3.1,Math.abs(z));
  MASTS.forEach((mast,i)=>{ high=Math.max(high,SAG+(TIPS[i]!-SAG)*Math.max(0,1-Math.abs(z-mast)/1.02)**1.9-.55*rise(1.9,3.1,Math.abs(z))*rise(.2,1,Math.abs(z-mast))); });
  return high;
}
/** Half as wide as the hem is there. */
const hem=(z: number)=>2.02*Math.max(0,1-Math.abs(z/3.42)**3.4)**.5;
/** Which stripe a point is in. They run down from the tip of each mast, wider and wider. `down` is 0 at the ridge and 1 at the hem. */
function stripes(z: number,down: number) {
  const off=Math.min(...MASTS.map(mast=>Math.abs(z-mast)));
  return 6*Math.PI*Math.min(1,off/(.05+.93*down));
}

/** The bones, by number. The neck has as many as it needs to look like it has none. */
const BODY=0, TAIL=1, TAILS=3, THROAT=TAIL+TAILS, RINGS=phone ? 7 : 12, SKULL=THROAT+RINGS, JAW=SKULL+1, LIDS=SKULL+2, EARS=SKULL+3, ALL=SKULL+5;
const NECK_FROM=3.25, SKULL_AT=NECK_FROM+NECK;
/** Which bones a point hangs on, by how far ahead it is while the neck lies straight. */
function joints(z: number): Joint {
  if (z<BACK-.1) {
    const at=THREE.MathUtils.clamp((BACK-.1-z)/.62,0,TAILS-1e-3), n=Math.floor(at);
    return n ? [TAIL+n-1,TAIL+n,at-n] : [BODY,TAIL,at];
  }
  if (z<=NECK_FROM-.35) return [BODY,BODY,0];
  if (z<NECK_FROM) return [BODY,THROAT,(z-NECK_FROM+.35)/.35];
  if (z>=SKULL_AT) return [SKULL,SKULL,0];
  const at=(z-NECK_FROM)/NECK*RINGS, n=Math.min(RINGS-1,Math.floor(at));
  return [THROAT+n,n+1<RINGS ? THROAT+n+1 : SKULL,at-n];
}

/** One ring of the skin round the bones: `t` is 0 on the back, 1 below, and the side is left or right. How wide, how high above and below its middle, and how much of it is a tent. */
interface Ring { z: number; wide: number; top: number; low: number; tent: number }
function rings(): Ring[] {
  const all: Ring[]=[], many=phone ? 3 : 5;
  // The tail comes out from under the roof, and ends in a tuft.
  for (const [z,wide,high] of [[-5.05,.03,4.0],[-4.9,.06,4.04],[-4.5,.09,4.2],[-4,.15,4.38],[-3.6,.24,4.5],[-3.3,.42,4.56]] as const) all.push({z,wide,top:high+wide*1.1,low:high-wide*1.1,tent:0});
  const body: number[]=[BACK,-2.7,-2.35];
  for (let m=0;m<3;m++) for (let i=-many;i<=many;i++) { const z=MASTS[m]!+.975*Math.sign(i)*(Math.abs(i)/many)**1.35; if (z>body.at(-1)!+.02) body.push(z); }
  if (body.at(-1)!<FRONT-.02) body.push(FRONT);
  for (const z of body) all.push({z,wide:Math.max(.62,hem(z)),top:roof(z),low:3.62+.9*Math.abs(z/3.2)**3,tent:1-.55*rise(2.3,2.95,Math.abs(z))});
  const neck=phone ? 10 : 24;
  for (let i=0;i<=neck;i++) {
    const s=i/neck, wide=.235+.36*(1-rise(-.45,.62,s))+.04*rise(.85,1,s);
    // The loose skin of the throat hangs a little.
    all.push({z:NECK_FROM+(NECK-.02)*s,wide,top:HIGH+1.12*wide,low:HIGH-(1.12+.4*Math.sin(Math.PI*s))*wide,tent:0});
  }
  // The head: a broad skull, a long soft nose, and a mouth that has never been in a hurry.
  for (const [s,wide,up,down] of [[.03,.27,.29,.3],[.12,.31,.35,.34],[.24,.325,.36,.33],[.36,.295,.32,.27],[.5,.235,.25,.2],[.64,.205,.2,.16],[.78,.225,.195,.15],[.9,.235,.18,.14],[.98,.2,.13,.12],[1.03,.12,.07,.07],[1.045,.02,.01,.02]] as const) all.push({z:SKULL_AT+HEAD*s,wide,top:HIGH+up,low:HIGH-down,tent:0});
  return all;
}

/** The whole skin, from the tail to the nose. */
function skin() {
  const all=rings(), around=phone ? 20 : 36, shade=new THREE.Color();
  // The hide goes round it a few times. So that it is nowhere stretched, it goes along it faster where the creature is thin.
  const TIMES=6, far=[0];
  all.forEach((ring,j)=>{ if (j) far.push(far[j-1]!+Math.max(ring.z-all[j-1]!.z,.6*Math.abs(ring.top-all[j-1]!.top))/Math.max(.12,(2.4+2.4*ring.tent)*(ring.wide+(ring.top-ring.low)/2)/TIMES)); });
  return cloth(around,all.length-1,(i,j)=>{
    const {z,wide,top,low,tent}=all[j]!, turn=2*i/around, side=turn<=1 ? 1 : -1, t=side>0 ? turn : 2-turn, middle=(top+low)/2;
    // Round, for the neck and the tail.
    const rx=wide*Math.sin(Math.PI*t), ry=middle+(top-low)/2*Math.cos(Math.PI*t);
    // A roof that hangs in from the ridge to the hem, and a round belly under it.
    const HEM=.56, v=Math.min(1,t/HEM), q=Math.max(0,(t-HEM)/(1-HEM))*Math.PI/2;
    const tx=t<HEM ? wide*v**.9 : wide*.93*Math.cos(q), ty=t<HEM ? EAVE+(top-EAVE)*(1-v)**1.75 : EAVE-.06-(EAVE-low)*Math.sin(q)**.85;
    const x=side*THREE.MathUtils.lerp(rx,tx,tent), wrinkle=.018*noise(z*5+side*3,t*9)*rise(.02,.1,t)*(1-rise(.5,.62,t)), y0=THREE.MathUtils.lerp(ry,ty,tent)+wrinkle;
    // The haunches. The legs grow out of it, and do not only end there.
    const haunch=t>HEM && tent>.4 ? Math.max(...LEGS.hips.map(([hx,,hz])=>Math.exp(-(((x-hx)/.56)**2)-((z-hz)/.6)**2))) : 0, y=y0-.5*haunch*rise(HEM,.68,t);
    const under=t>HEM ? rise(HEM,.8,t) : 0, body=z>BACK-.4 && z<NECK_FROM, head=rise(SKULL_AT-.2,SKULL_AT+.3,z);
    // Dusty rose above, cream below. The roof has its stripes, and the neck a dark mane line.
    shade.copy(ROSE).lerp(DUSK,.55*rise(.35,-.2,noise(z*1.3,t*4+side)));
    if (body) shade.lerp(CREAM,.75*under).multiplyScalar(1-.45*rise(.5,.57,t)*(1-rise(.58,.8,t)));
    shade.lerp(DUSK,.85*haunch);
    if (!body) shade.lerp(CREAM,.7*rise(.5,.9,t)).lerp(PLUM,.85*(1-rise(.08,.24,t))*(1-head)+.5*rise(-3.9,-4.7,z));
    if (head) shade.lerp(CREAM,.4*head*rise(.35,.75,t)).lerp(PLUM,.75*rise(SKULL_AT+.72*HEAD,SKULL_AT+1.02*HEAD,z)*(1-rise(.75,.95,t)));
    // Bands round the neck, where the stripes run out.
    const bands=!body && z>0 && z<SKULL_AT-.3 ? 2*Math.PI*(z-NECK_FROM)/.62*(1-rise(.5,.75,t)) : 0;
    return {
      at:[x,y,z],uv:[turn/2*TIMES,far[j]!],color:shade,
      skin:{stripe:body && t<=HEM+.001 ? stripes(z,v) : bands,thin:body ? .5*(1-rise(.0,.3,t)) : 0,lit:body ? (.1+.9*rise(.6,.85,t)*(1-rise(1.6,3.1,Math.abs(z))))*(1-.95*haunch) : z>=NECK_FROM && z<SKULL_AT ? .16*rise(.55,.95,t) : 0,rough:head ? .7 : .84},
    };
  },joints,true);
}

/** The hem: a strip of loose skin all the way round, in scallops, as a good tent has. It has a gap for the neck and one for the tail. */
function skirt() {
  const parts: THREE.BufferGeometry[]=[], shade=new THREE.Color(), long=1.0, across=phone ? 44 : 104, down=phone ? 3 : 5;
  for (const side of [-1,1]) {
    // Along the edge of the roof from behind to ahead, in even steps.
    const line: [number, number][]=[];
    for (let i=0;i<=160;i++) { const z=2.86*Math.sin(Math.PI*(i/160-.5)); line.push([hem(z),z]); }
    const far=[0]; line.forEach(([x,z],i)=>{ if (i) far.push(far[i-1]!+Math.hypot(x-line[i-1]![0],z-line[i-1]![1])); });
    const all=far.at(-1)!, scallops=11;
    const spot=(share: number)=>{ const want=share*all; let k=1; while (k<160 && far[k]!<want) k++; const t=(want-far[k-1]!)/(far[k]!-far[k-1]! || 1), a=line[k-1]!, b=line[k]!; return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t] as const; };
    parts.push(cloth(across,down,(i,j)=>{
      const s=i/across, v=j/down, [x,z]=spot(s), lobe=Math.abs(Math.sin(Math.PI*s*scallops)), tall=long*(.62+.38*lobe**.7)*(.75+.25*Math.sin(Math.PI*s));
      // It hangs out a little, in soft folds.
      const out=-.05+.33*v*(1-.35*v)+.055*v*Math.cos(2*Math.PI*s*scallops), size=Math.hypot(x/2,z/3) || 1;
      const edge=rise(.72,1,v);
      shade.copy(ROSE).lerp(DUSK,.4*v).lerp(CREAM,.85*edge);
      if (v<.05) shade.multiplyScalar(.75);
      return {at:[side*(x+out*x/2/size),EAVE+.06-tall*v,z+out*z/3/size],uv:[side*s*4,v*.8],color:shade,skin:{loose:v*v,thin:.35+.65*rise(.2,1,v),stripe:edge>.5 ? 0 : stripes(z,1),lit:.05+.12*v,rough:.8}};
    },()=>[BODY,BODY,0]));
  }
  return parts;
}

/** The tip of each mast: pale bone that has come through, and a pennant of skin that shows everybody the wind. */
function masts() {
  const parts: THREE.BufferGeometry[]=[], around=phone ? 5 : 8;
  MASTS.forEach((z,i)=>{
    const high=TIPS[i]!;
    parts.push(piece(limb([[0,high-.5,z],[0,high+.05,z],[0,high+.52,z-.05]],.13,along=>.115*(1-along)**.55+.022,around,phone ? 4 : 7),BODY,HORN,{rough:.45}));
    const long=1.15-.12*Math.abs(i-1);
    const shade=new THREE.Color();
    parts.push(cloth(phone ? 5 : 9,2,(a,b)=>{
      const u=a/(phone ? 5 : 9), v=b/2;
      // It is tied to the bone, and its end is cut like a swallow's tail.
      const swallow=u>.99 ? -.26*Math.abs(1-Math.abs(2*v-1))*long : 0;
      shade.copy(WINE).lerp(PLUM,.35*(1-u));
      return {at:[.0,high+.44-.42*v*(1-.35*u)-.1*u,z-.05-long*u-swallow],uv:[u,v*.4],color:shade,skin:{loose:2.4*u*u+.4*u,thin:1,rough:.75}};
    },()=>[BODY,BODY,0]));
  });
  return parts;
}

/** Where a point of the roof is: `down` is 0 on the ridge, and 1 at the hem. */
const onRoof=(z: number,side: number,down: number): [number, number, number]=>[side*hem(z)*down**.9,EAVE+(roof(z)-EAVE)*(1-down)**1.75,z];

/** Dry grass that got on, and never got off. */
function moss() {
  return Array.from({length:phone ? 5 : 11},(_,i)=>{
    const z=-2.6+5.1*(i+.7*speck(i,5))/(phone ? 5 : 11), [x,y]=onRoof(z,i%2 ? 1 : -1,.12+.4*speck(i,4)), spots: number[]=[], ways: number[]=[], blades=phone ? 5 : 11;
    for (let k=0;k<blades;k++) {
      const turn=2.4*k, long=(.16+.2*speck(k,i))*(1-.4*k/blades), out=.09*Math.sqrt(k/blades), lean=.35+.6*speck(i,k), sx=Math.sin(turn), cz=Math.cos(turn), wide=.016;
      const bx=x+out*sx, bz=z+out*cz;
      spots.push(bx-wide*cz,y-.03,bz+wide*sx, bx+wide*cz,y-.03,bz-wide*sx, bx+long*lean*sx,y+long,bz+long*lean*cz);
      for (let c=0;c<3;c++) ways.push(.5*sx,.85,.5*cz);
    }
    const tuft=new THREE.BufferGeometry();
    tuft.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    tuft.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
    return piece(tuft,BODY,STRAW,(_x,h)=>({rough:.95,thin:.35,loose:h>y ? .35 : 0}));
  });
}

/** Somebody who has been riding along for years. It lies on the ridge, with its rattle up, and thinks that nobody has noticed. */
function stowaway() {
  const parts: THREE.BufferGeometry[]=[], z=.98, y=roof(z), line: [number, number, number][]=[], shade=new THREE.Color(), pale=new THREE.Color(0xc9a27c), dark=new THREE.Color(0x4a2b2c);
  // Two rounds of it, and the neck up in the middle.
  for (let i=0;i<=22;i++) { const turn=.62*i, out=.36-.0085*i; line.push([out*Math.sin(turn),y+.05+.0085*i+.05*Math.abs(Math.cos(turn))-.16*Math.abs(out*Math.sin(turn)),z+out*1.15*Math.cos(turn)]); }
  line.push([.03,y+.36,z+.06],[.02,y+.47,z+.2],[0,y+.5,z+.36]);
  const body=limb(line,.055,along=>.03+.03*Math.sin(Math.PI*Math.min(1,along*1.15))**.6-(along>.93 ? .012 : 0),phone ? 5 : 8,phone ? 40 : 90), at=body.attributes.position!, shades=new Float32Array(3*at.count);
  for (let i=0;i<at.count;i++) { shade.copy(pale).lerp(dark,.8*rise(-.1,.35,Math.sin(Math.floor(i/(phone ? 6 : 9))*(phone ? 1.6 : .72)))); shades.set([shade.r,shade.g,shade.b],3*i); }
  body.setAttribute("color",new THREE.BufferAttribute(shades,3));
  parts.push(piece(body,BODY,null,{rough:.55}));
  parts.push(piece(new THREE.SphereGeometry(.06,phone ? 7 : 12,phone ? 5 : 8).scale(1.05,.62,1.45).translate(0,y+.505,z+.42),BODY,pale,{rough:.5}));
  for (const side of [-1,1]) parts.push(piece(new THREE.SphereGeometry(.013,6,5).translate(side*.052,y+.525,z+.46),BODY,INK,{rough:.1}));
  // The rattle stands up at the end of the tail, smaller and smaller toward its tip.
  for (let k=0;k<7;k++) parts.push(piece(new THREE.SphereGeometry(.036-.0022*k,phone ? 6 : 9,phone ? 4 : 6).scale(1,.62,.72).translate(.02*Math.sin(k),y+.12+.036*k,z+.415+.012*k),BODY,HORN,{rough:.4}));
  return parts;
}

/** All that is on the head: eyes with lashes, soft ears, two small poles with a knob, and a mouth that chews. */
function face() {
  const parts: THREE.BufferGeometry[]=[], [z0,y0]=[SKULL_AT,HIGH], fine=!phone, shade=new THREE.Color();
  for (const side of [-1,1]) {
    const eye=[side*.292,y0+.1,z0+.3*HEAD] as const;
    parts.push(piece(new THREE.SphereGeometry(.094,fine ? 16 : 8,fine ? 12 : 6).scale(.62,1,1.08).translate(...eye),SKULL,INK,{rough:.06}));
    // The evening is in it, as a small light.
    parts.push(piece(new THREE.SphereGeometry(.017,6,5).translate(eye[0]+side*.047,eye[1]+.034,eye[2]+.036),SKULL,SPARK,{rough:.3}));
    // The socket is a little darker than the rest, so that the eye lies in it.
    parts.push(piece(new THREE.TorusGeometry(.094,.017,fine ? 6 : 4,fine ? 18 : 9).rotateY(Math.PI/2).scale(1,1,1.08).translate(side*.29,eye[1],eye[2]),SKULL,PLUM,{rough:.8}));
    // The lid is half a shell over the eye, and the lashes stand on its edge.
    const lid=new THREE.SphereGeometry(.105,fine ? 16 : 8,fine ? 7 : 4,0,2*Math.PI,0,Math.PI*.5).scale(.68,1,1.08);
    parts.push(piece(lid.translate(...eye),LIDS,DUSK,{rough:.75,bare:0}));
    for (let k=0;k<(fine ? 6 : 3);k++) {
      const turn=-.9+1.8*k/(fine ? 5 : 2), long=.13+.03*Math.cos(turn), x=eye[0]+side*.06*Math.cos(turn), z=eye[2]+.1*Math.sin(turn), wide=.011;
      const lash=new THREE.BufferGeometry();
      lash.setAttribute("position",new THREE.Float32BufferAttribute([x,eye[1]+.004,z-wide, x,eye[1]+.004,z+wide, x+side*long*.8,eye[1]+.035,z+.55*long*Math.sin(turn)],3));
      lash.setAttribute("normal",new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));
      parts.push(piece(lash,LIDS,INK));
    }
    // An ear like the flap of a tent: a leaf with a fold, that hangs when nothing is the matter.
    const ear=side<0 ? EARS : EARS+1, cells=fine ? 7 : 4;
    parts.push(cloth(cells,fine ? 4 : 2,(i,j)=>{
      const u=i/cells, v=2*j/(fine ? 4 : 2)-1, wide=.17*Math.sin(Math.PI*Math.min(1,.12+.86*u))**.75*(u>.999 ? .15 : 1), fold=.35*wide*(1-v*v);
      shade.copy(DUSK).lerp(CREAM,.55*(1-v*v)*rise(.05,.5,u)).lerp(PLUM,.6*rise(.7,1,u));
      return {at:[side*(.25+.62*u),y0+.2+.06*Math.sin(Math.PI*u)-.18*u*u+v*wide*.55,z0+.12*HEAD-v*wide*.85+fold*.6-.05*u],uv:[u,v*.3],color:shade,skin:{thin:.85*rise(.1,.6,u),loose:.25*u*u,rough:.8}};
    },()=>[ear,ear,0]));
    // Two short poles, each with a knob on top, as on the best tents.
    parts.push(piece(limb([[side*.13,y0+.28,z0+.13],[side*.17,y0+.5,z0+.1],[side*.2,y0+.66,z0+.02]],.05,along=>.05-.016*along,fine ? 7 : 5,fine ? 6 : 3),SKULL,DUSK,{bare:0}));
    parts.push(piece(new THREE.SphereGeometry(.068,fine ? 10 : 6,fine ? 8 : 5).translate(side*.205,y0+.7,z0+.01),SKULL,HORN,{rough:.4}));
    parts.push(piece(new THREE.SphereGeometry(.032,8,6).scale(.8,.55,1.3).rotateY(side*.5).translate(side*.13,y0+.075,z0+.955*HEAD),SKULL,INK,{rough:.5}));
  }
  // The lower jaw, with the lip that takes hold of a bell.
  const jaw: Ring[]=([[.36,.2,.0,.24],[.5,.185,-.03,.27],[.66,.17,-.05,.25],[.8,.175,-.06,.235],[.92,.15,-.06,.2],[.98,.05,-.08,.12]] as const).map(([s,wide,up,down])=>({z:z0+HEAD*s,wide,top:y0+up,low:y0-down,tent:0}));
  const around=fine ? 14 : 8;
  parts.push(cloth(around,jaw.length-1,(i,j)=>{
    const {z,wide,top,low}=jaw[j]!, turn=2*Math.PI*i/around;
    return {at:[wide*Math.sin(turn),(top+low)/2+(top-low)/2*Math.cos(turn),z],uv:[i/around,z*.6],color:shade.copy(CREAM).lerp(ROSE,.4),skin:{rough:.7}};
  },()=>[JAW,JAW,0],true));
  // The tuft at the end of the tail.
  for (let k=0;k<(fine ? 9 : 5);k++) {
    const turn=2*Math.PI*k/(fine ? 9 : 5), out=.09+.05*speck(k,2), long=.55+.25*speck(k,3), blade=new THREE.BufferGeometry(), x=Math.sin(turn), z=Math.cos(turn);
    blade.setAttribute("position",new THREE.Float32BufferAttribute([.03*z,4.06,-4.86-.03*x,-.03*z,4.06,-4.86+.03*x,out*x,4.02-long*.45,-4.95-.5*long+.6*out*z,out*x*1.2,4-long,-5-.55*long+out*z],3));
    blade.setIndex([0,1,2,1,3,2]);
    blade.computeVertexNormals();
    parts.push(piece(blade,TAIL+TAILS-1,PLUM,(_x,y)=>({thin:.3,loose:rise(4,3.3,y)})));
  }
  return parts;
}

// ---- What it is made of ----

/** How much light is in its belly, from 0 to 1, and how it swings. */
interface Mood { full: { value: number }; swing: { value: THREE.Vector2 }; /** Where in the neck a bell is that it has just swallowed. */ gulp: { value: number } }

const hide=(mood: Mood)=>{
  const map=surface("vesper-hide"), look=new THREE.MeshStandardMaterial({map,normalMap:surface("vesper-hide-bump"),normalScale:new THREE.Vector2(1.5,1.5),vertexColors:true,side:THREE.DoubleSide});
  rework(look,"pacer",shader=>{
    Object.assign(shader.uniforms,WIND,mood);
    shader.vertexShader=`attribute vec4 lay;attribute vec2 make;varying vec4 vLay;varying vec2 vMake;varying vec3 vIn;uniform vec2 swing;${WINDY}\n`+shader.vertexShader.replace("#include <skinning_vertex>",`#include <skinning_vertex>
      vLay=lay;vMake=make;vIn=position;
      if (lay.x>0.) {
        vec3 there=(modelMatrix*vec4(transformed,1.)).xyz;
        vec2 blown=push(there.xz+vec2(0.,.7*there.y));
        // It hangs, so it swings after every step, and the wind lifts it a little.
        vec3 sway=vec3(blown.x,0.,blown.y)*mat3(modelMatrix)*.17;
        sway.xy+=swing*vec2(1.,.35);
        sway.y+=.05*length(blown)*sin(breeze*2.7+there.x*1.9+there.z*2.3);
        transformed+=lay.x*sway;
      }`);
    shader.fragmentShader=`varying vec4 vLay;varying vec2 vMake;varying vec3 vIn;uniform float full,gulp,breeze;\n`+shader.fragmentShader
      .replace("#include <map_fragment>",`vec3 hide_=texture2D(map,vMapUv).rgb;diffuseColor.rgb*=mix(hide_*1.12,vec3(1.),vMake.y);`)
      .replace("#include <color_fragment>",`#include <color_fragment>
        float stripe_=smoothstep(-.12,.3,-cos(vLay.z)+1.1*(hide_.g-.78));
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.33,.27,.36),stripe_*(1.-vMake.y)*.92);`)
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=vMake.x;")
      .replace("#include <normal_fragment_maps>","vec3 smooth_=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,smooth_,vMake.y));")
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        // The bells are still alight in there, and the folds of the skin are thicker than the rest of it.
        if (vLay.w>0.) {
          float lamps_=.16;
          for (int i=0;i<6;i++) {
            float k=float(i);vec2 at=vec2(.8*sin(k*2.4+.11*breeze),-1.9+.72*k+.2*sin(k*1.7+.17*breeze));
            lamps_+=(.5+.3*sin(breeze*(.6+.1*k)+k*2.))*step(k*.16,full)*exp(-dot(vIn.xz-at,vIn.xz-at)*7.);
          }
          float gulp_=exp(-(vIn.z-gulp)*(vIn.z-gulp)*9.)*step(3.,vIn.z);
          totalEmissiveRadiance+=gulp_*vLay.w*vec3(3.6,2.3,1.1);
          totalEmissiveRadiance+=full*vLay.w*vLay.w*lamps_*mix(vec3(1.,.38,.14),vec3(1.,.74,.45),clamp(lamps_,0.,1.))*(.2+.8*hide_.g);
        }`)
      .replace("#include <lights_fragment_begin>",`#include <lights_fragment_begin>
        #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse+=directionalLights[0].color*vLay.y*(1.-.6*stripe_)*(.4+.6*hide_)*vec3(.72,.22,.11)*(.06+.42*pow(max(0.,dot(-geometryViewDir,directionalLights[0].direction)),2.));
        #endif`);
  });
  return starlit(look,.5);
};

/** The hide goes on down the legs, and is laid round each of them once. */
const trousers=()=>clad("vesper-hide","legs",map=>starlit(new THREE.MeshStandardMaterial({map,normalMap:surface("vesper-hide-bump"),normalScale:new THREE.Vector2(1.3,1.3),vertexColors:true,roughness:.85}),.5));

/** A blunt hoof of a toe, as long as a hand, flat below and worn off in front. */
function claw() {
  const shape=new THREE.SphereGeometry(.1,phone ? 8 : 14,phone ? 6 : 10), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const z=Math.min(.15,at.getZ(i)*2), thin=1-.34*rise(-.05,.17,z), y=at.getY(i)*(1.15-.75*rise(-.06,.16,z));
    at.setXYZ(i,at.getX(i)*thin*.9,Math.max(-.035,y),z);
  }
  shape.computeVertexNormals();
  return shape;
}

// ---- How it moves ----

/** The neck, a curve of always the same length from the chest to the skull. */
function makeNeck(bones: THREE.Bone[]) {
  const from=new THREE.Vector3(0,HIGH,NECK_FROM), a=new THREE.Vector3(), b=new THREE.Vector3(), spots=Array.from({length:25},()=>new THREE.Vector3());
  const ahead=new THREE.Vector3(), side=new THREE.Vector3(), up=new THREE.Vector3(), basis=new THREE.Matrix4();
  const curve=(to: THREE.Vector3,out: THREE.Vector3,into: THREE.Vector3,pull: number)=>{
    a.copy(from).addScaledVector(out,pull); b.copy(to).addScaledVector(into,-pull);
    let long=0;
    spots.forEach((spot,i)=>{
      const t=i/24, s=1-t;
      spot.set(0,0,0).addScaledVector(from,s*s*s).addScaledVector(a,3*s*s*t).addScaledVector(b,3*s*t*t).addScaledVector(to,t*t*t);
      if (i) long+=spot.distanceTo(spots[i-1]!);
    });
    return long;
  };
  /** Put the end of the neck at `to`. It leaves the chest along `out`, and comes to the skull along `into`. */
  return (to: THREE.Vector3,out: THREE.Vector3,into: THREE.Vector3)=>{
    // The more it is bent, the longer it is. So this finds the bend that is as long as a neck.
    let least=.2, most=4;
    for (let k=0;k<9;k++) { const pull=(least+most)/2; if (curve(to,out,into,pull)<NECK) least=pull; else most=pull; }
    const long=curve(to,out,into,(least+most)/2);
    let gone=0, k=1;
    for (let n=0;n<RINGS;n++) {
      const want=long*n/RINGS;
      while (k<24 && gone+spots[k]!.distanceTo(spots[k-1]!)<want) { gone+=spots[k]!.distanceTo(spots[k-1]!); k++; }
      const here=spots[k-1]!, next=spots[k]!, share=(want-gone)/(next.distanceTo(here) || 1);
      ahead.subVectors(next,here).normalize();
      // Its left is always to the left, also where it goes straight up, or a little back.
      side.set(1,0,0).addScaledVector(ahead,-ahead.x).normalize(); up.crossVectors(ahead,side);
      const bone=bones[THROAT+n]!;
      bone.position.copy(here).lerp(next,share);
      bone.quaternion.setFromRotationMatrix(basis.makeBasis(side,up,ahead));
    }
  };
}

/** How a head is held: where it is, seen from the creature, and how far it looks up and to its left, in radians. */
export interface Held { x: number; y: number; z: number; pitch: number; yaw: number }
/** As it walks, when nothing is the matter. */
const EASY: Held={x:0,y:7.25,z:4.6,pitch:-.16,yaw:0};

/** So many meters before a bell it begins to reach for it, and so many after it that bell is in its belly. */
const REACHES=4.4, SWALLOWS=8;

/** The sleepy one yawns on its way to bed and back, between these shares of the year, as on the server. Each yawn takes so many seconds, and one comes every so many. */
const YAWNS=[.8192,.135] as const, GAPES=3.4, EVERY=11;

/** Where one of them sleeps, as shares of the year: it comes to the rock with the carvings, and stands still there. */
interface Bed { from: number; to: number }
function bedOn(walk: Walk,realm: Now["realm"]): Bed | null {
  const rock=realm.things.find(one=>one.kind==="carvings")?.at[0], on: Along={x:0,z:0,dx:0,dz:1};
  if (!rock) return null;
  let from=0, to=0;
  for (let i=0, was=NaN;i<1500;i++) {
    const phase=i/1500, gone=walk.gone(phase);
    if (gone-was<.02 && Math.hypot(walk.at(gone,on).x-rock[0],on.z-rock[1])<12) { from=from || phase; to=phase; }
    was=gone;
  }
  return to ? {from,to} : null;
}

export function pacer(): Creature {
  const object=new THREE.Group(), body=new THREE.Group(), mood: Mood={full:{value:.5},swing:{value:new THREE.Vector2()},gulp:{value:0}};
  const bones=Array.from({length:ALL},()=>new THREE.Bone());
  for (const bone of bones) body.add(bone);
  bones.forEach((bone,i)=>{
    if (i>=TAIL && i<THROAT) bone.position.set(0,4.55-.17*(i-TAIL)*(i-TAIL),BACK-.1-.62*(i-TAIL));
    else if (i>=THROAT && i<SKULL) bone.position.set(0,HIGH,NECK_FROM+NECK*(i-THROAT)/RINGS);
    else if (i===SKULL) bone.position.set(0,HIGH,SKULL_AT);
  });
  // What is on the head goes with it.
  const skull=bones[SKULL]!, held=(bone: THREE.Bone,x: number,y: number,z: number)=>{ skull.add(bone); bone.position.set(x,y,z); };
  held(bones[JAW]!,0,-.08,.36*HEAD); held(bones[LIDS]!,0,.1,.3*HEAD); held(bones[EARS]!,-.25,.2,.12*HEAD); held(bones[EARS+1]!,.25,.2,.12*HEAD);
  object.add(body);
  object.updateMatrixWorld(true);
  const parts=[skin(),...skirt(),...masts(),...moss(),...stowaway(),...face()], shape=mergeGeometries(parts), mesh=new THREE.SkinnedMesh(shape,hide(mood));
  for (const part of parts) part.dispose();
  mesh.name="pacer";
  mesh.bind(new THREE.Skeleton(bones),new THREE.Matrix4());
  mesh.castShadow=mesh.receiveShadow=true;
  // The neck goes up and down, and stays within this.
  shape.boundingSphere=mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,4.2,.8),6.6);
  shape.boundingBox=mesh.boundingBox=new THREE.Box3(new THREE.Vector3(-2.2,0,-5.4),new THREE.Vector3(2.2,7.6,5.4));
  object.add(mesh);
  const tread=makeTread(object,PACES), legs=makeLegs(LEGS,trousers(),{shape:claw(),look:matte(0x9a8272,{roughness:.55}),many:3},!phone);
  const laid=(legs.object.children[0] as THREE.Mesh).geometry.attributes.uv!;
  for (let i=0;i<laid.count;i++) laid.setY(i,2.5*laid.getY(i));
  object.add(legs.object);

  const neck=makeNeck(bones), to=new THREE.Vector3(), out=new THREE.Vector3(), into=new THREE.Vector3(), way=new THREE.Euler();
  const hold=({x,y,z,pitch,yaw}: Held)=>{
    const low=1-rise(3.2,6.2,y);
    to.set(x,y,z);
    out.set(.25*x,.62-1*low,1).normalize();
    // Up, it comes to the head from below. Down at the ground, it comes from above.
    into.set(.3*x,1-1.95*low,.4+.23*low).normalize();
    neck(to,out,into);
    skull.position.copy(to);
    skull.quaternion.setFromEuler(way.set(-pitch,yaw,0,"YXZ"));
  };
  hold(EASY);
  const now_: Held={...EASY}, want: Held={...EASY}, muzzle=new THREE.Vector3();
  let eater: Eater | null=null, meals: Meal[]=[], bed: Bed | null=null, lies=0, known=false;
  return {object,move({time,dt,there,realm,focus,still}: Now) {
    if (tread.walk && !known) { known=true; eater=eats(tread,tread.walk,realm); meals=eater.meals; bed=bedOn(tread.walk,realm); }
    // It lies down where it sleeps, and gets up in time.
    lies=bed ? rise(bed.from,bed.from+.004,there.phase)*(1-rise(bed.to-.003,bed.to,there.phase)) : 0;
    const feet=tread.step(there.phase,underfoot.height ?? (()=>0)), walked=2*Math.PI*tread.gone/tread.stride;
    if (tread.walk) walkBy(meals,tread.gone,tread.walk.long);
    const awe=awed({there,realm}), soft=1-Math.exp(-Math.max(dt,awe ? .016 : 0)*3.2), hard=1-Math.exp(-dt*9);

    // ---- The body ----
    // Three feet are always on the ground, and the other three go ahead of them.
    const meal=meals.find(one=>one.since>-REACHES && one.since<SWALLOWS), low=meal ? rise(-REACHES,-.6,meal.since)*(1-rise(.4,2.2,meal.since))*(1-awe) : 0;
    body.position.y=.05*Math.sin(2*walked)+.03*Math.sin(time*.9)-1.45*lies-.16*low;
    body.rotation.z=.012*Math.sin(walked);
    body.rotation.x=.035*low;
    // Asleep, it breathes, and all of it goes up and down.
    if (lies) body.position.y+=.09*lies*Math.sin(time*.75);
    mood.swing.value.set(.09*Math.sin(walked-.6),.05*Math.sin(2*walked-.9)+.05*lies*Math.sin(time*.75-.4));
    legs.bend(feet,body.position.y);

    // ---- The head ----
    // It stays level while the body goes up and down, and looks about.
    want.y=EASY.y+.06*Math.sin(2*walked+1)-body.position.y;
    want.z=EASY.z+.05*Math.cos(2*walked);
    want.x=.35*Math.sin(time*.23)*rise(.2,.8,Math.sin(time*.11));
    want.yaw=.9*want.x;
    want.pitch=EASY.pitch+.05*Math.sin(2*walked+2);
    const dx=focus.x-object.position.x, dz=focus.z-object.position.z, cos=Math.cos(object.rotation.y), sin=Math.sin(object.rotation.y), aside=dx*cos-dz*sin, ahead=dx*sin+dz*cos, away=Math.hypot(dx,dz);
    const asked=there.marks.some(mark=>mark.kind==="company" && Math.hypot(mark.x-object.position.x,mark.z-object.position.z)<22);
    // Now and then it looks at whoever is near. Whoever comes along for a whole crossing gets a longer look.
    const looks=asked ? 1 : away<15 ? rise(.35,.6,Math.sin(time*.31+object.id)) : 0;
    if (looks) {
      const side=aside<0 ? -1 : 1;
      want.x+=looks*(1.7*side-want.x);
      want.y+=looks*(5.6-want.y);
      want.z+=looks*(4.3-want.z);
      want.yaw+=looks*(THREE.MathUtils.clamp(Math.atan2(aside-1.7*side,ahead-4.3),-2.5,2.5)-want.yaw);
      want.pitch+=looks*(-Math.atan2(4.4,Math.max(3,Math.hypot(aside-1.7*side,ahead-4.3)))-want.pitch);
    }
    // The sun stands where it never stood. It looks, with whatever it has in its mouth.
    if (awe) {
      const turn=toSun(object.rotation.y,1)-object.rotation.y, side=Math.sin(turn);
      want.x+=awe*(1.9*side-want.x);
      want.y+=awe*(6.9-want.y);
      want.z+=awe*(4.2-want.z);
      want.yaw+=awe*(THREE.MathUtils.clamp(turn,-2.6,2.6)-want.yaw);
      want.pitch+=awe*(.42-want.pitch);
    }
    let quick=soft, chews=0;
    mood.gulp.value=0;
    if (meal) {
      // Down to the bell, which comes nearer at a walk; then up with it, and it is chewed; and then it goes down the neck, still alight.
      const {since,side}=meal, down=low;
      want.x+=down*(side-want.x);
      want.z+=down*(THREE.MathUtils.clamp(BITES-Math.min(0,since)-.62,3.9,5.1)-want.z);
      want.y+=down*(2.05-body.position.y-want.y);
      want.pitch+=down*(-.92-want.pitch);
      // Halfway down the neck is as long as ever, so the head goes out in an arc.
      want.z=Math.max(want.z,NECK_FROM+Math.sqrt(Math.max(0,2.85**2-(HIGH-want.y)**2))*rise(.05,.4,down));
      want.yaw*=1-down;
      if (since>-1 && since<1) quick=hard;
      chews=since>.4 && since<4.6 ? Math.sin(time*7) : since>-.8 && since<=.05 ? 1.6 : since<=.4 && since>.05 ? -1 : 0;
      if (since>3.4) mood.gulp.value=THREE.MathUtils.lerp(SKULL_AT+.3,3.1,rise(3.4,SWALLOWS,since));
    }
    if (lies) {
      // Its head lies on the ground, to the side of the rock, and it does not mind who sits against it.
      want.x+=lies*(1.5-want.x); want.y+=lies*(2.25-want.y); want.z+=lies*(4.15-want.z); want.yaw+=lies*(.75-want.yaw); want.pitch+=lies*(-.5-want.pitch);
    }
    // A yawn begins at the bottom of the neck, goes all the way up, and is over when the head has come down again.
    const sleepy=bed && !meal && !still && (there.phase>=YAWNS[0] || there.phase<YAWNS[1]), part=sleepy ? time%EVERY/GAPES : 1, yawn=rise(0,.3,part)*(1-rise(.62,1,part));
    if (yawn) { want.y+=yawn*(.55-.35*lies); want.z-=.35*yawn; want.pitch+=yawn*(.42-want.pitch*.5); want.yaw*=1-.6*yawn; }
    for (const key of ["x","y","z","pitch","yaw"] as const) now_[key]+=(want[key]-now_[key])*(dt>.5 ? 1 : quick);
    hold(now_);
    bones[JAW]!.rotation.x=.09*Math.max(0,1+chews)*(chews ? 1 : 0)+.62*yawn;
    if (eater) {
      eater.yawn=yawn;
      if (yawn) {
        body.updateMatrixWorld(true);
        eater.mouth.copy(muzzle.set(0,-.2,1.05*HEAD)).applyMatrix4(skull.matrixWorld);
        // To the front and a little down, whichever way it holds its head.
        eater.ahead.set(Math.sin(object.rotation.y+now_.yaw),-.35,Math.cos(object.rotation.y+now_.yaw));
      }
    }
    if (meal && meal.since>-.3 && meal.since<CHEWS) {
      body.updateMatrixWorld(true);
      // The bell hangs from the lips by its stalk.
      meal.mouth.copy(muzzle.set(0,-.62,1.02*HEAD)).applyMatrix4(skull.matrixWorld);
    }

    // ---- What it has eaten ----
    const eaten=meals.reduce((sum,one)=>sum+(one.since>SWALLOWS && one.since<260 ? 1-.6*one.since/260 : 0),0), full=.2+.8*Math.min(1,eaten/3.2);
    mood.full.value+=((lies ? 1.5+.4*Math.sin(time*.75-1) : full)-mood.full.value)*(dt>.5 ? 1 : 1-Math.exp(-dt*.8));

    // ---- The rest of it ----
    for (let n=0;n<TAILS;n++) bones[TAIL+n]!.rotation.set(-.12*lies,(1-lies)*(.16*Math.sin(time*.8-n*.7)+.05*Math.sin(walked-n))+.35*lies,0);
    const blink=rise(.985,1,Math.sin(time*.7+object.id))+rise(.997,1,Math.sin(time*1.9+object.id*2));
    bones[LIDS]!.rotation.x=-.1+1.75*Math.min(1,blink+lies+yawn);
    for (const [k,ear] of [bones[EARS]!,bones[EARS+1]!].entries()) ear.rotation.set(0,(k ? -1 : 1)*((1-lies)*.5*rise(.93,1,Math.sin(time*1.3+k*2)))*Math.sin(time*14),(k ? -1 : 1)*(.28+.05*Math.sin(walked)+.3*lies-.35*looks));
  }};
}
