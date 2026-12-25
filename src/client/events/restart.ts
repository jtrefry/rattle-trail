// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The hallway: some of the servers have stopped blinking. There is a way to
// deal with that, and it is the same everywhere.
import * as THREE from "three";
import { counter, flock, sparks } from "./stage.ts";
import type { Maker } from "./stage.ts";

/** Racks stand this far from the middle, this wide, and this high. `hall/racks.ts` draws them. */
const WALL=3.6, WIDE=.8, HIGH=2.7;
/** How long one has to be off, in milliseconds. */
const OFF=3000;

/** Dark, and a card that says so. In front of it, a round on the floor that fills. */
function stopped() {
  const one=new THREE.Group(), night=new THREE.MeshBasicMaterial({color:0x07090b,transparent:true,opacity:.9,toneMapped:false});
  const front=new THREE.Mesh(new THREE.PlaneGeometry(WIDE-.09,HIGH-.16),night);
  front.position.set(0,HIGH/2,.02);
  const lamp=new THREE.Mesh(new THREE.CircleGeometry(.05,16),new THREE.MeshBasicMaterial({color:0xff4a32,toneMapped:false}));
  lamp.position.set(0,1.95,.035);
  // Three bars, one for each second.
  const bars=[0,1,2].map(i=>{
    const bar=new THREE.Mesh(new THREE.PlaneGeometry(.15,.3),new THREE.MeshBasicMaterial({color:0x2a3338,toneMapped:false}));
    bar.position.set(-.2+.2*i,1.5,.035);
    one.add(bar);
    return bar;
  });
  const ring=new THREE.Mesh(new THREE.RingGeometry(.5,.62,36),new THREE.MeshBasicMaterial({color:0xff7a4a,transparent:true,opacity:.9,toneMapped:false,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;
  ring.position.set(0,.035,.95);
  one.add(front,lamp,ring);
  one.userData={lamp,bars,ring};
  return one;
}

export const restart: Maker=({realm,group,sound})=>{
  const follow=flock(group,stopped), caught=sparks(group,0x66ff9c), more=counter(), middle=realm.camp.x;
  let count=0, begun=false;
  return (event,now,strong)=>{
    if (!begun) {
      begun=true;
      // All the fans in one row, slowing down.
      sound.tone(174,2.6,.05,"sawtooth",38);
      sound.rustle(2.4,.06,700);
    }
    const {dt,time}=now, {all,gone}=follow(event.motes,now), got=more(event);
    let seconds=0;
    for (const {thing,x,z,mote} of all) {
      const {lamp,bars,ring}=thing.userData as { lamp: THREE.Mesh; bars: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[]; ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial> };
      thing.position.set(middle+Math.round((x-middle)/WIDE)*WIDE,0,z<0 ? -WALL : WALL);
      thing.rotation.y=z<0 ? 0 : Math.PI;
      thing.visible=strong>.05;
      const done=(OFF-mote[3])/OFF, full=Math.min(3,Math.floor(3*done+.02));
      if (done>0) seconds=Math.max(seconds,full+.01);
      bars.forEach((bar,i)=>bar.material.color.set(i<full ? 0x66ff9c : done>0 && i===full ? 0xffc35a : 0x2a3338));
      lamp.scale.setScalar(1+.25*Math.sin(time*5));
      ring.material.color.set(done>0 ? 0x66ff9c : 0xff7a4a);
      ring.scale.setScalar(done>0 ? 1-.55*done : 1);
    }
    if (Math.floor(seconds)!==count) {
      count=Math.floor(seconds);
      if (count) sound.tone(440+110*count,.12,.05,"square",440+110*count);
    }
    if (got) for (const {x,z} of gone) {
      caught.burst(x,1.5,z*.9,20);
      sound.tone(58,1.4,.06,"sawtooth",174);
      [523,659,784,1047].forEach((hz,i)=>sound.tone(hz,.24,.035,"triangle",hz,.3+.08*i));
    }
    caught.fly(dt);
  };
};
