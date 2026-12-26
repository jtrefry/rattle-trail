// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Whatever a snake is after: a lizard on a warm bank, or a mouse. The mouse eats
// a seed. It stops dead when somebody comes, because it thinks that nobody can
// see it then. To whoever keeps still it soon shows how it washes.
import * as THREE from "three";
import type { Animal } from "procedural-animals";
import type { Ground } from "./actor.ts";
import type { Food, You } from "./api.ts";
import { makeLizard } from "./lizard.ts";
import { loft } from "./worlds/loft.ts";
import type { Ring } from "./worlds/loft.ts";
import { mouse } from "./worlds/valley/bodies.ts";
import { rest } from "./worlds/valley/setting.ts";

/** Nearer than this it has noticed you, unless you keep low. */
const SHY=6.5;
/** How long somebody keeps still before it forgets about them, in seconds. */
const FORGETS=2.2;

let seed: THREE.BufferGeometry | null=null;
const shell=new THREE.MeshStandardMaterial({color:0x5d4128,roughness:.55});
/** The seed of a pine, without its wing. */
function pineSeed() {
  seed??=loft([[-.011,.001],[-.007,.005],[0,.0064],[.007,.0042],[.011,.0009]].map(([y,wide]): Ring=>({at:[0,y!,0],wide:wide!,high:wide!*.7})),{around:10,up:[0,0,1]});
  const one=new THREE.Mesh(seed,shell);
  one.castShadow=true;
  return one;
}

type Looker=Pick<You, "x" | "z" | "stance">;
interface Prey {
  object: THREE.Object3D;
  /** Call for each frame. `you` is whoever looks. Nothing moves when `still`. */
  live(you: Looker,now: { time: number; dt: number; still: boolean }): void;
  leave?(): void;
}

/** Waits until the graphics card can draw something. */
type Ready=(object: THREE.Object3D) => Promise<unknown>;
/** The first mouse stays when it goes. Otherwise the card would forget how to draw one, and take seconds to learn it again. */
let first: Animal | null=null;

/** A mouse at home. It is built when somebody first comes near, and does not hold up anything. */
export function mouseAt({x,z}: Pick<Food, "x" | "z">,ground: Ground,ready: Ready): Prey {
  const object=new THREE.Group(), snack=pineSeed(), head=new THREE.Vector3(), way=new THREE.Vector3(), turn=2.1*Math.sin(x*3.1+z);
  let animal: Animal | null=null, asked=false, gone=false, drawn=false, doing="", quiet=FORGETS, pace=1, sunk=0, wasX=0, wasZ=0;
  snack.visible=false;
  object.add(snack);
  rest(object,.26,.26).position.set(x,ground(x,z)+.012,z);

  function act(want: string) {
    if (!animal || want===doing) return;
    if (doing) animal.stopAction(doing);
    if (want) void animal.play(want,{loop:true});
    doing=want;
  }
  return {object,leave() { gone=true; object.clear(); if (animal!==first) animal?.dispose(); },live(you,{dt,still}) {
    const away=Math.hypot(you.x-x,you.z-z);
    if (away<30 && !asked) {
      asked=true;
      mouse({ground,position:new THREE.Vector3(x,ground(x,z),z),heading:turn}).then(async one=>{
        await ready(one.object);
        first ??= one;
        if (gone) { if (one!==first) one.dispose(); return; }
        animal=one;
        object.add(one.object);
      }).catch((error: unknown)=>console.error("Could not build a mouse",error));
    }
    if (!animal) return;
    const step=Math.hypot(you.x-wasX,you.z-wasZ);
    [wasX,wasZ]=[you.x,you.z];
    quiet=step>.004 ? 0 : quiet+dt;
    const near=away<SHY && you.stance!=="crouch", frozen=near && quiet<FORGETS;
    if (!frozen) act(near ? "groom" : "eat");
    // Even its chewing stops. Only somebody very close sees that it breathes.
    pace+=((frozen ? .06 : 1)-pace)*(1-Math.exp(-dt*(frozen ? 30 : 4)));
    // Without motion it holds one pose: the seed, halfway through.
    if (!still) animal.update(Math.min(.1,dt)*pace);
    else if (!drawn) for (let i=0;i<20;i++) animal.update(.05);
    drawn=true;
    // It sits down in the moss, and not on top of it.
    sunk+=((doing ? .008 : 0)-sunk)*Math.min(1,dt*4);
    animal.object.position.y=-sunk;
    snack.visible=doing==="eat";
    if (snack.visible) {
      animal.object.updateWorldMatrix(true,true);
      animal.attachments.head!.getWorldPosition(head);
      way.set(Math.sin(animal.heading),0,Math.cos(animal.heading));
      object.worldToLocal(snack.position.copy(head).addScaledVector(way,.036).setY(head.y-.034));
      snack.rotation.set(0,animal.heading,Math.PI/2+.2);
    }
  }};
}

/** A lizard lies along the slope of its bank. */
function lizardAt({x,z}: Pick<Food, "x" | "z">,ground: Ground): Prey {
  const object=makeLizard(), slope=new THREE.Vector3(ground(x-.4,z)-ground(x+.4,z),.8,ground(x,z-.4)-ground(x,z+.4)).normalize();
  object.position.set(x,ground(x,z)+.002,z);
  object.quaternion.setFromUnitVectors(object.up,slope);
  object.rotateY(-.9);
  return {object,live(_,{time,still}) { object.userData.pose(still ? 0 : time); }};
}

/** Draws all of them, wherever the server says that there is one now. */
export function preyIn(scene: THREE.Scene,ground: Ground,ready: Ready) {
  const all=new Map<string, Prey>();
  return (food: Food[],you: Looker,now: Parameters<Prey["live"]>[1])=>{
    for (const [id,one] of all) if (!food.some(item=>item.id===id)) {
      one.leave?.();
      one.object.removeFromParent();
      all.delete(id);
    }
    for (const item of food) {
      let one=all.get(item.id);
      if (!one) {
        all.set(item.id,one=(item.kind==="lizard" ? lizardAt : mouseAt)(item,ground,ready));
        scene.add(one.object);
      }
      one.live(you,now);
    }
  };
}
