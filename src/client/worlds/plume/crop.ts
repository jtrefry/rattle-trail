// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The row in the Snowfields that has a gap in it. Whoever crouches there for
// long enough, and does not move, is taken for something that was planted in
// the wrong place. `plume.rt` moves them, and this draws who does it.
import * as THREE from "three";
import { leaves } from "../cover.ts";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { limb, lump, matte, painted, put, swarm, weld } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { X } from "./ground.ts";
import { snowherd } from "./life.ts";
import { about } from "./moments.ts";

/** The end of the great root, where every furrow begins, and which way this row runs. */
const END={x:X-350,z:-6}, ROW=.427;
/** How far along the row the gap is, and how far apart they stand, in meters. */
const GAP=13.4, APART=1.2;
/** Which way the light comes from, down here. */
const LIGHT=Math.atan2(16,-10);

/** A pale stalk with a bulb at its foot and a cap that leans to the light. It is as tall as somebody who crouches. */
function stalk(size=1) {
  const one=new THREE.Group(), pale=matte(0xefe4cc,{roughness:.6,emissive:0x8a7a5c,emissiveIntensity:.25}), rose=matte(0xe0a4b0,{emissive:0x7a3a48,emissiveIntensity:.3}), lean: [number, number]=[-.16*size,.1*size];
  put(one,lump(.15*size,21,.2,2),pale,0,.06*size,0).scale.y=.7;
  put(one,limb([[0,0,0],[.02*size,.4*size,0],[lean[0]*.5,.72*size,lean[1]*.5],[lean[0],.92*size,lean[1]]],.055*size,.035*size,8,12),pale);
  const cap=put(one,new THREE.SphereGeometry(.17*size,18,10,0,2*Math.PI,0,1.7),rose,lean[0],.9*size,lean[1]);
  cap.scale.y=.8; cap.rotation.set(.35,0,.5);
  const gill=put(one,new THREE.CircleGeometry(.165*size,18),pale,lean[0]*1.02,.892*size,lean[1]*1.02);
  gill.rotation.set(Math.PI/2+.35,.5,0);
  put(one,leaves({count:5,long:.3*size,wide:.13*size,rise:.55,from:.1*size,to:.34*size,root:0xd8cca8,tip:0xf6eef0,seed:9}),painted({side:THREE.DoubleSide,emissive:0x6a5a4c,emissiveIntensity:.25})).castShadow=false;
  for (let i=0;i<6;i++) { const turn=i*2.4, out=.05+.018*i; put(one,new THREE.SphereGeometry(.014*size,6,4),pale,lean[0]+out*size*Math.sin(turn),(1.03-.03*i)*size*.995,lean[1]+out*size*Math.cos(turn)).castShadow=false; }
  return weld(one);
}

export function crop(stage: Stage) {
  const {group,height,sound,cast}=stage, cue=cues(), all=new THREE.Group();
  const spots=Array.from({length:12},(_,i)=>i-5).filter(k=>k!==0).map(k=>{ const far=GAP+APART*k; return [END.x-far*Math.cos(ROW),END.z-far*Math.sin(ROW)] as const; });
  const parts=(stalk().children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]).map(({geometry,material})=>swarm(all,geometry,material,spots.length));
  spots.forEach(([x,z],i)=>{ for (const {place} of parts) place(i,x+.05*(speck(i,3)-.5),height(x,z),z+.05*(speck(i,4)-.5),.86+.26*speck(i,2),.3*(speck(i,5)-.5)); });
  // Each stands on a small heap, and the empty one is there too.
  const heaps=swarm(all,lump(.36,83,.2,2),matte(0xe6dcc8),spots.length+1), gap=[END.x-GAP*Math.cos(ROW),END.z-GAP*Math.sin(ROW)] as const;
  [...spots,gap].forEach(([x,z],i)=>heaps.place(i,x,height(x,z)-.16,z,i<spots.length ? 1 : 1.25,i));
  group.add(all);

  // The two who come. They are only there for this.
  const herd=[0,1].map(()=>{ const one=snowherd({heap:false}); one.object.visible=false; group.add(one.object); return one; });
  const snow=swarm(group,lump(.05,5,.3,1),matte(0xf6f0e2),44), sprout=stalk(.42);
  snow.mesh.visible=sprout.visible=false;
  sprout.matrixAutoUpdate=false;
  group.add(sprout);
  const head=new THREE.Matrix4(), shift=new THREE.Matrix4(), puffs=Array.from({length:44},()=>({x:0,y:0,z:0,since:-9,way:0}));
  let next=0;
  /** Snow flies up where they pat. */
  function puff(x: number,y: number,z: number,time: number,count=7) {
    for (let i=0;i<count;i++) Object.assign(puffs[next++%puffs.length]!,{x,y,z,since:time,way:6.28*speck(next,i)});
  }
  const PATS=[[0,6],[0,6.75],[1,7.7],[1,8.45],[0,19.3],[1,19.3],[0,20.05],[1,20.05]] as const, middle={x:0,z:0};
  return (now: Now)=>{
    all.visible=Math.hypot(now.focus.x-END.x,now.focus.z-END.z)<90;
    const scene=playing(now,"crop");
    for (const {object} of herd) object.visible=Boolean(scene);
    snow.mesh.visible=Boolean(scene);
    sprout.visible=false;
    if (!scene) { cue(null,"",()=>{}); return; }
    const t=scene.age, who=about(now,scene,scene,9), moves=scene.through("move",6);
    middle.x=who?.x ?? scene.x+(gap[0]-scene.x)*moves; middle.z=who?.z ?? scene.z+(gap[1]-scene.z)*moves;
    const ahead=Math.atan2(gap[0]-scene.x,gap[1]-scene.z), near=who?.id===now.you.id ? 1 : 1-Math.min(1,Math.hypot(now.focus.x-middle.x,now.focus.z-middle.z)/30);
    herd.forEach((one,i)=>{
      const side=i ? 1 : -1, comes=rise(.3+.7*i,5.4+.4*i,t), goes=rise(22+.6*i,26,t), turns=1.5*scene.through("turn",2.3);
      // They come from both sides, walk round you a little, and then stand behind what has to move.
      const from=ahead+Math.PI+side*1.5-turns, behind=ahead+Math.PI+side*.62, to=rise(11.2,12,t);
      const angle=from+Math.atan2(Math.sin(behind-from),Math.cos(behind-from))*to, out=1.42+12*(1-comes)+13*goes*goes-.12*Math.sin(Math.PI*2*Math.min(1,moves*3))*to;
      const x=middle.x+out*Math.sin(angle), z=middle.z+out*Math.cos(angle), pats=PATS.reduce((most,[which,at])=>which===i ? Math.max(most,rise(at-.32,at-.06,t)*(1-rise(at,at+.16,t))) : most,0);
      one.object.position.set(x,height(x,z),z);
      one.object.rotation.y=Math.atan2(middle.x-x,middle.z-z)+Math.PI*rise(22.2+.6*i,23.4+.6*i,t);
      one.pats(pats);
      one.move(now,(comes>0 && comes<1) || goes>0 ? 2.2 : turns>0 && t<18.4 ? .6 : 0);
    });
    PATS.forEach(([i,at],k)=>cue(scene,"come",()=>{
      const {position}=herd[i]!.object;
      puff((position.x+middle.x)/2+.2*(middle.x-position.x),height(middle.x,middle.z)+(k<4 ? .75 : .1),(position.z+middle.z)/2+.2*(middle.z-position.z),t);
      sound.tone(150-12*i,.13,.13*near,"sine",85);
      sound.rustle(.16,.09*near,900);
    },at+.001*k));
    cue(scene,"come",()=>{ for (let i=0;i<9;i++) sound.rustle(.12,.05*near,1500+200*(i%2),.52*i); },.4);
    cue(scene,"turn",()=>{ for (let i=0;i<4;i++) sound.rustle(.3,.06*near,800,.5*i); });
    // They know which way everything ought to face.
    cue(scene,"turn",()=>{ if (scene.mine) stage.glance(LIGHT,-.06); },.35);
    for (let i=0;i<8;i++) cue(scene,"move",()=>{ sound.rustle(.55,.08*near,520+60*(i%3)); puff(middle.x-.5*Math.sin(ahead)+.3*Math.cos(ahead)*(i%2 ? 1 : -1),height(middle.x,middle.z)+.08,middle.z-.5*Math.cos(ahead)-.3*Math.sin(ahead)*(i%2 ? 1 : -1),t,5); },.72*i+.02);
    cue(scene,"row",()=>{ [392,493.9,587.3].forEach((hz,i)=>sound.tone(hz,1.6-.2*i,.03*near,"sine",hz,.14*i)); },.4);
    puffs.forEach((one,i)=>{
      const age=t-one.since, out=.7*(1-Math.exp(-2.4*age)), much=age>=0 && age<1.6 ? 1-age/1.6 : 0;
      snow.place(i,one.x+out*Math.sin(one.way),one.y+1.1*age*Math.exp(-1.6*age),one.z+out*Math.cos(one.way),much*(.7+speck(i,8)));
    });
    if (!who) return;
    // And you have come on nicely.
    cast.push({id:who.id,head});
    const grows=rise(19.6,21.4,t)*scene.ending(.6);
    if (grows<=0 || head.elements[15]!==1) return;
    sprout.visible=true;
    sprout.matrix.setPosition(0,0,0).makeScale(grows,grows,grows).premultiply(shift.makeTranslation(head.elements[12]!,head.elements[13]!+.2,head.elements[14]!));
    sprout.matrixWorldNeedsUpdate=true;
  };
}
