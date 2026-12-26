// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Dot the Shadeling, the companion of whoever has found all of Vesper's set.
// It does not trot behind anybody. It lives in their shadow, whichever way that
// falls, and is shy: when somebody else comes, or when its own hiker turns
// round to look, it is flat on the ground, and then there is one eye. In the
// dark everything is shadow, and nobody is bolder than Dot.
import * as THREE from "three";
import { phone, rise } from "../painter.ts";
import type { Companion } from "../painter.ts";
import { ink, shape } from "./shadelings.ts";

const SIZE=.74;

export function shadeling(): Companion {
  const group=new THREE.Group(), mood=new THREE.InstancedBufferAttribute(new Float32Array([0,0,1]),3), form=shape(!phone), body=new THREE.InstancedMesh(form,ink(),1);
  form.setAttribute("mood",mood);
  body.setMatrixAt(0,new THREE.Matrix4());
  body.frustumCulled=false;
  group.add(body);
  let x=NaN, z=NaN, turn=0, beat=0, flat=0, seen=0, bold=0, runs=0;
  return {group,fly:0,side:0,tick() {},lives({owner,sun,bright,others,dt,time,ground,still}) {
    const level=Math.hypot(sun.x,sun.z), high=sun.y/Math.max(.05,level), small=owner.low ? .3 : 1;
    bold+=((bright<.22 ? 1 : 0)-bold)*Math.min(1,dt*.8);
    // Where the shadow of a hat would be. Under a high sun that is right behind the heels.
    const long=Math.min(1.9,Math.max(.55,1.5*small/Math.max(.2,high))), way=level>.05 ? Math.atan2(-sun.x,-sun.z) : owner.heading+Math.PI;
    // In the dark it goes ahead, to one side, and sits up to be admired.
    const ahead=owner.heading+.75, wide=1.25*Math.max(.7,small), wantX=owner.x+(1-bold)*long*Math.sin(way)+bold*wide*Math.sin(ahead), wantZ=owner.z+(1-bold)*long*Math.cos(way)+bold*wide*Math.cos(ahead);
    if (Number.isNaN(x) || Math.hypot(wantX-x,wantZ-z)>9) { x=wantX; z=wantZ; turn=owner.heading; }
    const ease=1-Math.exp(-dt*(bold>.5 ? 4 : 12)), dx=(wantX-x)*ease, dz=(wantZ-z)*ease, pace=Math.hypot(dx,dz)/Math.max(.001,dt);
    x+=dx; z+=dz;
    runs+=(rise(.35,1.6,pace)-runs)*Math.min(1,dt*9);
    beat+=dt*(still ? 0 : 5+3.2*pace);
    // It looks where it runs, and otherwise at whoever it lives with.
    const face=pace>.5 ? Math.atan2(dx,dz) : Math.atan2(owner.x-x,owner.z-z);
    turn+=Math.atan2(Math.sin(face-turn),Math.cos(face-turn))*Math.min(1,dt*8);
    const watched=Math.cos(owner.heading-Math.atan2(x-owner.x,z-owner.z))>.55 && runs<.3, near=others.reduce((least,one)=>Math.min(least,Math.hypot(one.x-x,one.z-z)),99);
    seen=watched ? seen+dt : 0;
    // Somebody new is worth hiding from for as long as they are there. Its own hiker is only a surprise.
    const hides=(1-bold)*(near<6 ? 1 : seen>0 && seen<2.4 ? 1 : 0)*(1-runs);
    flat+=(hides-flat)*Math.min(1,dt*(hides>flat ? 14 : 2.6));
    const peeks=flat*(Math.sin(time*.9)>.55 ? .5 : 0), blink=1-.92*rise(.975,1,Math.sin(time*1.1));
    mood.setXYZ(0,runs,beat,Math.max(peeks,(1-flat)*blink));
    mood.needsUpdate=true;
    body.scale.set(SIZE*(1+.35*flat),SIZE*(1-.8*flat+.02*Math.sin(time*2.1)),SIZE*(1+.2*flat));
    group.position.set(x,ground(x,z)+.005,z);
    group.rotation.y=turn;
  }};
}
