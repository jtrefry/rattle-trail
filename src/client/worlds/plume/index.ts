// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Plume looks: a forest on top of a forest, over a floor of fog, and a
// sea of leaves in the sun above it all.
// `server/src/game/worlds/plume.rt` says what is where.
import { LEAF_PICTURES } from "../leaf.ts";
import type { Painter } from "../painter.ts";
import { air } from "./air.ts";
import { endModels, ends } from "./ends.ts";
import { finds } from "./finds.ts";
import { cover, flora } from "./flora.ts";
import { ROOF, fogTop, height, soil } from "./ground.ts";
import { drifter, flit, snowherd } from "./life.ts";
import { light } from "./light.ts";
import { breathPod } from "./pod.ts";
import { roosts } from "./sky.ts";
import { story } from "./story.ts";

// No picture on the website yet: plume. See NOT_YET in tools/pictures/shots.mjs.
export const plume: Painter={
  height,
  soil,
  fog:(x,z,{dials})=>x<ROOF ? fogTop(x,z,dials[0] ?? 22) : -Infinity,
  trail:0xb99468,
  light,
  ledges:{"high-root":{shape:"stump",layers:[0x8a6a4c,0x96765a,0x7d6046],thick:1.9,top:0xe0bd92}},
  models:{...flora,...story,...roosts,...endModels},
  ends,
  cover:cover(),
  source:breathPod,
  pictures:[...LEAF_PICTURES,"plume-plants-cut"],
  creatures:{drifter,snowherd},
  companions:{flit},
  finds,
  build:air,
};
