// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The trees that players plant on Thaw. A seed goes in at the end of summer,
// and sleeps through the winter, as real ones have to. It is up after the
// Break, it grows only in summer, and a day later it is a tree. By then there
// is a swing on it, and somebody has just got off.
import * as THREE from "three";
import type { Hour, Keeper } from "../../lasting.ts";
import { frond, leaves } from "../cover.ts";
import { noise, rise, speck } from "../painter.ts";
import { limb, lump, matte, painted, put, weld } from "../props.ts";
import { leafy, plants } from "./land.ts";
import { frog } from "./life.ts";
import { grows, isFrozen, season, X } from "./seasons.ts";

const YEAR=47, BREAK=23, MINUTE=60_000;
const snowy=grows(season.snow,{vertexColors:true,roughness:.8});
/** Berries come with the leaves, turn red, and stay on until the Break, for whoever is awake. */
const berrying={value:0}, berries=grows(berrying,{roughness:.35}), GREEN=new THREE.Color(0x86a548), RED=new THREE.Color(0xd3271b);

type Limb=[x: number, y: number, z: number];
/** Pieces that come and go with the season, as one. */
function seasonal(tree: THREE.Object3D,look: THREE.Material,fill: (parts: THREE.Group) => void) {
  const parts=new THREE.Group();
  fill(parts);
  put(tree,(weld(parts).children[0] as THREE.Mesh).geometry,look).castShadow=false;
}

/** A rowan: a few stems from one root, a round crown, and far more berries than it needs. */
function rowan(seed: number) {
  const tree=new THREE.Group(), bark=matte(0x7d7468,{roughness:.6}), tips: Limb[]=[], arms: Limb[][]=[];
  for (let i=0;i<4;i++) {
    const turn=i*1.75+seed, lean=.5+.45*speck(i,seed), tall=4.6-.45*i, x=Math.sin(turn), z=Math.cos(turn);
    const stem=(up: number): Limb=>[x*(.08+lean*up*up*.95),tall*up-.15*(up===0 ? 1 : 0),z*(.08+lean*up*up*.95)];
    arms.push([stem(0),stem(.3),stem(.65),stem(1)]);
    put(tree,limb(arms[i]!,.13-.02*i,.022,7,10),bark);
    for (let k=0;k<5;k++) {
      const at=stem(.42+.13*k), out=turn+k*2.4, long=.95-.1*k, tip: Limb=[at[0]+long*Math.sin(out),at[1]+.42*long,at[2]+long*Math.cos(out)];
      const arm: Limb[]=[at,[at[0]+.5*long*Math.sin(out),at[1]+.12*long,at[2]+.5*long*Math.cos(out)],tip];
      arms.push(arm);
      tips.push(tip);
      put(tree,limb(arm,.035,.01,4,5),bark).castShadow=k<2;
    }
    tips.push(stem(1));
  }
  // Each leaf is a small feather, and hangs a little.
  seasonal(tree,leafy,parts=>tips.forEach(([x,y,z],i)=>{
    for (let k=0;k<15;k++) {
      const turn=k*2.4+i, one=put(parts,frond(.52+.22*speck(k,i),.16-.2*speck(k,i+4),.1,6,k%3 ? 0x3f6e2f : 0x4f8038,(i+k)%4 ? 0x86b44c : 0xa4c45c),painted(),x+.12*Math.sin(turn),y+.26-.04*k,z+.12*Math.cos(turn));
      one.rotation.set(0,turn,0);
    }
  }));
  seasonal(tree,berries,parts=>tips.forEach(([x,y,z],i)=>{
    // Bunches on the outside, where a bird can see them.
    const way=Math.atan2(x,z), out=.24+.1*speck(i,6);
    for (let k=0;k<19;k++) {
      const far=.17*Math.sqrt(k/19), turn=k*2.4;
      put(parts,new THREE.OctahedronGeometry(.04).translate(x+out*Math.sin(way)+far*Math.sin(turn),y-.1-4.2*far*far-.05*speck(k,i),z+out*Math.cos(way)+far*Math.cos(turn)),matte(0xffffff));
    }
  }));
  seasonal(tree,snowy,parts=>arms.forEach((arm,i)=>{ if (i%6) put(parts,limb(arm.map(([x,y,z]): Limb=>[x,y+.035,z]),.034,.02,5,4),matte(i%2 ? 0xf2f7fd : 0xe4eefa)); }));
  return tree;
}

/** The least willow. It lies flat, out of the wind, and is as old as any of them. */
function willow(seed: number) {
  const tree=new THREE.Group(), bark=matte(0x5d4636);
  put(tree,lump(.42,seed+5,.16),matte(0x85888c),0,-.06,0).scale.set(1.3,.42,1);
  for (let i=0;i<9;i++) {
    const turn=i*.7+seed, out=.3+.22*speck(i,seed), way=(far: number,up: number): Limb=>[out*far*1.25*Math.sin(turn),.13+up-.1*far*far,out*far*Math.cos(turn)];
    put(tree,limb([way(0,0),way(.5,.035),way(1,.02)],.013,.004,5,6),bark);
  }
  // One twig that stands up. It is the tall one in the family.
  put(tree,limb([[.05,.1,0],[.04,.26,.02],[.1,.33,.03],[.2,.34,.03]],.012,.006,5,8),bark);
  const spots=Array.from({length:64},(_,i)=>{ const turn=i*2.4+seed, far=.52*Math.sqrt(speck(i,seed+1)); return {x:1.2*far*Math.sin(turn),z:far*Math.cos(turn),y:.16-.34*far*far}; });
  seasonal(tree,leafy,parts=>spots.forEach(({x,y,z},i)=>put(parts,leaves({count:2,long:.075,wide:.07,rise:.35+.3*speck(i,2),belly:.5,root:0x3f6e2f,tip:i%4 ? 0x9cc858 : 0xc4dc78,seed:i}).rotateY(i).translate(x,y,z),painted())));
  seasonal(tree,snowy,parts=>put(parts,lump(.43,seed+5,.16).scale(1.3,.3,1),matte(0xf2f7fd),0,.05,0));
  return tree;
}

/** Two ropes and a board. It hangs from (0, 0, 0). */
function swing(long: number,wide: number) {
  const one=new THREE.Group(), rope=matte(0xb39a6c), thick=.014*wide/.5;
  for (const side of [-1,1]) {
    put(one,new THREE.CylinderGeometry(thick,thick,long,5).translate(0,-long/2,0),rope,side*wide*.42,0,0);
    put(one,new THREE.TorusGeometry(thick*4,thick,5,10),rope,side*wide*.42,0,0).rotation.y=Math.PI/2;
  }
  put(one,new THREE.BoxGeometry(wide,.07*wide,.42*wide),matte(0x9c6b42),0,-long,0);
  return weld(one);
}

/** How a kind is built, where its swing hangs, and how long the ropes are. */
const KINDS: Record<string, { tree(seed: number): THREE.Object3D; hang: Limb; from: Limb; rope: number; wide: number; thick: number }>={
  larch:{tree:seed=>[plants.larch!].flat()[seed%2]!(),hang:[1.35,2.75,0],from:[0,2.35,0],rope:2.15,wide:.56,thick:.075},
  rowan:{tree:rowan,hang:[1.5,2.5,0],from:[.25,1.7,0],rope:1.95,wide:.56,thick:.07},
  willow:{tree:willow,hang:[.16,.335,.03],from:[.16,.335,.03],rope:.17,wide:.07,thick:0},
};

/** One that somebody planted, from a mound with nothing on it to a tree with a swing. */
const grove: Keeper=left=>{
  const kind=KINDS[left.what] ?? KINDS.larch!, seed=left.spot+1, small=left.what==="willow", full=.9+.2*speck(seed,7);
  const object=new THREE.Group(), tree=new THREE.Group(), bark=matte(left.what==="rowan" ? 0x7d7468 : 0x6b4e3a);
  tree.add(weld(kind.tree(seed)));
  // The swing is on the side toward the trail, where whoever comes can see it.
  tree.rotation.y=-Math.PI/2+.7*(speck(seed,2)-.5)+(left.x>X-24 ? .5 : 0);
  object.add(tree);
  const [x,y,z]=kind.hang, seat=swing(kind.rope,kind.wide);
  if (kind.thick) put(tree,limb([kind.from,[x*.5,(y+kind.from[1])/2+.12,z],[x,y,z],[x*1.3,y+.16,z]],kind.thick,.02,6,8),bark).userData.arm=true;
  const arm=tree.children.find(one=>one.userData.arm);
  seat.position.set(x,y,z);
  tree.add(seat);
  // Whoever is on it. It gets off as soon as somebody comes, and thinks that nobody saw.
  const {group: guest,freeze}=frog();
  guest.scale.setScalar(1.1);
  if (!small) seat.add(guest);
  put(object,lump(.3,seed,.2,2),matte(0x4d3a28,{roughness:1}),0,-.17,0).scale.y=.8;
  let wide=.3, shy=0, last=0;
  return {object,follow({grown,age,time,dt,still,focus}: Hour) {
    // The minute of the year that it was planted in, and how many of its springs and summers have been.
    const minutes=age/MINUTE, born=(((season.minute-minutes)%YEAR)+YEAR)%YEAR, spring=(BREAK-born+YEAR)%YEAR, up=small ? rise(spring,spring+1.5,minutes) : rise(spring,spring+.8,minutes);
    const years=Math.floor((minutes-spring)/YEAR), all=Math.max(1,left.grows/MINUTE/YEAR-2);
    const part=Math.max(0,Math.min(1,(years+rise(0,18,minutes-spring-years*YEAR))/all));
    // Somebody who comes back after a day finds it done, whatever the season.
    const size=grown>=1 ? 1 : Math.max(.12+.88*Math.pow(part,.6),rise(.8,1,grown));
    tree.visible=up>0;
    tree.scale.setScalar(Math.max(.001,full*up*(small ? .55+.45*size : size)));
    berrying.value=season.minute<BREAK ? 1-rise(BREAK-.15,BREAK,season.minute) : season.bloom.value;
    berries.color.copy(GREEN).lerp(RED,season.minute<BREAK ? 1 : rise(31,37,season.minute));
    seat.visible=grown>.9;
    if (arm) arm.visible=seat.visible;
    if (!seat.visible) return;
    const near=Math.hypot(focus.x-left.x,focus.z-left.z), hard=isFrozen();
    // Frozen, nobody gets off anything.
    shy=hard ? 0 : Math.max(0,Math.min(1,shy+(near<9 ? dt/.45 : -dt/6)));
    last=shy>0 && shy<1 && near<9 ? 1 : last*Math.exp(-dt/14);
    const wind=.05+.05*noise(time*.21,seed), pushed=hard ? wind*.5 : wind+.3*(shy ? last : 1);
    wide+=(pushed-wide)*Math.min(1,dt*.8);
    const turn=(still ? .35 : Math.sin(time*(small ? 5 : 2.1)+seed))*wide;
    seat.rotation.x=turn;
    guest.visible=shy<1 && near<45;
    // One hop, off the back, and into the grass.
    guest.position.set(0,-kind.rope+.03+1.1*shy*(1-shy)-.35*shy*shy,-1.5*shy);
    freeze(hard ? 1 : 0);
  }};
};

export const THAW_KEEPERS: Record<string, Keeper>={grove};

/** Where a seed could go: a ring of stones, and a peg with a notch for each year that somebody has hoped. */
export function seedBed(): THREE.Object3D {
  const one=new THREE.Group();
  for (let i=0;i<11;i++) {
    const turn=i*2*Math.PI/11+.2*speck(i,3), out=.52+.06*speck(i,4);
    put(one,lump(.085+.05*speck(i,5),i+30,.2,1),matte([0x8b8f96,0x74787f,0xa0a3a6][i%3]!),out*Math.sin(turn),.03,out*Math.cos(turn)).scale.y=.7;
  }
  put(one,limb([[.5,-.1,.42],[.505,.3,.425],[.5,.62,.415]],.035,.03,6,4),matte(0x8a6a48));
  for (let i=0;i<4;i++) put(one,new THREE.BoxGeometry(.05,.012,.05),matte(0x3d2c1c),.503,.3+.07*i,.44);
  return one;
}
