// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where Hither ends: at a hedge, on three sides, and on the fourth at the sea,
// which was there before the hedge. It is very old, and nobody has cut it for a
// while. Behind it lies a field, and then somebody else's hedge.
import * as THREE from "three";
import { leaves } from "../cover.ts";
import { ragged } from "../ends.ts";
import type { Ends } from "../ends.ts";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Model, Painter } from "../painter.ts";
import { painted, put } from "../props.ts";
import { rework } from "../../rework.ts";

const HEDGED=["west","east","north"] as const, seed={west:3,east:8,north:13,south:1};
/** It stops at the beach. */
const dry=(along: number,side: string)=>side==="north" || along<83 ? 1 : 0;

export const ends: Ends={
  rise(side,out,along) {
    if (side==="south") return 0;
    const land=side==="north" ? 1 : 1-rise(70,92,along);
    return land*(.9*rise(.2,2.4,out)*ragged(along,seed[side])+5.5*ragged(along,seed[side]+2)*rise(6,46,out));
  },
  rows:[
    {kind:"hedge",sides:HEDGED,out:2,wander:.35,apart:4.3,sizes:[.92,1.22],wide:1.1,faces:true,where:dry},
    {kind:"hedge",sides:HEDGED,out:29,wander:1.5,apart:5,sizes:[1,1.4],wide:1.1,faces:true,where:dry},
    // A phone has enough to do with those inside.
    ...(phone ? [] : [{kind:"willow",sides:HEDGED,out:15,wander:6,apart:33,sizes:[1,1.5] as [number, number],wide:1,where:dry}]),
  ],
  grows:.6,
};

/** How long a piece of hedge is. The next one starts inside it, so that no gap shows. */
const LONG=5.9, DARK=new THREE.Color(0x24503f), BRIGHT=new THREE.Color(0x6fae80), YOUNG=new THREE.Color(0xa9cf86);

/** As far round it as `s` says, from 0 at one foot over the top to 1 at the other, in even steps. */
const across=(s: number): number=>s<.4 ? Math.asin((2.35*s)**1.82)/Math.PI : s>.6 ? 1-across(1-s) : THREE.MathUtils.mapLinear(s,.4,.6,.351,.649);
/** Leaves are bright on both sides, as thin ones are. The card would take the light from below for those that somebody sees from below. */
const thin=()=>rework(painted({side:THREE.DoubleSide}),"thin leaves",shader=>{
  shader.fragmentShader=shader.fragmentShader.replace("#include <normal_fragment_begin>",THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0","1.0"));
});

/** One piece of hedge: a thick, uneven bank of leaves down to the ground, in one mesh. `steps` and `rows` say how fine the bank is, and `sprigs` how many leaves stand out of it, each `long`. */
function thicket(seed: number,{steps,rows,sprigs,long}: { steps: number; rows: number; sprigs: number; long: number }) {
  const spots: number[]=[], ways: number[]=[], shades: number[]=[], faces: number[]=[], shade=new THREE.Color();
  /** A place on it: `u` is along the hedge, and `v` goes from one foot over the top to the other. */
  const at=(u: number,v: number)=>{
    const x=(u-.5)*LONG, side=Math.cos(Math.PI*v), up=Math.sin(Math.PI*v), round=Math.sqrt(Math.max(0,1-(2*u-1)**4));
    const swell=(.74+.26*round)*(1+.2*noise(x*1.15+seed*9,v*4.3)+.11*noise(x*2.9,v*9+seed*5));
    return new THREE.Vector3(x,up**.55*(2.75+.4*noise(x*.7+seed*4,.5))*swell-.8,Math.sign(side)*Math.abs(side)**.6*1.02*swell*(.3+.7*round));
  };
  const color=(high: number,more: number)=>{ shade.copy(DARK).lerp(BRIGHT,Math.max(0,Math.min(1,.2+.31*high+more))); return shade; };
  for (let i=0;i<=steps;i++) for (let k=0;k<=rows;k++) {
    const u=i/steps, v=across(k/rows), spot=at(u,v), side=Math.cos(Math.PI*v);
    spots.push(...spot);
    ways.push(.35*noise(spot.x*2.1,v*7+seed),.25+.9*Math.sin(Math.PI*v),side*1.1);
    color(spot.y,.3*noise(spot.x*1.7+seed,v*6)-.12).toArray(shades,shades.length);
    if (i<steps && k<rows) { const a=i*(rows+1)+k, b=a+rows+1; faces.push(a,b,a+1, b,b+1,a+1); }
  }
  const out=new THREE.Vector3(), aside=new THREE.Vector3(), tip=new THREE.Vector3();
  for (let i=0;i<sprigs;i++) {
    const v=across(.1+.8*speck(i,seed+21)), spot=at(.02+.96*((i*.618)%1),v), first=spots.length/3, size=long*(.65+.8*speck(i,seed+22)), young=speck(i,seed+23)>.8;
    // On the sides they hang over each other like shingles, and on top they stand up. Some have shot up since somebody last cut them.
    const side=Math.cos(Math.PI*v), top=1-Math.abs(side);
    out.set(1.5*(speck(i,seed+24)-.5),young ? 1.1+top : 1.5*top-.75,(young ? .6 : .5)*side).normalize();
    aside.set(1,.8*(speck(i,seed+25)-.5),-out.x).normalize().multiplyScalar(size*.3);
    tip.copy(out).multiplyScalar(size*(young ? 1.5 : 1));
    for (const [along,wide] of [[-.25,0],[.45,-1],[.45,1],[1.2,0]] as const) {
      const y=spot.y+tip.y*along+aside.y*wide;
      spots.push(spot.x+tip.x*along+aside.x*wide,y,spot.z+tip.z*along+aside.z*wide);
      ways.push(.7*(speck(i,seed+26)-.5)+.25*wide,.35+top+.5*(speck(i,seed+28)-.5),side);
      color(y,.1+.25*along+.3*(speck(i,seed+27)-.5));
      if (young) shade.lerp(YOUNG,.35+.4*along);
      shade.toArray(shades,shades.length);
    }
    faces.push(first,first+1,first+2, first+1,first+3,first+2);
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.normalizeNormals();
  return {shape,at};
}

const hedge=(seed: number): Model=>()=>{
  const leafy=thin(), whole=new THREE.Group(), plain=new THREE.Group();
  const {shape,at}=thicket(seed,{steps:phone ? 10 : 16,rows:phone ? 7 : 10,sprigs:phone ? 110 : 260,long:.36});
  put(whole,shape,leafy);
  // Something is in flower on both sides, as in every old hedge.
  for (let i=0;i<(phone ? 7 : 14);i++) {
    const v=across((i%2 ? .27 : .73)+.2*(speck(i,seed+41)-.5)), spot=at(.05+.9*speck(i,seed+42),v), side=Math.cos(Math.PI*v);
    put(whole,leaves({count:5,long:.13,wide:.1,rise:.35,root:0xfff6d8,tip:i%3 ? 0xf6fbff : 0xb8d4ff,seed:i}),leafy,spot.x,spot.y,spot.z+.16*side).rotation.set(side>0 ? .9 : -.9,0,0);
  }
  put(plain,thicket(seed,{steps:7,rows:5,sprigs:26,long:.6}).shape,leafy);
  whole.userData.far=plain;
  return whole;
};
export const endModels: Painter["models"]={hedge:[hedge(1),hedge(2),hedge(3)]};
