// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The whistle vine: hollow stems of different lengths, as in an organ. Each
// has knots like a cane, holes with lips like a flute, and a golden trumpet at
// its top, where the wind comes out as a note. In the throat of the tallest
// sits a seed with its tuft already open, and waits for the right wind.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { blade, GREAT, leafy, STALK, stalk, tinted } from "../leaf.ts";
import { phone, rise, speck } from "../painter.ts";

const V=THREE.Vector3, UP=new V(0,1,0);
/** About so far apart are two knots, in meters. */
const KNOT=.62;
/** How many sides a stem has close by. */
const ROUND=phone ? 6 : 8;

interface Stem {
  tall: number; wide: number;
  /** Which way it leans, and how far its top is out, in meters. */
  way: number; lean: number;
  color: THREE.ColorRepresentation;
  holes: number; leaves: number; seed: number;
}

/** A stem without its flower, and where its mouth is. */
export function stem({tall,wide,way,lean,color,holes,leaves,seed}: Stem,fine: boolean) {
  const x=Math.sin(way), z=Math.cos(way), side=(much: number,up: number)=>new V(x*lean*much+.05*Math.sin(up*2+seed)*z,up,z*lean*much-.05*Math.sin(up*2+seed)*x);
  const line=new THREE.CatmullRomCurve3([side(0,-.2),side(.12,tall*.3),side(.42,tall*.65),side(.74,tall*.88),side(1,tall)]);
  const knots=Math.max(2,Math.round(tall/KNOT)), thick=(t: number)=>wide*(1-.32*t);
  // Rings close together at each knot, and one between two knots.
  const rings: { t: number; wide: number; shade: number }[]=[{t:0,wide:wide*1.15,shade:.5}];
  if (!fine) rings.push({t:.5,wide:thick(.5),shade:.95});
  else for (let k=1;k<knots;k++) {
    const t=k/knots, before=t-.5/knots;
    rings.push({t:before,wide:thick(before)*.97,shade:.96});
    for (const [off,swell,shade] of [[-.04,1.02,.9],[0,1.24,.6],[.045,.99,1.12]] as const) rings.push({t:t+off/tall,wide:thick(t)*swell,shade});
  }
  if (fine) rings.push({t:1-.5/knots,wide:thick(1)*.98,shade:1});
  rings.push({t:1,wide:thick(1),shade:1.1});
  const around=fine ? ROUND : 5, spots: number[]=[], ways: number[]=[], places: number[]=[], shades: number[]=[], faces: number[]=[], [px,py,pw,ph]=STALK, tone=new THREE.Color(color), shade=new THREE.Color(), root=new THREE.Color(0x7c6a40);
  rings.forEach((ring,j)=>{
    const at=line.getPointAt(ring.t), along=line.getTangentAt(ring.t), right=new V().crossVectors(along,new V(0,0,1)).normalize(), front=new V().crossVectors(right,along), next=rings[j+1] ?? ring, last=rings[j-1] ?? ring;
    const slope=(next.wide-last.wide)/Math.max(.01,(next.t-last.t)*tall), bounce=ring.t*knots%2;
    shade.copy(tone).lerp(root,.7*(1-rise(0,.28,ring.t))).multiplyScalar(ring.shade);
    for (let i=0;i<=around;i++) {
      const turn=2*Math.PI*i/around, out=right.clone().multiplyScalar(Math.cos(turn)).addScaledVector(front,Math.sin(turn)), way_=out.clone().addScaledVector(along,-slope).normalize();
      out.multiplyScalar(ring.wide).add(at);
      spots.push(out.x,out.y,out.z); ways.push(way_.x,way_.y,way_.z); shades.push(shade.r,shade.g,shade.b);
      // The picture goes up and down again, so that it has no seam at a knot.
      places.push(px+pw*(.06+.88*i/around),py+ph*(.04+.92*(bounce>1 ? 2-bounce : bounce)));
      if (i<around && j<rings.length-1) { const n=j*(around+1)+i, over=n+around+1; faces.push(n,n+1,over, n+1,over+1,over); }
    }
  });
  const body=new THREE.BufferGeometry(), three=(list: number[],size=3)=>new THREE.Float32BufferAttribute(list,size);
  body.setAttribute("position",three(spots)).setAttribute("normal",three(ways)).setAttribute("uv",three(places,2)).setAttribute("color",three(shades)).setIndex(faces);
  const parts=[body], turned=new THREE.Quaternion(), place=new THREE.Matrix4();
  if (fine) for (let k=0;k<holes;k++) {
    // One above the other, as fingers would find them.
    const t=Math.min(.94,(Math.floor(knots*.5)+.32+.36*k)/knots), turn=way+.5+.16*k, out=new V(Math.sin(turn),0,Math.cos(turn)), at=line.getPointAt(t).addScaledVector(out,thick(t)*.9), size=wide/.1;
    parts.push(hole().applyMatrix4(place.compose(at,turned.setFromUnitVectors(UP,out),new V(size,size,size*1.5))));
  }
  for (let k=0;k<leaves;k++) {
    const n=1+(k*2+seed)%Math.max(1,knots-1), at=line.getPointAt(n/knots), old=speck(k,seed+3);
    parts.push(blade({wide:.2+.08*old,long:.62+.3*old,up:.75,arch:1.75,fold:.32,parts:fine ? [2,5] : [1,2],color:new THREE.Color(0xa8d080).lerp(new THREE.Color(0xe8d080),.5*old)}).translate(0,0,thick(n/knots)*.8).rotateY(way+2.2+k*2.5+seed).translate(at.x,at.y,at.z));
  }
  return {parts,mouth:line.getPointAt(1),along:line.getTangentAt(1),wide:thick(1)};
}

/** A small mouth in the bark, with lips all round. It looks along +y. */
function hole() {
  const profile=[[0,.006],[.02,.01],[.027,.026],[.04,.024],[.054,-.012]] as const, shape=new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),8), at=shape.attributes.position!, count=profile.length;
  const dark=new THREE.Color(0x0c1006), lip=new THREE.Color(0xd6cf8a), edge=new THREE.Color(0x8aa056), shades: number[]=[];
  for (let i=0;i<at.count;i++) { const {r,g,b}=i%count<2 ? dark : i%count<4 ? lip : edge; shades.push(r,g,b); }
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  return plainly(shape);
}

/** What has no place in the picture takes the color of a stalk. */
function plainly(shape: THREE.BufferGeometry) {
  const uv=shape.attributes.uv!;
  for (let i=0;i<uv.count;i++) uv.setXY(i,.87,.25);
  return shape;
}

/** A flower to sing through: a narrow throat, and a wide lip in five waves. It has the skin of a golden leaf. */
export function trumpet(around=30): THREE.BufferGeometry {
  const line=[[.1,0],[.115,.1],[.14,.2],[.19,.3],[.29,.38],[.41,.41],[.44,.39]];
  const shape=new THREE.LatheGeometry((around>10 ? line : [line[0],line[3],line[6]]).map(one=>new THREE.Vector2(...one!)),around), at=shape.attributes.position!, uv=shape.attributes.uv!, shades: number[]=[];
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), far=Math.hypot(x,z), out=rise(.15,.42,far), turn=Math.atan2(x,z), wave=Math.cos(5*turn);
    at.setXYZ(i,x*(1+.13*out*wave),y-.07*out*(1-wave),z*(1+.13*out*wave));
    // Each of the five is half a leaf and its mirror, so that the veins run out to its lip.
    const petal=Math.abs(((turn/(2*Math.PI)*5+5.5)%1)-.5)*2;
    uv.setXY(i,GREAT[2]*(.5+.4*petal),.3+.5*rise(.1,.44,far));
    // Dark down in the throat, and bright at the lip.
    const light=.5+.85*rise(.1,.34,far);
    shades.push(light,light*(.8+.2*out),light*(.55+.35*out));
  }
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.computeVertexNormals();
  return shape;
}

/** A seed in a throat, with its tuft open. It looks along +y. */
function seed(fine: boolean) {
  const body=plainly(tinted(new THREE.LatheGeometry([[0,-.1],[.03,-.05],[.045,.02],[.03,.08],[0,.12]].map(([x,y])=>new THREE.Vector2(x!,y!)),fine ? 8 : 4),0xa86a3c));
  const threads=Array.from({length:fine ? 13 : 5},(_,i)=>blade({wide:.05,long:.36+.08*speck(i,2),up:1.42-.3*speck(i,4),arch:.75,fold:.2,parts:[1,3],color:new THREE.Color(0xfff4d8).multiplyScalar(1.35)}).translate(0,.1,.01).rotateY(i*2.4));
  return [body,...threads];
}

/** The body of a seed, .5 m high with its tip up: ten ribs, and brown where it held on to its flower. */
export function seedBody(): THREE.BufferGeometry {
  const body=new THREE.LatheGeometry([[0,-.09],[.05,-.05],[.1,.03],[.115,.11],[.09,.2],[.045,.27],[.02,.33],[0,.4]].map(([x,y])=>new THREE.Vector2(x!,y!)),20), at=body.attributes.position!, shades: number[]=[];
  for (let i=0;i<at.count;i++) {
    const y=at.getY(i), groove=Math.cos(10*Math.atan2(at.getX(i),at.getZ(i))), rib=1+.07*groove, top=rise(.2,.3,y), deep=1+.12*groove;
    at.setX(i,at.getX(i)*rib); at.setZ(i,at.getZ(i)*rib);
    shades.push((2.1*(1-top)+.5*top)*deep,(1.55*(1-top)+.32*top)*deep,((.85+.3*(1-rise(-.05,.1,y)))*(1-top)+.16*top)*deep);
  }
  body.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  body.computeVertexNormals();
  return body;
}

let loose: THREE.BufferGeometry | undefined;
/**
 * One that has let go, about half a meter long. Here seeds fall up, so its
 * hairs hang below, where the air comes from. It shines, to be seen from afar.
 */
export function looseSeed(): THREE.Mesh {
  if (!loose) {
    const parts=[plainly(seedBody())], white=new THREE.Color(0xfff2d4).multiplyScalar(1.5);
    for (let i=0;i<15;i++) {
      const turn=i*2.4, lean=.32+.42*speck(i,2), long=.36+.12*speck(i,3), way=(part: THREE.BufferGeometry)=>part.translate(0,-.05,0).rotateY(turn);
      const x=Math.sin(lean)*long, y=-Math.cos(lean)*long;
      parts.push(way(blade({wide:.022,long,up:lean-Math.PI/2,arch:-.25,fold:.2,parts:[1,3],color:white}).translate(0,0,.03)));
      // Each ends in a small star.
      for (let k=0;k<4;k++) parts.push(blade({wide:.035,long:.1,up:.5,arch:.4,fold:.2,parts:[1,1],color:white}).rotateY(k*1.57).translate(0,y-.05,x+.03).rotateY(turn));
    }
    loose=mergeGeometries(parts);
  }
  const one=new THREE.Mesh(loose,leafy());
  // On a phone a shadow for each costs more than it shows.
  one.castShadow=!phone;
  return one;
}

function grown(fine: boolean) {
  const parts: THREE.BufferGeometry[]=[], place=new THREE.Matrix4(), turned=new THREE.Quaternion();
  for (let i=0;i<5;i++) {
    const way=i*1.26, tall=1.5+.62*i, own=stem({tall,wide:.088+.006*i,way,lean:.16+.07*i*speck(i,3),color:i%2 ? 0xb4cc7c : 0x94b868,holes:2,leaves:fine ? 1+i%2 : 1,seed:i},fine);
    const flower=[trumpet(fine ? 2*ROUND-1 : 8)];
    if (i===4) flower.push(...seed(fine).map(one=>one.scale(1.5,1.5,1.5).translate(0,.24,0)));
    // It opens outward, and a little to the sky.
    const looks=own.along.clone().addScaledVector(new V(Math.sin(way),0,Math.cos(way)),.45).normalize(), size=own.wide/.1*.92;
    place.compose(own.mouth.clone().addScaledVector(own.along,-.03),turned.setFromUnitVectors(UP,looks),new V(size,size,size));
    parts.push(...[...own.parts,...flower.map(one=>one.applyMatrix4(place))].map(one=>one.translate(.27*Math.sin(way),0,.27*Math.cos(way))));
  }
  // It climbs its own stems, for want of anything taller.
  if (fine) for (const [turns,out,high,from] of [[2.2,.44,2.3,0],[1.7,.4,3,2.6]] as const)
    parts.push(stalk(Array.from({length:13},(_,k)=>{ const t=k/12, a=from+turns*6.283*t, r=out*(1-.2*t)+.03*Math.sin(k*2.1); return [r*Math.sin(a),-.05+high*t,r*Math.cos(a)]; }),.026,.007,{around:4,steps:26,color:0xa89a5c}));
  // Broad leaves at its foot, the older ones lower.
  for (let i=0;i<(fine ? 9 : 5);i++) {
    const old=i%3;
    parts.push(blade({wide:.3+.06*old,long:.7+.16*old,up:1.1-.33*old,arch:1.2+.2*old,fold:.4,parts:fine ? [3,5] : [1,3],color:new THREE.Color(0x8cc070).lerp(new THREE.Color(0xf0c878),.4*old*speck(i,5))}).translate(0,.02,.22).rotateY(i*2.4+.5));
  }
  return mergeGeometries(parts);
}

// No picture on the website yet: plume-vine. See NOT_YET in tools/pictures/shots.mjs.
/** The whole plant, and a simpler one to draw from far away. */
export function whistleVine(): THREE.Object3D {
  const [near,far]=[true,false].map(fine=>new THREE.Group().add(new THREE.Mesh(grown(fine),leafy()))) as [THREE.Group, THREE.Group];
  near.userData.far=far;
  return near;
}
