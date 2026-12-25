// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A thing from a pack that is not on anybody: in a hand, or left on a rock.
import * as THREE from "three";
import { glass, made, stuff } from "./stuff.ts";
import type { Piece } from "./stuff.ts";
import { canteen, coil, folded, headstraps, jar, lamp, mask, medicine, rolled, satchel, tank } from "./things.ts";
import type { Thing } from "./things.ts";

/** One thing by itself, to hold, or to lie on a rock. */
export function alone(thing: Thing & { cloth?: Piece[] }): THREE.Group {
  const whole=new THREE.Group();
  for (const [pieces,material] of [[thing.pieces,stuff()],[thing.cloth,stuff(true)],[thing.glass,glass()]] as const) if (pieces?.length) {
    const mesh=new THREE.Mesh(made(pieces),material);
    mesh.castShadow=material!==glass();
    mesh.receiveShadow=mesh.castShadow;
    whole.add(mesh);
  }
  return whole;
}
const THINGS: Record<string, (look: string) => Thing>={mask:look=>({pieces:[...mask(look).pieces,...headstraps(look)]}),tank,canteen,coat:rolled,sunshade:folded,lamp:look=>lamp(look),rope:coil,case:medicine,jar:look=>jar(look),satchel:look=>satchel(look,1)};
/** Anything from a pack, to lie on a rock until somebody comes for it. */
export const lying=(item: string,look: string)=>alone(THINGS[item]?.(look) ?? {pieces:[]});
