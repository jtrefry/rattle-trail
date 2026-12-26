// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Sometimes every animal of a world stops, because there is something that none
// of them has ever seen. The server's clock goes on. So on the page they are a
// little behind it for a while, and then catch up, a little faster than usual.
import type { There } from "../api.ts";

type Places=There["creatures"];

/** Where the creatures were `late` seconds ago. Ask once for every frame. Those that carry somebody have no time to look. */
export function makeLate() {
  let clock=0, kept: { at: number; all: Places }[]=[];
  return (all: Places,late: number,dt: number,busy: (which: number) => boolean): Places=>{
    clock+=dt;
    if (late<=0) kept=[];
    kept.push({at:clock,all});
    if (late<=0) return all;
    const then=clock-late;
    while (kept.length>2 && kept[1]!.at<=then) kept.shift();
    const [from,to]=kept, share=to ? Math.max(0,Math.min(1,(then-from!.at)/Math.max(1e-6,to.at-from!.at))) : 0;
    return all.map((now,i)=>{
      const a=from!.all[i], b=(to ?? from!).all[i];
      if (!a || !b || busy(i)) return now;
      return [a[0]+(b[0]-a[0])*share,a[1]+(b[1]-a[1])*share,share<.5 ? a[2] : b[2]];
    });
  };
}
