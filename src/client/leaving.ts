// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What somebody hears before they leave: all that they would lose by it.
import type { You } from "./api.ts";

/** What becomes of a run, for whoever asks to leave it. */
export function leaving(you: Pick<You,"role" | "drill" | "there" | "legend"> | null): string {
  if (you?.there && !you.drill) return "Your trip waits here for ten minutes, with your air as it is. After that somebody carries you home, and part of what you found stays here.";
  const hiker=you?.role!=="snake" && !you?.drill, held=you?.drill ? 0 : you?.legend?.satchel.length ?? 0, gathered=you?.drill ? 0 : you?.legend?.bundle.length ?? 0;
  const run=hiker ? "Reach an eastern gate to save your crossing points and clues. Leaving now ends this run." : "Your saved collection and banked points stay at camp.";
  // The best one is always kept, so one alone is safe.
  const finds=held>1 ? ` You would lose some of the ${held} finds you carry. ${you!.legend!.bank} first.` : "";
  return run+finds+(gathered ? " What you gathered for the pot would be lost. Bring it to a cabin stove first." : "");
}
