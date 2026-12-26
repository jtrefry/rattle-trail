// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A hinge that nobody has oiled, and a latch. Both are worked out here.
import { speck, WORKED_RATE as RATE } from "../painter.ts";
import type { Samples } from "./hold.ts";

function finished(out: Samples): Samples {
  let most=1e-6;
  for (const one of out) most=Math.max(most,Math.abs(one));
  for (let i=0;i<out.length;i++) out[i]=out[i]!/most*Math.min(1,i/90,(out.length-i)/900);
  return out;
}

/** Two seconds of it. It sticks, and lets go, over and over, and sticks longer as it slows down. */
export function creak(): Samples {
  const out: Samples=new Float32Array(Math.ceil(2.1*RATE));
  // The wood answers at a few pitches of its own, whatever the hinge does.
  const voices=[[310,.9985],[655,.998],[1180,.9965],[2050,.994]].map(([hz,rings])=>({a:2*rings!*Math.cos(2*Math.PI*hz!/RATE),b:-rings!*rings!,now:0,last:0}));
  let next=0;
  for (let i=0;i<out.length;i++) {
    const t=i/RATE, part=t/2.1;
    let push=0;
    if (i>=next) {
      const slips=26+95*Math.sin(Math.PI*Math.min(1,part*1.25))**1.4+14*Math.sin(t*11);
      next=i+RATE/Math.max(14,slips)*(.8+.4*speck(i,3));
      push=(.4+.6*speck(i,7))*Math.sin(Math.PI*Math.min(1,part*1.04))**.6;
    }
    voices.forEach((voice,k)=>{ const now=voice.a*voice.now+voice.b*voice.last+push*[.5,1,.8,.4][k]!; voice.last=voice.now; voice.now=now; out[i]!+=now*[1,.8,.4,.2][k]!; });
  }
  return finished(out);
}

/** A latch, and then something that is heavier than a shadow ought to be. */
export function knock(): Samples {
  const out: Samples=new Float32Array(Math.ceil(.7*RATE));
  for (const [at,hz,loud,rings] of [[0,1900,.25,.03],[.05,1250,.3,.04],[.09,96,1,.2],[.09,171,.6,.13],[.092,420,.25,.06]] as const) {
    for (let i=Math.floor(at*RATE);i<out.length;i++) { const t=i/RATE-at; out[i]!+=loud*Math.sin(2*Math.PI*hz*t*(1+.25*Math.exp(-t*30)))*Math.exp(-t/rings); }
  }
  return finished(out);
}
