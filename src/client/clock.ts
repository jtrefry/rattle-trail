// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The trail's own time. This browser's clock may be wrong, and a practice
// trail may be moved on to another moment, so anything that the server gave a
// time to is compared with this and not with `Date.now()`.

import type { View } from "./api.ts";

let ahead=0;

/** The trail says what time it is. */
export function setClock(now: number) { ahead=now-Date.now(); }

/** The time on the trail, in Unix milliseconds. */
export const trailTime=() => Date.now()+ahead;

/**
 * Catch up with what this view says has happened already. A browser that was
 * busy when it was told the time has a clock that is late by as long, and a
 * hat would be tipped, and back in its pack, before it seemed to begin. A jump
 * takes `jumps` milliseconds here, and the trail only says when it ends.
 */
export function catchUp(view: Pick<View, "you" | "hikers">,jumps: number) {
  for (const one of [view.you,...view.hikers]) {
    const {says,rolledAt,morphedAt,heavedAt,slipped,health,cupped}=one, hops=one.jumping && !("role" in one && one.role==="snake");
    for (const at of [says?.at,rolledAt,morphedAt,heavedAt,slipped?.at,health?.sip?.at,health?.care?.since,health?.coughedAt,cupped?.at,hops && one.jumpUntil-jumps])
      if (at) ahead=Math.max(ahead,at-Date.now());
  }
}
