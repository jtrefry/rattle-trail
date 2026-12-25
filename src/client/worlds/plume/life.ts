// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything alive on Plume that is not a snake.
import * as THREE from "three";
import { noise, rise, speck } from "../painter.ts";
import type { Companion, Creature, Now, Source } from "../painter.ts";
import { foliage, limb, lump, matte, painted, put, weld } from "../props.ts";

/** How far out the forest has breathed: 0 with the fog low, and 1 with it high. */
export const breathedOut=({there}: Pick<Now,"there">)=>THREE.MathUtils.clamp((22-(there.dials[0] ?? 22))/15,0,1);

const BACK=new THREE.Color(0x5f7a5c), SPOT=new THREE.Color(0xa8c088), BELLY=new THREE.Color(0xf0e6c4), PLEAT=new THREE.Color(0xb8a880);
/** One Drifter, five times as long as it is deep. `fine` is for one close by. */
export function drifterBody(fine: boolean): THREE.Group {
  const body=new THREE.Group(), around=fine ? 36 : 14, along=fine ? 30 : 14, shape=new THREE.SphereGeometry(1,around,along), at=shape.attributes.position!, shades=new Float32Array(3*at.count), shade=new THREE.Color();
  // The ball lies along z, with its nose toward +z.
  shape.rotateX(Math.PI/2);
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), round=Math.hypot(x,y) || 1, turn=Math.atan2(x,-y), tail=1-rise(-1,.1,z);
    // Fat in front, thin behind, with pleats below that open when it fills with air.
    const wide=round*(1-.62*tail)*(1+.12*rise(-.3,.6,z)), pleat=rise(-.5,.2,z)*(1-rise(.6,1.25,Math.abs(turn))), ripple=1+.035*pleat*Math.cos(turn*22);
    at.setXYZ(i,2.1*wide*x/round*ripple,1.62*wide*y/round*ripple+.5*tail*tail,5.4*z);
    const low=1-rise(-.25,.25,y/round+.35*noise(z*3,x*3));
    shade.copy(BACK).lerp(SPOT,.75*rise(.2,.45,noise(x*5+z*4,z*7+y*3))).lerp(BELLY,low).lerp(PLEAT,.75*low*pleat*(1-rise(-.7,.2,Math.cos(turn*22))));
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  put(body,shape,painted({roughness:.55,emissive:0x55603c,emissiveIntensity:.3}));
  put(body,fluke(),painted({side:THREE.DoubleSide,roughness:.6}),0,.5,-5.1);
  if (!fine) return body;
  // It combs the air with its lip.
  for (let i=0;i<17;i++) {
    const side=(i-8)*.17;
    put(body,new THREE.CylinderGeometry(.025,.01,1.2+.6*Math.cos(side),4),matte(0xf4eccb),1.62*Math.sin(side),-1.35,3.9+1.05*Math.cos(side)).rotation.x=-.3;
  }
  for (const side of [-1,1]) {
    put(body,limb([[side*.15,-.62,5.2],[side*1.2,-.68,4.5],[side*1.86,-.5,3.4],[side*1.98,-.1,2.7]],.09,.05,5,10),matte(0x4a5a44));
    put(body,new THREE.SphereGeometry(.2,12,9),matte(0x1c1a14,{roughness:.15}),side*1.78,.12,3.3);
    put(body,new THREE.TorusGeometry(.22,.06,6,14),matte(0x8a9a70),side*1.76,.12,3.3).rotation.y=side*1.1;
    // Down the side, a row of pores that glow a little when it is dark.
    for (let k=0;k<9;k++) put(body,new THREE.SphereGeometry(.07-.004*k,6,4),matte(0xd8ffe0,{emissive:0x8affc8,emissiveIntensity:1}),side*(2.06-.012*k*k),.25+.05*Math.sin(k),2-.62*k).castShadow=false;
  }
  // A garden rides along on its back.
  for (let i=0;i<9;i++) put(body,foliage(.24+.2*speck(i,2),i+5,0x35571c,i%4 ? 0x9cc048 : 0xf0b0d0,{cards:9}),painted({side:THREE.DoubleSide}),1.1*(speck(i,3)-.5),1.62-.12*Math.abs(i-3),3-.72*i).castShadow=false;
  return body;
}

/** The tail, wide and flat, and cut in the middle. */
function fluke(): THREE.BufferGeometry {
  return paddle([[0,.7],[.5,.3],[1.5,-.5],[2.5,-1.5],[2.1,-1.55],[1,-1.05],[0,-.75]],true);
}
/** A flat fin from its edge, on one side or on both. Dark at the root and pale at the tips. */
function paddle(edge: [x: number, z: number][],both=false): THREE.BufferGeometry {
  const line=new THREE.Shape(edge.map(([x,z])=>new THREE.Vector2(x,z))), one=new THREE.ShapeGeometry(line);
  const spots=[...one.attributes.position!.array], faces=[...one.index!.array], count=spots.length/3, shades: number[]=[], shade=new THREE.Color();
  if (both) { for (let i=0;i<count;i++) spots.push(-spots[3*i]!,spots[3*i+1]!,0); faces.push(...faces.map(i=>i+count)); }
  const flat: number[]=[];
  for (let i=0;i<spots.length;i+=3) {
    const x=spots[i]!, z=spots[i+1]!, far=Math.min(1,Math.abs(x)/2.5);
    flat.push(x,-.28*far*far,z);
    shade.copy(BACK).lerp(SPOT,rise(.2,1,far));
    shades.push(shade.r,shade.g,shade.b);
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(flat,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/** It goes up with the wind and comes down with it, and is never in a hurry. */
export function drifter(): Creature {
  const object=new THREE.Group(), swims=weld(drifterBody(true)), skin=painted({side:THREE.DoubleSide,roughness:.6});
  object.add(swims);
  const fins=[-1,1].map(side=>{
    const arm=new THREE.Group(), blade=put(arm,paddle([[0,.6],[.9,.5],[2.4,-.2],[3.6,-1.3],[3.3,-1.5],[2,-1],[.8,-.6],[0,-.5]]),skin);
    blade.scale.x=side;
    arm.position.set(side*1.95,-.35,1.7);
    swims.add(arm);
    return arm;
  });
  const tail=new THREE.Group();
  tail.position.set(0,.52,-5.5);
  swims.add(tail);
  return {object,tail,move({time}) {
    swims.position.y=.35*Math.sin(time*.5);
    swims.rotation.z=.09*Math.sin(time*.31);
    swims.rotation.x=.04*Math.sin(time*.5-1);
    fins.forEach((arm,i)=>{ arm.rotation.z=(i ? 1 : -1)*(-.1+.38*Math.sin(time*.8)); });
  }};
}

/** Its back: ribs that run out from the middle, bands that cross them, and a pale rim. */
function shell() {
  const shape=new THREE.SphereGeometry(1,30,14), at=shape.attributes.position!, shades=new Float32Array(3*at.count), pale=new THREE.Color(0xe8dcc0), dark=new THREE.Color(0x8a7460), rose=new THREE.Color(0xc88a94), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), turn=Math.atan2(x,z), out=Math.hypot(x,z), rib=.5+.5*Math.cos(turn*15);
    const wide=1+.05*rib*out+.07*Math.cos(turn*2);
    at.setXYZ(i,1.12*x*wide,.4*y+(y>0 ? .05*rib*out*(1-out) : 0),.84*z*wide);
    shade.copy(pale).lerp(dark,.7*rib*rise(.1,.5,out)*(1-rise(.85,1,out))).lerp(rose,.6*(1-rise(.12,.3,Math.abs(out-.62))));
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  return shape;
}

/** A blind crab, as wide as a table, that sweeps. */
export function snowherd(): Creature {
  const object=new THREE.Group(), leg=matte(0xa58f78), bristle=matte(0xf2ead6);
  put(object,shell(),painted({roughness:.6}),0,.72,0);
  // Stalks that once had eyes. It feels with them now.
  for (const side of [-1,1]) put(object,limb([[side*.2,.75,.7],[side*.3,1.05,.95],[side*.5,1.1,1.3]],.035,.015,5),leg).castShadow=false;
  // It carries a little of its own field about.
  put(object,lump(.6,82,.2),matte(0xf0e9d8),0,1.02,-.1).scale.set(1.2,.3,.9);
  for (let i=0;i<4;i++) put(object,new THREE.ConeGeometry(.05,.3,5),matte(0xd8b4cc),-.35+.24*i,1.3,-.1);
  const legs=Array.from({length:6},(_,i)=>{
    const side=i%2 ? 1 : -1, limb=new THREE.Group();
    put(limb,new THREE.CylinderGeometry(.07,.06,.75,6),leg,side*.28,.05,0).rotation.z=side*-1.1;
    put(limb,new THREE.CylinderGeometry(.06,.03,.7,6),leg,side*.68,-.14,0).rotation.z=side*.25;
    limb.position.set(side*.78,.55,-.5+.45*Math.floor(i/2));
    object.add(limb);
    return limb;
  });
  const brooms=[-1,1].map(side=>{
    const arm=new THREE.Group();
    put(arm,new THREE.CylinderGeometry(.08,.07,.8,6),leg,0,0,.35).rotation.x=Math.PI/2-.35;
    for (let i=0;i<9;i++) put(arm,new THREE.CylinderGeometry(.018,.008,.42,4),bristle,(i-4)*.075,-.36,.78).rotation.x=-.25;
    arm.position.set(side*.55,.6,.55);
    object.add(arm);
    return arm;
  });
  return {object,move({time},pace) {
    const step=.3*Math.min(1,pace/.6);
    legs.forEach((limb,i)=>{ limb.rotation.y=step*Math.sin(time*5+(i%3)*2.1); });
    brooms.forEach((arm,i)=>{ arm.rotation.y=.5*Math.sin(time*2.4+i*Math.PI); });
  }};
}

/** Three bladders of clean air on one stem. Full, they float. Empty, they lie down. */
export function breathPod(): Source {
  const object=new THREE.Group(), skin=matte(0xbfe6c4,{transparent:true,opacity:.62,roughness:.15,emissive:0x4fa878,emissiveIntensity:.5});
  put(object,lump(.3,91,.25,1),matte(0x6f7a48),0,.05,0);
  const pods=Array.from({length:3},(_,i)=>{
    const thread=new THREE.Group(), turn=i*2.1, high=1.5+.42*i;
    put(thread,new THREE.CylinderGeometry(.015,.022,high,5),matte(0xa8b070),0,high/2,0);
    const bladder=put(thread,new THREE.SphereGeometry(.36,16,12),skin,0,high+.3,0);
    put(bladder,new THREE.SphereGeometry(.09,8,6),matte(0xfff1c4,{emissive:0xffd884,emissiveIntensity:1.1}),0,-.1,0);
    thread.rotation.order="YXZ";
    thread.rotation.y=turn;
    object.add(thread);
    return {thread,bladder};
  });
  let size=1, was: boolean | null=null;
  return {object,show(full,{dt,time}) {
    if (was===null) size=full ? 1 : 0;
    was=full;
    size+=((full ? 1 : 0)-size)*Math.min(1,dt*1.4);
    pods.forEach(({thread,bladder},i)=>{
      thread.rotation.x=.16+1.24*(1-size)+.05*Math.sin(time*.9+i*2+object.position.x);
      bladder.scale.set(.4+.6*size,(.2+.95*size),.4+.6*size);
    });
  }};
}

/** A small hunter that swims through the air with four broad fins. It is only here for shiny things. */
export function flit(): Companion {
  const group=new THREE.Group(), back=matte(0x3f8f86,{roughness:.35}), front=matte(0xf2e2b0), fin=matte(0x7fd0b8,{side:THREE.DoubleSide,transparent:true,opacity:.8});
  put(group,new THREE.SphereGeometry(.13,14,10),back).scale.set(.75,.7,1.6);
  put(group,new THREE.SphereGeometry(.11,12,8),front,0,-.03,.04).scale.set(.75,.7,1.5);
  for (const x of [-.06,.06]) put(group,new THREE.SphereGeometry(.035,8,6),matte(0x161410,{roughness:.1}),x,.05,.15);
  const fins=[0,1,2,3].map(i=>{
    const arm=new THREE.Group(), side=i%2 ? 1 : -1;
    const blade=put(arm,new THREE.CircleGeometry(.14,10),fin,side*.13,0,0);
    blade.rotation.x=-Math.PI/2;
    blade.scale.set(1,.6,1);
    arm.position.set(side*.07,.02,i<2 ? .08 : -.1);
    group.add(arm);
    return arm;
  });
  return {group,fly:1.25,side:.6,tick(t,moving) {
    fins.forEach((arm,i)=>{ arm.rotation.z=(i%2 ? 1 : -1)*.6*Math.sin(t*(moving ? 11 : 5)+(i<2 ? 0 : 1.4)); });
    group.rotation.x=.12*rise(-1,1,Math.sin(t*.7));
  }};
}
