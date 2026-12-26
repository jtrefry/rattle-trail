// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A crack in very old ice. It is open where a rope goes down, runs out thin at
// both ends, and on the far side the ice has been pushed up and hangs over.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Ledge } from "../api.ts";
import { between, rings } from "./ledge-rocks.ts";
import { hills, noise, phone, rise, speck } from "./painter.ts";

/** Straight lines from one point to the next, all the way round: how ice breaks. */
const jagged=(turn: number,points: number,seed: number)=>{
  const at=(turn/(2*Math.PI)%1+1)%1*points, i=Math.floor(at), part=at-i;
  return (speck(i,seed)*(1-part)+speck((i+1)%points,seed)*part)*2-1;
};

/** How far the ground of the world is cut away round a hole. Beyond this it goes on. */
const CUT=.95;

/** Snow or sand that thins out into whatever the ground is, so that no hole has a ring round it. */
export function apron({wide}: Ledge,color: number,seed: number,reach=2.1): THREE.BufferGeometry {
  const around=phone ? 90 : 150, spots: number[]=[], shades: number[]=[], faces: number[]=[], shade=new THREE.Color(), rows=phone ? 8 : 12;
  for (let row=0;row<=rows;row++) for (let i=0;i<=around;i++) {
    const turn=2*Math.PI*(i%around)/around, sin=Math.sin(turn), cos=Math.cos(turn), part=row/rows;
    const far=reach*(.62+.42*noise(sin*2.3+seed,cos*2.3)+.3*noise(sin*7,cos*7+seed)), out=wide+CUT-.12+Math.max(.3,far)*part;
    spots.push(out*sin,.035*(1-part)+.012,out*cos);
    shade.set(color).multiplyScalar(.9+.1*noise(out*sin*2,out*cos*2));
    // Ragged where it ends, as snow is that has lain for a while.
    shades.push(shade.r,shade.g,shade.b,row===0 ? 1 : row===rows ? 0 : Math.max(0,Math.min(1,4*(.72-part+.4*hills(out*sin*1.9,out*cos*1.9+seed,3)))));
    if (row<rows && i<around) { const a=row*(around+1)+i, b=a+around+1; faces.push(a,b,a+1, a+1,b,b+1); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,4));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

const SNOW=0xf1f7fb, FIRN=0xb9dcec, OLD=0x5aa6cf, DEEP=0x1f689c;

export function crevasse({wide,high}: Ledge,seed: number,side: number) {
  const down=-high, around=phone ? 128 : 200;
  /** How far round toward the far side this is, from 0 to 1. */
  const far=(turn: number)=>rise(1.75,2.5,Math.abs(between(turn,side))), near=(turn: number)=>1-rise(.2,.55,Math.abs(between(turn,side)));
  /** Where the ice breaks off. */
  const edge=(turn: number)=>{
    const off=Math.abs(between(turn,side)), ends=.42*Math.exp(-(((off-1.5)/.32)**2));
    return wide+.1+ends*1.2-far(turn)*(1.25+.5*noise(turn*2,seed))+(1-near(turn))*(.24*jagged(turn,31,seed)+.1*jagged(turn,83,seed+1));
  };
  /** How high it has been pushed up. */
  const lifted=(turn: number)=>.07+far(turn)*(.42+.4*speck(Math.floor(turn*2.2),seed+2)+.14*jagged(turn,40,seed+3))+.12*(1-near(turn))*Math.max(0,jagged(turn,17,seed+4));
  const lip=[1,.78,.5,.22,.06,0], walls=phone ? 18 : 32, depth=(row: number)=>down*(row/walls)**1.25;
  const beds=Array.from({length:40},(_,i)=>speck(i,seed+5));
  const bedAt=(turn: number,y: number)=>{ const at=-y/.6+.6*noise(Math.sin(turn)*1.5+seed,Math.cos(turn)*1.5)+4; return {i:Math.floor(at),part:at-Math.floor(at)}; };
  // Snow lies on all of it that is not steep.
  const snow=rings(lip.length-1,around,(turn,row)=>{
    const from=edge(turn), top=lifted(turn), part=lip[row]!, out=from+(wide+CUT-from)*part;
    return [out,(top+.05*hills(out*Math.sin(turn)*1.6,out*Math.cos(turn)*1.6,2)*(1-part))*(1-rise(.1,1,part))-(row===lip.length-1 ? .06 : 0)+.02+.028*part];
  },(shade,turn,_,out,row)=>{ shade.set(SNOW).multiplyScalar(.93+.07*noise(out*Math.sin(turn)*2,out*Math.cos(turn)*2)).lerp(cold.set(FIRN),row>lip.length-3 ? .45 : 0); });
  const wall=rings(walls,around,(turn,row)=>{
    const from=edge(turn), top=lifted(turn), deep=depth(row), {i}=bedAt(turn,-deep), back=rise(.5,3.4,deep)*(1-near(turn));
    // Under the edge it goes back, as far as there is room to walk.
    const out=from*(1-back)+(wide+.34)*back+(1-near(turn))*(.13*(beds[i%40]!-.5)+.16*jagged(turn+.05*noise(deep,seed),46,seed+7)*Math.min(1,deep))-.02;
    return [deep>down-2.1 ? Math.max(out,wide+.08) : out,-deep+Math.max(0,top-.03)*(1-Math.min(1,deep/.5))];
  },(shade,turn,y)=>{
    const {i,part}=bedAt(turn,y), deep=-y/down;
    shade.set(FIRN).lerp(cold.set(OLD),rise(.04,.4,deep)).lerp(cold.set(DEEP),rise(.35,1,deep));
    // Every winter is a pale bed, and every summer a dark line under it.
    shade.multiplyScalar((.86+.26*beds[i%40]!)*(part<.2 ? .74 : 1)*(1+.12*jagged(turn,46,seed+7)));
    if (beds[(i+3)%40]!>.9) shade.lerp(cold.set(0x4d4a44),.35);
    // Where ropes and boots have been, it is scraped white.
    shade.lerp(cold.set(SNOW),.42*near(turn)*(1-rise(.25,.38,Math.abs(between(turn,side))))*(.4+.6*rise(-.2,.5,noise(turn*60,y*2.2))));
  },{crease:.5});
  const floor=rings(6,around>>1,(turn,row)=>{
    const out=(wide+.5)*(1-row/6);
    return [out,high+.05+.05*hills(out*Math.sin(turn)*.9+seed,out*Math.cos(turn)*.9,2)+(row ? 0 : .3)];
  },(shade,turn,_,out)=>{ shade.set(SNOW).lerp(cold.set(OLD),.5*rise(-.1,.6,noise(out*Math.sin(turn)*.9,out*Math.cos(turn)*.9+seed))*rise(wide*.98,wide*.5,out)); },{flat:true});
  // Icicles, wherever it hangs over.
  const icicles: THREE.BufferGeometry[]=[];
  for (let i=0;i<(phone ? 40 : 90);i++) {
    const turn=side+.7+(2*Math.PI-1.4)*speck(i,seed+10), long=.12+(.2+.75*far(turn))*speck(i,seed+11)**2, out=edge(turn)+.05+.12*speck(i,seed+12), thick=.018+.03*long;
    icicles.push(new THREE.ConeGeometry(thick,long,5,2).rotateX(Math.PI).translate(out*Math.sin(turn),lifted(turn)-.1-long/2,out*Math.cos(turn)));
  }
  // Ice breaks in long pieces, up and down.
  const ways=wall.attributes.uv!;
  for (let i=0;i<ways.count;i++) ways.setXY(i,ways.getX(i)*1.3,ways.getY(i)*.3);
  return {snow,wall,floor,icicles:mergeGeometries(icicles),fissures:fissures(wide,seed,side)};
}
const cold=new THREE.Color();

/** Where the crack runs on, thinner and thinner, with a little snow along both edges. */
function fissures(wide: number,seed: number,side: number) {
  const dark: number[]=[], snow: number[]=[], inks: number[]=[], faces: number[]=[], steps=16;
  const line=(turn: number,from: number,long: number,half: number,which: number,x=(wide+from)*Math.sin(turn),z=(wide+from)*Math.cos(turn))=>{
    const start=dark.length/3;
    for (let k=0;k<=steps;k++) {
      const part=k/steps, thin=half*(1-part)**.8*(.75+.5*speck(k,which+seed)), cos=Math.cos(turn), sin=Math.sin(turn), y=.055*(1-part)+.016;
      for (const [out,list,up] of [[thin,dark,.006],[thin+.05+.2*speck(k,which+seed+1),snow,0]] as const)
        list.push(x+out*cos,y+up,z-out*sin, x-out*cos,y+up,z+out*sin);
      inks.push(1,1,1,.95*(1-part),1,1,1,.95*(1-part));
      if (k<steps) { const a=start+2*k; faces.push(a,a+1,a+2, a+1,a+3,a+2); }
      turn+=1.1*(speck(k,which+seed+2)-.5);
      x+=long/steps*Math.sin(turn);
      z+=long/steps*Math.cos(turn);
      if (k===5 && which<2) line(turn+(which ? .7 : -.6),0,long*.4,half*.5,which+4,x,z);
    }
  };
  line(side+1.5,.42,6.5,.15,0);
  line(side-1.52,.42,5.2,.13,1);
  line(side+2.6,.9,2.4,.07,2);
  line(side-2.4,.9,3,.08,3);
  const shape=(spots: number[],shades?: number[])=>{
    const one=new THREE.BufferGeometry();
    one.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    if (shades) one.setAttribute("color",new THREE.Float32BufferAttribute(shades,4));
    one.setIndex(faces);
    one.computeVertexNormals();
    return one;
  };
  return {dark:shape(dark),snow:shape(snow,inks)};
}

/** What stood round a hole when it lay under a sea: round heads with a maze on them, flat tables, and bunches of pipes. All of it is bleached now. */
export function reef({wide}: Ledge,seed: number,side: number): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[]=[], shade=new THREE.Color(), at=new THREE.Vector3(), many=phone ? 14 : 24, fine=phone ? 14 : 26;
  const bleached=[0xf0e4cf,0xe3c6b4,0xd9d6c4,0xe8d3a8].map(one=>new THREE.Color(one));
  const piece=(shape: THREE.BufferGeometry,color: (at: THREE.Vector3) => number,from: THREE.Color)=>{
    const spots=shape.attributes.position!, shades: number[]=[];
    for (let k=0;k<spots.count;k++) { shade.copy(from).multiplyScalar(1.7*color(at.fromBufferAttribute(spots,k))); shades.push(shade.r,shade.g,shade.b); }
    shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
    shape.deleteAttribute("uv");
    pieces.push(shape.index ? shape.toNonIndexed() : shape);
    return pieces.at(-1)!;
  };
  for (let i=0;i<many;i++) {
    // In threes, as things grow, and never where somebody comes to climb.
    const bunch=Math.floor(i/3), turn=side+.62+(2*Math.PI-1.24)*(bunch+.2+.6*speck(bunch,seed))/Math.ceil(many/3)+.24*(i%3-1), out=wide+1.02+.95*speck(i,seed+1)**1.6, x=out*Math.sin(turn), z=out*Math.cos(turn), from=bleached[(i+bunch)%4]!, kind=(i+bunch)%3, size=.2+.3*speck(i,seed+2);
    if (kind===0) {
      const head=new THREE.SphereGeometry(1,fine,Math.round(fine*.6),0,2*Math.PI,0,1.75), spots=head.attributes.position!;
      const maze=(p: THREE.Vector3)=>Math.abs(Math.sin(9*p.x+3.5*noise(p.x*3+i,p.z*3)+2.5*noise(p.y*4,p.z*4+i))*Math.cos(3*p.z+2*noise(p.z*3,p.x*3+i)));
      for (let k=0;k<spots.count;k++) { at.fromBufferAttribute(spots,k); const by=size*(1+.12*maze(at)+.15*noise(at.x*1.5+i,at.z*1.5)); spots.setXYZ(k,at.x*by,at.y*by*.78,at.z*by); }
      head.computeVertexNormals();
      piece(head,p=>(.62+.42*maze(p.clone().divideScalar(size)))*(.6+.4*Math.min(1,p.y/size*2+.3)),from).translate(x,0,z);
    } else if (kind===1) {
      // A table, on a short leg.
      const table=new THREE.LatheGeometry([[.02,0],[.16,.02],[.1,.3],[.2,.52],[.8,.68],[1.02,.72],[1,.77],[.6,.72],[.02,.68]].map(([r,y])=>new THREE.Vector2(r!,y!)),fine), spots=table.attributes.position!;
      for (let k=0;k<spots.count;k++) { at.fromBufferAttribute(spots,k); const a=Math.atan2(at.x,at.z), far=Math.hypot(at.x,at.z), by=size*1.5*(1+.2*far*noise(3*Math.sin(a)+i,3*Math.cos(a))); spots.setXYZ(k,at.x*by,at.y*size*1.1+.1*size*far*noise(a*2,i),at.z*by); }
      table.computeVertexNormals();
      piece(table,p=>(.55+.5*Math.min(1,p.y/size))*(.9+.2*noise(p.x*30,p.z*30)),from).rotateX(.24*(speck(i,seed+3)-.5)).rotateY(i).translate(x,-.02,z);
    } else for (let k=0;k<7;k++) {
      const tall=size*(.7+1.5*speck(k,seed+i)), thick=size*(.13+.1*speck(k,seed+i+1)), a=k*2.4, off=size*.34*Math.sqrt(k);
      const pipe=new THREE.LatheGeometry([[thick*.8,-.1],[thick*.82,tall*.5],[thick,tall*.95],[thick*1.02,tall],[thick*.66,tall*.99],[thick*.5,tall*.8]].map(([r,y])=>new THREE.Vector2(r,y)),phone ? 6 : 9);
      piece(pipe,p=>(.5+.6*Math.max(0,p.y/tall))*(Math.hypot(p.x,p.z)<thick*.6 ? .3 : 1),from).rotateX(.3*Math.cos(a)).rotateZ(-.3*Math.sin(a)).translate(x+off*Math.sin(a),0,z+off*Math.cos(a));
    }
  }
  return mergeGeometries(pieces);
}
