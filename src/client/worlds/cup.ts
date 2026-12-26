// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// One snake, one cup, one drop. The snake that somebody carried here goes down
// to the ground by itself, looks at them, bites the cup, and goes home over the
// hill. A world says what falls into the cup, and what the snake does after.
// The moment needs the steps `down` (which takes it from the staff), `looks`,
// `bites`, `drop`, and `home`, in that order.
import * as THREE from "three";
import type { Traits } from "../snake-skin.ts";
import { rise } from "./painter.ts";
import type { Now, Stage } from "./painter.ts";
import { stranger, through } from "./parade.ts";
import type { Way } from "./parade.ts";
import { put } from "./props.ts";
import { playing } from "./scene.ts";
import type { Play } from "./scene.ts";
import { star } from "./star.ts";
import type { Star } from "./star.ts";

/** How high the rim of a `venomCup` is, and how far from its middle. */
const RIM=.7, WIDE=.13;

export interface CupLook {
  /** The name of its finish, for a snake whose own look is not known. */
  finish: string;
  /** What one drop is made of. */
  drop: THREE.Material;
  /** How many seconds the drop takes to fall. Air can be thick. */
  falls?: number;
  /** Where it looks once it has bitten. Without one, at whoever brought it. */
  after?(cup: THREE.Vector3,out: THREE.Vector3): void;
  /** Whoever brought it sees it from beside the cup, and not past their own back. */
  beside?: boolean;
  /** Anything else, in every frame of it. `cup` is the middle of its rim. */
  also?(scene: Play,now: Now,cup: THREE.Vector3): void;
}

/** The scene called `id`, at the cup that stands there. */
export function cupBite(stage: Stage,id: string,at: { x: number; z: number },look: CupLook): (now: Now) => void {
  const takes=look.falls ?? .47, {group,height,sound}=stage, cup=new THREE.Vector3(at.x,height(at.x,at.z)+RIM,at.z);
  const bead=put(group,new THREE.SphereGeometry(.03,14,10),look.drop), eyes=new THREE.Vector3(), face=new THREE.Vector3();
  bead.castShadow=bead.visible=false;
  let snake: Star | null=null, whose="", idle=0, way: Way | null=null, meets=0, traits: Traits | null=null, from: { x: number; z: number } | null=null, bitten=false, dropped=false;
  const leaves=()=>{ snake?.leave(); snake=null; whose=""; };
  return now=>{
    const scene=playing(now,id);
    if (!scene) {
      if (way) { way=null; leaves(); bead.visible=false; }
      // Whoever is carried near the cup now may be the one that bites it. On a slow machine it takes ten seconds to build, so begin at the den.
      const near=Math.hypot(now.focus.x-at.x,now.focus.z-at.z)<40, held=near ? now.view.snakes?.find(one=>one.carriedBy && Math.hypot(one.x-at.x,one.z-at.z)<30) : null;
      if (held) {
        traits=held; from={x:held.x,z:held.z}; idle=now.time;
        if (whose!==held.id) { leaves(); whose=held.id; snake=star(stage,held,1.55); }
      } else if (snake && Math.abs(now.time-idle)>20) leaves();
      return;
    }
    if (!way) {
      // Round the side of the stone, where whoever brought it can watch it come, up with its mouth over the rim, and then across the cup and away.
      const start=from ?? {x:at.x+.4,z:at.z+1.7}, far=Math.max(.9,Math.hypot(start.x-at.x,start.z-at.z)), x=(start.x-at.x)/far || 0, z=(start.z-at.z)/far || 1;
      const spot=(out: number,side: number,up: number)=>{ const px=at.x+x*out-z*side, pz=at.z+z*out+x*side; return new THREE.Vector3(px,up ? cup.y+up : height(px,pz)+.03,pz); };
      const near=[spot(far+.6,2.7,0),spot(far*.6,2.2,0),spot(.7,1.6,0),spot(.42,1.12,0),spot(.25,.7,0),spot(.16,.45,-.42),spot(.12,.34,-.02),spot(.08,.235,.15),spot(.04,WIDE-.03,.12)];
      const then=[spot(-.02,-.05,.13),spot(-.1,-.24,.05),spot(-.28,-.5,-.4),spot(-.62,-.78,0),spot(-1.4,-1.1,0),spot(-2.8,-.5,0),spot(-4.4,-1.2,0),spot(-6.2,-.6,0),spot(-9,-1.4,0)];
      way=through([...near,...then],.8);
      // How far along it the rim is.
      const rim=near[near.length-1]!, away=way.steps.map(([x,y,z])=>Math.hypot(x-rim.x,y-rim.y,z-rim.z));
      meets=way.long*away.indexOf(Math.min(...away))/(away.length-1);
      snake??=star(stage,traits ?? stranger(41,look.finish),1.55);
      snake.object.visible=true;
      bitten=dropped=false;
    }
    const down=scene.since("down"), bites=scene.since("bites"), home=scene.since("home"), rears=.17*scene.through("looks",.7)*(1-rise(-.1,.12,bites));
    // It is at the cup when it looks, strikes when it bites, and leaves faster than it came.
    const along=meets-1.75*(1-rise(0,scene.since("looks")-down ? down-scene.since("looks") : 1,down))+.09-.27*rise(0,.6,scene.since("looks"))*(1-rise(-.02,.14,bites));
    const goes=Math.max(0,home), run=goes*goes/(goes+1.2)*1.25;
    let here: Pick<Now["you"],"x" | "z"> & { up?: number | null }=now.you, best=Infinity;
    for (const one of [now.you,...now.view.hikers ?? []]) { const away=Math.hypot(one.x-(from?.x ?? at.x),one.z-(from?.z ?? at.z)); if (away<best) { best=away; here=one; } }
    face.set(here.x,height(here.x,here.z)+1.55+(here.up ?? 0),here.z);
    const after=scene.since("drop")>(takes>1 ? 0 : .5) && home<0;
    if (after && look.after) look.after(cup,eyes); else if (bites>-.35 && bites<1.6) eyes.copy(cup).setY(cup.y-.2); else eyes.copy(face);
    const jaws=rise(-.32,-.05,bites)*(1-rise(.9,1.25,bites));
    snake!.play({way,at:along+run,winds:.8,neck:.02+rears,tail:.12,looks:home>.5 ? null : eyes,gape:jaws,rattles:rise(0,.3,home)*(1-rise(.9,1.4,home))},now);
    if (bites>=0 && !bitten) { bitten=true; sound.tone(1500,.05,.1,"triangle",900); sound.tone(2350,.4,.05,"sine",2300,.02); }
    // The drop grows on the rim, and falls slowly enough to be looked at.
    const falls=scene.since("drop"), t=Math.max(0,falls);
    bead.visible=falls>-.9 && t<takes+.03;
    bead.position.set(cup.x,cup.y+.13-.2*Math.min(1,t/takes)**(takes>1 ? 1.2 : 2),cup.z);
    bead.scale.set(1,1.2,1).multiplyScalar(rise(-.9,-.1,falls));
    if (t>takes-.07 && !dropped) { dropped=true; sound.tone(980,.12,.09,"sine",1660); sound.tone(1960,.7,.04,"sine",1950,.08); }
    if (look.beside && scene.mine) {
      const far=Math.max(.01,Math.hypot(now.you.x-at.x,now.you.z-at.z)), x=(now.you.x-at.x)/far, z=(now.you.z-at.z)/far;
      stage.close(face.copy(cup).setY(cup.y+.06),eyes.set(at.x+.3*x+1.05*z,cup.y+.32,at.z+.3*z-1.05*x),rise(.8,2.2,down)*(1-rise(1.2,2.6,home)));
    }
    look.also?.(scene,now,cup);
    // Over the hill, and under the leaves.
    snake!.object.position.y=-.6*(1-scene.ending(.8));
  };
}
