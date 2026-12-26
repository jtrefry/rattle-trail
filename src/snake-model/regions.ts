// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// Which parts of the snake are built, and at what detail: the package's own
// plan, with boxes that fit our rattle and fangs.

import { snakeRegions as plan } from "animal:species/snake/regions.js?own";
import { SPINE } from "animal:species/snake/rig.js";
import type { Quality, Rig, SnakeParams } from "animal:species/snake/rig.js";
import { rattleAt, rattleBox } from "./rattle.ts";
import { fangBox } from "./mouth.ts";

export function snakeRegions(rig: Rig, params: SnakeParams, quality: Quality) {
  // A light snake keeps its head, its tongue and its fangs. Its body and its
  // rattle are made anew from few rings, and only its width and its bones are needed for that.
  const parts = plan(rig, params, params.light ? { ...quality, res: 2.4 } : quality);
  if (params.light) {
    // The tips of the tongue are so thin that they would fall to crumbs.
    for (const job of parts.jobs) for (const part of job) part.h *= part.name === "body" ? 1.75 : part.name === "fork" ? .55 : 1;
    parts.jobs = parts.jobs.map(job => job.filter(part => part.name !== "rattle"));
  }
  const end = rig.J["v" + SPINE], tail = rig.plan.hw(1);
  params.rattleAt = rattleAt(end, tail, params.rattleSegs!, params.rattleSplit);
  const job = parts.jobs.flat().find(part => part.name === "rattle");
  if (job) Object.assign(job, rattleBox(end, tail, params.rattleSegs!, params.rattleSplit));
  const fangs = parts.jobs.flat().find(part => part.name === "fang");
  if (fangs) Object.assign(fangs, fangBox(rig.J.fangBase, rig.plan.headLen));
  return parts;
}
