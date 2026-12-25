// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Something heavy, carried in both arms. There is one such thing in all the
// worlds: a server, from the robot's hands to the only empty slot.
import * as THREE from "three";
import type { Actor } from "./actor.ts";
import { gripAt } from "./bushcraft.ts";
import { rackServer, SIZE } from "./worlds/hall/server.ts";

type Server=ReturnType<typeof rackServer>;
/** Where this player's load is being pushed to, and how far along it is, from 0 to 1. */
export const LOAD: { into: { at: THREE.Vector3; turn: THREE.Quaternion; share: number } | null }={into:null};

const V=THREE.Vector3, hand=new V(), turn=new THREE.Quaternion(), carried=new WeakMap<Actor, Server>();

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
  const one=had ?? rackServer(), {object}=one;
  if (!had) { carried.set(actor,one); object.traverse(node=>{ node.castShadow=(node as THREE.Mesh).isMesh; }); }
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
  if (mine && into) {
    object.position.lerp(actor.group.worldToLocal(hand.copy(into.at)),into.share);
    object.quaternion.slerp(turn.copy(actor.group.quaternion).invert().multiply(into.turn),into.share);
  }
  for (const [side,s] of [["R",-1],["L",1]] as const) {
    hand.set(s*(SIZE.wide+.012),-.01,-.12-.13*(mine && into ? into.share : 0)).applyQuaternion(object.quaternion).add(object.position);
    gripAt(actor,side,hand,-s*.9);
  }
  one.say("busy",time);
}

let held: Server | null=null, sway=0;
const last=new V();
/** The same, seen through the eyes of whoever carries it. */
export function burdenInView(scene: THREE.Scene,load: string | null | undefined,eyes: boolean,camera: THREE.PerspectiveCamera,time: number,dt: number) {
  const show=Boolean(load) && eyes;
  if (held) held.object.visible=show;
  if (!show) return;
  if (!held) { held=rackServer(); scene.add(held.object); }
  const {object}=held, {into}=LOAD, pace=Math.min(1,last.distanceTo(camera.position)/Math.max(dt,.004)/1.4);
  last.copy(camera.position);
  sway+=(pace-sway)*Math.min(1,dt*5);
  // It stays level while the player looks up, and comes along when they look around.
  const yaw=Math.atan2(-camera.matrixWorld.elements[8]!,-camera.matrixWorld.elements[10]!);
  turn.setFromAxisAngle(hand.set(0,1,0),yaw);
  object.position.set(.006*Math.sin(time*5.2)*sway,-.33-.014*Math.abs(Math.sin(time*5.2))*sway,.62).applyQuaternion(turn).add(camera.position);
  object.quaternion.copy(turn);
  if (into) { object.position.lerp(into.at,into.share); object.quaternion.slerp(into.turn,into.share); }
  held.say("busy",time);
}
