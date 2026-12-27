// SPDX-License-Identifier: MIT
//
// Builds a whole snake away from the page, from its shape to its last marking,
// so that the game goes on meanwhile. Other animals are built here as well, by
// the package's own worker, which hears everything that is not about a snake.

import "animal:worker.js";
import snake from "animal:species/snake/index.js";
import { buildSync } from "animal:core/build/pipeline.js";
import { loadSpecies } from "animal:registry.js";
import { lighten, lists } from "./light.ts";
import type { Drawable } from "./light.ts";
import { addVersions } from "./thin.ts";
import type { Wash } from "./paint.ts";
import type { BuildOptions } from "animal:core/build/pipeline.js";
import type { Traits } from "../client/snake-skin.ts";

/** What the page asks for: a shape, what it looks like, and whether every triangle of it is wanted too. */
export interface Order { task: "snake"; options: BuildOptions; look: Traits; finish?: Wash; whole: boolean }
/** A whole animal of another kind, which also gets versions with about so many triangles as these. */
export interface Thinner { task: "all"; species: string; opts: BuildOptions; goals: readonly number[] }
export type Answer = { made: Drawable } | { failed: string };

const rest = self.onmessage;
self.onmessage = function (event: MessageEvent<Order | Thinner | { task: string }>) {
  const order = event.data;
  if ("goals" in order) {
    loadSpecies(order.species).then(species => {
      const data = buildSync(species, order.opts);
      addVersions(data, order.goals);
      self.postMessage({ type: "done", data }, { transfer: [data.pos, data.nrm, data.comb, data.tint, data.coat, data.pat, data.surf, data.skinIndex, data.skinWeight, data.index].map(list => list.buffer as ArrayBuffer) });
    }).catch((error: unknown) => self.postMessage({ type: "error", message: String(error) }));
    return;
  }
  if (!("look" in order)) return rest?.call(self, event);
  const answer = (said: Answer, given: ArrayBuffer[] = []) => self.postMessage(said, { transfer: given });
  try {
    const began = performance.now(), made = lighten(buildSync(snake, order.options), order.look, order.finish, order.whole);
    made.stats.buildMs = Math.round(performance.now() - began);
    answer({ made }, lists(made));
  } catch (error) {
    answer({ failed: String(error instanceof Error ? error.stack : error) });
  }
};
