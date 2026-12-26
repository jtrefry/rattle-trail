// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Vesper: the wind has torn a row of black sails loose. It blows from the
// dark into the sun, as it always has, and they go with it. A black sail in a
// black sky would be nothing at all, so the tear still glows, sheds sparks,
// and lights the ground it blows over.
import * as THREE from "three";
import { dot, dots } from "../worlds/dots.ts";
import { rise, speck } from "../worlds/painter.ts";
import { swarm } from "../worlds/props.ts";
import { loose, looseSail, smolder } from "../worlds/vesper/sails.ts";
import { counter, flecks, flock, loudness, sparks } from "./stage.ts";
import type { Maker } from "./stage.ts";

/** As many again go over high up, for everybody to see. */
const HIGH=16, ROAD=230;
/** No more than this many come near at once, each with so many sparks behind it. */
const NEAR=24, SPARKS=9;
const EMBER=0xff7a35;

export const sails: Maker=({group,height,sound,phone})=>{
  const cloth=loose(), shapes=[0,1,2].map(which=>looseSail(2.3,which));
  const follow=flock(group,id=>{
    const whole=new THREE.Group(), leaf=new THREE.Mesh(shapes[id%3],cloth);
    leaf.castShadow=true;
    whole.add(leaf);
    return whole;
  });
  const far=swarm(group,looseSail(5.2,0),cloth,HIGH), caught=sparks(group,0xffb27a), more=counter();
  const glow=swarm(group,new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:dot(),color:EMBER,transparent:true,opacity:.34,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4}),NEAR);
  const spots=new THREE.BufferAttribute(new Float32Array(3*NEAR*SPARKS),3), behind=new THREE.Points(new THREE.BufferGeometry().setAttribute("position",spots),dots({size:.13,color:EMBER,opacity:.95,blending:THREE.AdditiveBlending}));
  behind.frustumCulled=false;
  group.add(behind);
  /** What a sail leaves behind it, and under it. */
  const trail=(i: number,at: THREE.Vector3 | null,time: number,strong: number)=>{
    const ground=at ? height(at.x,at.z) : -90;
    glow.place(i,at?.x ?? 0,ground+.07,at?.z ?? 0,at ? strong*Math.max(.8,2.9-.45*(at.y-ground)) : 0);
    for (let k=0;k<SPARKS;k++) {
      // They cool as they fall behind.
      const old=(speck(k,3)+time*.55)%1, n=i*SPARKS+k;
      if (!at || old>strong) spots.setXYZ(n,0,-90,0);
      else spots.setXYZ(n,at.x+.5+4.6*old,Math.max(ground+.05,at.y+.8*(speck(n,1)-.5)-.7*old+.3*Math.sin(time*3+n)*old),at.z+(speck(n,2)-.5)*(1+1.4*old));
    }
  };
  const dust=flecks(group,{many:phone ? 160 : 420,color:0xe9a184,size:.022,going:[-7,-.15,.4],wide:46,high:7});
  let gust=0;
  return (event,now,strong)=>{
    const {focus,dt,time}=now, {all,gone}=follow(event.motes,now), got=more(event);
    smolder.value=time;
    for (const {thing,x,z,up,age,mote} of all) {
      const turn=time*3.1+mote[0];
      thing.position.set(x,height(x,z)+Math.max(.95,up+.55),z);
      // It rolls over and over, the way the wind goes.
      thing.rotation.set(.35*Math.sin(turn*.7),.3*Math.sin(turn*.4),turn);
      thing.scale.setScalar(rise(0,.6,age)*(.35+.65*strong));
      // Each one flaps, louder as it comes.
      const loud=loudness(Math.hypot(x-focus.x,z-focus.z),17);
      if (loud>.02 && Math.random()<dt*3) sound.rustle(.22,.05*loud,800+400*Math.random());
    }
    for (let i=0;i<NEAR;i++) trail(i,all[i]?.thing.position ?? null,time,strong);
    spots.needsUpdate=true;
    // What this player holds now does not blow away.
    if (got) for (const {x,z,up} of gone) if (Math.hypot(x-focus.x,z-focus.z)<5) {
      caught.burst(x,height(x,z)+up+.6,z);
      sound.rustle(.16,.1,1500);
      sound.tone(392,.3,.04,"triangle",523);
    }
    for (let i=0;i<HIGH;i++) {
      const along=(speck(i,5)*ROAD+time*(8+3*speck(i,6)))%ROAD, x=focus.x+ROAD*.45-along, z=focus.z-60+120*speck(i,7);
      far.place(i,x,focus.y+13+18*speck(i,8)+2*Math.sin(time*.8+i),z,strong*rise(0,18,along)*(1-rise(ROAD-40,ROAD,along)),time*(1.2+speck(i,9))+i);
    }
    dust(now,focus.y-1.4,.75*strong);
    caught.fly(dt);
    gust-=dt;
    if (gust<=0) {
      gust=2.6+2*Math.random();
      sound.rustle(3.4,.045*strong,260);
      const near=Math.min(...all.map(({x,z})=>Math.hypot(x-focus.x,z-focus.z)),40);
      sound.rustle(.3,.06*loudness(near,40),700,.3);
    }
  };
};
