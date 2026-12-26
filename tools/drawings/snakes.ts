// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How rattlesnakes sit for their portraits. Whoever draws one here never leaves
// out its rattle, its head, or its eyes.
import * as THREE from "three";
import { posed, sit } from "../../src/client/book/sit.ts";
import type { Traits } from "../../src/client/snake-skin.ts";
import { createTrailSnake, poseTrailSnake } from "../../src/client/snake.ts";
import type { SnakeActor, SnakePose } from "../../src/client/snake.ts";
import { limb, matte, put } from "../../src/client/worlds/props.ts";
import type { Sitter } from "./sitters.ts";

/** One body does for all of them. Its world's finish makes it one of theirs. */
const LOOK: Traits={palette:"honey",pattern:"diamond",rattleCount:9,markSeed:41,stage:"adult",contrast:"high",headMark:"stripe",eye:"gold"};

/** How finely somebody of flesh is made. */
export let made: "low" | "high"="high";
/** Whether they only come to be measured. Then a plain one will do, and it takes a quarter of the time. */
export function plainly(plain: boolean) { made=plain ? "low" : "high"; }

export async function snake(own: Traits): Promise<Sitter> {
  const animal=await sit({...LOOK,...own},made);
  return {...posed(animal,LOOK),done:()=>animal.dispose()};
}

/** How the air holds one up: more in the middle than at its ends. */
const AIR=(z: number)=>.16*(z-1.1)**2;

/** In the air, from above: long, wide, and flat, with its rattle out behind. */
export async function glider(finish: string): Promise<Sitter> {
  const animal=await createTrailSnake({...LOOK,finish,stance:"stand"},{quality:made,onTrail:true,ground:(_,z)=>AIR(z),water:()=>null,position:new THREE.Vector3(),heading:0});
  const actor={animal,targetX:0,targetZ:0} as unknown as SnakeActor;
  for (let i=0;i<160;i++) {
    const way=1.9*Math.sin(i*.1);
    actor.targetX!+=Math.sin(way)*.06; actor.targetZ!+=Math.cos(way)*.06;
    poseTrailSnake(actor,{facingX:Math.sin(way),facingZ:Math.cos(way),jumping:false,jumpUntil:0,stance:"crawl"} as SnakePose,.05);
  }
  return {...posed(animal,LOOK,2.7),done:()=>animal.dispose(),eye:new THREE.Vector3(-1,.4,.15).normalize()};
}

/** Somebody of an ordinary height, to stand beside whoever is not. */
function hiker(tall: number) {
  const one=new THREE.Group(), shirt=matte(0xb4552d), cloth=matte(0x4a5a48), skin=matte(0xc99a72);
  for (const side of [-1,1]) {
    put(one,limb([[.09*side,.84,0],[.1*side,.42,.03],[.11*side,.04,0]],.075,.05,7),cloth);
    put(one,limb([[.19*side,1.4,0],[.27*side,1.12,.02],[.25*side,.86,.1]],.055,.035,6),shirt);
  }
  put(one,limb([[0,.8,0],[0,1.15,0],[0,1.46,0]],.17,.19,9),shirt);
  put(one,new THREE.SphereGeometry(.115,12,9),skin,0,1.63,0);
  put(one,new THREE.CylinderGeometry(.21,.22,.025,14),cloth,0,1.7,0);
  put(one,new THREE.SphereGeometry(.12,12,7),cloth,0,1.72,0);
  one.scale.setScalar(tall/1.8);
  return one;
}

/** With somebody of an ordinary height, whom it has not noticed yet. They stand at the left, where nothing hides them. */
function beside(beast: Sitter,tall: number,around: THREE.Vector3[]): Sitter {
  const object=new THREE.Group(), person=hiker(tall), left=new THREE.Vector3(-.9,0,.8).normalize();
  const far=Math.max(...around.map(point=>point.dot(left)));
  person.position.copy(left).multiplyScalar(far+tall*.8).add(new THREE.Vector3(.8,0,.9).multiplyScalar(tall*.7));
  person.rotation.y=.9;
  object.add(beast.object,person);
  return {...beast,object,spine:beast.spine && [...beast.spine,person.position.clone(),person.position.clone().setY(tall*1.1)]};
}

/** The largest of them, and somebody who thought it was a hill. */
export async function giant(finish: string): Promise<Sitter> {
  const beast=await snake({finish}), {x}=new THREE.Box3().setFromPoints(beast.spine!).getSize(new THREE.Vector3());
  // Its head leans out over the coil, and they stand under it.
  return beside(beast,x*.27,beast.spine!.filter(({y})=>y<x*.15));
}
