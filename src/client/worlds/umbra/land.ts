// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What grows and what stands on Umbra. Nothing here has ever needed to look
// good, so all of it is made to listen. Every surface answers a sound.
import * as THREE from "three";
import { blades, leaves } from "../cover.ts";
import { hills, noise, rise, speck } from "../painter.ts";
import type { Cover, Model } from "../painter.ts";
import { crystal, foliage, limb, put, rock, weld } from "../props.ts";
import { echoes, heard, QUIET, X } from "./waves.ts";

const TWO=THREE.DoubleSide;
/** For shapes that bring their own colors. */
export const paint=(extras: THREE.MeshStandardMaterialParameters={},echo=1)=>heard(0xffffff,{vertexColors:true,...extras},echo);
const model=(fill: (group: THREE.Group) => void): Model=>()=>{ const group=new THREE.Group(); fill(group); return group; };

/** The one bare rock, in the middle of the Concert Ground. */
export const ROCK={x:X+300.75,z:60.75};
export const SHARDS={x:X+101,z:-94};
/** Still water between the ring and the giant. No wind blows here that is not somebody's breath. */
export const POND={x:X+27,z:-15.5,level:-.18};
/** How far out in it a point is: 0 in the middle, 1 at the shore. */
export const pondward=(x: number,z: number)=>Math.hypot((x-POND.x)/20,(z-POND.z)/10)+.17*noise(x/5,z/5);

/** A leaf made to hear with: a dish, ribbed inside, with a pale rim that is never quite round. */
export function dish(size: number,deep: number,seed: number,dark: number,bright: number): THREE.BufferGeometry {
  const around=18, rows=5, spots: number[]=[], shades: number[]=[], faces: number[]=[], low=new THREE.Color(dark), high=new THREE.Color(bright), shade=new THREE.Color();
  for (let j=0;j<=rows;j++) for (let i=0;i<=around;i++) {
    const out=j/rows, turn=2*Math.PI*(i%around)/around, frill=1+out*out*(.09*Math.sin(turn*3+seed)+.05*Math.sin(turn*7+seed*2)), wide=size*out*frill;
    const rib=Math.max(0,Math.cos(turn*around/2));
    spots.push(wide*Math.sin(turn),deep*size*(out**1.8)+.02*size*rib*out,wide*Math.cos(turn));
    shade.copy(low).lerp(high,.15+.55*out**3+.3*rib*out).multiplyScalar(j===rows ? 1.25 : 1);
    shades.push(shade.r,shade.g,shade.b);
    if (j<rows && i<around) { const a=j*(around+1)+i, b=a+around+1; faces.push(a,b,a+1, b,b+1,a+1); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

const EARS=[[0x5a2c34,0xd8907a],[0x3f2a48,0xb088b8],[0x5c3a28,0xe0b080]] as const;
const earTree=(seed: number): Model=>model(tree=>{
  const [dark,bright]=EARS[seed-1]!, tall=[4.4,5.6,3.2][seed-1]!, stalk=heard(0x6f5f6e), sway=.3*(seed-2);
  const trunk=(up: number): [number, number, number]=>[sway*Math.sin(up*.7),up,.2*Math.sin(up*.9+seed)];
  put(tree,limb([trunk(-.3),trunk(tall*.35),trunk(tall*.7),trunk(tall)],.21,.05,8,9),stalk);
  for (let i=0;i<4;i++) put(tree,limb([[0,.4,0],[.35*Math.sin(i*1.6),.08,.35*Math.cos(i*1.6)],[.8*Math.sin(i*1.6+.3),-.1,.8*Math.cos(i*1.6+.3)]],.1,.03,5,4),stalk).castShadow=false;
  for (let i=0;i<7+seed;i++) {
    // They have nothing to look at, so they listen, each of them somewhere else.
    const turn=i*2.4+seed, up=tall*(.42+.075*i*(8/(7+seed))), size=(.86-.06*i)*(.8+.4*speck(i,seed)), long=.45+.35*speck(i,seed+2), [x,,z]=trunk(up), ex=x+long*Math.sin(turn), ez=z+long*Math.cos(turn);
    put(tree,limb([[x,up-.15,z],[(x+ex)/2,up+.05,(z+ez)/2],[ex,up+.12,ez]],.05,.03,5,4),stalk).castShadow=false;
    const ear=put(tree,dish(size,.5,i+seed*5,dark,bright),paint({side:TWO,roughness:.7},1.3),ex,up+.12,ez);
    ear.rotation.set(1.1-.5*speck(i,seed+3),turn,0,"YXZ");
    // What it hears runs down a small bone in the middle.
    const way=new THREE.Vector3(0,1,0).applyEuler(ear.rotation), bone=put(tree,new THREE.SphereGeometry(size*.13,7,5),heard(0xf0cfae),ex+way.x*size*.32,up+.12+way.y*size*.32,ez+way.z*size*.32);
    bone.castShadow=false;
  }
});

const BARK=0x4d4356;
/** Moss laid over a bough, as wide as it can reach, with a hem of long and short strands. */
function mantle(radius: number,high: number,drop: number,seed: number,dark: number,bright: number): THREE.BufferGeometry {
  const around=30, spots: number[]=[], shades: number[]=[], faces: number[]=[], low=new THREE.Color(dark), tip=new THREE.Color(bright), shade=new THREE.Color();
  for (let j=0;j<=4;j++) for (let i=0;i<=around;i++) {
    const n=i%around, turn=2*Math.PI*n/around, bulge=1+.16*Math.sin(turn*3+seed)+.09*Math.sin(turn*5+seed*3);
    const [out,up,light]=([[0,1,.75],[.5,.88,.6],[.88,.45,.35],[1,0,.15],[n%2 ? .97 : 1.03,n%2 ? -.12 : -(.5+speck(n,seed)),1]] as const)[j]!;
    spots.push(radius*out*bulge*Math.sin(turn),(j<4 ? high*up+.1*high*Math.sin(turn*4+seed)*out : drop*up),radius*out*bulge*Math.cos(turn));
    shade.copy(low).lerp(tip,Math.max(0,Math.min(1,light+.3*(speck(n,seed+j)-.5))));
    shades.push(shade.r,shade.g,shade.b);
    if (j<4 && i<around) { const a=j*(around+1)+i, b=a+around+1; faces.push(a,b,a+1, b,b+1,a+1); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}
/** One mantle over another. Sound goes in, and does not come out. */
export function mossy(tree: THREE.Group,seed=0) {
  const soft=paint({side:TWO,roughness:1},.3);
  for (let i=0;i<5;i++) {
    const wide=1.5-.2*i, out=i<4 ? .62-.07*i : 0;
    put(tree,mantle(wide,.62,1.15-.12*i,i+seed,0x1d2f36,i%3===1 ? 0x98a284 : 0x78988f),soft,out*Math.sin(i*2.4+seed),2.35+.46*i,out*Math.cos(i*2.4+seed)).rotation.set(.12*Math.cos(i*2.4+seed),0,-.12*Math.sin(i*2.4+seed));
  }
  // A few strands nearly reach the ground.
  for (let i=0;i<5;i++) put(tree,blades({count:4,tall:1.5+.7*speck(i,seed+9),wide:.05,spread:.16,lean:.04,root:0x4a6a68,tip:0xb0c0a4,seed:i}).rotateX(Math.PI),soft,1.15*Math.sin(i*1.26+seed),2.4,1.15*Math.cos(i*1.26+seed)).castShadow=false;
}
const mossTree=(seed: number): Model=>model(tree=>{
  put(tree,limb([[0,-.2,0],[.12*seed,1.2,.1],[-.08,2.4,0],[0,3.4,.1]],.4,.2,9),heard(BARK,{},.35));
  for (let i=0;i<5;i++) put(tree,limb([[0,.7,0],[.5*Math.sin(i*1.3+seed),.16,.5*Math.cos(i*1.3+seed)],[1.2*Math.sin(i*1.3+seed),-.12,1.2*Math.cos(i*1.3+seed)]],.16,.04,5,4),heard(BARK,{},.35)).castShadow=false;
  mossy(tree,seed*7);
});

const cushion=(seed: number): Model=>model(one=>{
  for (let i=0;i<4;i++) put(one,foliage(.36-.06*i,i+seed*9,0x1c3a35,i%2 ? 0x64917c : 0x8c9c68,{flat:.6,cards:22,long:.16}),paint({side:TWO,roughness:1},.3),.42*Math.sin(i*2.4+seed),.05,.42*Math.cos(i*2.4+seed)).castShadow=false;
});

/** Glass that rings. Each one is cut to a note. */
export function shards(wide: number,root: number,tip: number,seed: number,count=8): THREE.Group {
  const one=new THREE.Group(), glass=paint({roughness:.1,emissive:0x1b2560,emissiveIntensity:.6},2.2);
  for (let i=0;i<count;i++) {
    const tall=(i ? .4 : 1.6)+1.2*speck(i,seed+61), turn=i*2.4+seed, away=i ? wide*(.7+.7*speck(i,seed)) : 0;
    put(one,crystal(wide*(i ? .2+.14*speck(i,seed+3) : .36),tall,root,tip),glass,away*Math.sin(turn),-.05,away*Math.cos(turn)).rotation.set(i ? .55*Math.cos(turn) : 0,i,i ? -.55*Math.sin(turn) : 0);
  }
  put(one,rock(wide*1.15,seed+20,{color:0x4a4668,top:0x8a86b0,detail:2}),paint(),0,-.08,0).scale.y=.45;
  return one;
}

const stone=(seed: number): Model=>model(one=>{
  const look=paint(), [wide,high]=([[1,.8],[1.4,.55],[.7,1.25]] as const)[seed-1]!;
  put(one,rock(.9,seed*7+2,{color:0x6a6280,top:0xb4a8bc,cut:.7,detail:3}),look,0,.28,0).scale.set(wide,high,1);
  put(one,rock(.3,seed+44,{color:0x5c5674,top:0xa094ac,detail:1}),look,-.95*wide,.06,.4);
  // Small ears have found the shady side.
  for (let i=0;i<4;i++) {
    const turn=2.4+i*.5, up=.25+.22*i*high;
    put(one,dish(.13+.07*speck(i,seed),.4,i,0x7a4a50,0xe0b8a0),paint({side:TWO},1.6),.86*wide*Math.sin(turn),up,.86*Math.cos(turn)).rotation.set(1.2,turn,0,"YXZ");
  }
});

/** Lava that cooled slowly, and cracked into sixes. */
const column=(seed: number): Model=>model(one=>{
  const look=paint({roughness:.85}), tint=new THREE.Color(), pale=new THREE.Color(0xa49cc0), deep=new THREE.Color(0x47415e);
  let n=0;
  for (let q=-2;q<=2;q++) for (let r=-2;r<=2;r++) {
    const s=-q-r, away=Math.max(Math.abs(q),Math.abs(r),Math.abs(s)), here=speck(q*5+seed,r*7+seed);
    if (away>2 || here<.12*away) continue;
    const tall=Math.max(.25,(2.9-.95*away)*(.6+.75*here)), shape=new THREE.CylinderGeometry(.345,.36,tall+.4,6,4), at=shape.attributes.position!, shades=new Float32Array(3*at.count);
    for (let i=0;i<at.count;i++) {
      // Worn at the top, and banded where it cooled a little at a time.
      const up=at.getY(i)/(tall+.4)+.5, flat=shape.attributes.normal!.getY(i);
      tint.copy(deep).lerp(pale,Math.max(.75*rise(.5,.9,flat),.35*up*(.6+.8*speck(Math.floor(up*4),n))));
      shades.set([tint.r,tint.g,tint.b],3*i);
    }
    shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
    put(one,shape,look,.62*(q+r/2),tall/2-.2,.62*.866*r).rotation.set(.03*(here-.5),0,.03*(speck(r,q)-.5));
    n++;
  }
});

/** Shy little lights. They shine only when something is loud. */
const lamplighter=(seed: number): Model=>model(one=>{
  const stem=heard(0x6a5f70), bulb=heard(0xf2dca0,{roughness:.4},4), hood=paint({side:TWO},1.6);
  for (let i=0;i<4+seed;i++) {
    const turn=i*2.4+seed, out=.09+.13*speck(i,seed), x=out*Math.sin(turn), z=out*Math.cos(turn), tall=.28+.32*speck(i,seed+51), lean=.12;
    put(one,limb([[x,0,z],[x*1.2,tall*.7,z*1.2],[x*(1+lean*4),tall,z*(1+lean*4)]],.012,.007,3,4),stem);
    put(one,new THREE.SphereGeometry(.046,7,5),bulb,x*(1+lean*4),tall-.01,z*(1+lean*4));
    if (seed>1) put(one,leaves({count:4,long:.09,wide:.07,rise:-.3,belly:.6,root:0x5a4a70,tip:0xc0a8d8,seed:i}),hood,x*(1+lean*4),tall+.05,z*(1+lean*4));
  }
  for (const node of one.children) node.castShadow=false;
});

export const plants: Record<string, Model | Model[]>={
  "ear-tree":[earTree(1),earTree(2),earTree(3)],
  "moss-tree":[mossTree(1),mossTree(2)],
  moss:[cushion(1),cushion(4)],
  shard:[()=>shards(.42,0x2f3c98,0xd8e4ff,1),()=>shards(.36,0x5a3c98,0xf0d8ff,4,6),()=>shards(.5,0x2c6a90,0xd0fff4,7,10)],
  stone:[stone(1),stone(2),stone(3)],
  column:[column(1),column(4),column(9)],
  lamplighter:[lamplighter(1),lamplighter(2),lamplighter(3)],
};

/** How dark it is, for whatever has a small light of its own. `index.ts` keeps it. */
export const dusk={value:0};

export function cover(): Cover[] {
  const small=(shape: THREE.BufferGeometry): Model=>()=>new THREE.Group().add(new THREE.Mesh(shape,paint()));
  const many=(fill: (add: (shape: THREE.BufferGeometry) => void) => void): Model=>()=>{ const one=new THREE.Group(); fill(shape=>one.add(new THREE.Mesh(shape,paint()))); return weld(one); };
  const loud=echoes(1.5), dull=echoes(.3);
  /** It answers a sound, and in the dark it also has a little light of its own. */
  const lit: Cover["also"]=shader=>{
    loud(shader);
    shader.uniforms.dusk=dusk;
    shader.fragmentShader="uniform float dusk;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*diffuseColor.rgb*1.5*dusk;");
  };
  /** Not in the water, and not where the snakes sit. */
  const land=(x: number,z: number)=>rise(.94,1.06,pondward(x,z))*rise(18,23,Math.hypot(x-ROCK.x,z-ROCK.z)), walked=(trail: number)=>rise(.9,2.2,trail);
  const shore=(x: number,z: number)=>rise(.9,1,pondward(x,z))*(1-rise(1.15,1.7,pondward(x,z)));
  const quiet=(x: number,z: number)=>1-rise(30,46,Math.hypot(x-QUIET.x,z-QUIET.z)), glassy=(x: number,z: number)=>1-rise(20,36,Math.hypot(x-SHARDS.x,z-SHARDS.z));
  const plain=(x: number,z: number)=>land(x,z)*(1-quiet(x,z))*(1-.8*glassy(x,z));
  const reeds=(seed: number,root: number,tip: number,tall=.5): Model=>many(add=>{
    add(blades({count:9,tall,wide:.022,spread:.15,lean:.22,root,tip,seed}));
    // Each ends in a cup as small as a thimble.
    for (let i=0;i<4;i++) { const turn=i*2.4+seed, out=.05+.1*speck(i,seed), high=tall*(.8+.4*speck(i,seed+1)); add(blades({count:1,tall:high,wide:.014,spread:0,lean:0,root,tip,seed:i+1}).translate(out*Math.sin(turn),0,out*Math.cos(turn))); add(leaves({count:4,long:.055,wide:.05,rise:.62,belly:.7,root:tip,tip:0xf4d8c8,seed:i}).translate(out*Math.sin(turn),high*.9,out*Math.cos(turn))); }
  });
  const cups=(seed: number,dark: number,bright: number): Model=>many(add=>{ for (let i=0;i<4;i++) { const turn=i*2.4+seed, out=.17*Math.sqrt(i); add(leaves({count:6,long:.13*(1-.14*i),wide:.12,rise:.46,belly:.65,root:dark,tip:bright,seed:i+seed}).translate(out*Math.sin(turn),.02,out*Math.cos(turn))); } });
  const fans=(seed: number,dark: number,bright: number): Model=>small(blades({count:13,tall:.34,wide:.05,spread:.05,lean:.75,droop:.05,root:dark,tip:bright,seed}).scale(1,1,.35));
  const crust=(seed: number,dark: number,bright: number): Model=>many(add=>{ add(leaves({count:7,long:.2,wide:.17,rise:.05,belly:.7,root:dark,tip:bright,seed})); add(leaves({count:5,long:.12,wide:.12,rise:.2,belly:.6,root:dark,tip:bright,seed:seed+1}).translate(.02,.015,0)); });
  const star=(seed: number,dark: number,bright: number): Model=>small(blades({count:11,tall:.11,wide:.035,spread:.2,lean:.6,root:dark,tip:bright,seed}));
  const pebbles=(seed: number): Model=>many(add=>{ for (let i=0;i<3;i++) add(rock(.12-.025*i,seed+i,{color:0x6a6280,top:0xb8acc0,detail:i ? 0 : 1}).translate(.19*Math.sin(i*2.1+seed),.02,.19*Math.cos(i*2.1+seed))); });
  const splinters=(seed: number,root: number,tip: number): Model=>many(add=>{ for (let i=0;i<4;i++) { const turn=i*2.4+seed; add(crystal(.03+.02*speck(i,seed),.16+.24*speck(i,seed+1),root,tip).rotateX(.5*Math.cos(turn)).rotateZ(-.5*Math.sin(turn)).translate(.07*Math.sin(turn),0,.07*Math.cos(turn))); } });
  const buds=(seed: number,color: number): Model=>many(add=>{ for (let i=0;i<5;i++) { const turn=i*2.4+seed, out=.05+.1*speck(i,seed), tall=.1+.24*speck(i,seed+1), x=out*Math.sin(turn), z=out*Math.cos(turn); add(blades({count:1,tall,wide:.014,spread:0,lean:.02,root:0x2c3a50,tip:color,seed:1}).translate(x,0,z)); add(new THREE.OctahedronGeometry(.026,0).translate(x,tall,z).setAttribute("color",solid(24,color))); } });
  const patch=(x: number,z: number,wide: number,shift: number)=>noise(x/wide+shift,z/wide);
  return [
    {models:[reeds(1,0x4a3a50,0xc89aa0),reeds(3,0x5a4a3c,0xd8c090,.36),reeds(6,0x3c3a5c,0xa0a0d0,.62)],also:loud,apart:.72,reach:30,sway:.25,sizes:[.6,1.7],where:(x,z,trail)=>Math.max(.8*plain(x,z)*walked(trail)*rise(-.2,.45,patch(x,z,8,0)),.9*shore(x,z))},
    {models:[cups(1,0x7a3a48,0xf0b0a0),cups(4,0x4a3a70,0xc0a8e8),cups(8,0x6a5030,0xe8d098)],also:loud,apart:.95,reach:26,sizes:[.5,1.8],where:(x,z,trail)=>.7*plain(x,z)*rise(.8,1.8,trail)*rise(-.2,.4,patch(x,z,6,30))},
    {models:[fans(2,0x6a2f40,0xe89080),fans(5,0x3a4a70,0x90b8e0)],also:loud,apart:1.6,reach:30,sizes:[.7,2.2],where:(x,z,trail)=>.7*plain(x,z)*walked(trail)*rise(0,.45,patch(x,z,10,-20))},
    {models:[crust(1,0x6a5e3c,0xc4b27c),crust(4,0x5a5074,0xa8a0c8),crust(7,0x5e4440,0xb88c78)],also:loud,apart:1.05,reach:24,sizes:[.5,1.7],where:(x,z,trail)=>.65*plain(x,z)*rise(.7,2,trail)*rise(-.3,.4,hills(x/21+40,z/21,3))},
    {models:[pebbles(1),pebbles(6)],also:loud,apart:1.15,reach:22,sizes:[.5,1.9],where:(x,z,trail)=>.5*land(x,z)*(1-quiet(x,z))*rise(.6,1.2,trail)},
    {models:[splinters(1,0x2f3c98,0xd8e4ff),splinters(4,0x5a3c98,0xf0d8ff)],also:loud,apart:.8,reach:28,sizes:[.6,2],where:(x,z,trail)=>.9*glassy(x,z)*walked(trail)+.12*plain(x,z)*walked(trail)*rise(.2,.5,patch(x,z,7,80))},
    {models:[star(12,0x1c3a35,0x6c9a84),star(15,0x26443a,0x94a870),star(18,0x20403e,0x5c9088),fans(9,0x1c3a35,0x7ca890)],also:dull,apart:.62,reach:24,sizes:[.7,2.2],where:(x,z,trail)=>.9*quiet(x,z)*rise(.7,1.8,trail)},
    // These have a light of their own, and stand wherever the water is near.
    {models:[buds(1,0x58e0c0),buds(4,0x7098ff),buds(7,0xc080ff)],also:lit,apart:.8,reach:34,sway:.2,sizes:[.8,2],where:(x,z,trail)=>.85*shore(x,z)+.3*plain(x,z)*walked(trail)*rise(.15,.5,patch(x,z,9,55))},
  ];
}
function solid(count: number,color: number) {
  const {r,g,b}=new THREE.Color(color);
  return new THREE.Float32BufferAttribute(Array.from({length:count},()=>[r,g,b]).flat(),3);
}
