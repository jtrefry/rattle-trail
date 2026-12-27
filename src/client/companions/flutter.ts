// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How something small flies about somebody: around them, up and down, and never
// quite where one looks. When they stand still for a while it comes down beside
// them, sits, and is up again after some time.
import * as THREE from "three";
import type { Company, Grounds } from "../worlds/painter.ts";

export interface Way {
  /** How far around them it flies, and how high over the ground, in meters. */
  wide: number;
  high: number;
  /** Turns around them in a second. */
  turns: number;
  /** Seconds that it sits, and that it flies before it sits down again. */
  sits: number;
  flies: number;
}
const TAU=2*Math.PI;

export interface Flyer {
  at: THREE.Vector3;
  going: THREE.Vector3;
  /** Which way it looks, and from 0 in the air to 1 when it sits. */
  way: number;
  down: number;
}

/** The `i`th of `many`. */
export function flutter(i: number,many: number,{wide,high,turns,sits,flies}: Way,{ground,water}: Pick<Grounds, "ground" | "water">) {
  const me: Flyer={at:new THREE.Vector3(),going:new THREE.Vector3(),way:0,down:0}, seat=new THREE.Vector3(), to=new THREE.Vector3(), was={x:NaN,z:NaN};
  let stood=0, clock=i*(sits+flies)/many, sitting=false, vx=0, vz=0;
  return {me,fly({owner,dt,time,still}: Company) {
    const moved=dt>0 && Number.isFinite(was.x) ? Math.hypot(owner.x-was.x,owner.z-was.z)/dt : 0, near=1-Math.exp(-dt/.2), low=owner.low ? .45 : 1;
    if (dt>0 && moved<20) { vx+=((owner.x-was.x)/dt-vx || 0)*near; vz+=((owner.z-was.z)/dt-vz || 0)*near; }
    Object.assign(was,{x:owner.x,z:owner.z});
    stood=Math.hypot(vx,vz)>.35 ? 0 : stood+dt;
    clock+=dt;
    const a=(still ? 0 : time*turns*TAU)+i*TAU/many, near2=wide*low, wants=stood>1.2+i*.7 && (still || clock%(sits+flies)<sits);
    if (wants && !sitting) {
      // Somewhere at their feet, where it is dry.
      const turn=owner.heading+(i-(many-1)/2)*1.05;
      seat.set(owner.x+Math.sin(turn)*(.62+.13*(i%2)),0,owner.z+Math.cos(turn)*(.62+.13*(i%2)));
      sitting=water(seat.x,seat.z)===null;
      seat.y=ground(seat.x,seat.z);
    }
    if (!wants) sitting=false;
    if (sitting) to.copy(seat);
    else {
      const x=owner.x+near2*Math.cos(a)*(1+.3*Math.sin(a*2.3+i)), z=owner.z+near2*Math.sin(a)*(1+.3*Math.cos(a*1.9+i));
      to.set(x,Math.max(ground(x,z),water(x,z) ?? -Infinity)+high*low*(1+.26*Math.sin(a*1.7+i*1.9)),z);
    }
    if (me.at.distanceTo(to)>8) me.at.copy(to);
    const hold=sitting ? 3.2 : 2.6, share=1-Math.exp(-dt/.16), pace=sitting ? 0 : 1;
    me.going.x+=(pace*vx+hold*(to.x-me.at.x)-me.going.x)*share;
    me.going.z+=(pace*vz+hold*(to.z-me.at.z)-me.going.z)*share;
    me.going.y+=(hold*(to.y-me.at.y)-me.going.y)*share;
    me.at.addScaledVector(me.going,dt);
    const there=sitting && me.at.distanceTo(to)<.05;
    me.down+=((there ? 1 : 0)-me.down)*(1-Math.exp(-dt/.18));
    if (there) me.at.lerp(to,.3);
    if (Math.hypot(me.going.x,me.going.z)>.12) {
      const off=Math.atan2(me.going.x,me.going.z)-me.way;
      me.way+=Math.atan2(Math.sin(off),Math.cos(off))*(1-Math.exp(-dt*7));
    }
  }};
}

/** Tell the page how much room a creature of one skin needs, whose parts fly about by themselves: `high` up is their middle, and so far they go from it, in meters. */
export function roomy(creature: THREE.Object3D,high: number,far: number) {
  creature.traverse(one=>{ if (one instanceof THREE.SkinnedMesh) one.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,high,0),far); });
  return creature;
}
