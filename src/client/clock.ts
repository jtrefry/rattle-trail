// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The trail's own time. This browser's clock may be wrong, and a practice
// trail may be moved on to another moment, so anything that the server gave a
// time to is compared with this and not with `Date.now()`.

let ahead=0;

/** The trail says what time it is. */
export function setClock(now: number) { ahead=now-Date.now(); }

/** The time on the trail, in Unix milliseconds. */
export const trailTime=() => Date.now()+ahead;
