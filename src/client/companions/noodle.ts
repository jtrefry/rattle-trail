// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Noodle the hatchling: a rattlesnake like all the others of the trail, but a
// newborn one, and on your side. It has no jagged ring, it never sits up to
// strike, and it wears a kerchief. It carries its rattle up like a flag, because
// that has only one button yet, and it is very proud of it.
import * as THREE from "three";
import type { TrailAnimal } from "../animal.ts";
import type { Traits } from "../snake-skin.ts";
import { createTrailSnake, poseTrailSnake } from "../snake.ts";
import type { SnakeActor, SnakePose } from "../snake.ts";
import type { Companion, Grounds } from "../worlds/painter.ts";
import { keepHeel } from "./heel.ts";
import type { Walker } from "./heel.ts";
import { kerchief } from "./kerchief.ts";

/** Every Noodle looks the same, so the page builds only one of them. It is half as long as the newborns that one can claim. */
export const NOODLE: Traits & { size: number }={stage:"newborn",palette:"sand",pattern:"diamond",contrast:"high",build:"stout",headMark:"stripe",belly:"cream",eye:"gold",pupil:"round",tailBand:"pale",markSeed:77,rattleCount:1,size:.56};
/** Seconds that somebody stands still before it lies down beside them. */
const LIES_AFTER=.9;
/** How long it is glad of something, and how near somebody has to come for that, in seconds and meters. */
const GLAD=1.7, MEETS=3.6;
/** Between two noises of its rattle, in seconds. */
const TICKS=.62;

export function noodle({ground,water,ready,hear,free}: Grounds): Companion {
  const group=new THREE.Group(), cloth=kerchief(), me: Walker={x:0,z:0,vx:0,vz:0};
  const heel=keepHeel({side:.72,ahead:.35,leash:1.5,heavy:.16},free), look=new THREE.Vector3();
  const actor: SnakeActor & { targetX: number; targetZ: number }={targetX:0,targetZ:0};
  let animal: TrailAnimal | null=null, asked=false, left=false, way=0, glad=0, next=0, knows=new Set<string>(), lay=false;
  const surface=(x: number,z: number)=>{ const wet=water(x,z); return wet===null ? ground(x,z) : wet-.03; };

  function come() {
    asked=true;
    createTrailSnake({...NOODLE,stance:"stand"},{ground:surface,water,position:new THREE.Vector3(me.x,0,me.z),heading:way,onTrail:true,pet:true}).then(async one=>{
      cloth.follow(one.motion);
      one.object.add(cloth.object);
      await ready(one.object);
      if (left) return one.dispose();
      actor.animal=animal=one;
      group.add(one.object);
    }).catch((error: unknown)=>{ asked=false; console.error("Could not build Noodle",error); });
  }

  return {group,fly:0,side:0,tick() {},leave() { left=true; animal?.dispose(); },
    lives({owner,others,found,dt,still}) {
      const {rest,jumped}=heel(owner,me,dt);
      if (jumped) way=owner.heading;
      if (!asked) come();
      me.x+=me.vx*dt;
      me.z+=me.vz*dt;
      [actor.targetX,actor.targetZ]=[me.x,me.z];
      if (Math.hypot(me.vx,me.vz)>.15) way=Math.atan2(me.vx,me.vz);
      if (!animal) return;

      // It is glad of whoever comes, of whatever you find, and to lie down at last.
      const lies=rest>LIES_AFTER && water(me.x,me.z)===null, near=new Set(others.filter(one=>Math.hypot(one.x-me.x,one.z-me.z)<MEETS).map(one=>one.id));
      if (found || [...near].some(id=>!knows.has(id))) glad=GLAD;
      knows=near;
      glad=Math.max(0,glad-dt);
      next-=dt;
      if (glad>.3 && next<=0) {
        next=TICKS;
        hear("button",animal.position);
      }
      // At rest it looks up at whoever it belongs to.
      animal.motion.input.look=rest>0 ? look.set(owner.x,animal.position.y+(owner.low ? .1 : 1.3),owner.z) : null;
      const pose: SnakePose={facingX:Math.sin(way),facingZ:Math.cos(way),jumping:false,jumpUntil:0,stance:lies ? "coil" : "stand",glad:glad>0,brisk:true,calm:still};
      poseTrailSnake(actor,pose,dt);
      const lain=lies && !animal.motion.script;
      if (lain && !lay) glad=GLAD;
      lay=lain;
      cloth.follow(animal.motion);
    }};
}
