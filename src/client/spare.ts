// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// One thing that cannot be drawn must never stop the picture for everybody. It
// is left out, the console says why, and a while later it gets another chance.

/** How long to leave something alone that has just failed, in milliseconds. */
const REST=3000;

/** `now` is the time in milliseconds. */
export function makeSpare(now: () => number=()=>performance.now()) {
  const failed=new Map<string, { until: number; why: string }>();
  return {
    /** Do `draw`. If that fails, and for a while after it, do `plain` instead. */
    spare(name: string,draw: () => void,plain: () => void) {
      const last=failed.get(name);
      if (!last || last.until<=now()) {
        try {
          draw();
          failed.delete(name);
          return;
        } catch (error) {
          const why=String(error);
          // Once is enough for the same trouble.
          if (last?.why!==why) console.error(name+" cannot be drawn",error);
          failed.set(name,{until:now()+REST,why});
        }
      }
      plain();
    },
  };
}
