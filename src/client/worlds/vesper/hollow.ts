// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Bell Hollow. The ground is a bowl with ledges, great petals of stone stand
// round its rim, and hundreds of bells grow in it. The edge of the day takes
// most of a minute to cross it, and the bells ring one after another as it
// does, the large ones low and the small ones high.
import * as THREE from "three";
import { dots } from "../dots.ts";
import { hills, noise, phone, rise, speck } from "../painter.ts";
import type { Fine } from "../ground.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { stony } from "../clad.ts";
import { rock, put } from "../props.ts";
import { colored, crossed, ringing } from "./chimes.ts";
import { X } from "./river.ts";
import { side } from "./sounds.ts";

/** As in `hollow.rt`. */
export const HOLLOW={x:X+70,z:-110};
const FLOOR=7.4, BRIM=19.4;
/** The ledges need a finer net. */
export const BOWL: Fine={west:HOLLOW.x-25,east:HOLLOW.x+25,north:HOLLOW.z-25,south:HOLLOW.z+25,apart:phone ? 1 : .5};

/** How much of the ground here is the bowl's own, from 0 to 1. */
export const inBowl=(x: number,z: number)=>1-rise(25,33,Math.hypot(x-HOLLOW.x,z-HOLLOW.z));

/** From 0 to 1 on the flat floor in the middle. */
export const onFloor=(x: number,z: number)=>1-rise(FLOOR-1.4,FLOOR+.4,Math.hypot(x-HOLLOW.x,z-HOLLOW.z)+.8*noise(x*.6,z*.6));

/** Four ledges up to the rim, and an easy slope down on the outside. */
export function bowl(x: number,z: number) {
  const dx=x-HOLLOW.x, dz=z-HOLLOW.z, away=Math.hypot(dx,dz);
  if (away>34) return 0;
  const rough=.8*noise(x/4.3,z/4.3), up=(away+rough-FLOOR-.6)/3.1, step=Math.floor(up), part=up-step;
  // Each ledge is nearly flat, and then goes up all at once.
  const ledges=THREE.MathUtils.clamp(step+rise(.62,.98,part)+.12*part,0,4)*.78;
  const outside=1-rise(BRIM+3.4,33,away+rough);
  // The ways in, from the south and from the east.
  const south=dz>0 ? 1-rise(1.8,4.6,Math.abs(dx+.1*dz)) : 0, east=dx>0 ? 1-rise(1.6,4.2,Math.abs(dz-.18*dx)) : 0;
  return (ledges*outside+.16*rough*rise(FLOOR,FLOOR+3,away)*outside)*(1-Math.max(south,east))-.35*(1-rise(3,FLOOR+1,away));
}

const BEDS=[0xffb090,0xc88068,0xffd0a8,0xb87058,0xffe0c0];
/** A petal of layered stone, eight meters high. It looks at +z, and its tip leans back, and a little to one side. */
export const petal=(seed: number): Model=>()=>{
  const tilt=1.5*(speck(seed,1)-.5), belly=.36+.2*speck(seed,2), broad=1.95+.6*speck(seed,3);
  const build=(fine: boolean)=>{
    const one=new THREE.Group(), around=fine ? phone ? 16 : 28 : 10, up=fine ? phone ? 13 : 26 : 8, shape=new THREE.CylinderGeometry(1,1,1,around,up), at=shape.attributes.position!, shades=new Float32Array(3*at.count), shade=new THREE.Color(), beds=BEDS.map(bed=>new THREE.Color(bed));
    for (let i=0;i<at.count;i++) {
      const v=at.getY(i)+.5, sx=at.getX(i), sz=at.getZ(i), rim=Math.hypot(sx,sz) || 1e-4, across=sx/rim, deep=sz/rim;
      // Narrow at the foot, broadest below the middle, and drawn to a tip that has crumbled.
      const swell=v<belly ? .58+.42*Math.sin(Math.PI/2*v/belly) : Math.cos(Math.PI/2*Math.min(1,(v-belly)/(1.03-belly)))**1.2;
      const bed=v*15+1.4*noise(sx+seed*5,v*2), step=Math.floor(bed), ragged=1+.13*(speck(step,seed+Number(sx>0))-.5)*rise(.05,.3,bed-step)+.12*noise(v*5+seed*3,across*2);
      const wide=broad*swell*ragged, thick=.8*(1-.6*v)*(.8+.2*ragged), x=rim*wide*across, y=8.4*v-.5;
      const worn=.16*hills(x*.9+7*seed,y*.9)+.07*noise(x*3,y*3+2*deep);
      // Hollow like a spoon on the side that looks at the bells.
      const cup=.17*(x*x)*(1-.4*v), back=-2.1*v*v;
      at.setXYZ(i,x+tilt*v*v*1.4+worn*x/(Math.abs(x)+.4),y+.3*rise(.8,1,v)*noise(x*2.7,3+seed),rim*thick*deep+worn+cup+back);
      shade.copy(beds[Math.abs(step)%BEDS.length]!).multiplyScalar(.62+.42*rise(-.3,2.4,y));
      shades.set([shade.r,shade.g,shade.b],3*i);
    }
    shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
    shape.computeVertexNormals();
    put(one,shape,stony("vesper-rock",{size:2.9,color:0xf0a888,deep:1.2}));
    if (fine) for (let i=0;i<5;i++) put(one,rock(.3+.42*speck(i,seed+4),i+81,{color:0xe0a890,top:0xffe0c8,cut:.7,detail:phone ? 1 : 2}),stony("vesper-rock",{size:2.4,color:0xf0a888}),3.4*(speck(i,seed+5)-.5),.05,.9*(speck(i,seed+6)-.6)-.3);
    return one;
  };
  const one=build(true);
  one.userData.far=build(false);
  return one;
};

/** Everything that the bowl does by itself: the ringing, the dust that comes off, and the bells that somebody touches. */
export function hollow({group,height,sound,realm}: Stage) {
  const bells=realm.things.flatMap(({kind,at})=>kind==="bell" ? at.map(([x,z,,size])=>({x:x!,z:z!,size:size ?? 1})) : []).filter(({x,z})=>Math.hypot(x-HOLLOW.x,z-HOLLOW.z)<BRIM+2).sort((a,b)=>a.x-b.x);
  const COUNT=phone ? 150 : 320, dust=new THREE.Points(new THREE.BufferGeometry(),dots({size:.075,color:0xffd9a0,blending:THREE.AdditiveBlending})), at=new THREE.BufferAttribute(new Float32Array(3*COUNT),3), born=new Float32Array(COUNT).fill(-99), from=new Float32Array(4*COUNT);
  dust.geometry.setAttribute("position",at);
  dust.frustumCulled=false;
  group.add(dust);
  const near=new Map<number, number>();
  let next=0, was=NaN, voice=0;
  function burst(x: number,y: number,z: number,size: number,time: number) {
    for (let k=0;k<(phone ? 2 : 4);k++) {
      const i=next++%COUNT;
      born[i]=time+.5*speck(next,3);
      from.set([x+.3*size*(speck(next,4)-.5),y+.45*size,z+.3*size*(speck(next,5)-.5),speck(next,6)],4*i);
    }
  }
  return (now: Now)=>{
    const {time,focus,there,dt}=now, away=Math.hypot(focus.x-HOLLOW.x,focus.z-HOLLOW.z);
    dust.visible=away<90;
    if (away>90) { was=NaN; return; }
    // Which of them the edge of the day has passed since the last picture.
    const passes=Number.isFinite(was) ? crossed(was,there.phase) : null;
    const all=Number.isFinite(was) && colored(was,there.phase);
    was=there.phase;
    // After a flare they all open at once, and nobody in the Band has ever heard anything like it.
    if (all) for (let k=0;k<22;k++) { const bell=bells[Math.floor(bells.length*speck(k,2))]!; ringing(sound,1.7-.055*k,.045,side(now,bell.x,bell.z),.07*k+.3*speck(k,3)); burst(bell.x,height(bell.x,bell.z),bell.z,bell.size,time); }
    if (passes) for (const bell of bells) if (bell.x>passes.from && bell.x<=passes.to) {
      const gap=Math.hypot(bell.x-focus.x,bell.z-focus.z);
      burst(bell.x,height(bell.x,bell.z),bell.z,bell.size,time);
      // As many as an ear can tell apart.
      if (voice<1.1) { ringing(sound,bell.size,.05*(1-rise(4,60,gap)),side(now,bell.x,bell.z)); voice+=.22; }
    }
    voice=Math.max(0,voice-2.4*dt);
    // Whoever brushes against one rings it.
    if (away<BRIM+3) for (let i=0;i<bells.length;i++) {
      const bell=bells[i]!, gap=Math.hypot(bell.x-focus.x,bell.z-focus.z);
      if (gap>.42+.26*bell.size) { near.delete(i); continue; }
      if (!near.has(i)) { near.set(i,time); ringing(sound,bell.size,.035,side(now,bell.x,bell.z)); burst(bell.x,height(bell.x,bell.z),bell.z,bell.size,time); }
    }
    for (let i=0;i<COUNT;i++) {
      const age=time-born[i]!;
      if (age<0 || age>7) { at.setXYZ(i,0,-99,0); continue; }
      const [x,y,z,mood]=[from[4*i]!,from[4*i+1]!,from[4*i+2]!,from[4*i+3]!];
      // Up with the breath of the bell, and then away on the wind, to the west.
      at.setXYZ(i,x-.05*age*age-.2*Math.sin(age*1.3+mood*9),y+1.5*(1-Math.exp(-.8*age))-.09*age*rise(2,7,age)*3,z+.25*Math.sin(age*.9+mood*20));
    }
    at.needsUpdate=true;
  };
}
