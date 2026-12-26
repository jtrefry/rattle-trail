// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the stories of the valley and its mines are drawn with.
import * as THREE from "three";
import type { Actor, Ground } from "../../actor.ts";
import type { Home, Look, View, You } from "../../api.ts";
import type { createForest } from "../../forest.ts";
import { picture } from "../ink.ts";
import type { Sound } from "../painter.ts";
import type { Play, Stage } from "../scene.ts";

export type Forest=ReturnType<typeof createForest>;

/** One moment in the valley, or in a mine. */
export interface Now extends Stage {
  you: You;
  view: View;
  /** Where the camera looks: beside the player. */
  focus: THREE.Vector3;
  camera: THREE.PerspectiveCamera;
  /** Seconds since the page opened. It stands still for anyone who asked for less motion. */
  time: number;
  dt: number;
  still: boolean;
  /** How far away the player is from the thing that is asking. */
  away: number;
  /** Whether this player has had a moment of this place. */
  known(id: string): boolean;
  /** Let one of the four lamps that the mines hang up shine here for this frame. */
  lamp(x: number,y: number,z: number,color: number,strength: number): void;
  /** Something small happens at `at`. In this frame the view comes this share of the way to `from`, to look at it. */
  close(at: THREE.Vector3,from: THREE.Vector3,share: number): void;
  /** Something is to be seen over there. Whoever has their back to it is turned round to it, once for each place. */
  turn(x: number,z: number,ahead?: boolean): void;
}

/** Where something stands. */
export interface Spot { x: number; y: number; z: number; turn: number }

/** Something in the valley that a story needs. */
export interface Prop {
  object: THREE.Object3D;
  /** Runs for each frame while the player is near enough to see it. */
  move?(now: Now): void;
  /** Runs once when the player has gone too far away. */
  leave?(): void;
  /** How near that is, in meters. */
  reach?: number;
}

/** What a thing may use to build itself. */
export interface Setting {
  home: Home;
  forest: Forest;
  /** For what does not stand still in one place, such as a snake. */
  scene: THREE.Scene;
  ground: Ground;
  sound: Sound;
  still: boolean;
  /** Make ready to draw something, also what is still hidden. Then the first frame of a scene is no slower than the others. */
  warm(object: THREE.Object3D): Promise<unknown>;
  /** Somebody with a body like a hiker's. Null until the bodies have come. */
  person(look: Partial<Look>): Actor | null;
}

/** Whoever began a scene, wherever they are now. */
export const beginner=({you,view}: Now,{mine,by}: Play)=>mine ? you : view.hikers.find(({name})=>name===by);
/** Up from where it was, and over to the hands of whoever takes it: all the way when `much` is 1. */
export function toHands(at: Spot,now: Now,scene: Play | null,much: number,high=.5): [x: number, y: number, z: number] {
  const who=scene && beginner(now,scene);
  if (!who) return [0,high*much,0];
  const x=who.x-at.x, z=who.z-at.z, share=much*Math.min(.65,.6/Math.max(.1,Math.hypot(x,z)));
  return [x*share,high*much,z*share];
}

export type Build=(at: Spot,setting: Setting) => Prop;

let round: THREE.Texture | null=null;
/** White in the middle and nothing at its edge: smoke, dust, and small lights. */
export function softDot(): THREE.Texture {
  return round??=picture(64,64,ink=>{
    const glow=ink.createRadialGradient(32,32,1,32,32,32);
    for (const [at,much] of [[0,1],[.5,.42],[1,0]] as const) glow.addColorStop(at,`rgba(255,255,255,${much})`);
    ink.fillStyle=glow;
    ink.fillRect(0,0,64,64);
  });
}

let soft: THREE.MeshBasicMaterial | null=null;
/** The soft dark under something small that lies on the ground. Without it, it floats. */
export function rest(parent: THREE.Object3D,wide: number,long=wide,y=.012): THREE.Mesh {
  soft??=new THREE.MeshBasicMaterial({map:softDot(),color:0x080503,opacity:.72,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(wide,long).rotateX(-Math.PI/2),soft);
  shade.position.y=y;
  parent.add(shade);
  return shade;
}
