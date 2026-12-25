// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Thaw: a piece of another season has got loose. In winter it is a round of
// spring, and in summer it is a round of winter. It runs in circles, and what
// grows in it has to hurry.
import * as THREE from "three";
import { noise, rise, speck } from "../worlds/painter.ts";
import type { Stage } from "../worlds/painter.ts";
import { blades, leaves } from "../worlds/cover.ts";
import { painted, swarm } from "../worlds/props.ts";
import { counter, flecks, flock, loudness, patch, pillar, sparks } from "./stage.ts";
import type { Maker } from "./stage.ts";

/** How wide it is, as the server has it, and how far apart its tufts stand. */
const WIDE=7, APART=.95, ACROSS=Math.ceil(2*WIDE/APART)+1;
/** A flower is open for this long after it lands, in seconds. The server takes it away then. */
const STAYS=5.2;

const PETALS=[0xff8fb8,0xffd34a,0xb58cff,0xff7a5c];

function flower(color: number) {
  const one=new THREE.Group(), look=painted({side:THREE.DoubleSide,roughness:.6,emissive:color,emissiveIntensity:.28}), leaf=painted({side:THREE.DoubleSide});
  one.add(new THREE.Mesh(blades({count:5,tall:.5,wide:.07,spread:.05,lean:.12,root:0x2f5a26,tip:0x6fa844}),leaf));
  const head=new THREE.Group(), dark=new THREE.Color(color).multiplyScalar(.55).getHex();
  head.position.y=.52;
  head.add(new THREE.Mesh(leaves({count:8,long:.34,wide:.2,rise:.34,root:dark,tip:color,belly:.6}),look),new THREE.Mesh(leaves({count:6,long:.2,wide:.13,rise:.7,root:dark,tip:0xffffff,belly:.6,seed:4}),look));
  head.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.07,1).translate(0,.05,0),new THREE.MeshStandardMaterial({color:0xffdf6a,emissive:0xffb62e,emissiveIntensity:.5})));
  one.add(head);
  one.userData.head=head;
  return one;
}
/** What blooms in a round of winter: frost, in the shape of a flower. */
function frost() {
  const one=new THREE.Group(), ice=painted({side:THREE.DoubleSide,roughness:.15,emissive:0x6fb8ff,emissiveIntensity:.4});
  one.add(new THREE.Mesh(blades({count:4,tall:.5,wide:.06,spread:.04,lean:.1,root:0x8fc4e8,tip:0xe8f8ff}),ice));
  const head=new THREE.Group();
  head.position.y=.52;
  for (const lift of [.12,.6]) head.add(new THREE.Mesh(leaves({count:6,long:.36,wide:.1,rise:lift,root:0x7fc0f0,tip:0xffffff,belly:.35,seed:7}),ice));
  one.add(head);
  one.userData.head=head;
  return one;
}

function round({group,height}: Stage,mild: boolean) {
  const middle=new THREE.Color(mild ? 0x5f9a35 : 0xf2f8ff), rim=new THREE.Color(mild ? 0x8fb24a : 0xcfe4f5);
  const ground=patch(height,WIDE,(out,turn)=>[middle.clone().lerp(rim,out*out),1-rise(.62,1,out+.12*noise(3*Math.sin(turn)+5,3*Math.cos(turn)))]);
  group.add(ground.mesh);
  const tuft=mild ? blades({count:9,tall:.42,wide:.06,spread:.34,lean:.3,root:0x2c5a22,tip:0xa6cf57}) : blades({count:7,tall:.3,wide:.07,spread:.3,lean:.12,root:0xa8cbe4,tip:0xffffff});
  return {ground,tufts:swarm(group,tuft,painted({side:THREE.DoubleSide}),ACROSS*ACROSS)};
}

export const spring: Maker=stage=>{
  const {group,height,sound,phone}=stage;
  let made: ReturnType<typeof round> | null=null, mild=true, laid=[NaN,NaN];
  const follow=flock(group,id=>mild ? flower(PETALS[id%PETALS.length]!) : frost()), caught=sparks(group,0xffe9a8), more=counter();
  const light=pillar(0xffe2a0,WIDE*.8,34), air=flecks(group,{many:phone ? 90 : 200,color:0xffffff,size:.03,going:[.7,-.35,.5],wide:30,high:9,wander:1.6});
  group.add(light.mesh);
  let x=NaN, z=0, tick=0;
  return (event,now,strong)=>{
    if (!made) {
      // Whatever the season is, this is the other one.
      mild=(now.there.dials[0] ?? 1)>.4;
      made=round(stage,mild);
      light.tint(mild ? 0xffe2a0 : 0xbfe0ff);
    }
    const {focus,dt,time}=now, share=Number.isNaN(x) ? 1 : 1-Math.exp(-dt*7);
    x=(Number.isNaN(x) ? event.x : x)+(event.x-x || 0)*share;
    z+=(event.z-z)*share;
    if (!(Math.hypot(x-laid[0]!,z-laid[1]!)<.04)) { made.ground.lay(x,z); laid=[x,z]; }
    (made.ground.mesh.material as THREE.MeshStandardMaterial).opacity=strong;
    // Every tuft stands in its own place, comes up when the season arrives, and goes when it leaves.
    const i0=Math.round(x/APART)-(ACROSS>>1), j0=Math.round(z/APART)-(ACROSS>>1);
    for (let n=0;n<ACROSS*ACROSS;n++) {
      const i=i0+n%ACROSS, j=j0+Math.floor(n/ACROSS), tx=(i+.8*speck(i,j)-.4)*APART, tz=(j+.8*speck(j,i)-.4)*APART;
      made.tufts.place(n,tx,height(tx,tz),tz,strong*(.7+.6*speck(i+3,j))*(1-rise(WIDE-2.6,WIDE-.4,Math.hypot(tx-x,tz-z))),6.28*speck(i,j+9));
    }
    light.mesh.position.set(x,height(x,z),z);
    light.shine((mild ? .5 : .6)*strong);
    const {all,gone}=follow(event.motes,now), got=more(event);
    for (const {thing,x: fx,z: fz,wait} of all) {
      // It opens as it lands, and shuts when it has found out what day it is.
      const open=1-rise(0,900,wait), shut=rise(STAYS-1.6,STAYS-.1,-wait/1000);
      thing.position.set(fx,height(fx,fz),fz);
      thing.scale.setScalar(Math.max(.01,1.25*open*(1-.75*shut)));
      thing.rotation.y=mild ? .5*Math.sin(time+fx) : 0;
      const head=thing.userData.head as THREE.Group;
      head.scale.set(1-.6*shut,1+.5*shut,1-.6*shut);
      head.rotation.x=.9*shut;
    }
    if (got) for (const {x: fx,z: fz} of gone) if (Math.hypot(fx-focus.x,fz-focus.z)<4) {
      caught.burst(fx,height(fx,fz)+.6,fz);
      sound.tone(880,.22,.035,"triangle",1175);
      sound.tone(1175,.3,.025,"triangle",1319,.08);
    }
    air(now,focus.y-1.4,.8*strong*loudness(Math.hypot(x-focus.x,z-focus.z),30));
    caught.fly(dt);
    tick-=dt;
    // Birds, in a season with no birds. Or a small wind that has lost the others.
    const near=loudness(Math.hypot(x-focus.x,z-focus.z),45)*strong;
    if (tick<=0 && near>0) {
      tick=mild ? .5+.9*Math.random() : 1.6;
      if (mild) for (let i=0;i<3;i++) sound.tone(2100+500*Math.random(),.09,.028*near,"sine",2900,.11*i);
      else { sound.rustle(1.5,.05*near,1500); sound.tone(1568,.5,.012*near,"sine",1560,.3); }
    }
  };
};
