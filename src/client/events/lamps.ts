// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Yon: somebody on the other world has a lamp, and is pointing it at four
// stones. Each has its own sign and its own note, so the talk can be followed
// by light, by shape, or by ear, and the page says it in words too.
import * as THREE from "three";
import { rise } from "../worlds/painter.ts";
import { painted, put, rock } from "../worlds/props.ts";
import { TWIN } from "../worlds/hither/sky.ts";
import { counter, pillar, sparks } from "./stage.ts";
import type { Maker } from "./stage.ts";

/** The signs, in the server's order: north, east, south, and west. */
export const SIGNS=["circle","triangle","square","cross"];
const NOTES=[392,494,587,784];
/** How long one flash lasts, as the server has it. */
const FLASH=850;

function sign(which: number,look: THREE.Material) {
  const one=new THREE.Group(), flat=(shape: THREE.BufferGeometry,turn=0)=>{ const mesh=put(one,shape,look); mesh.rotation.set(-Math.PI/2,0,turn); mesh.castShadow=false; };
  if (which===0) flat(new THREE.TorusGeometry(.42,.085,8,30));
  if (which===1) flat(new THREE.TorusGeometry(.5,.095,8,3),Math.PI/2);
  if (which===2) flat(new THREE.TorusGeometry(.54,.095,8,4),Math.PI/4);
  if (which===3) for (const turn of [-1,1]) flat(new THREE.BoxGeometry(1.05,.17,.12),turn*Math.PI/4);
  return one;
}

export const lamps: Maker=({group,height,sound})=>{
  const stones=SIGNS.map((_,which)=>{
    const one=new THREE.Group(), glow=new THREE.MeshStandardMaterial({color:0x4a3a28,emissive:0xffc061,emissiveIntensity:.15,roughness:.6});
    const slab=put(one,rock(1,which+61,{color:0x8a5f48,top:0xc89a72,cut:.5,detail:4}),painted(),0,.05,0);
    slab.scale.set(1.25,.32,1.25);
    const mark=sign(which,glow);
    mark.position.y=.36;
    one.add(mark);
    group.add(one);
    return {one,glow,lit:0};
  });
  // One beam is enough: it is one lamp. It is wide here, and a point where it comes from.
  const light=pillar(0xffe0a0,1.15,1,.1), beam=light.mesh;
  const star=new THREE.Mesh(new THREE.SphereGeometry(.55,14,10),new THREE.MeshBasicMaterial({color:0xffe9bc,fog:false})), halo=new THREE.Mesh(new THREE.CircleGeometry(2.6,28),new THREE.MeshBasicMaterial({color:0xffc870,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
  const caught=sparks(group,0xffd98a), more=counter(), far=new THREE.Vector3(TWIN.x,Math.max(.5,TWIN.y),TWIN.z).normalize().multiplyScalar(62), from=new THREE.Vector3(), to=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
  group.add(beam,star,halo);
  let held=0, got=0, step=-1, lit=-1, bright=0;
  return (event,now,strong)=>{
    const {focus,dt,camera}=now;
    from.set(event.x,height(event.x,event.z),event.z).add(far);
    // The flash that is on now, and which stone it is on.
    const tell=event.tells.find(([,,wait])=>wait<=0 && wait>-FLASH+130);
    const was=lit;
    lit=-1;
    event.motes.forEach(([,x,z],i)=>{
      const stone=stones[i];
      if (!stone) return;
      stone.one.position.set(x,height(x,z)-1.2*(1-strong),z);
      if (tell && Math.hypot(tell[0]-x,tell[1]-z)<.5) lit=i;
      if (Math.hypot(focus.x-x,focus.z-z)<1.3 && step!==i) {
        step=i;
        // Stepping on one says its name.
        if (!event.tells.length) { stone.lit=1; sound.tone(NOTES[i]!,.5,.05,"triangle"); }
      }
    });
    const on=event.motes[step];
    if (on && Math.hypot(focus.x-on[1],focus.z-on[2])>1.4) step=-1;
    if (lit>=0 && was!==lit) sound.tone(NOTES[lit]!,.7,.05,"sine");
    stones.forEach((stone,i)=>{
      stone.lit=i===lit ? 1 : Math.max(0,stone.lit-dt*2.2);
      stone.glow.emissiveIntensity=.12+2.6*stone.lit;
    });
    const aim=event.motes[lit];
    bright+=((aim ? 1 : 0)-bright)*Math.min(1,dt*16);
    if (aim) {
      to.set(aim[1],height(aim[1],aim[2]),aim[2]);
      beam.position.copy(to);
      beam.quaternion.setFromUnitVectors(up,from.clone().sub(to).normalize());
      beam.scale.set(1,from.distanceTo(to),1);
    }
    light.shine(.8*bright*strong);
    star.position.copy(from);
    halo.position.copy(from);
    halo.quaternion.copy(camera.quaternion);
    star.scale.setScalar(.01+strong*(.8+.5*bright));
    halo.scale.setScalar(.01+strong*(.7+.9*bright));
    halo.material.opacity=(.18+.32*bright)*strong;
    if (more(event) && event.got>got) {
      // They wave back.
      caught.burst(event.x,height(event.x,event.z)+1.4,event.z,24);
      for (const stone of stones) stone.lit=1.6;
      [392,494,587,784,988].forEach((hz,i)=>sound.tone(hz,.4,.04,"triangle",hz,.09*i));
    } else if (event.held<held && event.got===got) sound.tone(147,.5,.06,"triangle",110);
    held=event.held; got=event.got;
    caught.fly(dt*rise(0,1,strong));
  };
};
