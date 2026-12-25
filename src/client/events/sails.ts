// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Vesper: the wind has torn a row of black sails loose. It blows from the
// dark into the sun, as it always has, and they go with it.
import * as THREE from "three";
import { rise, speck } from "../worlds/painter.ts";
import { painted, swarm } from "../worlds/props.ts";
import { sail } from "../worlds/vesper/land.ts";
import { counter, flecks, flock, loudness, sparks } from "./stage.ts";
import type { Maker } from "./stage.ts";

/** As many again go over high up, for everybody to see. */
const HIGH=16, ROAD=230;

export const sails: Maker=({group,height,sound,phone})=>{
  const cloth=painted({side:THREE.DoubleSide,roughness:.5,emissive:0x5a1c16,emissiveIntensity:.35}), shapes=[1,2,3].map(seed=>sail(1.05,2.1,seed).translate(0,-1.05,0));
  const follow=flock(group,id=>{
    const whole=new THREE.Group(), leaf=new THREE.Mesh(shapes[id%3],cloth);
    leaf.castShadow=true;
    whole.add(leaf);
    return whole;
  });
  const far=swarm(group,sail(2.4,5,7).translate(0,-2.5,0),cloth,HIGH), caught=sparks(group,0xffb27a), more=counter();
  const dust=flecks(group,{many:phone ? 160 : 420,color:0xe9a184,size:.022,going:[-7,-.15,.4],wide:46,high:7});
  let gust=0;
  return (event,now,strong)=>{
    const {focus,dt,time}=now, {all,gone}=follow(event.motes,now), got=more(event);
    for (const {thing,x,z,up,age,mote} of all) {
      const turn=time*3.1+mote[0];
      thing.position.set(x,height(x,z)+Math.max(.95,up+.55),z);
      // It rolls over and over, the way the wind goes.
      thing.rotation.set(.35*Math.sin(turn*.7),.3*Math.sin(turn*.4),turn);
      thing.scale.setScalar(rise(0,.6,age)*(.35+.65*strong));
      if (Math.hypot(x-focus.x,z-focus.z)<4 && Math.random()<dt*2.5) sound.rustle(.22,.03,900+300*Math.random());
    }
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
