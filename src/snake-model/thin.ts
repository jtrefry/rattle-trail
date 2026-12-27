// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The package builds a fox of 14,000 triangles, and that is the least it knows.
// Here an animal gets versions with fewer. All of them use the same corners, and
// stand one after the other in its list of faces. So they move with the same
// bones, and whoever draws it says only which part of the list to draw.

import { simplify } from "./simplify.ts";

/** As much as this needs of an animal that was built. */
export interface Built { pos: Float32Array; index: Uint16Array | Uint32Array; ranges?: Range[] }
/** Where a version is in the list of faces: from which number, and how many. */
export type Range = readonly [from: number, many: number];

/** Adds a version with about so many triangles for each of `goals`, the largest first. The whole animal stays the first of its `ranges`. */
export function addVersions(built: Built, goals: readonly number[]): Range[] {
  if (built.ranges) return built.ranges;
  const all = [built.index, ...simplify(built.pos, built.index, goals)], joined = new Uint32Array(all.reduce((sum, one) => sum + one.length, 0));
  let from = 0;
  built.ranges = all.map(one => {
    const range = [from, one.length] as const;
    joined.set(one, from);
    from += one.length;
    return range;
  });
  built.index = joined;
  return built.ranges;
}
