// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How long the page waits for an answer. A page that builds a world stands
// still for seconds, and the answer may lie there all that time. So only the
// time in which the page is awake counts.

const TICK=250;

/** A signal that gives a question up after this many milliseconds awake. */
export function patience(ms: number): AbortSignal {
  const giveUp=new AbortController();
  let left=Math.ceil(ms/TICK);
  // However long the page stands still, only one tick comes after it.
  const ticking=setInterval(()=>{
    if (--left>0) return;
    clearInterval(ticking);
    giveUp.abort(new DOMException("The trail did not answer. Try again.","TimeoutError"));
  },TICK);
  return giveUp.signal;
}

/**
 * How long most questions wait. Give every question a limit: one that was sent
 * over a dead connection never ends by itself, and a browser sends only six at
 * a time. After six of them the page could not even ask whether the trail is back.
 */
export const soon=(ms=15000)=>({signal:patience(ms)});
