// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A packet of seeds on the outside of a pack, for whoever carries one between
// the twins. Away from its own soil a shoot comes out of it, and leans toward
// where it wants to be. `server/src/game/sprout.rt` says where that is.
import * as THREE from "three";
import type { Actor } from "./actor.ts";
import type { Sprout } from "./api.ts";
import { hang } from "./limbs.ts";
import { seedPacket } from "./worlds/hither/gardens.ts";
import { matte, put } from "./worlds/props.ts";

const V=THREE.Vector3;
/** How many joints a shoot has, and how long each is, in meters. */
const JOINTS=6, LONG=.058;
/** How far it bends over at each joint to point somewhere, and how near another shoot has to be for a nod. */
const LEANS=.2, NODS=6;
/** How long it takes to come out, in seconds. */
const COMES=2.2;

interface Shoot { from: string; object: THREE.Object3D; joints: THREE.Object3D[]; leaves: THREE.Object3D[]; way: THREE.Vector3; much: number }
/** Somebody else who may have a shoot of their own. */
interface Other { id: string; x: number; z: number; sprout?: Sprout | null }

const packed=new WeakMap<Actor, Shoot>(), way=new V(), up=new V(0,1,0), axis=new V(), turn=new THREE.Quaternion();
const stalk=new THREE.CylinderGeometry(.0085,.0105,LONG*1.12,7).translate(0,LONG/2,0);
const leaf=new THREE.SphereGeometry(.05,10,6).scale(1,.12,.52).translate(.047,0,0);

function shootFrom(from: string): Shoot {
  const object=new THREE.Group(), joints: THREE.Object3D[]=[], leaves: THREE.Object3D[]=[], green=matte(0x7fbf4a), pale=matte(0xa9dc6c);
  object.add(seedPacket(from==="yon" ? "yon" : "hither"));
  let last: THREE.Object3D=object;
  for (let i=0;i<JOINTS;i++) {
    const joint=new THREE.Group();
    joint.position.y=i ? LONG : .12;
    put(joint,stalk,green);
    last.add(joint);
    joints.push(last=joint);
  }
  for (const side of [0,Math.PI]) {
    const one=new THREE.Group();
    one.position.y=LONG;
    one.rotation.y=side;
    put(one,leaf,pale);
    last.add(one);
    leaves.push(one);
  }
  return {from,object,joints,leaves,way:new V(),much:0};
}

/** Put a packet on a hiker's pack, or take it off. Call it after they have been dressed and posed. */
export function poseSprout(actor: Actor,who: Other,others: readonly Other[],time: number,dt: number) {
  const {sprout}=who, had=packed.get(actor);
  if (had && had.from!==sprout?.from) {
    had.object.removeFromParent();
    packed.delete(actor);
  }
  if (!sprout || !actor.bones) return;
  let one=packed.get(actor);
  if (!one) {
    one=shootFrom(sprout.from);
    one.object.position.set(.155,1.25,-.318);
    one.object.rotation.set(.1,Math.PI,.14);
    if (!hang(actor,"Spine2",one.object)) return;
    packed.set(actor,one);
  }
  one.much=sprout.out ? Math.min(1,one.much+dt/COMES) : 0;
  const {joints,leaves,much,object}=one, out=much*much*(3-2*much);
  joints[0]!.visible=out>0;
  if (!out) return;
  // Another shoot close by is more interesting than any bed.
  const friend=others.find(other=>other.id!==who.id && other.sprout?.out && Math.hypot(other.x-who.x,other.z-who.z)<NODS);
  const {x,z}=friend ?? sprout;
  way.set(0,0,0);
  if (typeof x==="number" && typeof z==="number") way.set(x-who.x,0,z-who.z);
  // Right above it, there is nowhere to lean.
  const far=way.length();
  way.multiplyScalar(Math.min(1,far/1.5)/Math.max(far,.001));
  object.updateWorldMatrix(true,false);
  way.applyQuaternion(object.getWorldQuaternion(turn).invert());
  one.way.lerp(way,1-Math.exp(-dt*2.2));
  const nod=friend ? .5+.5*Math.sin(time*2.6) : 1, sway=.05*Math.sin(time*1.7);
  axis.crossVectors(up,one.way);
  const lean=axis.length()*LEANS*nod;
  axis.normalize();
  joints.forEach((joint,i)=>{
    joint.scale.setScalar(i ? 1 : Math.max(.01,out));
    joint.quaternion.setFromAxisAngle(axis,lean*Math.min(1,.4+i*.24));
    joint.rotateZ(sway*(i/JOINTS));
  });
  for (const part of leaves) part.rotation.z=1.25-1.05*out+.09*Math.sin(time*2.1);
}
