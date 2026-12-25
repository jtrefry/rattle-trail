// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Trees as tall as towers, and everything that holds on to them.
import * as THREE from "three";
import { blades, leaves } from "../cover.ts";
import { hills, noise, rise, speck } from "../painter.ts";
import type { Cover, Model } from "../painter.ts";
import { foliage, limb, lump, matte, painted, put, rock, weld } from "../props.ts";
import { ROOF, SNOW, stray } from "./ground.ts";

const TWO=THREE.DoubleSide;
const bark=painted({roughness:.95}), stem=matte(0x7d7a4a);
/** Leaves with the sun behind them, seen from below. */
const canopy=painted({side:TWO,emissive:0x3c5a16,emissiveIntensity:.34});
/** And with the sun on them. */
const sunny=painted({side:TWO,emissive:0x1d3a0c,emissiveIntensity:.3});

const model=(fill: (group: THREE.Group) => void): Model=>()=>{ const group=new THREE.Group(); fill(group); return group; };
const small=(shape: THREE.BufferGeometry): Model=>()=>new THREE.Group().add(new THREE.Mesh(shape,painted()));

const WOOD=new THREE.Color(0x7a5a3c), GROOVE=new THREE.Color(0x33241a), MOSSY=new THREE.Color(0x5f7a30);

/** A trunk from under the ground up, with a foot that spreads out, furrows in its bark, and moss as high as the damp climbs. */
export function column(high: number,foot: number,top: number,seed: number,around=20): THREE.BufferGeometry {
  const shape=new THREE.CylinderGeometry(1,1,high+3,around,11,true), at=shape.attributes.position!, shades=new Float32Array(3*at.count), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    // More rings near the ground, where people look.
    const share=Math.max(0,(at.getY(i)+high/2+1.5)/(high+3))**1.7, up=share*(high+3)-3, turn=Math.atan2(at.getX(i),at.getZ(i));
    const flare=Math.exp(-Math.max(0,up)/2.6), wide=(foot*(1-share)+top*share)*(.8+.2*flare);
    const twist=turn+up*.012*(seed%2 ? 1 : -1), deep=.5+.5*Math.cos(twist*around/2+seed);
    const furrow=1+.07*deep+.07*Math.cos(turn*3+seed)+.24*flare*Math.cos(turn*5+seed);
    at.setXYZ(i,wide*furrow*Math.sin(turn),up,wide*furrow*Math.cos(turn));
    shade.copy(GROOVE).lerp(WOOD,.25+.6*deep+.25*noise(turn*2+seed,up/3)).lerp(MOSSY,.85*(1-rise(2,11,up+4*noise(turn*1.7+seed,up/4)))*rise(-.5,.5,Math.cos(turn+seed)));
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  return shape;
}

/** Roots that stand out like walls, as tall trees on thin soil need. */
function buttresses(tree: THREE.Group,foot: number,seed: number,count=5) {
  for (let i=0;i<count;i++) {
    const turn=6.283*(i+.6*speck(i,seed))/count, out=foot*(1.5+.8*speck(i,seed+1)), sway=.4*(speck(i,seed+2)-.5), way=(far: number,up: number,aside=0): [number, number, number]=>[far*Math.sin(turn+aside),up,far*Math.cos(turn+aside)];
    put(tree,limb([way(foot*.35,foot*1.9),way(foot*.98,foot*.55),way(out,.25,sway),way(out*1.6,-.5,sway*1.6)],foot*.24,foot*.07,5,6),matte(0x5f4730));
  }
}

/** A spray of leaves, seen mostly from below: thin and bright at the rim, and ragged all round. */
function spray(radius: number,seed: number,dark: number,bright: number,sag=.2,points=13): THREE.BufferGeometry {
  const spots=[0,radius*sag*.6,0], shades: number[]=[], faces: number[]=[], low=new THREE.Color(dark), high=new THREE.Color(bright), shade=low.clone();
  shades.push(shade.r,shade.g,shade.b);
  for (let i=0;i<points;i++) for (const [out,k] of [[.6,0],[.72+.5*speck(i,seed),1]] as const) {
    const turn=6.283*(i+.5*k)/points;
    spots.push(radius*out*Math.sin(turn),-radius*sag*out*out+radius*.14*(speck(i,seed+k+2)-.5),radius*out*Math.cos(turn));
    shade.copy(low).lerp(high,.3+.6*k*speck(i,seed+5)+.15*k);
    shades.push(shade.r,shade.g,shade.b);
  }
  for (let i=0;i<points;i++) {
    const here=1+2*i, next=1+2*((i+1)%points);
    faces.push(0,here,next, here,here+1,next);
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

const GREENS=[[0x24401a,0x86ac3c],[0x1e3a20,0x5f9436],[0x2f4a18,0xa3b848]] as const;

/** Boughs in tiers, each with a floor of leaves: a forest on top of a forest. */
function tiers(tree: THREE.Group,from: number,count: number,gap: number,long: number,seed: number) {
  for (let tier=0;tier<count;tier++) for (let k=0;k<4;k++) {
    const turn=k*1.57+tier*.8+.5*speck(k,seed+tier), up=from+gap*tier+3*speck(k,tier+seed), reach=long*(.65+.55*speck(tier,k+seed));
    const way=(far: number,high: number): [number, number, number]=>[Math.sin(turn)*far,high,Math.cos(turn)*far];
    put(tree,limb([way(0,up-.8),way(reach*.5,up+.5),way(reach,up+.2)],.5,.1,5,4),matte(0x5a422c)).castShadow=false;
    for (let j=0;j<3;j++) {
      const out=reach*(.5+.3*j), side=(j-1)*2.6, green=GREENS[(j+k+seed)%3]!;
      const leaf=put(tree,spray(3.4+1.8*speck(k+j,tier+seed),tier*17+k*5+j+seed*31,green[0],green[1]),canopy,Math.sin(turn)*out+Math.cos(turn)*side,up+1.1+.7*j-.6*(j%2),Math.cos(turn)*out-Math.sin(turn)*side);
      leaf.rotation.set(.24*(speck(j,k+seed)-.5),turn,.24*(speck(k,j+seed)-.5));
      leaf.castShadow=leaf.receiveShadow=false;
    }
    // Moss and vines hang from them, straight down.
    for (let j=0;j<2;j++) put(tree,new THREE.ConeGeometry(.1+.16*j,3+5*speck(k+j*3,tier+20+seed),4,1,true),matte(j ? 0x4d6424 : 0x74863a,{side:TWO}),Math.sin(turn)*reach*(.45+.35*j),up-1.8,Math.cos(turn)*reach*(.45+.35*j)).rotation.x=Math.PI;
  }
}

/** Shelves of fungus up one side of a trunk. By night they are the street lamps. */
function shelves(tree: THREE.Group,foot: number,seed: number,count: number) {
  for (let i=0;i<count;i++) {
    const turn=seed*2.3+.55*Math.sin(i*2.1+seed), up=1.5+.72*i+.5*speck(i,seed), wide=.32+.5*speck(i,seed+4), out=foot*(.86-.004*up);
    const shelf=put(tree,new THREE.CylinderGeometry(wide,wide*.35,.14+.1*wide,9),i%3 ? matte(0xc9a268) : lamplit,out*Math.sin(turn),up,out*Math.cos(turn));
    shelf.castShadow=false;
  }
}

/** One slab of the Hollow Trunk's wall, its hollow side toward -z. */
function slab(): THREE.Group {
  const wall=new THREE.Group(), high=30;
  const shape=new THREE.CylinderGeometry(7.4,8.4,high,9,12,true,-Math.PI/10-.03,Math.PI/5+.06), at=shape.attributes.position!, shades=new Float32Array(3*at.count), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const k=1+.05*hills(at.getX(i)*1.3,at.getY(i)/5,2), up=at.getY(i)+high/2-1;
    shade.copy(GROOVE).lerp(WOOD,.45+.6*noise(at.getX(i)*1.8,up/6)).lerp(MOSSY,.7*(1-rise(1,8,up+3*noise(at.getX(i),up/3))));
    shades.set([shade.r,shade.g,shade.b],3*i);
    at.setXYZ(i,at.getX(i)*k,up,at.getZ(i)*k-7);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  put(wall,shape,painted({side:TWO}));
  for (let i=0;i<3;i++) put(wall,new THREE.CylinderGeometry(.9+.3*i,1.1+.2*i,.18,9),matte(0xd8a35c,{emissive:0xff9c3c,emissiveIntensity:.4}),(i-1)*1.3,4+4.6*i,1).castShadow=false;
  return wall;
}

/** The flat fungus that gives Lantern Shelf its name. */
const glowing=matte(0xf0b565,{side:TWO,emissive:0xff9a34,emissiveIntensity:.85}), gills=matte(0xffdc9c,{side:TWO,emissive:0xffb84e,emissiveIntensity:1.2}), lamplit=matte(0xe8b878,{emissive:0xff9a34,emissiveIntensity:.7});

const trunk=(seed: number): Model=>model(tree=>{
  put(tree,column(54,2.9,1.3,seed),bark);
  buttresses(tree,2.9,seed);
  tiers(tree,19+seed,3,10+seed*.5,9,seed);
  shelves(tree,2.9,seed,3+2*seed);
  if (seed%2) for (let i=0;i<2;i++) {
    // Something always climbs.
    const path=Array.from({length:11},(_,k): [number, number, number]=>{ const turn=i*3+k*.62*(i ? 1 : -1), out=3.02-.045*k; return [out*Math.sin(turn),-.4+2.2*k,out*Math.cos(turn)]; });
    put(tree,limb(path,.17,.06,4,26),matte(0x5d6a30)).castShadow=false;
  }
});

/** A frond with leaflets in pairs, as a fern has. It rises, bows, and hangs. */
function frond(long: number,high: number,wide: number,pairs: number,dark: number,bright: number): THREE.BufferGeometry {
  const spots: number[]=[], ways: number[]=[], shades: number[]=[], faces: number[]=[], low=new THREE.Color(dark), tip=new THREE.Color(bright), shade=new THREE.Color();
  const along=(t: number)=>[long*(t*.55+.45*t*t),high*(1.9*t-1.15*t*t)] as const;
  for (let i=0;i<pairs;i++) for (const side of [-1,1]) {
    const t=.12+.88*i/pairs, [z,y]=along(t), [nz,ny]=along(t+1.05/pairs), out=wide*Math.sin(Math.PI*Math.min(1,t*.85+.14)), first=spots.length/3;
    spots.push(0,y,z, 0,ny,nz, side*out,y-.22*out,z+.55*out);
    ways.push(-side*.25,1,-.2, -side*.25,1,-.2, side*.25,1,.1);
    for (const k of [.1,.25,1]) { shade.copy(low).lerp(tip,Math.min(1,.7*k+.3*t)); shades.push(shade.r,shade.g,shade.b); }
    faces.push(first,first+1,first+2);
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.normalizeNormals();
  return shape;
}

const leafy=painted({side:TWO,roughness:.7});
const FERNS=[[0x2c4a1c,0x8fb84a,.95,.62,.26,9],[0x24401e,0x6fa044,1.3,.9,.2,11],[0x3f4a1c,0xc0b04a,.7,.42,.3,7]] as const;
const fern=(seed: number): Model=>model(one=>{
  const [dark,bright,long,high,wide,count]=FERNS[seed-1]!;
  for (let i=0;i<count;i++) {
    const blade=put(one,frond(long*(.7+.5*speck(i,seed)),high*(.7+.6*speck(i,seed+3)),wide,7,dark,bright),leafy);
    blade.rotation.y=i*2.4+.4*speck(i,seed+6);
    blade.castShadow=false;
  }
  // The young ones are still rolled up.
  for (let i=0;i<2;i++) {
    const turn=i*2.9+seed, tall=high*(.8+.4*i);
    put(one,limb([[0,0,0],[.07*Math.sin(turn),tall*.7,.07*Math.cos(turn)],[.12*Math.sin(turn),tall,.12*Math.cos(turn)],[.2*Math.sin(turn),tall*.94,.2*Math.cos(turn)],[.15*Math.sin(turn),tall*.87,.15*Math.cos(turn)]],.02,.014,4,9),matte(0xa9b45a)).castShadow=false;
  }
});

/** Where a tree comes out into the sun: domes of leaves, one of them in flower. */
const crown=(seed: number): Model=>model(tree=>{
  const [dark,bright]=([[0x2c5a24,0x9cc850],[0x235030,0x74b45a],[0x3c5c20,0xc4cc58]] as const)[seed-1]!;
  put(tree,limb([[0,-1,0],[.2,1.6,.1],[-.1,3.4,-.1],[.1,4.6,0]],.55,.2,7),matte(0x5f4730));
  for (let i=0;i<8;i++) {
    const turn=i*2.4+seed, out=i ? 1.7*Math.sqrt(1-i/9)+.3 : 0, up=2.5+.42*i, wide=1.75-.13*i;
    put(tree,limb([[0,up-1.2,0],[out*.6*Math.sin(turn),up-.5,out*.6*Math.cos(turn)],[out*Math.sin(turn),up,out*Math.cos(turn)]],.13,.05,4,3),matte(0x5f4730)).castShadow=false;
    put(tree,foliage(wide,i+seed*9,dark,bright,{flat:.58,cards:22,long:.4,detail:1}),sunny,out*Math.sin(turn),up,out*Math.cos(turn));
    if (seed===3) for (let k=0;k<5;k++) {
      const way=k*2.4+i, far=wide*.62*Math.sqrt(speck(i,k+2));
      put(tree,leaves({count:5,long:.26,wide:.18,rise:.4,root:0xfff0b0,tip:0xf6a8cc,seed:k}),leafy,out*Math.sin(turn)+far*Math.sin(way),up+.52*Math.sqrt(wide*wide-far*far),out*Math.cos(turn)+far*Math.cos(way)).castShadow=false;
    }
  }
});

/** A twig that got through the roof. */
const sprig=(seed: number): Model=>model(one=>{
  const tall=.7+.3*seed;
  put(one,limb([[0,-.1,0],[.06,tall*.5,.03],[-.02,tall,-.02]],.03,.012,4,4),matte(0x6a5030));
  put(one,leaves({count:10,long:.34,wide:.2,rise:.42,from:.2,to:tall,belly:.55,root:0x2c5a24,tip:seed===2 ? 0xd8b850 : 0x9cc850,seed}),leafy).castShadow=false;
  if (seed===3) put(one,leaves({count:7,long:.2,wide:.12,rise:.5,from:tall,belly:.6,root:0xffd878,tip:0xf09ac0}),leafy).castShadow=false;
});

export const flora: Record<string, Model | Model[]>={
  trunk:[trunk(1),trunk(2),trunk(3),trunk(4)],
  tower:model(tree=>{
    put(tree,column(74,5.4,3.2,5,26),bark);
    buttresses(tree,5.4,9,7);
    tiers(tree,24,4,13,15,5);
    // The groove goes round and round, and up.
    const path=Array.from({length:90},(_,i)=>new THREE.Vector3((5.3-.022*i)*Math.sin(i*.42),.5+.42*i,(5.3-.022*i)*Math.cos(i*.42)));
    put(tree,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),180,.16,4),matte(0xb08a5c)).castShadow=false;
  }),
  /** What is left of the tree that let the light in. The garden came by itself. */
  stump:model(one=>{
    const foot=5.2, high=7.4, shape=column(high,foot,foot*.8,6,26), at=shape.attributes.position!, rim: number[]=[];
    for (let i=0;i<=26;i++) {
      // It broke, long ago, and not neatly.
      const jag=1.9*speck(i%26,3)+2.6*Math.max(0,Math.cos(6.283*i/26-2.4))**3;
      at.setY(i,high-1.4+jag);
      rim.push(at.getX(i),at.getZ(i));
    }
    shape.computeVertexNormals();
    put(one,shape,painted({side:TWO}));
    buttresses(one,foot,4,8);
    const floor=put(one,new THREE.CircleGeometry(foot*.86,22),matte(0x4d6a26),0,high-1.7,0);
    floor.rotation.x=-Math.PI/2;
    for (let i=0;i<22;i++) {
      const turn=i*2.4, out=foot*.8*Math.sqrt(speck(i,4)), x=out*Math.sin(turn), z=out*Math.cos(turn);
      put(one,foliage(.7+.8*speck(i,5),i+70,0x35571c,i%4 ? 0xa8cc50 : 0xe0d060,{flat:.7,cards:16}),sunny,x,high-1.4+.3*speck(i,6),z);
      if (i%2) put(one,leaves({count:7,long:.42,wide:.24,rise:.5,root:0xfff2c0,tip:[0xffffff,0xf6b8d8,0xffd870][i%3]!,seed:i}),leafy,x*.96,high-.5+.4*speck(i,7),z*.96).castShadow=false;
    }
    // Young trees, straight up, as fast as they can.
    for (let i=0;i<4;i++) {
      const x=2.6*Math.sin(i*1.9), z=2.6*Math.cos(i*1.9), tall=4+2.6*speck(i,8);
      put(one,limb([[x,high-2,z],[x+.2,high+tall*.5,z],[x,high+tall,z+.2]],.14,.05,5,5),matte(0x6a5030));
      for (let k=0;k<4;k++) put(one,spray(1.35-.22*k,i*5+k,0x3f6a20,0xb8d858,.35,9),sunny,x,high+tall*(.5+.17*k),z).castShadow=false;
    }
    for (let i=0;i<9;i++) {
      const turn=i*.7+.2, long=2.4+2.6*speck(i,9), out=foot*.93;
      put(one,limb([[out*.8*Math.sin(turn),high-1.2,out*.8*Math.cos(turn)],[out*1.02*Math.sin(turn),high-1.7,out*1.02*Math.cos(turn)],[out*1.03*Math.sin(turn),high-1.8-long,out*1.03*Math.cos(turn)]],.09,.03,4,5),matte(0x6f8a34)).castShadow=false;
    }
    shelves(one,foot,1.2,8);
  }),
  bark:slab,
  crown:[crown(1),crown(2),crown(3)],
  sprig:[sprig(1),sprig(2),sprig(3)],
  fern:[fern(1),fern(2),fern(3)],
  leaf:model(one=>{
    // Five square meters of leaf, dropped, and curled at the edges.
    const shape=new THREE.PlaneGeometry(2.1,3.4,10,14), at=shape.attributes.position!, shades=new Float32Array(3*at.count), gold=new THREE.Color(0xc99446), red=new THREE.Color(0x8a4a26), shade=new THREE.Color();
    for (let i=0;i<at.count;i++) {
      const v=at.getY(i)/1.7, u=at.getX(i)/1.05, wide=Math.sqrt(Math.max(0,1-v*v))*(1-.18*v), vein=Math.max(0,1-7*Math.abs(((v*5-Math.abs(u)*1.4)%1+1)%1-.5));
      shade.copy(gold).lerp(red,.5*rise(.5,1,Math.abs(u))+.4*rise(-.2,.6,noise(u*3+9,v*4))).multiplyScalar(1-.3*vein);
      shades.set([shade.r,shade.g,shade.b],3*i);
      at.setXYZ(i,u*wide*1.05,at.getY(i),.42*u*u*wide+.24*v*v+.04*Math.sin(v*16));
    }
    shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
    shape.rotateX(-Math.PI/2);
    shape.computeVertexNormals();
    put(one,shape,painted({side:TWO,roughness:.6}),0,.14,0);
    put(one,new THREE.CylinderGeometry(.025,.05,4.4,5),stem,0,.17,.5).rotation.x=Math.PI/2;
  }),
  lantern:[1,2,3].map(seed=>model(one=>{
    const caps=([[[0,1.9,1.15],[.36,1.25,.62]],[[0,1.35,.8],[-.5,.95,.55],[.42,.7,.42]],[[0,2.5,.7]]] as [number, number, number][][])[seed-1]!;
    caps.forEach(([aside,up,wide],i)=>{
      put(one,limb([[aside*.3,-.1,0],[aside*.8,up*.5,.05*seed],[aside,up,0]],.1+.1*wide,.06+.06*wide,7),matte(0xe6d3a8,{emissive:0x8a5a20,emissiveIntensity:.3}));
      const cap=new THREE.SphereGeometry(wide,16,6,0,2*Math.PI,0,1.25), at=cap.attributes.position!;
      for (let k=0;k<at.count;k++) { const wave=1+.06*Math.sin(5*Math.atan2(at.getX(k),at.getZ(k))+i)*(1-at.getY(k)/wide); at.setX(k,at.getX(k)*wave); at.setZ(k,at.getZ(k)*wave); }
      put(one,cap,glowing,aside,up-.36*wide,0).scale.y=.55;
      put(one,new THREE.CircleGeometry(wide*.93,16),gills,aside,up-.18*wide,0).rotation.x=Math.PI/2;
      // A skirt round the stem, and pale spots on top.
      put(one,new THREE.ConeGeometry(.16+.14*wide,.2*wide,9,1,true),matte(0xf6e6c0,{side:TWO,emissive:0x8a5a20,emissiveIntensity:.3}),aside,up*.72,0);
      for (let k=0;k<6;k++) { const turn=k*2.4+i, out=wide*(.2+.12*k); put(one,new THREE.SphereGeometry(.05*wide+.02,6,4),matte(0xfff0cc),aside+out*Math.sin(turn),up-.36*wide+.55*Math.sqrt(wide*wide-out*out),out*Math.cos(turn)).castShadow=false; }
    });
  })),
  vine:model(one=>{
    // Hollow stems of different lengths, as in an organ.
    for (let i=0;i<5;i++) {
      const turn=i*1.26, tall=1.5+.62*i, x=.34*Math.sin(turn), z=.34*Math.cos(turn), pipe=matte(i%2 ? 0x9db562 : 0x7f9a4e,{side:TWO,roughness:.45});
      put(one,new THREE.CylinderGeometry(.1,.07,tall,9,1,true),pipe,x,tall/2,z);
      for (let k=1;k<4;k++) put(one,new THREE.TorusGeometry(.095,.014,4,10),matte(0x5f7038),x,tall*k/4,z).rotation.x=Math.PI/2;
      put(one,new THREE.TorusGeometry(.115,.03,6,12),matte(0xe9dc9a),x,tall,z).rotation.x=Math.PI/2;
      put(one,new THREE.BoxGeometry(.06,.05,.1),matte(0x1f1c12),x*1.28,tall*.62,z*1.28).rotation.y=turn;
    }
    put(one,leaves({count:9,long:.8,wide:.24,rise:.45,out:.2,root:0x3c5a24,tip:0xa8c460}),leafy);
    const seed=matte(0xfff3cf,{emissive:0xffd676,emissiveIntensity:.5});
    put(one,new THREE.SphereGeometry(.09,9,7),seed,.34*Math.sin(5.04),4.25,.34*Math.cos(5.04));
  }),
  comb:model(one=>{
    // A fan that sifts the wind, as a barnacle does the sea.
    const rib=matte(0xc56a4e), web=matte(0xe39a72,{side:TWO,transparent:true,opacity:.55});
    put(one,rock(.26,33,{color:0x6f6450,top:0x8f9a5a,detail:2}),painted(),0,.08,0);
    for (let i=0;i<9;i++) {
      const lean=(i-4)*.24, long=1.25-.035*(i-4)**2;
      put(one,new THREE.CylinderGeometry(.012,.026,long,4),rib,Math.sin(lean)*long/2,.15+Math.cos(lean)*long/2,0).rotation.z=-lean;
      for (let k=1;k<4;k++) put(one,new THREE.ConeGeometry(.02,.16,3),matte(0xf6c6a4),Math.sin(lean)*long*(.4+.2*k),.15+Math.cos(lean)*long*(.4+.2*k),.07).rotation.x=1.1;
    }
    put(one,new THREE.CircleGeometry(.98,18,Math.PI/2-1,2),web,0,.15,0).castShadow=false;
  }),
  heap:model(one=>{
    put(one,lump(.72,44,.16),matte(0xe4dcc6),0,.1,0).scale.y=.62;
    // The crop: pale things, all the same height, because somebody checks.
    for (let i=0;i<7;i++) {
      const x=.34*Math.sin(i*2.4)*Math.sqrt(i/6), z=.34*Math.cos(i*2.4)*Math.sqrt(i/6);
      put(one,new THREE.CylinderGeometry(.02,.03,.34,5),matte(0xf2e9ee),x,.6,z);
      put(one,new THREE.SphereGeometry(.065,8,5,0,2*Math.PI,0,1.6),matte(0xd8b4cc,{side:TWO,emissive:0x8a5a80,emissiveIntensity:.3}),x,.75,z);
    }
  }),
};

/** One long strand of leaves, from its top at 0 down. */
export function strand(long: number,seed: number): THREE.Group {
  const one=new THREE.Group(), line: [number, number, number][]=[];
  for (let i=0;i<=6;i++) line.push([.3*Math.sin(i*1.3+seed),-long*i/6,.3*Math.cos(i*1.7+seed)]);
  put(one,limb(line,.07,.02,4,12),matte(0x55682c));
  for (let i=0;i<Math.round(long*1.3);i++) {
    const y=-long*speck(i,seed+2), wide=.35+.4*speck(i,seed+3);
    put(one,leaves({count:4,long:wide,wide:wide*.6,rise:-.35,root:0x3c5a20,tip:i%5 ? 0x9cbc48 : 0xf2a8cc,seed:i+seed}),leafy,0,y,0).castShadow=false;
  }
  return weld(one);
}

/** What grows on the floor by the great roots, and what grows on the roof, in the sun. */
export function cover(): Cover[] {
  const roof=(x: number)=>rise(ROOF-4,ROOF+10,x), snowy=(x: number,z: number)=>1-rise(40,96,Math.hypot(x-SNOW.x,z-SNOW.z));
  /** The floor, but not the roof, and less where everything lies under the snow. */
  const below=(x: number,z: number)=>(1-roof(x))*(1-.75*snowy(x,z)), walked=(trail: number)=>rise(.9,2.2,trail);
  /** Little can live deep in the fog. */
  const breathes=(x: number,z: number)=>1-.72*rise(9,24,stray(x,z));
  const moss=(seed: number,dark: number,bright: number,flat: number): Model=>small(foliage(.3,seed,dark,bright,{flat,cards:12,long:.2}));
  const tiny=(seed: number,dark: number,bright: number): Model=>()=>{
    const one=new THREE.Group();
    for (let i=0;i<5;i++) { const leaf=new THREE.Mesh(frond(.34*(.7+.6*speck(i,seed)),.22,.09,4,dark,bright),painted()); leaf.rotation.y=i*2.4+seed; one.add(leaf); }
    return one;
  };
  const caps=(seed: number,count: number,cap: number,edge: number,tall: number): Model=>model(one=>{
    for (let i=0;i<count;i++) {
      const x=.16*Math.sin(i*2.4+seed)*Math.sqrt(i), z=.16*Math.cos(i*2.4+seed)*Math.sqrt(i), high=tall*(.5+.6*speck(i,seed)), wide=.05+.055*speck(i,seed+1);
      one.add(new THREE.Mesh(blades({count:1,tall:high/.9,wide:wide*.55,spread:0,lean:.04,root:0xbca888,tip:0xf4ead0}).translate(x,0,z),painted()));
      one.add(new THREE.Mesh(leaves({count:7,long:wide,wide:wide*1.15,rise:-.38,belly:.6,root:cap,tip:edge,seed:1}).translate(x,high,z),painted()));
    }
  });
  const litter=(seed: number,...colors: number[]): Model=>model(one=>{
    colors.forEach((color,i)=>one.add(new THREE.Mesh(leaves({count:1,long:.24,wide:.14,rise:.06,from:.03,root:color,tip:new THREE.Color(color).multiplyScalar(1.5).getHex(),seed:seed+i}).rotateY(i*2.2+seed).translate(.2*Math.sin(i*2.5),0,.2*Math.cos(i*2.5)),painted())));
  });
  const twig=(seed: number): Model=>model(one=>{
    one.add(new THREE.Mesh(limb([[-.45,.03,0],[0,.05,.06],[.4,.03,-.05]],.024,.01,4,4),matte(0x59432c)),new THREE.Mesh(limb([[0,.05,.05],[.15,.09,.22],[.2,.05,.36]],.016,.006,3,3),matte(0x59432c)));
    if (seed>1) one.add(new THREE.Mesh(foliage(.08,seed,0x4a6428,0xa0b850,{cards:5,detail:0}).translate(-.2,.05,.02),painted()));
  });
  const star=(seed: number,color: number,heart: number): Model=>model(one=>{
    one.add(new THREE.Mesh(leaves({count:5,long:.17,wide:.09,rise:.3,root:0x2f4f20,tip:0x8cb050,seed}),painted()));
    for (let i=0;i<3;i++) {
      const x=.1*Math.sin(i*2.1+seed), z=.1*Math.cos(i*2.1+seed), tall=.2+.12*speck(i,seed);
      one.add(new THREE.Mesh(blades({count:1,tall,wide:.012,spread:0,lean:.05,root:0x4a6a2a,tip:0x8cb050}).translate(x,0,z),painted()),new THREE.Mesh(leaves({count:5,long:.075,wide:.045,rise:.35,root:heart,tip:color,seed:i}).translate(x,tall*.95,z),painted()));
    }
  });
  const rosette=(seed: number,dark: number,bright: number,count=7): Model=>small(leaves({count,long:.36,wide:.23,rise:.32,to:.16,belly:.55,root:dark,tip:bright,seed}));
  return [
    // ---- Below ----
    {models:[moss(1,0x3c5420,0x9cb848,.45),moss(4,0x2f4a24,0x74963c,.35),moss(9,0x54601e,0xc4c058,.5)],apart:.85,reach:30,sizes:[.5,2],where:(x,z,trail)=>.75*below(x,z)*breathes(x,z)*rise(.8,2,trail)*rise(-.45,.3,noise(x/6,z/6))},
    {models:[tiny(1,0x2c4a1c,0x8fb84a),tiny(3,0x3f5420,0xb0b850),tiny(7,0x24401e,0x6fa044)],apart:.8,reach:28,sway:.3,sizes:[.6,1.9],where:(x,z,trail)=>.8*below(x,z)*breathes(x,z)*walked(trail)*rise(-.3,.4,noise(x/7+30,z/7))},
    {models:[litter(1,0x7a4a22,0x8f6a2c),litter(5,0x6a3420,0x9a7a34,0x5a4024),litter(8,0x4f6428)],apart:.6,reach:20,sizes:[.6,1.5],where:(x,z,trail)=>.5*below(x,z)*rise(0,1.5,trail+.6)},
    {models:[twig(1),twig(3)],apart:1.5,reach:22,sizes:[.6,1.7],where:(x,z,trail)=>.5*below(x,z)*rise(.5,1.4,trail)},
    {models:[caps(1,5,0x9a4a2c,0xe09a5c,.2),caps(4,3,0xd8c8a0,0xfff4d8,.3),caps(8,7,0x8a6a9a,0xd8b0e0,.14)],apart:1.3,reach:26,glow:.12,sizes:[.7,1.9],where:(x,z,trail)=>.6*below(x,z)*breathes(x,z)*rise(.7,1.6,trail)*rise(-.1,.5,noise(x/5-20,z/5))},
    // These shine for themselves, and mark the edge of the good air.
    {models:[caps(12,6,0x1c7a6a,0x5ce0c0,.24),caps(15,4,0x2468a0,0x70c8f0,.34)],apart:1.1,reach:34,glow:.8,sizes:[.6,1.8],where:(x,z,trail)=>.7*below(x,z)*rise(2,4,trail)*rise(5,8,stray(x,z))*(1-rise(11,19,stray(x,z)))*rise(-.1,.4,noise(x/7+60,z/7))},
    {models:[star(1,0xfff6e0,0xf0c040),star(4,0xc8d8ff,0xfff0a0)],apart:.9,reach:24,sway:.4,sizes:[.7,1.6],where:(x,z,trail)=>.7*below(x,z)*breathes(x,z)*walked(trail)*rise(.15,.55,noise(x/6-70,z/6))},
    // ---- Above ----
    {models:[rosette(1,0x1f4a22,0x7fb848),rosette(3,0x2a5a24,0xa8d058,5),rosette(6,0x1c4430,0x58a058),rosette(9,0x3c5c20,0xd4c850,6)],apart:.52,reach:27,sway:.25,sizes:[.6,1.7],where:(x,z,trail)=>.85*roof(x)*rise(.5,1.7,trail)*rise(-.7,.1,noise(x/9,z/9))},
    {models:[star(7,0xf6a8cc,0xffe080),star(11,0xffffff,0xf0a040),star(14,0xf0c040,0xc05020)],apart:.8,reach:28,sway:.4,sizes:[1,2.4],where:(x,z,trail)=>.7*roof(x)*walked(trail)*rise(.05,.5,noise(x/11+10,z/11))},
    {models:[tiny(11,0x2c5a24,0xa8d058)],apart:1.2,reach:26,sway:.3,sizes:[.9,2.2],where:(x,z,trail)=>.5*roof(x)*walked(trail)},
    {models:[twig(5)],apart:1.6,reach:20,sizes:[.8,1.6],where:x=>.4*roof(x)},
  ];
}
