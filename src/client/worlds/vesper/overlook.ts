// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The best place for the best minute of an ordinary day. The sun has flashed,
// and everybody on the Sunstair has their face to the rock. When the color comes
// back, all of it is behind them: every bell in the Band opens at once, and the
// sky burns from edge to edge. So while it is still white, the view of whoever
// stands still goes to the edge, and looks at that. `flash.ts` and `whole.ts` draw it.
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { playing } from "../scene.ts";
import { ringing } from "./chimes.ts";
import { raise } from "./ending.ts";
import { flare, SIGNS, WHITE } from "./flare.ts";
import { lamplight } from "./shadow-room.ts";
import { along, holds, spot } from "./stair.ts";
import { over, viewing } from "./view.ts";
import type { Key } from "./view.ts";

/** Seconds after the white is over. The bells open at 0. */
const VIEW: readonly Key[]=[
  {t:-1.3,from:over(19.3,2.6,2.8),turn:104,up:-8},{t:5.4,from:over(19.3,2.6,3),turn:100,up:-7},
  // Up, and round by the south to the sun, because it is the same sky.
  {t:8.6,from:over(19,2.7,2.8),turn:128,up:13},{t:12.8,from:over(18.6,2.8,2.2),turn:272,up:12},{t:16.4,from:over(18.6,2.8,2.2),turn:275,up:9},
];
/** The kites that hang nearest to the stair. */
const KITES=spot(-52,8);

export function overlook({sound,close,glance}: Stage) {
  const view=viewing();
  let was=flare(), warned=false;
  return (now: Now)=>{
    const since=flare()-WHITE, {you,still}=now, before=was;
    was=since;
    if (!holds(...along(you.x,you.z)) || playing(now,"sunrise") || lamplight(now)) { view.rest(); warned=false; return; }
    const alone=view.own(now);
    // They fold like books, and that is all the warning there is.
    if (since>.5-SIGNS-WHITE && since<4-SIGNS-WHITE) {
      if (!warned && alone===1) { view.turns(1.8); glance(Math.atan2(you.x-KITES.x,you.z-KITES.z),-.16); }
      warned=true;
    } else warned=false;
    // Every bell on Vesper, from far below and from everywhere.
    if (before<0 && since>=0 && since<1) for (let i=0;i<54;i++) ringing(sound,.5+1.6*speck(i,1),.03+.07*speck(i,2)**2,1.8*speck(i,3)-.9,3.2*speck(i,4)**1.6);
    if (since<-1.4 || since>17) return;
    let share=rise(-1.3,-.3,since)*(1-rise(14.4,16.4,since))*alone;
    if (still) share=Number(share>.5);
    if (share<=0) return;
    view.path(VIEW,since,still);
    raise(share);
    close(view.at,view.from,share);
  };
}
