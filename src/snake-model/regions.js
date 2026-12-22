// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// Which parts of the snake are built, and at what detail: the package's own
// plan, with a box that fits our taller rattle.

import { snakeRegions as plan } from "animal:species/snake/regions.js?own";
import { SPINE } from "animal:species/snake/rig.js";
import { rattleBox } from "./rattle.js";

export function snakeRegions(rig, params, quality) {
  const parts = plan(rig, params, quality);
  const job = parts.jobs.flat().find(part => part.name === "rattle");
  if (job) Object.assign(job, rattleBox(rig.J["v" + SPINE], rig.plan.hw(1), params.rattleSegs, params.rattleSplit));
  return parts;
}
