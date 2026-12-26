// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The tune that the Hollow plays when all nine bells are full, and the sounds
// that they make until then. Each is worked out here, once, and nothing is
// loaded. It is slow, kind, and in no hurry, and it begins again at the
// beginning: hold music. Every step on a bell has given that away, because the
// nine of them sound like the nine keys of a telephone.
import { WORKED_RATE as RATE } from "../painter.ts";

export type Samples=Float32Array<ArrayBuffer>;
const empty=(seconds: number): Samples=>new Float32Array(Math.ceil(seconds*RATE));
const hertz=(key: number)=>440*2**((key-69)/12);

/** A tone that dies away, added to what is there: how high, how loud, and seconds until it is nearly gone. */
function ring(out: Samples,at: number,hz: number,loud: number,seconds: number,soft=.004) {
  if (hz>RATE*.45) return;
  const from=Math.floor(at*RATE), turn=2*Math.PI*hz/RATE, fade=Math.exp(-4.6/(seconds*RATE)), a=2*fade*Math.cos(turn), b=-fade*fade, end=Math.min(out.length,from+Math.ceil(seconds*1.4*RATE));
  let last=0, now=Math.sin(turn)*fade*loud;
  for (let i=from;i<end;i++) {
    out[i]!+=last*Math.min(1,(i-from)/(soft*RATE));
    const next=a*now+b*last;
    last=now; now=next;
  }
}
/** As loud as it can be, and no click at either end. */
function done(out: Samples): Samples {
  let most=1e-6;
  for (const one of out) most=Math.max(most,Math.abs(one));
  for (let i=0;i<out.length;i++) out[i]=out[i]!/most*Math.min(1,i/60,(out.length-i)/400);
  return out;
}

// ---- The tune ----

export const BEAT=60/92, BAR=4*BEAT;
/** What the bells sing: the beat, the key, and how many beats it lasts. */
export const TUNE=([
  [.5,69,.5],[1,72,.5],[1.5,76,1.5],[3,74,.5],[3.5,72,.9],
  [4.5,65,.5],[5,69,.5],[5.5,74,1.5],[7,72,.5],[7.5,69,.9],
  [8.5,70,.5],[9,74,.5],[9.5,77,1.5],[11,76,.5],[11.5,74,.9],
  [12.5,67,.5],[13,70,.5],[13.5,76,1.5],[15,74,.5],[15.5,72,.9],
  [16.5,76,1],[17.5,74,.5],[18,72,.5],[18.5,69,1.4],
  [20.5,75,1],[21.5,74,.5],[22,72,.5],[22.5,69,1.4],
  [24,70,.5],[24.5,74,.5],[25,77,1],[26,76,.5],[26.5,72,.5],[27,67,1],
  [28,69,2.6],
] as const);
/** Two bars to a line: when, the root and the fifth under it, and the chord. */
const CHORDS=([
  [0,41,48,[57,64,67,72]],[4,38,45,[53,60,64,69]],[8,43,50,[58,62,65,69]],[12,36,43,[58,62,64,69]],
  [16,45,52,[55,60,64,67]],[20,38,45,[54,60,63,69]],[24,43,50,[53,58,62,65]],[26,36,43,[52,58,62,67]],[28,41,48,[57,60,62,67]],
] as const);
/** All of it, in seconds, and when it stops for the chime. */
export const LONG=8*BAR;

function band(seconds: number): Samples {
  const out=empty(seconds), bars=Math.ceil(seconds/BAR);
  for (const [beat,key,long] of TUNE) {
    const at=beat*BEAT, hz=hertz(key), rings=.8+long*BEAT*.9;
    if (at>seconds) continue;
    // A soft mallet on something thin: the fourth partial is what makes it a bell.
    ring(out,at,hz,.5,rings,.006); ring(out,at,hz*1.003,.3,rings); ring(out,at,hz*4,.1,.32); ring(out,at,hz*10,.02,.06);
    // And somebody who hums along, a little late.
    const from=Math.floor((at+.03)*RATE), count=Math.floor((long*BEAT+.12)*RATE);
    for (let i=0, turn=0;i<count && from+i<out.length;i++) {
      const t=i/RATE, part=i/count;
      turn+=2*Math.PI*hz*(1+.004*Math.sin(34*t)*Math.min(1,t*3))/RATE;
      out[from+i]!+=.11*(Math.sin(turn)+.22*Math.sin(2*turn))*Math.min(1,t*14)*Math.min(1,(1-part)*7);
    }
  }
  for (const [beat,root,fifth,keys] of CHORDS) {
    const short=beat===24 || beat===26;
    // The bass goes down, waits, and goes up.
    for (const [step,key,loud] of short ? [[0,root,1],[1.5,fifth,.7]] as const : [[0,root,1],[1.5,fifth,.7],[2,fifth,.8],[3.5,root,.6]] as const) {
      const hz=hertz(key), at=(beat+step)*BEAT;
      ring(out,at,hz,.42*loud,.9,.008); ring(out,at,hz*2,.16*loud,.45); ring(out,at,hz*3,.05*loud,.2);
    }
    for (const step of short ? [0,1.5] : [0,1.5,3]) keys.forEach((key,i)=>{ const hz=hertz(key), at=(beat+step)*BEAT+.011*i; ring(out,at,hz,.085,.75,.004); ring(out,at,hz*2,.035,.3); });
  }
  // A shaker, which here is somebody's tail. It has a part, and is proud of it.
  let n=12345, was=0;
  for (let step=0;step<bars*8;step++) {
    const from=Math.floor(step*BEAT/2*RATE), strong=(step%2 ? .022 : .04)*(step%8===7 ? 1.5 : 1), count=Math.floor(.085*RATE);
    for (let i=0;i<count && from+i<out.length;i++) {
      n=Math.imul(n,1103515245)+12345|0;
      const noise=(n>>>8)/8388608-1, high=noise-was;
      was=noise;
      out[from+i]!+=strong*high*Math.sin(Math.PI*i/count)**.6*(.6+.4*Math.sin(2*Math.PI*46*i/RATE));
    }
  }
  return out;
}

/** The tune as the Hollow plays it, all of it. */
export const lush=()=>done(band(LONG+1.6));

/** The same again from the beginning, as it comes out of a telephone, going away. */
export function tinny(seconds: number): Samples {
  const out=band(seconds);
  let low=0, high=0, was=0, more=0;
  for (let i=0;i<out.length;i++) {
    // Nothing deep and nothing bright gets through the wire, and it is a little too loud for it.
    const now=out[i]!;
    high=.88*(high+now-was); was=now;
    low+=.42*(high-low);
    more+=.42*(low-more);
    out[i]=Math.tanh(4.6*more)*Math.min(1,(out.length-i)/(5*RATE));
  }
  return done(out);
}

/** Bing, bong: somebody will be with you shortly. */
export function chime(): Samples {
  const out=empty(1.9);
  for (const [at,key] of [[0,76],[.5,72]] as const) { const hz=hertz(key); ring(out,at,hz,.6,1.1); ring(out,at,hz*2,.22,.6); ring(out,at,hz*3.01,.08,.3); }
  return done(out);
}

// ---- The bells ----

const LOW=[697,770,852], HIGH=[1209,1336,1477];
/** The two tones of a key on a telephone, played on glass. */
export function key(which: number): Samples {
  const out=empty(1.1), low=LOW[Math.floor(which/3)]!, high=HIGH[which%3]!;
  for (const [hz,loud] of [[low,.6],[high,.42]] as const) {
    ring(out,0,hz,loud,.85); ring(out,0,hz*1.002,loud*.5,.7); ring(out,0,hz*2.76,loud*.12,.14);
    // Held, for as long as a finger would.
    for (let i=0;i<.2*RATE;i++) out[i]!+=.3*loud*Math.sin(2*Math.PI*hz*i/RATE)*Math.min(1,i/200)*Math.min(1,(.2*RATE-i)/900);
  }
  return done(out);
}
/** What a telephone says when nobody has called anybody yet. It runs into itself, so one follows the other. */
export function waiting(): Samples {
  const out=empty(3);
  for (let i=0;i<out.length;i++) {
    const t=i/RATE, soft=Math.sin(Math.PI*i/out.length);
    out[i]=soft*soft*(.5*Math.sin(2*Math.PI*350*t)+.5*Math.sin(2*Math.PI*440*t));
  }
  return out;
}
