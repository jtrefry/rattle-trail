// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Those who walk with somebody, by the server's names for them. A full
// collection in the valley brings one: see `goods.rt`.
import type { Companion, Grounds } from "../worlds/painter.ts";
import { canary, raven } from "./birds.ts";
import { butterflies } from "./butterflies.ts";
import { fireflies } from "./fireflies.ts";
import { frog } from "./frog.ts";
import { noodle } from "./noodle.ts";
import { trilobite } from "./trilobite.ts";
import { fox, packrat } from "./walkers.ts";
import { wisp } from "./wisp.ts";

export const companions: Partial<Record<string, (grounds: Grounds) => Companion>>={
  raven,
  butterflies,
  fox,
  frog,
  trilobite,
  canary,
  noodle,
  packrat,
  fireflies,
  wisp,
};
