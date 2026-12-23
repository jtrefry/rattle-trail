// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// Which parts of the snake are built, and at what detail: the package's own
// plan, with boxes that fit our rattle and fangs.

import { snakeRegions as plan } from "animal:species/snake/regions.js?own";
import { SPINE } from "animal:species/snake/rig.js";
import type { Rig, SnakeParams } from "animal:species/snake/rig.js";
import { rattleBox } from "./rattle.ts";
import { fangBox } from "./mouth.ts";

export function snakeRegions(rig: Rig, params: SnakeParams, quality: unknown) {
  const parts = plan(rig, params, quality);
  const job = parts.jobs.flat().find(part => part.name === "rattle");
  if (job) Object.assign(job, rattleBox(rig.J["v" + SPINE], rig.plan.hw(1), params.rattleSegs!, params.rattleSplit));
  const fangs = parts.jobs.flat().find(part => part.name === "fang");
  if (fangs) Object.assign(fangs, fangBox(rig.J.fangBase, rig.plan.headLen));
  return parts;
}
