// SPDX-License-Identifier: MIT

// How a rattlesnake sits for its portrait: coiled, with its head up, and its
// rattle raised where anybody can count the rings.
import * as THREE from "three";
import type { TrailAnimal } from "../animal.ts";
import type { Traits } from "../snake-skin.ts";
import { createTrailSnake, poseTrailSnake } from "../snake.ts";
import type { SnakeActor, SnakePose, SnakeQuality } from "../snake.ts";
import { irisesOf } from "../../snake-model/paint.ts";
import type { Pose } from "./ink.ts";

/** Which way a snake looks, so that its head is seen from the side, and its rattle stands clear of it. */
const HEADING=-1.2;
/** How large its eyes are drawn, the color of each, and how the dark in them is shaped. */
export interface Look { grow: number; irises: readonly number[]; slit: boolean }
type Eye=THREE.Mesh<THREE.BufferGeometry>;

/**
 * Whoever draws somebody begins with the eyes, and makes them a little too
 * large. The real ones are a few dots wide here, and would be lost.
 */
export function eyes(animal: THREE.Object3D,both: Eye[],{grow,irises,slit}: Look) {
  both.forEach((real,i)=>{
    if (!real.geometry.boundingSphere) real.geometry.computeBoundingSphere();
    const eye=new THREE.Group(), radius=real.geometry.boundingSphere!.radius*grow, iris=irises[i%irises.length]!;
    const ball=(share: number,color: number,glow: number,x: number,y: number,z: number)=>{
      const one=new THREE.Mesh(new THREE.SphereGeometry(radius*share,24,18),new THREE.MeshStandardMaterial({color,roughness:.8,emissive:color,emissiveIntensity:glow}));
      one.position.set(x,y,z).multiplyScalar(radius);
      eye.add(one);
      return one;
    };
    ball(1,iris,.35,0,0,0).scale.z=.7;
    ball(.62,0x0b0806,0,0,0,.42).scale.set(slit ? .34 : 1,slit ? 1.25 : 1,.5);
    ball(.17,0xffffff,1,.2,.42,.66);
    eye.matrixAutoUpdate=false;
    eye.matrix.copy(real.matrix);
    real.removeFromParent();
    animal.add(eye);
  });
}

/** The usual place to look from, for most of them: how far round it, and how far above, in radians. */
export const FRONT={turn:.727,rise:.305};
/** From there, or from anywhere else. Some are wound the other way, and are seen from the other side. */
export function seenFrom(spine: THREE.Vector3[],{turn,rise}: typeof FRONT): THREE.Vector3 {
  let wound=0;
  for (let i=2;i<spine.length;i++) {
    const [a,b,c]=[spine[i-2]!,spine[i-1]!,spine[i]!];
    wound+=(b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x);
  }
  return new THREE.Vector3(-Math.sign(wound || 1)*Math.sin(turn)*Math.cos(rise),Math.sin(rise),Math.cos(turn)*Math.cos(rise));
}

/** Its spine, since its bones are moved on the graphics card, and its box does not know. */
export function posed(animal: TrailAnimal,look: Traits,grow=2): Pose & { spine: THREE.Vector3[] } {
  // The game draws both of its eyes in one piece.
  animal.object.getObjectByName("eyes")?.removeFromParent();
  eyes(animal.object,animal.render.eyes,{grow,irises:irisesOf(look),slit:!["round","star","galaxy"].includes(look.pupil ?? "")});
  const {px,py,pz}=animal.motion, spine=Array.from(px,(x,i)=>new THREE.Vector3(x,py[i],pz[i]));
  return {object:animal.object,spine,eye:seenFrom(spine,FRONT)};
}

/**
 * It is built as large as a giant, because a giant holds its head higher over
 * its own coil, and in a portrait everybody should. A `pet` is somebody's own
 * hatchling, and `up` is for how many steps it has been sitting up.
 */
export async function sit(look: Traits,quality: SnakeQuality,{pet=false,up=12}={}): Promise<TrailAnimal> {
  const animal=await createTrailSnake({...look,size:3},{quality,pet,onTrail:true,ground:()=>0,water:()=>null,position:new THREE.Vector3(),heading:HEADING});
  const actor={animal,targetX:0,targetZ:0} as unknown as SnakeActor;
  const hold=(steps: number,rattled: boolean)=>{ for (let i=0;i<steps;i++) poseTrailSnake(actor,{facingX:Math.sin(HEADING),facingZ:Math.cos(HEADING),jumping:false,jumpUntil:0,stance:"coil",rattled} as SnakePose,.05); };
  hold(60,false);
  // It has only begun to sit up, so its neck still has a bend in it.
  hold(up,true);
  return animal;
}
