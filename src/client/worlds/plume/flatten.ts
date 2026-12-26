// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What gliding did to the rattlesnakes of Plume.
import * as THREE from "three";
import type { TrailAnimal } from "../../animal.ts";
import { rise } from "../painter.ts";

/** Long ribs that spread: the snakes that had them did rather well out of falling. */
export function flatten(animal: TrailAnimal) {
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
