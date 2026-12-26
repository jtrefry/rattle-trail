// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The voice of a breath-bell: thin glass with air in it. All of them are in one
// scale, so that no two that ring together are ever wrong.
import { WORKED_RATE } from "../painter.ts";
import type { Sound } from "../painter.ts";
import { swing } from "./river.ts";

/** Steps up from the lowest, in halves of a tone. */
const SCALE=[0,2,4,7,9,12,14,16,19,21,24,26,28,31];
const LOWEST=392;

let glass: Float32Array<ArrayBuffer> | undefined;
/** One bell at its lowest. The higher partials of glass are not in tune with the first, and die sooner. */
function voice() {
  const long=2.4, out=new Float32Array(Math.ceil(long*WORKED_RATE));
  for (const [times,loud,dies] of [[1,1,1.5],[1.004,.5,1.1],[2.74,.36,3.4],[5.2,.17,6],[8.1,.07,11]] as const) {
    const turn=2*Math.PI*LOWEST*times/WORKED_RATE;
    for (let i=0;i<out.length;i++) out[i]!+=loud*Math.sin(turn*i)*Math.exp(-dies*i/WORKED_RATE*1.6);
  }
  // It swells a little before it rings, as something does that fills with air.
  const swells=.012*WORKED_RATE, ends=.1*WORKED_RATE;
  for (let i=0;i<out.length;i++) out[i]!*=.42*Math.min(1,i/swells)*Math.min(1,(out.length-i)/ends);
  return out;
}

/** Which note one of this size has: large ones are low. */
export const noteOf=(size: number)=>Math.max(0,Math.min(SCALE.length-1,Math.round((1.75-size)/1.3*(SCALE.length-1))));

/** One rings. `size` is how large it stands there, and `pan` is as in `play`. */
export function ringing(sound: Sound,size: number,loud: number,pan=0,delay=0) {
  if (loud<.0006) return;
  glass??=voice();
  sound.play(glass,loud,pan,delay,2**(SCALE[noteOf(size)]!/12));
}

/** The ground that the edge of the day went over between two pictures, or null if the clock was set. */
export function crossed(before: number,after: number) {
  const a=swing(before), b=swing(after);
  return a===b || Math.abs(a-b)>8 ? null : {from:Math.min(a,b),to:Math.max(a,b)};
}

/** When the sky fills with color after a flare, as in `flare.rt`: all bells open at once. */
export const COLORS=[.094,.804] as const;
/** Whether that happened between two pictures. */
export const colored=(before: number,after: number)=>COLORS.some(at=>before<at && after>=at && after-before<.01);
