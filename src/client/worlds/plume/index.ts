// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Plume looks: a forest on top of a forest, over a floor of fog, and a
// sea of leaves in the sun above it all.
// `server/src/game/worlds/plume.rt` says what is where.
import type * as THREE from "three";
import type { TrailAnimal } from "../../animal.ts";
import { LEAF_PICTURES } from "../leaf.ts";
import { rise } from "../painter.ts";
import type { Painter } from "../painter.ts";
import { air } from "./air.ts";
import { finds } from "./finds.ts";
import { cover, flora } from "./flora.ts";
import { gardened } from "./giant.ts";
import { ROOF, fogTop, height, soil } from "./ground.ts";
import { drifter, flit, snowherd } from "./life.ts";
import { light } from "./light.ts";
import { breathPod } from "./pod.ts";
import { roosts } from "./sky.ts";
import { story } from "./story.ts";

export const plume: Painter={
  height,
  soil,
  fog:(x,z,{dials})=>x<ROOF ? fogTop(x,z,dials[0] ?? 22) : -Infinity,
  trail:0xb99468,
  light,
  ledges:{"high-root":{shape:"stump",layers:[0x8a6a4c,0x96765a,0x7d6046],thick:1.9,top:0xe0bd92}},
  models:{...flora,...story,...roosts},
  cover:cover(),
  source:breathPod,
  pictures:[...LEAF_PICTURES,"plume-plants-cut"],
  creatures:{drifter,snowherd},
  companions:{flit},
  finds,
  finishes:{
    // Green as leaves from above, and pale as the sky from below.
    "plume-glider":{dark:0x2a5a2a,light:0xc6f07e,share:.6,dress:flatten},
    // It has not moved for so long that it is mostly garden.
    "plume-old":{dark:0x26331c,light:0x86a052,share:.66,dress:gardened},
  },
  build:air,
};

/** Long ribs that spread: the snakes that had them did rather well out of falling. */
function flatten(animal: TrailAnimal) {
  const neck=animal.motion.v0b.z, long=animal.motion.TL, wider=new Map<THREE.BufferAttribute | THREE.InterleavedBufferAttribute, THREE.BufferAttribute>();
  animal.object.traverse(node=>{
    const {geometry}=node as Partial<THREE.Mesh>, shape=geometry?.getAttribute("position");
    // Only what is skin. The two layers of it share one shape.
    if (!geometry || !shape || !geometry.getAttribute("aTint")) return;
    let own=wider.get(shape);
    if (!own) {
      own=shape.clone() as THREE.BufferAttribute;
      for (let i=0;i<own.count;i++) {
        const back=(neck-own.getZ(i))/long;
        // Widest in the middle. The head and the rattle stay as they were.
        own.setX(i,own.getX(i)*(1+.6*rise(.03,.2,back)*(1-rise(.6,.84,back))));
      }
      wider.set(shape,own);
    }
    geometry.setAttribute("position",own);
  });
}
