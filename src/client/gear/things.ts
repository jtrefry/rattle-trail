// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The shape of every thing that goes in a pack, and of its nicer versions.
// Each is built round its own middle, or round the place that holds it, so the
// same one can hang on a hiker, lie on a rock, or be in a hand.
// `server/src/game/wear.rt` has the list of versions.
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { at, BRAID, CLOTH, ENAMEL, FUR, KNIT, LEATHER, METAL, PAINT, PATCHES, QUILT, RUBBER, SAIL, STEEL, WOOD, WOOL } from "./stuff.ts";
import type { Piece } from "./stuff.ts";

const V=THREE.Vector3;
const {sin,cos,PI,abs,max,min,hypot}=Math;
export type Point=[x: number, y: number, z: number];

/** A thing, and the glass in it, if there is any. */
export interface Thing { pieces: Piece[]; glass?: Piece[] }

// ---- What they are all built from ----

/** A phone draws everything with fewer corners. */
let corners=1;
/** How round things are made from now on: 1 is for a near look. */
export const rounder=(much: number)=>{ corners=much; };
export const few=(many: number,least: number)=>max(least,Math.round(many*corners));

/** Turned on a wheel: how far out it is, and how high, from the bottom up. */
const turned=(profile: [out: number, up: number][],round=18)=>new THREE.LatheGeometry(profile.map(([out,up])=>new THREE.Vector2(max(out,1e-4),up)),few(round,6));
/** Something bent along a line, such as a strap or a hose. */
export const bent=(points: Point[],thick: number,{steps=points.length*3,round=5,closed=false}={})=>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(one=>new V(...one)),closed),few(steps,1),thick,few(round,4),closed);
/** The edges of a buckle are too small to be worth rounding twice. */
const box=(wide: number,high: number,deep: number,soft=.3)=>max(wide,high,deep)<.04 ? new THREE.BoxGeometry(wide,high,deep) : new RoundedBoxGeometry(wide,high,deep,corners<1 ? 1 : 2,min(wide,high,deep)*soft);
const ring=(out: number,thick: number,round=16)=>new THREE.TorusGeometry(out,thick,4,few(round,8));
/** Soft all over: no edge between any two of its faces. */
function smooth(shape: THREE.BufferGeometry) {
  const bare=new THREE.BufferGeometry().setAttribute("position",shape.attributes.position!);
  if (shape.index) bare.setIndex(shape.index);
  const soft=mergeVertices(bare,1e-5);
  soft.computeVertexNormals();
  return soft;
}
/** A flat shape with a little thickness, and its edges taken off. */
function cut(line: [x: number, y: number][],deep: number) {
  const shape=new THREE.Shape(line.map(([x,y])=>new THREE.Vector2(x,y)));
  return new THREE.ExtrudeGeometry(shape,{depth:deep,bevelEnabled:true,bevelSize:deep*.3,bevelThickness:deep*.3,bevelSegments:1,curveSegments:4}).translate(0,0,-deep/2);
}
/** Give each corner a color of its own. */
function dyed(shape: THREE.BufferGeometry,color: (x: number,y: number,z: number,out: THREE.Color) => void) {
  const spot=shape.attributes.position!, all=new Float32Array(3*spot.count), one=new THREE.Color();
  for (let i=0;i<spot.count;i++) { color(spot.getX(i),spot.getY(i),spot.getZ(i),one); all.set([one.r,one.g,one.b],3*i); }
  return shape.setAttribute("color",new THREE.BufferAttribute(all,3));
}
/** Push each corner about, so that nothing made by hand is quite even. */
function uneven(from: THREE.BufferGeometry,much: number,seed=1) {
  const shape=smooth(from), spot=shape.attributes.position!;
  for (let i=0;i<spot.count;i++) {
    const x=spot.getX(i), y=spot.getY(i), z=spot.getZ(i), by=1+much*(sin(x*61+seed)*sin(y*47+seed*2)+.6*sin(z*83+seed*3+y*29));
    spot.setXYZ(i,x*by,y,z*by);
  }
  shape.computeVertexNormals();
  return shape;
}
/** A strap with a buckle on it, round something that is as wide and deep as this. */
export function strap(wide: number,deep: number,y: number,color: THREE.ColorRepresentation=0x5a3b2a,buckle=1): Piece[] {
  const around: Point[]=Array.from({length:14},(_,i)=>{ const a=2*PI*i/14, c=cos(a), s=sin(a); return [Math.sign(c)*wide*abs(c)**.6,y,Math.sign(s)*deep*abs(s)**.6]; });
  const band=bent(around,.0075,{steps:26,round:4,closed:true});
  const spot=band.attributes.position!;
  // Flat against what it holds.
  for (let i=0;i<spot.count;i++) spot.setY(i,y+(spot.getY(i)-y)*1.7);
  return [{shape:band,of:LEATHER,color,size:.09},{shape:at(box(.024,.026,.008),wide*.25,y,buckle*(deep+.007)),of:METAL,color:0xd2a55c},{shape:at(box(.012,.014,.01),wide*.25,y,buckle*(deep+.0085)),of:LEATHER,color}];
}

// ---- The mask, and the hose from it ----

/** How far out from the middle of the mouth the edge of a mask lies: over the nose, along the cheeks, and under the lip. */
function brim(turn: number): THREE.Vector3 {
  const x=cos(turn), y=sin(turn), over=max(0,y);
  return new V(.05*x*(1-.42*over*over),y>0 ? .06*y : .05*y,-.05*x*x-.012*(1-over)*(1-abs(x))+.012*over);
}
export function mask(look=""): Thing {
  const round=22, high=5, spots: number[]=[], faces: number[]=[];
  for (let row=0;row<=high;row++) for (let i=0;i<=round;i++) {
    const edge=brim(2*PI*i/round), part=row/high*PI/2, out=cos(part)**.62;
    spots.push(edge.x*out,edge.y*out-.004*sin(part),edge.z*(1-sin(part)*.85)+.044*sin(part)**.8);
    if (row<high && i<round) { const p=row*(round+1)+i; faces.push(p,p+1,p+round+1, p+1,p+round+2,p+round+1); }
  }
  const cup=new THREE.BufferGeometry();
  cup.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  cup.setIndex(faces);
  cup.computeVertexNormals();
  const brass=look==="mask-brass", mended=look==="mask-mended", seal=bent(Array.from({length:18},(_,i)=>brim(2*PI*i/18).toArray() as Point),.0065,{steps:26,round:5,closed:true});
  const pieces: Piece[]=[{shape:cup,of:brass ? METAL : RUBBER,color:brass ? 0xd9a441 : mended ? 0x58705c : 0x3f5a60,size:brass ? .12 : .3},{shape:seal,of:RUBBER,color:0x23282a,size:.3}];
  for (const side of [-1,1]) {
    const can=(shape: THREE.BufferGeometry)=>at(at(shape,0,0,0,[PI/2,0,0]),side*.037,-.012,.026,[.25,side*.92,0]);
    pieces.push({shape:can(turned([[0,-.004],[.023,-.004],[.025,.001],[.025,.017],[.022,.021],[.0195,.021],[.0195,.018],[0,.017]],14)),of:brass ? METAL : PAINT,color:brass ? 0xb9803a : mended ? 0xc7b47e : 0xb9c4b4,size:.1});
    // Holes to breathe through, in a ring.
    for (let i=0;i<6;i++) pieces.push({shape:can(at(new THREE.CircleGeometry(.0034,6).rotateX(-PI/2),.0115*cos(i*PI/3),.0186,.0115*sin(i*PI/3))),of:RUBBER,color:0x121517});
  }
  pieces.push({shape:at(turned([[0,0],[.013,0],[.013,.007],[.009,.01],[0,.01]],14),0,-.014,.038,[PI/2-.1,0,0]),of:METAL,color:brass ? 0xf0c878 : 0xc3a467,size:.1});
  if (brass) for (let i=0;i<11;i++) { const edge=brim(2*PI*(i+.5)/11); pieces.push({shape:at(new THREE.SphereGeometry(.0032,6,4),edge.x*.93,edge.y*.93,edge.z*.8+.011),of:METAL,color:0xf5d48a}); }
  return {pieces};
}
/** The straps that hold a mask on a head. The one that was mended eleven times has eleven colors. */
export function headstraps(look="",around: (turn: number,y: number) => number=()=>.1,middle=-.11): Piece[] {
  const scraps=[0xb5513f,0xd8b25a,0x5d7f8e,0x7f9a58,0xc98a9c,0xe4d9b8,0x8a5f3c,0x4f6f9e,0xc96f3a,0x7a5a86,0x9db7a4];
  return [[.036,.045,.05],[-.03,-.005,-.012]].map(([front,side,back],which)=>{
    // Half a turn at a time, from one cheek round to the other.
    const line=new THREE.CatmullRomCurve3(Array.from({length:29},(_,i)=>{
      const turn=(i/14-1)*2.72, off=Math.abs(i/14-1), y=off>.55 ? side!+(front!-side!)*(off-.55)/.45 : back!+(side!-back!)*off/.55;
      const out=around(PI-turn,y)+.004;
      return new V(out*sin(PI-turn),y,middle+out*cos(PI-turn));
    }));
    const band=new THREE.TubeGeometry(line,45,.0046,4), spot=band.attributes.position!;
    for (let i=0;i<spot.count;i++) { const mid=line.getPointAt(min(1,Math.floor(i/5)/45)); spot.setY(i,mid.y+(spot.getY(i)-mid.y)*1.9); }
    if (look==="mask-mended") {
      const tint=new Float32Array(3*spot.count), one=new THREE.Color();
      for (let i=0;i<spot.count;i++) tint.set(one.setHex(scraps[Math.floor(Math.floor(i/5)/46*5.5+which*5.5)%11]!).toArray(),3*i);
      band.setAttribute("color",new THREE.BufferAttribute(tint,3));
    }
    return {shape:band,of:look==="mask-mended" ? KNIT : CLOTH,color:look==="mask-mended" ? 0xffffff : look==="mask-brass" ? 0x6b3f2a : 0x39443f,size:.08};
  });
}

// ---- Air, and water ----

/** One bottle of air, standing up, with its valve. */
export function tank(look="",which=0): Thing {
  const diver=look==="tank-diver", painted=look==="tank-painted", wide=diver ? .05 : .046, high=.33;
  let body: THREE.BufferGeometry=turned([[0,-high/2],[wide*.6,-high/2+.002],[wide*.93,-high/2+.013],[wide,-high/2+.035],[wide,-.05],[wide,.05],[wide,high/2-.07],[wide*.94,high/2-.045],[wide*.72,high/2-.022],[wide*.42,high/2-.006],[wide*.3,high/2+.004]],painted ? 40 : 22);
  if (diver) body=uneven(body,.028,3+which);
  if (painted) {
    // Three ranges of mountains under an evening, one behind the other.
    body=turned(Array.from({length:30},(_,i): [number, number]=>{ const y=-high/2+high*i/29, near=min(1,(y+high/2)/.03,(high/2-y)/.055); return [wide*(.45+.55*Math.sqrt(max(0,1-(1-near)**2))),y]; }),44);
    const sky=new THREE.Color(0xf0b27a), dusk=new THREE.Color(0x5b7f9e), hills=[0x8fa3b0,0x5f7f86,0x33544f].map(one=>new THREE.Color(one)), snow=new THREE.Color(0xf4efe2);
    dyed(body,(x,y,z,out)=>{
      const a=Math.atan2(x,z)+which*2.1, up=y/high+.5;
      out.copy(sky).lerp(dusk,max(0,(up-.45)*1.9));
      hills.forEach((hill,k)=>{
        const top=.6-.17*k+.09*abs(((a*(1.4+.5*k)+k)%1.2+1.2)%1.2-.6)*2+.02*sin(a*9+k);
        if (up<top) out.copy(hill);
        if (!k && up<top && up>top-.045) out.copy(snow);
      });
      if (hypot(a%(2*PI)-1.1,(up-.8)*4.2)<.26) out.set(0xfbe3a8);
    });
  }
  const copper=0xc4794b, pieces: Piece[]=[{shape:body,of:diver ? METAL : PAINT,color:painted ? 0xffffff : diver ? copper : 0xa9bdb2,wrap:[2,3]}];
  // The band tells full from empty in the shop, to somebody.
  if (!painted) pieces.push({shape:at(turned([[wide+.0008,-.016],[wide+.0014,-.014],[wide+.0014,.014],[wide+.0008,.016]],22),0,diver ? -.09 : .065,0),of:diver ? METAL : PAINT,color:diver ? 0xe0b36a : 0xd8a83e,size:.12});
  if (diver) for (const y of [-.1,.085]) for (let i=0;i<9;i++) pieces.push({shape:at(new THREE.SphereGeometry(.0036,6,4),wide*1.01*sin(i*2*PI/9),y,wide*1.01*cos(i*2*PI/9)),of:METAL,color:0xe6bd7c});
  const top=high/2;
  pieces.push(
    {shape:at(turned([[.014,0],[.016,.004],[.016,.014],[.011,.018],[.011,.034],[.013,.037],[0,.039]],12),0,top-.002,0),of:METAL,color:0xd0a660,size:.1},
    {shape:at(ring(.014,.0035,12),0,top+.041,0,[PI/2,0,0]),of:PAINT,color:0xb0402f,size:.05},
    {shape:at(new THREE.CylinderGeometry(.0028,.0028,.028,5),0,top+.041,0,[0,0,PI/2]),of:PAINT,color:0xb0402f,size:.05});
  return {pieces};
}

export function canteen(look=""): Thing {
  const enamel=look==="canteen-enamel", mine=look==="canteen-mine", r=.079;
  // A flat round bottle, that faces along z.
  let body: THREE.BufferGeometry=at(turned([[0,-.026],[r*.55,-.0255],[r*.86,-.021],[r*.98,-.01],[r,0],[r*.98,.01],[r*.86,.021],[r*.55,.0255],[0,.026]],28),0,0,0,[PI/2,0,0]);
  if (mine) body=uneven(body,.045,8);
  const pieces: Piece[]=[{shape:body,of:enamel ? ENAMEL : mine ? STEEL : WOOL,color:enamel ? 0x2f62a4 : mine ? 0xa7a69c : 0x87663e,size:enamel ? .13 : .16}];
  pieces.push({shape:ring(r+.001,.0055,30),of:LEATHER,color:enamel ? 0xe9e4d2 : 0x59402c,size:.1});
  pieces.push({shape:at(turned([[.017,0],[.013,.006],[.0125,.02],[.0165,.022],[.0165,.038],[.012,.043],[0,.044]],14),0,r-.003,0),of:METAL,color:enamel ? 0xdedace : 0xc9a46a,size:.08});
  pieces.push({shape:bent([[.016,r+.034,0],[.034,r+.026,.004],[.036,r+.006,.006],[.024,r-.012,.008]],.0016,{steps:14,round:4}),of:STEEL,color:0xd6d2c4});
  for (const side of [-1,1]) pieces.push({shape:at(ring(.009,.0025,10),side*(r+.006)*.8,(r+.006)*.6,0,[0,PI/2,0]),of:METAL,color:0xc9a46a});
  if (enamel) pieces.push({shape:at(cut(Array.from({length:10},(_,i)=>{ const a=PI/2+i*PI/5, out=i%2 ? .0085 : .021; return [out*cos(a),out*sin(a)]; }),.002),.02,.014,.0258),of:ENAMEL,color:0xffffff,size:.4});
  if (mine) pieces.push({shape:at(box(.07,.034,.002),0,-.004,.0262,[0,0,-.06]),of:PAINT,color:0xd9c48a,size:.09},...[.007,-.001,-.009].map((y,i)=>({shape:at(box(.05-.012*i,.0035,.0012),-.002,y-.003,.0276,[0,0,-.06]),of:PAINT,color:0x2c2620})));
  return {pieces};
}

// ---- Cloth ----

/** What each coat is made of, for the one on a hiker and the one that is rolled up. */
export const COATS: Record<string, { of: number; color: number; size: number; trim: number; trimOf: number; button: number }>={
  "":{of:WOOL,color:0x8d6a3f,size:.2,trim:0xe6d8bd,trimOf:FUR,button:0x4a3021},
  "coat-patched":{of:PATCHES,color:0xffffff,size:.42,trim:0x7d5236,trimOf:WOOL,button:0xd9b45a},
  "coat-knitted":{of:KNIT,color:0xb8503f,size:.13,trim:0xeee3c8,trimOf:KNIT,button:0x6d4a2d},
  "coat-ice":{of:QUILT,color:0x7fb6d6,size:.19,trim:0xf2f6f8,trimOf:FUR,button:0xdfeaf0},
};
/** A coat rolled up tightly, lying along x. */
export function rolled(look=""): Thing {
  const coat=COATS[look] ?? COATS[""]!, long=.19, r=.058;
  const roll=uneven(at(turned([[r*.86,-long],[r,-long+.012],[r*1.02,0],[r,long-.012],[r*.86,long]],20),0,0,0,[0,0,PI/2]),0,1);
  const pieces: Piece[]=[{shape:roll,of:coat.of,color:coat.color,size:coat.size}];
  for (const side of [-1,1]) {
    // Its layers, from the end, with the lining between them.
    const spiral: Point[]=Array.from({length:40},(_,i)=>{ const a=i*.42, out=.006+r*.86*i/42; return [side*(long+.001),out*sin(a),out*cos(a)]; });
    pieces.push({shape:at(new THREE.CircleGeometry(r*.88,18),side*(long-.002),0,0,[0,side*PI/2,0]),of:coat.of,color:new THREE.Color(coat.color).multiplyScalar(.7),size:coat.size},{shape:bent(spiral,.0036,{steps:34,round:4}),of:coat.trimOf,color:coat.trim,size:.08});
    pieces.push(...strap(r+.003,r+.003,0).map(one=>({...one,shape:at(one.shape,side*.11,0,0,[0,0,PI/2])})));
  }
  return {pieces};
}

/** The blanket on top of every pack. It has two stripes at each end, and somebody rolled it in a hurry. */
export function bedroll(): Piece[] {
  const long=.25, r=.067, wool=0xa08d6c, red=0x8f3a2e, dark=0x3d3a36, belt=.14;
  // Loose where nothing holds it, and thin under each belt.
  const around=(y: number)=>r*(1-.12*Math.exp(-(((abs(y)-belt)/.02)**2)))*(1+.035*sin(y*23+1))*(abs(y)>long-.004 ? .9 : 1);
  const part=(from: number,to: number,color: number): Piece=>{
    const steps=Math.max(1,Math.round((to-from)/.02));
    const shape=turned(Array.from({length:steps+1},(_,i): [number, number]=>{ const y=from+(to-from)*i/steps; return [around(y),y]; }),22);
    return {shape:at(uneven(shape,.03,3),0,0,0,[0,0,PI/2]),of:WOOL,color,size:.2};
  };
  const pieces: Piece[]=[], ends=[[-long,-.228,wool],[-.228,-.214,red],[-.214,-.205,wool],[-.205,-.191,dark]] as const;
  for (const [from,to,color] of ends) pieces.push(part(from,to,color),part(-to,-from,color));
  pieces.push(part(-.191,.191,wool));
  // Its loose edge, that never lies quite flat.
  const edge: Point[]=Array.from({length:14},(_,i)=>{ const x=-long+.012+i*(2*long-.024)/13, a=.95+.07*sin(i*1.3), out=around(x)+.002; return [x,out*cos(a),-out*sin(a)]; });
  pieces.push({shape:bent(edge,.0048,{steps:40,round:4}),of:WOOL,color:0x7f6e52,size:.12});
  for (const side of [-1,1]) {
    const spiral: Point[]=Array.from({length:46},(_,i)=>{ const a=i*.42+side, out=.005+r*.86*i/47; return [side*(long+.001),out*sin(a),out*cos(a)]; });
    pieces.push({shape:at(new THREE.CircleGeometry(r*.92,20),side*(long-.002),0,0,[0,side*PI/2,0]),of:WOOL,color:0x6f6048,size:.2},{shape:bent(spiral,.0034,{steps:44,round:4}),of:WOOL,color:0xb9a684,size:.08});
    pieces.push(...strap(r*.9,r*.9,0,0x513831,-1).map(one=>({...one,shape:at(one.shape,side*belt,0,0,[0,0,PI/2])})));
  }
  return pieces;
}

/** What every sunshade has: a stick from the hand up to the cloth. */
const POLE=.92, RIBS=8, SHADE=.78;
function pole(look: string,long: number): Piece[] {
  const sail=look==="sunshade-sail", handle: Point[]=[[0,-.1,0],[0,-.17,0],[.008,-.2,0],[.03,-.212,0],[.05,-.196,0],[.053,-.175,0]];
  return [{shape:at(new THREE.CylinderGeometry(.0075,.0085,long+.14,8),0,(long-.14)/2+.02,0),of:WOOD,color:sail ? 0xb9a98c : 0xc08a55,size:.12},{shape:bent(handle,.0115,{steps:12,round:6}),of:LEATHER,color:look==="sunshade-striped" ? 0xe9dfc8 : 0x6d432b,size:.07},
    {shape:at(turned([[.012,0],[.012,.012],[.009,.016],[.004,.05],[0,.056]],10),0,long+.012,0),of:METAL,color:0xd4ab62,size:.1}];
}
/** How the cloth of each is made: its color on each rib, and how far it hangs between them. */
const SHADES: Record<string, { of: number; dye(k: number): number; dip: number; size: number }>={
  "":{of:CLOTH,dye:()=>0xe6d3a6,dip:.05,size:.26},
  "sunshade-striped":{of:CLOTH,dye:k=>k%2 ? 0xf5efe0 : 0xcf4b3c,dip:.06,size:.26},
  "sunshade-sail":{of:SAIL,dye:()=>0xffffff,dip:-.17,size:.5},
};
/** Open, over a hand that holds it at 0. The cloth is thin, so it comes apart from the rest. */
export function sunshade(look=""): Thing & { cloth: Piece[] } {
  const {of,dye,dip,size}=SHADES[look] ?? SHADES[""]!, many=5, down=6, cloth: Piece[]=[], pieces=pole(look,POLE);
  const y=(out: number)=>POLE-.02-.3*out**2.3, spine=(k: number,out: number)=>{ const a=2*PI*k/RIBS; return new V(SHADE*out*sin(a),y(out),SHADE*out*cos(a)); };
  for (let k=0;k<RIBS;k++) {
    const spots: number[]=[], ways: number[]=[], faces: number[]=[];
    for (let row=0;row<=down;row++) for (let i=0;i<=many;i++) {
      const out=.03+.97*row/down, part=i/many, a=2*PI*(k+part)/RIBS, sag=4*part*(1-part);
      // Straight from rib to rib, and cut in a bow at the edge.
      const chord=cos(PI/RIBS)/cos(2*PI/RIBS*(part-.5)), reach=SHADE*out*chord*(1-dip*sag*out**4);
      spots.push(reach*sin(a),y(out)-.035*sag*out**1.5,reach*cos(a));
      ways.push(part*2*SHADE*out*sin(PI/RIBS)/size+k*.37,out*SHADE/size);
      if (row<down && i<many) { const p=row*(many+1)+i; faces.push(p,p+many+1,p+1, p+1,p+many+1,p+many+2); }
    }
    const panel=new THREE.BufferGeometry();
    panel.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    panel.setAttribute("uv",new THREE.Float32BufferAttribute(ways,2));
    panel.setIndex(faces);
    panel.computeVertexNormals();
    // A little of the sun comes through.
    cloth.push({shape:panel,of,color:dye(k),wrap:[1,1],shine:of===SAIL ? .02 : .1});
    const rib=[.02,.35,.7,1].map(out=>spine(k,out).add(new V(0,-.008,0)).toArray() as Point), half=spine(k,.52);
    pieces.push({shape:bent(rib,.0032,{steps:8,round:4}),of:of===SAIL ? WOOD : STEEL,color:of===SAIL ? 0x8a7a63 : 0xb9b7ac},{shape:bent([[0,POLE-.27,0],half.toArray() as Point],.0024,{steps:1,round:4}),of:STEEL,color:0xb9b7ac});
    pieces.push({shape:at(new THREE.SphereGeometry(.008,6,5),...spine(k,1.01).toArray()),of:WOOD,color:0xa5713f});
  }
  pieces.push({shape:at(turned([[.0085,0],[.015,.002],[.015,.026],[.0085,.028]],10),0,POLE-.285,0),of:METAL,color:0xcaa35e,size:.1});
  return {pieces,cloth};
}
/** Folded, with a strap round it. Its middle is at 0. */
export function folded(look=""): Thing {
  const {of,dye,size}=SHADES[look] ?? SHADES[""]!, long=.6, round=RIBS*4, rows=8, spots: number[]=[], tint: number[]=[], ways: number[]=[], faces: number[]=[], one=new THREE.Color();
  for (let row=0;row<=rows;row++) for (let i=0;i<=round;i++) {
    const down=row/rows, a=2*PI*i/round, tied=1-.42*Math.exp(-(((down-.55)/.09)**2)), fold=.72+.28*cos(a*RIBS+2.4*down);
    const r=(.009+.04*down**.8*tied)*fold*(row===rows ? .82 : 1);
    spots.push(r*sin(a+.5*down),long*(.5-down),r*cos(a+.5*down));
    ways.push(2*i/round,down*long/size);
    one.setHex(dye(Math.floor(i/4)%RIBS)); tint.push(one.r,one.g,one.b);
    if (row<rows && i<round) { const p=row*(round+1)+i; faces.push(p,p+round+1,p+1, p+1,p+round+1,p+round+2); }
  }
  const cloth=new THREE.BufferGeometry();
  cloth.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  cloth.setAttribute("uv",new THREE.Float32BufferAttribute(ways,2));
  cloth.setAttribute("color",new THREE.Float32BufferAttribute(tint,3));
  cloth.setIndex(faces);
  cloth.computeVertexNormals();
  const stick=pole(look,.7).map(piece=>({...piece,shape:at(piece.shape,0,-.34,0)}));
  return {pieces:[{shape:cloth,of,color:0xffffff,wrap:[1,1]},...stick,...strap(.031,.031,-.035)]};
}

// ---- Light ----

/** A lamp that hangs from 0. `lit` is whether it burns. */
export function lamp(look="",lit=false): Thing {
  const tower=look==="lamp-lighthouse", brass=look==="lamp-brass", tin=tower ? 0xe8e2d2 : brass ? 0xd2a04c : 0x33584f, of=brass ? METAL : PAINT;
  const low=-.255, pieces: Piece[]=[], glass: Piece[]=[];
  // The bail that a hand goes round.
  pieces.push({shape:bent([[-.05,-.075,0],[-.047,-.03,0],[-.02,-.004,0],[0,0,0],[.02,-.004,0],[.047,-.03,0],[.05,-.075,0]],.0032,{steps:22,round:5}),of:STEEL,color:0xc9c4b6});
  // Where the oil is.
  pieces.push({shape:at(turned([[0,0],[.05,0],[.054,.004],[.054,.03],[.047,.041],[.03,.046],[.026,.056],[0,.056]],22),0,low,0),of,color:tin,size:.14},{shape:at(turned([[.0545,0],[.0565,.003],[.0545,.006]],22),0,low+.012,0),of:METAL,color:0xd9ae63,size:.1});
  // The chimney on top.
  pieces.push({shape:at(turned([[.044,0],[.047,.004],[.036,.018],[.022,.028],[.021,.04],[.029,.043],[.012,.056],[0,.058]],20),0,-.105,0),of,color:tower ? 0xb3402f : tin,size:.14});
  if (tower) {
    // A lens in rings, each a little steeper than the last.
    glass.push({shape:at(turned(Array.from({length:13},(_,i): [number, number]=>[.034+.009*sin(PI*i/12)+(i%2 ? .0045 : 0),.09*i/12]),24),0,low+.056,0),of:0,color:lit ? 0xffe2a8 : 0xdfeef0,shine:lit ? .9 : 0});
    for (let i=0;i<4;i++) pieces.push({shape:at(new THREE.CylinderGeometry(.0028,.0028,.1,5),.051*cos(i*PI/2+.78),low+.1,.051*sin(i*PI/2+.78)),of:METAL,color:0xd9ae63});
    for (const y of [low+.054,-.106]) pieces.push({shape:at(ring(.05,.0032,20),0,y,0,[PI/2,0,0]),of:METAL,color:0xd9ae63});
  } else {
    glass.push({shape:at(turned([[.025,0],[.036,.018],[.04,.04],[.034,.066],[.025,.088],[.024,.096]],20),0,low+.055,0),of:0,color:lit ? 0xffdfa6 : 0xd9e6e2,shine:lit ? .35 : 0});
    for (let i=0;i<4;i++) { const a=i*PI/2+.78, x=cos(a), z=sin(a); pieces.push({shape:bent([[.045*x,low+.045,.045*z],[.0485*x,low+.09,.0485*z],[.045*x,-.103,.045*z]],.0022,{steps:8,round:4}),of:STEEL,color:brass ? 0xe0b566 : 0xb9b7ac}); }
    pieces.push({shape:at(ring(.047,.0022,18),0,low+.09,0,[PI/2,0,0]),of:STEEL,color:brass ? 0xe0b566 : 0xb9b7ac});
  }
  if (lit) pieces.push({shape:at(turned([[0,0],[.0065,.004],[.0095,.013],[.0065,.027],[.0025,.041],[0,.05]],9),0,low+.062,0),of:PAINT,color:0xffc56e,size:9,shine:6});
  pieces.push({shape:at(new THREE.CylinderGeometry(.007,.009,.012,8),0,low+.058,0),of:METAL,color:0xc79a53,size:.1});
  return {pieces,glass};
}

// ---- What the rest is ----

export const ROPES: Record<string, number>={"":0xc9ae7c,"rope-red":0xb23a2c,"rope-kite":0xe9ead8};
/** A rope as it is carried: wound in loops that hang from 0, and tied round the top. */
export function coil(look=""): Thing {
  const color=ROPES[look] ?? ROPES[""]!, kite=look==="rope-kite", turns=kite ? 8 : 6, thick=kite ? .0052 : .0085;
  const loops: Point[]=Array.from({length:turns*14},(_,i)=>{
    const a=2*PI*i/14, which=i/14, wide=.082+.012*sin(which*2.3), long=.142+.014*sin(which*3.1+1);
    return [(which/turns-.5)*(kite ? .05 : .062)*(1-.55*max(0,cos(a)))+.004*sin(which*7),-.145+long*cos(a),wide*sin(a)*(1-.38*max(0,cos(a))**2)];
  });
  const rope=bent(loops,thick,{steps:turns*18,round:5});
  // Kite thread comes in every color, and all of them went in.
  if (kite) dyed(rope,(x,y,z,out)=>{ out.setHSL((.5+.5*sin(y*34+z*21+x*90))*.9,.42,.72); });
  // Its own end goes round the top, eight times.
  const wound=turned(Array.from({length:25},(_,i): [number, number]=>[.031+thick*.8*abs(sin(i*PI/3)),-.09+.054*i/24]),12);
  const wrap: [number, number]=[1,turns*.62/(thick*7)];
  return {pieces:[{shape:rope,of:BRAID,color:kite ? 0xffffff : color,wrap},{shape:at(wound,0,0,0,[0,0,0],[1,1,1.2]),of:BRAID,color,wrap:[9,2]},{shape:bent([[0,-.04,.012],[.004,-.012,.018],[0,.004,0],[-.004,-.012,-.018],[0,-.04,-.012]],thick*.9,{steps:16,round:5}),of:BRAID,color,wrap:[1,3]}]};
}

/** The medicine case, that faces along z. Its middle is at 0. */
export function medicine(look=""): Thing {
  const pieces: Piece[]=[], gold=0xd9ae63;
  if (look==="case-fiddle") {
    // For a very small fiddle.
    const half=[[0,.088],[.016,.087],[.021,.07],[.02,.05],[.034,.034],[.041,.014],[.032,-.006],[.033,-.018],[.05,-.036],[.055,-.06],[.04,-.082],[0,-.09]] as [number, number][], line=new THREE.SplineCurve([...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x!,y!])].map(([x,y])=>new THREE.Vector2(x,y))).getPoints(44).slice(0,-2).map(({x,y}): [number, number]=>[x,y]);
    pieces.push({shape:smooth(cut(line,.042)),of:LEATHER,color:0x8a4038,size:.13},{shape:at(cut(line.map(([x,y]): [number, number]=>[x*1.34,y*1.17]),.003),0,0,.004),of:METAL,color:gold,size:.1});
    // A gold line on its lid, as on the good ones.
    pieces.push({shape:bent(line.filter((_,i)=>i%2===0).map(([x,y]): Point=>[x*.8,y*.87-.002,.0338]),.0016,{steps:60,round:4,closed:true}),of:METAL,color:gold});
    for (const y of [.03,-.05]) pieces.push({shape:at(box(.014,.02,.012),y>0 ? .047 : .066,y,.004),of:METAL,color:gold});
    pieces.push({shape:bent([[-.015,.09,0],[-.012,.108,0],[.012,.108,0],[.015,.09,0]],.004,{steps:10,round:5}),of:LEATHER,color:0x5a2c28});
    return {pieces};
  }
  const tin=look==="case-butterfly", of=tin ? ENAMEL : LEATHER, color=tin ? 0xe7d7a4 : 0xa0683e;
  pieces.push({shape:at(box(.15,.066,.054,.28),0,-.022,0),of,color,size:.17},{shape:at(box(.154,.044,.058,.3),0,.034,0),of,color:tin ? 0x4f8c86 : 0x8d5832,size:.17});
  pieces.push({shape:bent([[-.026,.054,0],[-.022,.071,0],[.022,.071,0],[.026,.054,0]],.0042,{steps:12,round:5}),of:tin ? METAL : LEATHER,color:tin ? gold : 0x6b4027});
  if (tin) {
    for (const side of [-1,1]) for (const [x,y,wide,high,dye] of [[.017,.006,.034,.026,0xd9713c],[.013,-.014,.024,.02,0xe9a93d],[.02,.008,.014,.011,0x34456b]] as const)
      pieces.push({shape:at(new THREE.SphereGeometry(1,10,4),side*x,y-.012,.0285+(wide<.02 ? .001 : 0),[0,0,side*.5],[wide/2,high/2,.0022]),of:ENAMEL,color:dye,size:.2});
    pieces.push({shape:at(new THREE.CapsuleGeometry(.0023,.026,3,6),0,-.012,.031),of:ENAMEL,color:0x2b2530},{shape:at(box(.018,.014,.006),0,.012,.03),of:METAL,color:gold});
  } else {
    // A leaf, sewn on, because that is where most of it comes from.
    const leaf: [number, number][]=[[0,.024],[.009,.012],[.0115,0],[.008,-.013],[0,-.022],[-.008,-.013],[-.0115,0],[-.009,.012]];
    pieces.push({shape:at(cut(leaf,.003),0,-.024,.0275,[0,0,-.55]),of:CLOTH,color:0x6f9a55,size:.05},{shape:at(new THREE.CylinderGeometry(.0009,.0009,.046,4),0,-.024,.0305,[0,0,-.55]),of:CLOTH,color:0xe5dcb8});
    for (const side of [-1,1]) pieces.push({shape:at(box(.014,.112,.061,.2),side*.049,.004,0),of:LEATHER,color:0x5d3823,size:.08},{shape:at(box(.02,.017,.006),side*.049,.007,.031),of:METAL,color:gold});
  }
  return {pieces};
}

/** What it looks like in a jar, for each thing that has to go in one: how many bits, their colors, and how much they shine. */
const LIVING: Record<string, Alive>={
  foxfire:{bits:7,colors:[0x7df5b0,0x4fe08f],shine:2.4,cap:true},
  moonflower:{bits:3,colors:[0xeef2ff,0xcfd9ff],shine:1,petals:6},
  "ember-glow":{bits:6,colors:[0xffa24a,0xff6a2a],shine:3.2},
  "singing-seed":{bits:4,colors:[0xf6e6a0,0xb9e39a],shine:.9,cap:true},
  "umbra-spark":{bits:5,colors:[0x9fc4ff,0xc59bff],shine:3.4},
  "first-flower":{bits:2,colors:[0xffd25a,0xfff0b0],shine:.7,petals:5},
};
interface Alive { bits: number; colors: number[]; shine: number; cap?: boolean; petals?: number }
const UNKNOWN: Alive={bits:7,colors:[0x9df0d0,0xf2e58a],shine:1.6};
/** One bit of it: a cap like a small mushroom, a flower, or a spark. */
function bit({cap,petals}: Alive) {
  if (cap) return turned([[0,0],[.3,.1],[.35,.7],[1,.75],[.8,1.2],[0,1.45]],8);
  if (!petals) return new THREE.IcosahedronGeometry(1,1);
  return cut(Array.from({length:petals*6},(_,i)=>{ const a=2*PI*i/(petals*6), out=1.5*(.55+.45*abs(cos(a*petals/2))); return [out*cos(a),out*sin(a)]; }),.25);
}
/** The bits by themselves, in a small heap round 0, for a hand. */
export function bitsOf(id: string) {
  const living=LIVING[id] ?? UNKNOWN, {bits,colors,petals}=living, many=petals ? 1 : bits;
  const shapes=Array.from({length:many},(_,i)=>{
    const a=i*2.4, out=many>1 ? .012+.02*((i*.37)%1) : 0;
    return at(bit(living),out*cos(a),.008+.02*((i*.53)%1),out*sin(a),petals ? [-PI/2+.35,0,0] : [.3*sin(i),a,.3*cos(i)],petals ? .026 : .009+.006*((i*.61)%1));
  });
  return {shapes,color:colors[0]!};
}
/** A jar that hangs from 0 by a cord. `holds` is what is in it. */
export function jar(look="",holds=""): Thing {
  const yon=look==="jar-yon", r=.032, high=.082, low=-.122, pieces: Piece[]=[], glass: Piece[]=[];
  const body=turned([[0,0],[r*.85,0],[r,.006],[r,high*.72],[r*.93,high*.84],[r*.74,high*.92],[r*.74,high]],20);
  // The one from Yon has its lid at the bottom.
  glass.push({shape:yon ? at(body,0,low+high,0,[PI,0,0]) : at(body,0,low,0),of:0,color:look==="jar-blue" ? 0x2f7fd0 : 0xdcefe8,shine:holds ? .12 : 0});
  pieces.push({shape:at(turned([[r*.8,0],[r*.82,.002],[r*.82,.014],[r*.7,.018],[0,.018]],18),0,yon ? low+.004 : low+high-.002,0,yon ? [PI,0,0] : [0,0,0]),of:yon ? METAL : WOOD,color:yon ? 0xc69a58 : 0xb78250,size:.06});
  const neck=yon ? low+high-.004 : low+high-.006;
  pieces.push({shape:at(ring(r*.8,.0028,16),0,neck,0,[PI/2,0,0]),of:BRAID,color:0xcdb588},...[-1,1].map(side=>({shape:bent([[side*r*.8,neck,0],[side*r*.62,neck+.026,0],[0,0,0]],.0019,{steps:8,round:4}),of:BRAID,color:0xcdb588})));
  if (!holds) return {pieces,glass};
  const living=LIVING[holds] ?? UNKNOWN, {bits,colors,shine,petals}=living, grows=Boolean(petals ?? living.cap);
  pieces.push({shape:at(turned([[0,0],[r*.84,0],[r*.84,.01],[r*.5,.016],[0,.014]],12),0,low+.004,0),of:FUR,color:0x4d5a3c,size:.05});
  for (let i=0;i<bits;i++) {
    const a=i*2.4, out=r*(.2+.55*((i*.37)%1)), size=.006+.005*((i*.61)%1);
    pieces.push({shape:at(bit(living),out*cos(a),low+.016+(grows ? (petals ? .022 : 0) : .05*((i*.53)%1)),out*sin(a),petals ? [-.7+.5*sin(i),a,0] : [.2*sin(i),a,.2*cos(i)],size),of:PAINT,color:colors[i%colors.length]!,size:4,shine});
  }
  return {pieces,glass};
}

/** The bag for finds, at a hip, that faces along x. `full` is how many slots of finds are in it. */
export function satchel(look="",full=1): Thing {
  const quilted=look==="pack-quilted", fat=.034+.012*min(5,full), of=quilted ? QUILT : CLOTH, color=quilted ? 0xc7808a : 0x7c8459, hide=quilted ? 0x70485a : 0x6b452c, size=quilted ? .15 : .18;
  const body=new RoundedBoxGeometry(fat*2,.17,.225,3,min(fat*2,.17)*.42), pieces: Piece[]=[{shape:at(uneven(body,.03,2),0,-.09,0),of,color,size}];
  // The flap comes over the top and down the outside.
  const flap=smooth(new RoundedBoxGeometry(fat*2+.012,.105,.235,3,.014)), spot=flap.attributes.position!;
  for (let i=0;i<spot.count;i++) if (spot.getX(i)<0) spot.setY(i,max(spot.getY(i),.03)); else spot.setY(i,spot.getY(i)-.018*cos(spot.getZ(i)*12));
  flap.computeVertexNormals();
  pieces.push({shape:at(flap,.002,-.05,0),of:quilted ? QUILT : LEATHER,color:quilted ? 0xe5c1b2 : hide,size});
  pieces.push({shape:at(box(.006,.06,.022),fat+.008,-.115,0),of:LEATHER,color:hide,size:.08},{shape:at(box(.008,.024,.03),fat+.01,-.112,0),of:METAL,color:0xd9ae63});
  // Something always sticks out.
  if (full>1) pieces.push({shape:at(new THREE.CylinderGeometry(.012,.012,.15,8),-.006,.005,-.05,[.5,0,.12]),of:WOOD,color:0xe6d6ae,size:.1});
  if (full>3) pieces.push({shape:at(cut([[0,0],[.022,.02],[.03,.055],[.016,.09],[0,.1],[-.008,.06]],.006),0,-.012,.055,[0,1.3,.2]),of:SAIL,color:0xffffff,size:.2});
  return {pieces};
}
