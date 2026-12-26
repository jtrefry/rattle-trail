// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A real rattlesnake with a part in a story. It is built the same way as every
// other snake here, only when somebody is near enough to need it, and let go
// when they have gone.
import * as THREE from "three";
import type { Ground } from "../../actor.ts";
import { createTrailSnake, disposeTrailSnake, poseTrailSnake, snakeHeadFocus } from "../../snake.ts";
import type { SnakeActor } from "../../snake.ts";
import type { Crawler } from "../../motion.ts";
import { trailTime } from "../../clock.ts";
import type { Traits } from "../../snake-skin.ts";
import type { Now, Setting } from "./setting.ts";

/** Its size is a share of a grown snake's, and `floor` is what it lies on. */
export function visitor({scene,sound,warm}: Setting,look: Traits,{size,floor}: { size: number; floor: Ground }) {
  let actor: (SnakeActor & Crawler) | null=null, building=false, shaken=0, until=0;
  return {
    /** Build it, before anybody can see it. */
    ready() {
      if (actor || building) return;
      building=true;
      createTrailSnake({...look,size,stance:"stretch"},{ground:floor,onTrail:true}).then(animal=>{
        animal.object.visible=false;
        scene.add(animal.object);
        void warm(animal.object);
        actor={animal,targetX:0,targetZ:0,visible:false};
      }).catch(error=>console.error("A snake did not come",error));
    },
    /** It goes to this place, on its way from the last one, and looks along `facing`. */
    show(x: number,z: number,facing: number,{dt,away}: Now,{coiled=false,rattling=false,strikes=false}={}) {
      if (!actor) return;
      if (!actor.visible) {
        // It was somewhere else, and nobody saw it come from there.
        actor.crawlX=actor.guideX=actor.lastX=x;
        actor.crawlZ=actor.guideZ=actor.lastZ=z;
        actor.animal!.motion.reset(new THREE.Vector3(x,0,z),facing);
        actor.motion=null;
      }
      actor.visible=true;
      actor.targetX=x;
      actor.targetZ=z;
      poseTrailSnake(actor,{facingX:Math.sin(facing),facingZ:Math.cos(facing),jumping:strikes,jumpUntil:strikes ? until ||= trailTime()+850 : until=0,stance:coiled ? "coil" : "crawl",rattled:rattling},dt);
      if (rattling && (shaken-=dt)<0) {
        shaken=.05;
        sound.rustle(.04,.05*Math.max(0,1-away/14),5600);
      }
    },
    hide() {
      if (!actor?.visible) return;
      actor.visible=false;
      actor.animal!.object.visible=false;
    },
    /** Its head and eyes stay on this, until they are told something else. */
    look(target: THREE.Vector3 | null) { actor?.animal?.lookAt(target); },
    head:(target: THREE.Vector3)=>snakeHeadFocus(actor?.animal,target),
    get animal() { return actor?.animal ?? null; },
    letGo() {
      disposeTrailSnake(actor,scene);
      actor=null;
      building=false;
    },
  };
}
export type Visitor=ReturnType<typeof visitor>;
