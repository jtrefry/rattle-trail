// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything alive on Plume that is not a snake.
import * as THREE from "three";
import { noise, rise, speck } from "../painter.ts";
import type { Companion, Creature, Now } from "../painter.ts";
import { playing } from "../scene.ts";
import { foliage, limb, lump, matte, painted, put, swarm, weld } from "../props.ts";

/** How far out the forest has breathed: 0 with the fog low, and 1 with it high. */
export const breathedOut=({there}: Pick<Now,"there">)=>THREE.MathUtils.clamp((22-(there.dials[0] ?? 22))/15,0,1);

const BACK=new THREE.Color(0x5f7a5c), SPOT=new THREE.Color(0xa8c088), BELLY=new THREE.Color(0xf0e6c4), PLEAT=new THREE.Color(0xb8a880);
// No picture on the website yet: plume-drifter. See NOT_YET in tools/pictures/shots.mjs.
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

  // It sleeps nearly all the time, so its lids are nearly always down.
  const lids=[-1,1].map(side=>{
    const lid=put(swims,new THREE.SphereGeometry(.235,16,8,0,2*Math.PI,0,1.6),matte(0x5f7a5c,{roughness:.6}),side*1.77,.12,3.3);
    lid.rotation.order="YXZ";
    lid.rotation.y=side*Math.PI/2;
    lid.castShadow=false;
    return lid;
  });
  // Its mouth: a sack under its chin that lets itself down, and what goes in.
  const mouth=new THREE.Group(), pleats=new THREE.SphereGeometry(1,40,16,0,2*Math.PI,Math.PI/2,Math.PI/2), at=pleats.attributes.position!, shades: number[]=[], shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const turn=Math.atan2(at.getX(i),at.getZ(i)), fold=.5+.5*Math.cos(turn*26);
    at.setXYZ(i,at.getX(i)*(1+.03*fold),at.getY(i)*(1+.05*fold),at.getZ(i)*(1+.03*fold));
    shade.copy(BELLY).lerp(PLEAT,.8*(1-fold));
    shades.push(shade.r,shade.g,shade.b);
  }
  pleats.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  pleats.computeVertexNormals();
  put(mouth,pleats,painted({side:THREE.DoubleSide,roughness:.6})).scale.set(1.6,1.5,2.5);
  const throat=put(mouth,new THREE.CircleGeometry(1,36).rotateX(Math.PI/2),matte(0x7a3440,{side:THREE.DoubleSide,roughness:.8,emissive:0x3a1018,emissiveIntensity:.5}),0,-.06,0);
  throat.scale.set(1.52,1,2.4);
  throat.castShadow=false;
  mouth.position.set(0,-.55,2.5);
  swims.add(mouth);
  const FOOD=110, food=swarm(swims,new THREE.SphereGeometry(.075,7,5),matte(0xfff2c0,{emissive:0xffd070,emissiveIntensity:.9}),FOOD), wisps=swarm(swims,new THREE.SphereGeometry(1,12,8),matte(0xf6f0d8,{transparent:true,opacity:.13,depthWrite:false}),12);
  food.mesh.castShadow=wisps.mesh.castShadow=false;

  return {object,tail,move(now) {
    const {time,there}=now, here=(id: string)=>{ const one=playing(now,id); return one && Math.hypot(one.x-object.position.x,one.z-object.position.z)<27 ? one : null; };
    const rolls=here("drifter-1"), eats=here("drifter-2"), age=rolls?.age ?? 99, over=rise(0,4.8,age);
    // It does not wake up for this. One eye makes sure that you are nobody.
    const looks=rolls ? rise(.5,1.3,age)*(1-rise(4.6,6,age)) : 0;
    swims.position.y=.35*Math.sin(time*.5)-(rolls ? 1.1*Math.sin(Math.PI*over) : 0);
    swims.rotation.z=.09*Math.sin(time*.31)+(rolls ? 2*Math.PI*over : 0);
    swims.rotation.x=.04*Math.sin(time*.5-1);
    fins.forEach((arm,i)=>{ arm.rotation.z=(i ? 1 : -1)*(-.1+.38*Math.sin(time*.8)+(rolls ? .7*Math.sin(Math.PI*over) : 0)); });
    lids.forEach((lid,i)=>{ lid.rotation.x=-.15-1.15*(i ? looks : .3*looks); });

    // It sinks with its mouth open, as long as the forest breathes in.
    const sinks=rise(.1,.5,-(there.dials[1] ?? 0)), t=eats?.age ?? 0, gulps=eats ? rise(6,6.9,t)*(1-rise(9,10.5,t)) : 0;
    const wide=Math.max(.42*sinks,eats ? rise(0,2,t)*(1-gulps)*eats.ending(2) : 0)*(1-gulps);
    mouth.scale.set(1+.12*wide,.12+.95*wide,1+.08*wide);
    mouth.rotation.x=.34*wide;
    mouth.position.y=-.62-.14*wide;
    // What it has swallowed goes the way of everything.
    const lump_=eats ? Math.sin(Math.PI*rise(6.6,8.6,t)) : 0;
    swims.scale.set(1+.07*lump_,1+.05*lump_,1);
    const streams=Math.max(.35*wide,eats ? rise(.8,2.6,t)*(1-rise(5.6,6.4,t)) : 0);
    food.mesh.visible=wisps.mesh.visible=streams>.02;
    if (!food.mesh.visible) return;
    const flow=time*(eats ? .42 : .16);
    for (let i=0;i<FOOD;i++) {
      const u=(flow*(.7+.6*speck(i,1))+speck(i,2))%1, way=6.28*speck(i,3)+u*1.6, out=(5.5*(1-u)**1.4+.25)*Math.sqrt(speck(i,4)+.08);
      food.place(i,1.15*out*Math.sin(way),-.9+out*Math.cos(way)*.8-1.4*(1-u),4.4+10*(1-u)**1.25-1.6*u*u,streams*rise(0,.15,u)*(1-rise(.9,1,u))*(.7+.7*speck(i,5)));
    }
    for (let i=0;i<12;i++) {
      const u=(flow*.7+i/12)%1, way=i*2.4+u, out=4.2*(1-u)**1.3;
      wisps.place(i,out*Math.sin(way),-1.2+.7*out*Math.cos(way),4.6+9*(1-u)**1.2,streams*rise(0,.3,u)*(1-rise(.8,1,u))*(.35+1.5*(1-u)));
    }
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

// No picture on the website yet: plume-snowherd. See NOT_YET in tools/pictures/shots.mjs.
/** A blind crab, as wide as a table, that sweeps. It pushes a heap in front of it, unless it has come for something else. */
export function snowherd({heap=true}={}): Creature & { object: THREE.Group; move(now: Now,pace: number): void; pats(much: number): void } {
  const object=new THREE.Group(), body=new THREE.Group(), trunk=new THREE.Group(), leg=matte(0xa58f78), bristle=matte(0xf2ead6);
  object.add(body);
  put(trunk,shell(),painted({roughness:.6}),0,.72,0);
  // Stalks that once had eyes. It feels with them now.
  for (const side of [-1,1]) put(trunk,limb([[side*.2,.75,.7],[side*.3,1.05,.95],[side*.5,1.1,1.3]],.035,.015,5),leg);
  // It carries a little of its own field about.
  put(trunk,lump(.6,82,.2),matte(0xf0e9d8),0,1.02,-.1).scale.set(1.2,.3,.9);
  for (let i=0;i<4;i++) put(trunk,new THREE.ConeGeometry(.05,.3,5),matte(0xd8b4cc),-.35+.24*i,1.3,-.1);
  body.add(weld(trunk));
  const legs=Array.from({length:6},(_,i)=>{
    const side=i%2 ? 1 : -1, limb=new THREE.Group();
    put(limb,new THREE.CylinderGeometry(.07,.06,.75,6),leg,side*.28,.05,0).rotation.z=side*-1.1;
    put(limb,new THREE.CylinderGeometry(.06,.03,.7,6),leg,side*.68,-.14,0).rotation.z=side*.25;
    const whole=weld(limb);
    whole.position.set(side*.78,.55,-.5+.45*Math.floor(i/2));
    body.add(whole);
    return whole;
  });
  const brooms=[-1,1].map(side=>{
    const arm=new THREE.Group();
    put(arm,new THREE.CylinderGeometry(.08,.07,.8,6),leg,0,0,.35).rotation.x=Math.PI/2+.35;
    put(arm,new THREE.CylinderGeometry(.035,.035,.7,6),leg,0,-.15,.75).rotation.z=Math.PI/2;
    for (let i=0;i<9;i++) put(arm,new THREE.CylinderGeometry(.018,.008,.42,4),bristle,(i-4)*.075,-.36,.78).rotation.x=-.25;
    const whole=weld(arm);
    whole.rotation.order="YXZ";
    whole.position.set(side*.55,.6,.55);
    body.add(whole);
    return whole;
  });
  // What it is sweeping, and what grows out of that.
  const pile=new THREE.Group(), snow=put(pile,lump(.62,84,.2,2),matte(0xf6f0e2));
  const crops=[-.26,.02,.29].map((x,i)=>{
    const one=new THREE.Group(), pale=matte(0xefe4cc,{emissive:0x8a7a5c,emissiveIntensity:.25});
    put(one,limb([[0,-.1,0],[.03,.25,0],[-.05,.5,.02]],.045,.03,7,8),pale);
    put(one,new THREE.SphereGeometry(.11,14,8,0,2*Math.PI,0,1.7),matte(0xe0a4b0,{emissive:0x7a3a48,emissiveIntensity:.3}),-.05,.49,.02).scale.y=.8;
    const whole=weld(one);
    whole.position.set(x,.2,.06*i-.06);
    pile.add(whole);
    return whole;
  });
  const crumbs=swarm(pile,new THREE.SphereGeometry(.022,5,4),matte(0xf0d8d8),12);
  crumbs.mesh.castShadow=false;
  pile.position.z=1.72;
  pile.visible=heap;
  body.add(pile);
  const stands=new THREE.Vector3(), step_=new THREE.Vector3();
  let patting=0, stays=false, faces=0;
  return {object,pats(much) { patting=much; },move(now,pace) {
    const {time}=now, step=.3*Math.min(1,pace/.6);
    // Whoever watches it work sees it stop beside one heap. Afterwards it catches up with where it meant to be.
    const one=heap ? playing(now,"snowherd-2") : null, works=one && Math.hypot(one.x-object.position.x,one.z-object.position.z)<14 ? one : null, t=works?.age ?? 0;
    if (works && !stays) { stands.copy(object.position); faces=object.rotation.y; }
    stays=Boolean(works);
    const hold=works ? 1-rise(8.2,10.8,t) : 0;
    step_.copy(stands).sub(object.position).multiplyScalar(hold).applyAxisAngle(UP,-object.rotation.y);
    body.position.set(step_.x,0,step_.z);
    body.rotation.y=hold*Math.atan2(Math.sin(faces-object.rotation.y),Math.cos(faces-object.rotation.y));
    const pat=(at: number)=>works ? rise(at-.35,at-.06,t)*(1-rise(at,at+.17,t)) : 0, up=Math.max(patting,pat(.75),pat(1.6)), busy=works ? rise(0,.3,t)*(1-rise(7.4,8.2,t)) : patting ? 1 : 0;
    const picks=works ? rise(3.6,4.4,t)*(1-rise(7,7.8,t)) : 0, moves=works ? step*(1-hold)+.2*(t>8.2 ? 1 : 0) : step;
    legs.forEach((limb,i)=>{ limb.rotation.y=moves*Math.sin(time*5+(i%3)*2.1); });
    brooms.forEach((arm,i)=>{
      arm.rotation.y=.5*Math.sin(time*2.4+i*Math.PI)*(1-busy)+(i ? -.32 : .32)*busy;
      // Both to pat, and one to eat.
      arm.rotation.x=-1.05*up-(i ? .95*picks*(.75+.25*Math.sin(t*9)) : .1*picks);
    });
    if (!heap) return;
    const flat=.12*rise(.75,.85,t)+.14*rise(1.6,1.7,t);
    snow.scale.set(1.15+flat,.6-flat,.8+flat);
    crops.forEach((crop,i)=>{
      const grows=works ? rise(1.9+.35*i,3.1+.4*i,t)*(1-rise(9.4,10.4,t)) : 0, eaten=i===2 ? rise(4.6,7,t) : 0;
      crop.visible=grows>.01 && eaten<.98;
      crop.scale.set(1,1,1).multiplyScalar(Math.max(.01,grows*(1-.75*eaten)));
      // One goes up to its mouth, in the broom.
      crop.position.set([-.26,.02,.29][i]!+(i===2 ? .1*picks : 0),.2+(i===2 ? .42*picks : 0),.06*i-.06-(i===2 ? .62*picks : 0));
      crop.rotation.set(i===2 ? -.5*picks : 0,0,i===2 ? .25*picks*Math.sin(t*9) : 0);
    });
    for (let i=0;i<12;i++) { const age=((t-4.8)*1.1+i/12)%1; crumbs.place(i,.35+.14*(speck(i,1)-.5),.75-.9*age*age,-.62+.16*(speck(i,2)-.5),works && t>4.8 && t<7.2 && age>0 ? 1-.4*age : 0); }
  }};
}
const UP=new THREE.Vector3(0,1,0);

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
