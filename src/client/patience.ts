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
    giveUp.abort(new DOMException("Nobody answered","TimeoutError"));
  },TICK);
  return giveUp.signal;
}
