// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the Pacers eat, and what comes of it. A bell grows at each place where
// `server/src/game/worlds/vesper/pacers.rt` says that one is bitten. The Pacer
// takes it as it comes by. The air that was in it, and its seeds, hang there
// for a while, over whoever walks under the Pacer. Behind it, small bells come
// up in some of its footprints. So a bell is never far from where one was.
import * as THREE from "three";
import { dots } from "../dots.ts";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import type { Along, Tread, Walk } from "../tread.ts";
import { bellParts } from "./bells.ts";

/** How far ahead of its middle a Pacer bites, in meters, and how far to its side at the most. */
export const BITES=4.6;
const ASIDE=1.6;
/** For so many meters it has the bell in its mouth. */
export const CHEWS=2.4;
/** From here to there, in meters that the Pacer has walked since, a new bell grows. */
const GROWS=[40,420] as const;
/** How wide a bell is that they like, from its middle, in meters. */
const FAT=.5;

export interface Meal {
  x: number;
  z: number;
  /** How far along its way the Pacer is as it bites, and how far to its left the bell stands. */
  gone: number;
  side: number;
  /** How many meters ago that was. It is below zero until then, for as long as the Pacer is nearer to it than halfway round. */
  since: number;
  /** Where the mouth is that holds it. */
  mouth: THREE.Vector3;
}
/** A Pacer, what it eats on its way, and how far it is through a yawn, from 0 to 1, with what comes out of its mouth. */
export interface Eater { tread: Tread; meals: Meal[]; yawn: number; mouth: THREE.Vector3; ahead: THREE.Vector3 }
const eaters: Eater[]=[];

/** A Pacer that knows its way now also knows its meals. */
export function eats(tread: Tread,walk: Walk,realm: Now["realm"]): Eater {
  const on: Along={x:0,z:0,dx:0,dz:1}, places=realm.things.find(one=>one.kind==="supper")?.at ?? [], mine: Meal[]=[];
  for (const [x,z] of places) {
    let best: Meal | null=null, off=.7;
    for (let gone=0;gone<walk.long;gone+=.25) {
      walk.at(gone,on);
      const dx=x-on.x, dz=z-on.z, ahead=dx*on.dx+dz*on.dz, side=dx*on.dz-dz*on.dx;
      if (Math.abs(side)>ASIDE || Math.abs(ahead-BITES)>=off) continue;
      off=Math.abs(ahead-BITES);
      best={x,z,gone,side,since:-Infinity,mouth:new THREE.Vector3()};
    }
    if (best) mine.push(best);
  }
  const eater={tread,meals:mine,yawn:0,mouth:new THREE.Vector3(),ahead:new THREE.Vector3()};
  eaters.push(eater);
  return eater;
}
/** Say how far a Pacer has come, for each of its meals. */
export function walkBy(meals: Meal[],gone: number,long: number) {
  for (const meal of meals) { const by=gone-meal.gone; meal.since=by-long*Math.round(by/long); }
}

/** How large a bell is, from 0 to 1. It is bitten off, and grows again until the Pacer comes back. */
function size({since}: Meal,long: number) {
  if (since===-Infinity || since<0 && since>-long/2+GROWS[1]) return 1;
  const ago=since<0 ? since+long : since;
  return ago<CHEWS ? 1-.75*rise(.3,CHEWS,ago) : .06+.94*rise(GROWS[0],GROWS[1],ago);
}

const SEEDS=70, PUFF=16;
/** How long the breath of a yawn hangs there, in seconds. */
const HANGS=8;

export function makeMeals(stage: Stage) {
  const {realm,group,phone,height,sound}=stage;
  eaters.length=0;
  const places=realm.things.find(one=>one.kind==="supper")?.at ?? [], whole=bellParts(FAT,!phone), meshes: THREE.InstancedMesh[]=[];
  whole.updateMatrixWorld(true);
  const many=places.length, sprouts=phone ? 14 : 36;
  /** The leaves stay when the bell is gone, so each part has a mesh of its own. */
  for (const part of whole.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
    const shape=part.geometry.clone().applyMatrix4(part.name==="glass" ? new THREE.Matrix4() : part.matrixWorld), mesh=new THREE.InstancedMesh(shape,part.material,many);
    mesh.name="supper";
    mesh.userData.glass=part.name==="glass" ? part.matrixWorld.clone() : null;
    mesh.castShadow=part.castShadow && !phone;
    mesh.receiveShadow=part.receiveShadow;
    mesh.frustumCulled=false;
    group.add(mesh);
    meshes.push(mesh);
  }
  const glass=meshes.find(mesh=>mesh.userData.glass)!, small=new THREE.InstancedMesh(glass.geometry,glass.material,2*sprouts);
  small.name="sprouts";
  small.frustumCulled=false;
  small.raycast=()=>{};
  group.add(small);
  // Seeds, and the breath that they float in: some for each Pacer.
  const cloud=new THREE.BufferGeometry(), spots=new Float32Array(3*2*SEEDS), shades=new Float32Array(3*2*SEEDS);
  cloud.setAttribute("position",new THREE.BufferAttribute(spots,3));
  cloud.setAttribute("color",new THREE.BufferAttribute(shades,3));
  const seeds=new THREE.Points(cloud,dots({size:.09,vertexColors:true,blending:THREE.AdditiveBlending,fog:false}));
  seeds.position.x=realm.camp.x;
  seeds.frustumCulled=false;
  seeds.raycast=()=>{};
  group.add(seeds);

  const spot=new THREE.Matrix4(), at=new THREE.Vector3(), turn=new THREE.Quaternion(), wide=new THREE.Vector3(), up=new THREE.Vector3(0,1,0), on: Along={x:0,z:0,dx:0,dz:1}, pale=new THREE.Color(0xffd9a0), green=new THREE.Color(0x9fe8d8);
  const shown=new Float32Array(many).fill(-1), was=[NaN,NaN];
  /** How often each foot has come down. */
  const fell: number[]=[];
  /** When each of them began its last yawn, and where that went. */
  const sighs=[0,1].map(()=>({at:-1e9,from:new THREE.Vector3(),way:new THREE.Vector3()}));
  let steps: number[]=[];
  return (now: Now)=>{
    const own=new Map(eaters.flatMap(({tread,meals})=>meals.map(meal=>[meal.x+","+meal.z,{meal,long:tread.walk?.long ?? 1}])));
    // ---- The bells ----
    let changed=false;
    places.forEach(([x,z],i)=>{
      const {meal,long=1}=own.get(x+","+z) ?? {}, much=meal ? size(meal,long) : 1, bitten=meal && meal.since>=0 && meal.since<CHEWS;
      if (Math.abs(much-shown[i]!)<.004 && !bitten) return;
      shown[i]=much;
      changed=true;
      turn.setFromAxisAngle(up,7*speck(i,3));
      for (const mesh of meshes) {
        const hangs: THREE.Matrix4 | null=mesh.userData.glass;
        if (hangs && bitten) at.copy(meal.mouth); else at.set(x,height(x,z),z);
        spot.compose(at,turn,wide.setScalar(hangs ? much : 1));
        if (hangs) spot.multiply(hangs);
        mesh.setMatrixAt(i,spot);
      }
    });
    if (changed) for (const mesh of meshes) mesh.instanceMatrix.needsUpdate=true;

    // ---- What comes out of one ----
    eaters.forEach(({meals,yawn,mouth,ahead},which)=>{
      const last=meals.find(one=>one.since>=0 && one.since<PUFF);
      const floor=last ? height(last.x,last.z) : 0, sigh=sighs[which]!;
      if (yawn>0 && now.time-sigh.at>4.5) {
        sigh.at=now.time;
        sigh.from.copy(mouth);
        sigh.way.copy(ahead);
        const loud=.1*(1-Math.hypot(now.focus.x-mouth.x,now.focus.z-mouth.z)/34);
        if (loud>0) { sound.tone(118,1,loud,"triangle",176,.1); sound.tone(176,1.7,loud,"triangle",62,1.05); sound.rustle(2.4,.7*loud,300,.3); }
      } else if (yawn>0) sigh.from.copy(mouth);
      for (let i=0;i<SEEDS;i++) {
        const n=3*(which*SEEDS+i);
        if (!last) {
          // It breathes out what it has eaten, and that comes down on whoever is beside it.
          const age=now.time-sigh.at-.5-1.7*speck(i,1), far=2.6*(1-Math.exp(-.8*Math.max(0,age)))*(.5+speck(i,2)), glow=age>0 ? .9*rise(0,.35,age)*(1-rise(HANGS-4,HANGS-1.7,age+speck(i,3))) : 0;
          if (glow<=0) { shades.fill(0,n,n+3); continue; }
          const wide=.45*far, own=6.283*speck(i,4);
          spots[n]=sigh.from.x+far*sigh.way.x+wide*Math.sin(own)-realm.camp.x;
          spots[n+1]=Math.max(height(sigh.from.x,sigh.from.z)+.5,sigh.from.y+far*sigh.way.y+.6*wide*Math.cos(1.7*own)-.42*age);
          spots[n+2]=sigh.from.z+far*sigh.way.z+wide*Math.cos(own);
          shades[n]=green.r*glow; shades[n+1]=green.g*glow; shades[n+2]=green.b*glow;
          continue;
        }
        // The Pacer walks on, and they stay about where they were: that is just over the heads of whoever is under it.
        const age=Math.max(0,last.since-.35-1.4*speck(i,1)), out=1-Math.exp(-age*.55), own=6.283*speck(i,2), far=2.6*Math.sqrt(speck(i,3))*out;
        spots[n]=last.x-realm.camp.x+far*Math.sin(own)-.12*age+.12*Math.sin(now.time*1.3+i);
        spots[n+1]=floor+1.5+1.5*speck(i,4)*out-.07*age*speck(i,5)*2+.1*Math.sin(now.time*1.1+2*i);
        spots[n+2]=last.z+far*Math.cos(own)+.12*Math.cos(now.time*1.2+i);
        const glow=age>0 ? 1.1*rise(0,.5,age)*(1-rise(PUFF-7,PUFF-2,last.since+2*speck(i,6))) : 0, tint=i%3 ? green : pale;
        shades[n]=tint.r*glow; shades[n+1]=tint.g*glow; shades[n+2]=tint.b*glow;
      }
      const passed=last?.since ?? NaN, before=was[which]!, near=Math.hypot(now.focus.x-(last?.x ?? 1e9),now.focus.z-(last?.z ?? 0));
      // The bite, and a moment later the pop.
      if (passed>.3 && !(before>.3) && passed<1 && near<26) { const loud=.09*(1-near/26); sound.tone(620,.12,loud,"sine",240); sound.tone(1460,.5,.4*loud,"sine",1300,.05); sound.rustle(.5,.8*loud,900,.02); }
      was[which]=passed;
    });
    cloud.attributes.position!.needsUpdate=cloud.attributes.color!.needsUpdate=true;

    // Something so large can be heard before it can be seen, and felt a little.
    eaters.forEach(({tread},which)=>tread.gait.feet.forEach((_,foot)=>{
      const n=tread.steps(foot), key=which*8+foot, last=fell[key];
      fell[key]=n;
      if (last===undefined || n!==last+1) return;
      tread.spot(foot,n,on);
      const loud=.11*(1-Math.hypot(now.focus.x-on.x,now.focus.z-on.z)/30);
      if (loud>0) { sound.tone(58+3*foot,.24,loud,"sine",36); sound.rustle(.16,.3*loud,420,.02); }
    }));

    // ---- What comes up in its footprints ----
    const count=eaters.map(({tread})=>tread.steps(0));
    if (count.some((one,i)=>one!==steps[i])) {
      steps=count;
      let n=0;
      eaters.forEach(({tread},which)=>{
        const newest=count[which]!;
        // Every seventh print of a foot has a seed in it, and it takes that long to come up.
        const feet=tread.gait.feet.length;
        for (let k=0;k<sprouts;k++) {
          const foot=k%feet, back=6+7*Math.floor(k/feet), first=Math.floor((newest-back)/7)*7+foot;
          tread.spot(foot,first,on);
          const age=tread.gone-tread.lands(foot,first), grown=rise(12,70,age)*(1-rise(7*Math.ceil(sprouts/feet)*2-14,7*Math.ceil(sprouts/feet)*2+4,age));
          spot.compose(at.set(on.x+.2*(speck(first,foot)-.5),height(on.x,on.z)-.02,on.z),turn.setFromAxisAngle(up,6*speck(foot,first)),wide.setScalar((.16+.16*speck(first,k))*grown+1e-3));
          small.setMatrixAt(n++,spot);
        }
      });
      small.count=n;
      small.instanceMatrix.needsUpdate=true;
    }
  };
}
