// SPDX-License-Identifier: MIT

// Something heavy, carried in both arms: a server, from the robot's hands to
// the only empty slot, or a block of ice and a hot stone, from one side of
// Vesper to the other.
import * as THREE from "three";
import type { Actor } from "./actor.ts";
import { gripAt } from "./bushcraft.ts";
import { trailTime } from "./clock.ts";
import { rise } from "./worlds/painter.ts";
import { rackServer, SIZE } from "./worlds/hall/server.ts";
import { carriedThing, leftOf } from "./worlds/vesper/carried.ts";

/** One load: what is drawn, half its width where the hands go, what it does from one frame to the next, and since when it is there, if somebody has just been given it. */
interface Load { what: string; object: THREE.Object3D; wide: number; go(load: string,time: number): void; came?: number }
/** The same thing by another name, such as `ice-3` after `ice-4`, is still the same thing. */
const kindOf=(load: string)=>load.split("-")[0]!;
function make(load: string): Load {
  const what=kindOf(load);
  if (what==="server") { const {object,say}=rackServer(); return {what,object,wide:SIZE.wide+.012,go:(_,time)=>say("busy",time)}; }
  const {object,wide,say}=carriedThing(load);
  return {what,object,wide:wide+.012,go:(now,time)=>say(leftOf(now),time)};
}
/** Where this player's load is being pushed to, and how far along it is, from 0 to 1. */
export const LOAD: { into: { at: THREE.Vector3; turn: THREE.Quaternion; share: number } | null }={into:null};

/** Where it was when somebody took it, such as in the robot's hands, and when that was, in milliseconds. */
export const HANDED={at:new THREE.Vector3(),turn:new THREE.Quaternion(),since:-Infinity};
/** It takes a moment to get from there into their arms: how much of the way is still to go, from 1 to 0. */
function comes(one: Load) {
  const now=trailTime();
  if (!one.object.visible || !one.object.parent) one.came=now-HANDED.since<900 ? now : -Infinity;
  return 1-rise(0,.7,(now-one.came!)/1000);
}

const V=THREE.Vector3, hand=new V(), turn=new THREE.Quaternion(), carried=new WeakMap<Actor, Load>();

/** Put it in a hiker's arms, or take it out of them. Call after everything else has moved their hands. */
export function poseBurden(actor: Actor,load: string | null | undefined,time: number,mine: boolean) {
  const had=carried.get(actor);
  if (!load || actor.fallen) {
    if (had?.object.visible) {
      had.object.visible=false;
      if (actor.tool) actor.tool.visible=true;
    }
    return;
  }
  const same=had?.what===kindOf(load), one=same ? had! : make(load), {object}=one, left=comes(one);
  if (!same) { had?.object.removeFromParent(); carried.set(actor,one); object.traverse(node=>{ node.castShadow=(node as THREE.Mesh).isMesh; }); }
  if (object.parent!==actor.group) actor.group.add(object);
  object.visible=true;
  // The staff goes on the pack. There is no third hand.
  if (actor.tool) actor.tool.visible=false;
  // It sinks a little with each step, and pulls whoever carries it forward.
  const stride=actor.stride || 0, low=.3*(actor.crouch || 0), {into}=LOAD;
  actor.group.rotation.x=.045+.02*stride;
  object.position.set(.008*Math.sin(time*5.2)*stride,1-low-.016*Math.abs(Math.sin(time*5.2))*stride+.004*Math.sin(time*1.7),.4);
  object.rotation.set(-.05,0,.025*Math.sin(time*5.2)*stride);
  actor.group.updateMatrixWorld(true);
  if (left>0) {
    object.position.lerp(actor.group.worldToLocal(hand.copy(HANDED.at)),left);
    object.quaternion.slerp(turn.copy(actor.group.quaternion).invert().multiply(HANDED.turn),left);
  }
  if (mine && into) {
    object.position.lerp(actor.group.worldToLocal(hand.copy(into.at)),into.share);
    object.quaternion.slerp(turn.copy(actor.group.quaternion).invert().multiply(into.turn),into.share);
  }
  for (const [side,s] of [["R",-1],["L",1]] as const) {
    hand.set(s*one.wide,-.01,-.12-.13*(mine && into ? into.share : 0)).applyQuaternion(object.quaternion).add(object.position);
    gripAt(actor,side,hand,-s*.9);
  }
  one.go(load,time);
}

let held: Load | null=null, sway=0;
const last=new V();
/** The same, seen through the eyes of whoever carries it. */
export function burdenInView(scene: THREE.Scene,load: string | null | undefined,eyes: boolean,camera: THREE.PerspectiveCamera,time: number,dt: number) {
  const show=Boolean(load) && eyes;
  if (!show) { if (held) held.object.visible=false; return; }
  if (held?.what!==kindOf(load!)) { held?.object.removeFromParent(); held=make(load!); }
  const left=comes(held);
  if (!held.object.parent) scene.add(held.object);
  held.object.visible=true;
  const {object}=held, {into}=LOAD, pace=Math.min(1,last.distanceTo(camera.position)/Math.max(dt,.004)/1.4);
  last.copy(camera.position);
  sway+=(pace-sway)*Math.min(1,dt*5);
  // It stays level while the player looks up, and comes along when they look around.
  const yaw=Math.atan2(-camera.matrixWorld.elements[8]!,-camera.matrixWorld.elements[10]!);
  turn.setFromAxisAngle(hand.set(0,1,0),yaw);
  object.position.set(.006*Math.sin(time*5.2)*sway,-.33-.014*Math.abs(Math.sin(time*5.2))*sway,.62).applyQuaternion(turn).add(camera.position);
  object.quaternion.copy(turn);
  if (left>0) { object.position.lerp(HANDED.at,left); object.quaternion.slerp(HANDED.turn,left); }
  if (into) { object.position.lerp(into.at,into.share); object.quaternion.slerp(into.turn,into.share); }
  held.go(load!,time);
}
