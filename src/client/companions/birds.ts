// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The raven and the canary. They fly beside their owner, now a little ahead and
// now a little behind, because no bird can fly as slowly as somebody walks. When
// everybody stands still they land, hop about, and look for something to eat.
import * as THREE from "three";
import type { Animal } from "procedural-animals";
import type { Companion, Grounds } from "../worlds/painter.ts";
import { alive } from "./alive.ts";
import type { Kind } from "./bodies.ts";
import type { Manner } from "./heel.ts";

interface Flight {
  /** How high it flies over the ground, and how far it strays from its place, in meters. */
  high: number;
  strays: number;
  /** How often it goes to and fro, in turns a second. */
  turns: number;
  /** Seconds between two pecks. */
  pecks: number;
}
/** What the package knows about a bird, but does not tell. */
type Bird=Animal & { motion: { mode: "ground" | "takeoff" | "air" | "landing" | "perch"; to: { air: boolean } | null; input: { follow: unknown } } };

/** Somebody has to walk, or stand, for so many seconds before it believes that. */
const SURE=.3;
/** This near its place it can come down, in meters. */
const NEAR=1.1;

function bird(kind: Kind,manner: Manner,{high,strays,turns,pecks}: Flight) {
  return (grounds: Grounds): Companion=>{
    const at=new THREE.Vector3(), going=new THREE.Vector3(), look=new THREE.Vector3(), to=new THREE.Vector3();
    let walked=0, stood=0, hungry=pecks, t=0;
    return alive(kind,manner,grounds,(animal,{x,z,vx,vz,rest,pace,jumped},{owner,dt,still})=>{
      const {motion}=animal as Bird;
      t+=dt;
      if (jumped) { going.set(0,0,0); [walked,stood]=[0,SURE]; }
      walked=pace>.35 ? walked+dt : 0;
      stood=pace>.35 ? 0 : stood+dt;
      const wet=grounds.water(x,z)!==null;

      if (motion.mode==="ground") {
        const dx=x-animal.position.x, dz=z-animal.position.z, far=Math.hypot(dx,dz);
        at.copy(animal.position);
        going.set(0,0,0);
        if (walked>SURE || far>3 || wet) void animal.play("takeoff");
        else animal.move(far>.5 ? {speed:kind==="raven" ? .7 : .4,heading:Math.atan2(dx,dz)} : {speed:0,heading:Math.atan2(owner.x-at.x,owner.z-at.z)});
        hungry-=dt;
        if (rest>1 && hungry<0 && !still) {
          hungry=pecks*(.6+Math.random());
          void animal.play("eat",{duration:1.6});
        }
        animal.lookAt(rest>0 && hungry<pecks*.7 ? look.set(owner.x,animal.position.y+(owner.low ? .1 : 1.4),owner.z) : null);
        return;
      }
      if (motion.mode==="landing") return;
      // It crouches first, and then it is off.
      if (motion.mode==="takeoff" && !motion.to?.air) { at.copy(animal.position); return; }

      const lands=stood>SURE && !wet, way=t*turns*Math.PI*2, s=Math.sin(owner.heading), c=Math.cos(owner.heading), over=lands || still ? 0 : strays;
      const ahead=over*Math.sin(way), aside=over*.55*Math.sin(way*.62+1);
      to.set(x+s*ahead+c*aside,grounds.ground(x,z)+(lands ? .45 : high+(still ? 0 : .16*Math.sin(way*1.7))),z+c*ahead-s*aside);
      const near=Math.hypot(to.x-at.x,to.z-at.z), share=1-Math.exp(-dt/.22);
      // It cannot turn while it comes down, so it lands a little ahead of itself, wherever that is.
      const off=Math.atan2(to.x-at.x,to.z-at.z)-animal.heading, faces=Math.cos(off)>.85, long=faces ? Math.max(.25,near) : .25;
      if (lands && at.y-to.y<.5 && (faces ? near<NEAR : near<.4)) {
        const down=new THREE.Vector3(at.x+Math.sin(animal.heading)*long,0,at.z+Math.cos(animal.heading)*long);
        down.y=grounds.ground(down.x,down.z);
        motion.input.follow=null;
        void animal.play("land",{target:down});
        return;
      }
      going.x+=((lands ? 0 : vx)+2.2*(to.x-at.x)-going.x)*share;
      going.z+=((lands ? 0 : vz)+2.2*(to.z-at.z)-going.z)*share;
      going.y+=(THREE.MathUtils.clamp(2.4*(to.y-at.y),-1.8,2.2)-going.y)*share;
      at.addScaledVector(going,dt);
      animal.lookAt(null);
      animal.follow(at,going);
    });
  };
}

/** Corvus keeps its distance, and sees everything first. */
export const raven=bird("raven",{side:1.25,ahead:.8,leash:2.6,heavy:.3},{high:1.25,strays:.9,turns:.24,pecks:5});
/** Nugget was bred to stay close to whoever goes into a mine. */
export const canary=bird("canary",{side:.8,ahead:.7,leash:2,heavy:.2},{high:1.15,strays:.55,turns:.5,pecks:3});
