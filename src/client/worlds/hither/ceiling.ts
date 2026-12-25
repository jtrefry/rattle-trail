// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// There is no up. Somebody hangs their head over the top step, and the view
// turns over: the other world is below, the ground is a ceiling, and a hat
// falls off, the only way that a hat can fall.
import * as THREE from "three";
import { felt } from "../../sips.ts";
import { rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { matte } from "../props.ts";
import { playing } from "../scene.ts";
import { nearestTo } from "./faraway.ts";

/** One step of the stairs: how far it goes out, and down. The first one begins this far from their middle. */
const STEP={out:1.5,down:.36,first:1.7,top:-.09};
/** The hat meets every step on its way, and goes as far to the east as it goes down, or it would soon be out of the picture. */
const BOUNCE=.78, EAST=1.5;
const upright=()=>innerWidth<innerHeight;

export function ceiling({group,cast,sound,height,glance,roll}: Stage,stairs: { x: number; z: number },sea: number,[turn]: readonly [turn: number, up: number]) {
  const hat=felt(), head=new THREE.Matrix4(), at=new THREE.Vector3(), begins=new THREE.Vector3(), from=new THREE.Vector3(), to=new THREE.Vector3(), scale=new THREE.Vector3(), turned=new THREE.Quaternion();
  const rings=[0,1].map(()=>{
    const ring=new THREE.Mesh(new THREE.RingGeometry(.86,1,40).rotateX(-Math.PI/2),matte(0xe8f6fa,{transparent:true,opacity:0,depthWrite:false}));
    group.add(ring);
    return ring;
  });
  hat.visible=false;
  group.add(hat);
  let before=-1, over=0, dizzy=false, stood={x:0,z:0}, wearer="";
  /** Where it comes down after this many bounces: on a step, and then on the sea. */
  const step=(k: number,into: THREE.Vector3)=>{
    return into.set(begins.x+EAST*(k+.6),Math.max(sea+.03,height(stairs.x,stairs.z)+STEP.top-STEP.down*k),stairs.z+STEP.first+STEP.out*k+.1);
  };
  const last=Math.ceil((height(stairs.x,stairs.z)+STEP.top-sea)/STEP.down);
  return (now: Now)=>{
    const play=playing(now,"ceiling"), {you,time,still}=now;
    hat.visible=false;
    for (const ring of rings) ring.visible=false;
    if (!play || Math.hypot(you.x-play.x,you.z-play.z)>60) { before=-1; over=0; return; }
    if (before<0 || play.age<before-1) {
      before=play.age<1 ? 0 : play.age;
      stood={x:you.x,z:you.z}; dizzy=play.mine && you.role==="hiker";
      wearer=nearestTo(now,play,6)?.id ?? "";
      // Between the other world and the stairs, so that both are in it. An upright phone has room for one at a time.
      if (dizzy && play.age<2) glance(turn,.1,upright() ? 0 : -.5);
    }
    const was=play.since("hat")-(play.age-before), falls=play.since("hat");
    before=Math.max(before,play.age);
    // It ends at once for whoever gets up, or walks away.
    if (you.stance!=="crouch" || Math.hypot(you.x-stood.x,you.z-stood.z)>.7) dizzy=false;
    if (still) over=dizzy && play.ending(1.5)>.5 ? 1 : 0;
    else over=dizzy ? play.through("over",3.2)*play.ending(2.2) : over*Math.exp(-now.dt*5);
    if (over>.001) roll(Math.PI*over+(still ? 0 : .03*over*Math.sin(time*.9)));
    if (play.age-(falls-was)<.05 && dizzy) { sound.tone(196,2.8,.03,"sine",98); sound.rustle(2.6,.02,500); }

    // ---- The hat ----
    if (upright() && dizzy && was<.2 && falls>=.2) glance(turn,.1,-1.4);
    const out=play.ending(1);
    hat.visible=play.age>.1 && out>0;
    hat.scale.setScalar((1.12+.07*Math.max(0,Math.min(6,(falls-.9)/BOUNCE)))*out);
    if (falls<.9) {
      if (wearer) cast.push({id:wearer,head});
      head.decompose(at,turned,scale);
      if (at.lengthSq()<1) { hat.visible=false; return; }
      // Whoever leans over far enough can feel it go.
      const slips=rise(0,.9,falls);
      hat.position.copy(at).add({x:0,y:.13-.05*slips,z:.26*slips});
      hat.rotation.set(.12+.9*slips,0,.1*slips);
      begins.copy(hat.position);
      return;
    }
    const age=falls-.9, k=Math.floor(age/BOUNCE), part=age/BOUNCE-k;
    if (k<last) {
      (k ? step(k-1,from) : from.copy(begins)); step(k,to);
      hat.position.lerpVectors(from,to,part);
      hat.position.y=from.y+(to.y-from.y)*part*part+(k ? .6 : .16)*4*part*(1-part);
      hat.rotation.set(1.02+age*5.2,age*1.3,.3*Math.sin(age*4));
      if (Math.floor((was-.9)/BOUNCE)<k && k) sound.rustle(.09,.05,700);
      return;
    }
    // It floats, the right way up, whichever way that is.
    const afloat=age-last*BOUNCE;
    step(last-1,to);
    if (was-.9<last*BOUNCE) { sound.rustle(.5,.05,1400); sound.tone(420,.18,.03,"sine",210); }
    hat.position.set(to.x+.2*afloat,sea+.05+.05*Math.sin(time*1.6)-.1*Math.exp(-2*afloat)*Math.cos(afloat*7),to.z+.1*afloat);
    hat.rotation.set(.12*Math.sin(time*1.3)+1.1*Math.exp(-3*afloat),age*.2,.1*Math.cos(time*1.1));
    rings.forEach((ring,i)=>{
      const wide=afloat*1.1-.35*i;
      ring.visible=wide>0;
      ring.position.set(to.x,sea+.04,to.z);
      ring.scale.setScalar(Math.max(.01,wide));
      (ring.material as THREE.MeshStandardMaterial).opacity=.55*Math.max(0,1-wide/2.6);
    });
  };
}
