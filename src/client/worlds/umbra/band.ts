// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What Umbra sounds like: each sound is worked out here, once, when somebody
// first hears it. A rattle can be in tune: shake a hollow thing that rings,
// as people do with bamboo, and every click of it sings.
import * as THREE from "three";
import { rise, WORKED_RATE as RATE } from "../painter.ts";
import type { Now, Sound } from "../painter.ts";
import { hertz } from "./score.ts";

type Samples=Float32Array<ArrayBuffer>;

/** The same numbers every time, so that a sound can be tested. */
function dice(seed: number) {
  let n=seed*2654435761>>>0 || 1;
  return ()=>{ n^=n<<13; n>>>=0; n^=n>>>17; n^=n<<5; n>>>=0; return n/2**32; };
}
const empty=(seconds: number): Samples=>new Float32Array(Math.ceil(seconds*RATE));

/** Something that rings once it is struck: how high, how strong, and how long until it is nearly gone. */
type Tone=readonly [hz: number, loud: number, seconds: number];
function strike(out: Samples,at: number,tones: readonly Tone[],loud=1) {
  const from=Math.max(0,Math.floor(at*RATE));
  for (const [hz,own,seconds] of tones) {
    if (hz>RATE*.46) continue;
    // Each sample follows from the last two: a tone that dies away, for the price of two multiplications.
    const turn=2*Math.PI*hz/RATE, fade=Math.exp(-4.6/(seconds*RATE)), a=2*fade*Math.cos(turn), b=-fade*fade, end=Math.min(out.length,from+Math.ceil(seconds*1.5*RATE));
    let last=0, now=Math.sin(turn)*fade*own*loud;
    for (let i=from;i<end;i++) {
      out[i]!+=last;
      const next=a*now+b*last;
      last=now; now=next;
    }
  }
}
/** Noise between two pitches, as loud at each moment as `shape` says. The pitches may move. */
function hiss(out: Samples,roll: () => number,shape: (t: number) => number,hz: (t: number) => number,narrow: number,from=0,seconds=out.length/RATE-from) {
  let low=0, band=0;
  const start=Math.floor(from*RATE), count=Math.min(out.length-start,Math.floor(seconds*RATE));
  for (let i=0;i<count;i++) {
    const t=i/RATE, f=2*Math.sin(Math.PI*Math.min(.24,hz(t)/RATE));
    low+=f*band;
    band+=f*(roll()*2-1-low-narrow*band);
    out[start+i]!+=band*shape(t);
  }
}
/** As loud as it can be, with no click at either end. */
function done(out: Samples): Samples {
  const most=out.reduce((a,b)=>Math.max(a,Math.abs(b)),1e-6), soft=.004*RATE;
  for (let i=0;i<out.length;i++) out[i]=out[i]!/most*Math.min(1,i/(.001*RATE),(out.length-i)/soft);
  return out;
}

// ---- The instruments ----

const WAYS={
  /** A few snakes on one note: clicks that ring, close together, and never quite at once. */
  rattle(key: number,seconds: number) {
    const hz=hertz(key), out=empty(seconds+.5), roll=dice(key*7+1), low=key<60;
    for (let who=0;who<3;who++) {
      const near=hz*(1+.0022*(who-1)), pace=(low ? 15 : 21)+2.3*who;
      for (let t=.012*who;t<seconds;t+=(.8+.4*roll())/pace) {
        const strong=Math.min(1,.35+t*14)*(1-.72*(t/seconds)**.7)*(.6+.4*roll());
        strike(out,t,[[near,1,low ? .34 : .2],[near*2.005,.42,.13],[near*3.01,.17,.07],[near*5.2,.1,.03],[near*8.4,.05,.018]],strong);
      }
    }
    // The dry part, which every rattle has.
    hiss(out,roll,t=>t<seconds ? .055*(1-t/seconds)*(.5+.5*Math.sin(2*Math.PI*43*t))**2 : 0,()=>5200,.9);
    return done(out);
  },
  /** One very young snake: a single small bell of a rattle, that shakes a little. */
  young(key: number,seconds: number,wrong: number) {
    const hz=hertz(key)*2**(wrong/12), out=empty(seconds+.8), roll=dice(key+3);
    for (let t=0;t<seconds;t+=(.7+.6*roll())/13) strike(out,t,[[hz*(1+.004*Math.sin(t*19)),1,.42],[hz*2.01,.25,.2],[hz*4.1,.08,.06]],(1-.6*t/seconds)*(.5+.5*roll()));
    return done(out);
  },
  /** Clear stone, struck. */
  glass(key: number,seconds: number) {
    const hz=hertz(key), out=empty(seconds);
    strike(out,0,[[hz,1,seconds],[hz*1.004,.7,seconds*.8],[hz*2.756,.4,seconds*.5],[hz*5.404,.22,seconds*.3],[hz*8.93,.12,seconds*.16]]);
    return done(out);
  },
  /** A cup of thin metal. */
  cup(key: number,seconds: number) {
    const hz=hertz(key), out=empty(seconds);
    strike(out,0,[[hz,1,seconds],[hz*1.007,.8,seconds],[hz*2.42,.5,seconds*.6],[hz*4.3,.3,seconds*.3],[hz*6.7,.2,seconds*.14]]);
    return done(out);
  },
  /** Breath over the mouth of a stone pipe. */
  pipe(key: number,seconds: number) {
    const hz=hertz(key), out=empty(seconds), roll=dice(key), swell=(t: number)=>Math.min(1,t/.35)*Math.min(1,(seconds-t)/.7);
    let turn=0;
    for (let i=0;i<out.length;i++) {
      const t=i/RATE;
      turn+=2*Math.PI*hz*(1+.003*Math.sin(t*31))/RATE;
      out[i]=swell(t)*(Math.sin(turn)+.28*Math.sin(2*turn)+.16*Math.sin(3*turn)+.05*Math.sin(5*turn));
    }
    hiss(out,roll,t=>.5*swell(t),()=>hz*2,.12);
    hiss(out,roll,t=>.12*swell(t),()=>2400,.8);
    return done(out);
  },
  /** A moon, or a warm rock: so low and so even that it seems to come from inside your head. */
  hum(key: number,seconds: number) {
    const hz=hertz(key), out=empty(seconds);
    for (let i=0;i<out.length;i++) {
      const t=i/RATE, a=2*Math.PI*hz*t, swell=Math.sin(Math.PI*Math.min(1,t/seconds))**1.2;
      // Small loudspeakers cannot play the lowest part, so what stands over it says which note it is.
      out[i]=swell*(Math.sin(a)+.5*Math.sin(2*a+.4)+.3*Math.sin(3*a)+.1*Math.sin(4.01*a))*(1+.14*Math.sin(t*9.4));
    }
    return done(out);
  },
  /** Somebody who sings, and thinks that nobody is listening. */
  voice(key: number,seconds: number) {
    const hz=hertz(key), out=empty(seconds+.1), roll=dice(key+11), parts=Math.min(16,Math.floor(3600/hz));
    // An open mouth is loudest at these heights, whatever the note is.
    const mouth=(at: number)=>[[620,1,150],[1080,.6,190],[2550,.24,330]].reduce((sum,[high,loud,wide])=>sum+loud!*Math.exp(-(((at-high!)/wide!)**2)),.05);
    const strong=Array.from({length:parts},(_,i)=>mouth((i+1)*hz)/(1+.25*i));
    let turn=0;
    for (let i=0;i<out.length;i++) {
      const t=i/RATE, swell=rise(0,.07,t)*(1-rise(seconds-.12,seconds+.08,t));
      // They reach for the note from a little below it, and then it trembles.
      turn+=2*Math.PI*hz*(1-.03*Math.exp(-t*22)+.007*rise(.2,.6,t)*Math.sin(2*Math.PI*5.3*t))/RATE;
      let sum=0;
      for (let k=0;k<parts;k++) sum+=strong[k]!*Math.sin((k+1)*turn);
      out[i]=swell*sum;
    }
    hiss(out,roll,t=>.05*rise(0,.05,t)*(1-rise(seconds-.1,seconds+.05,t)),()=>1900,1.2);
    return done(out);
  },
  /** Many who sigh, and not all at once. */
  sigh(who: number,seconds: number) {
    const out=empty(seconds+.6), roll=dice(who+90);
    for (let i=0;i<7;i++) {
      const from=.07*i*roll()*2, high=1500+500*roll();
      hiss(out,roll,t=>Math.min(1,t/.16)*Math.max(0,1-t/seconds)**1.6,t=>high*Math.exp(-1.5*t/seconds)+280,.32,from,seconds);
    }
    return done(out);
  },
  /** Two hands, a stone room, and the hills a good way off. */
  clap(which: number,seconds: number) {
    const out=empty(seconds), roll=dice(which+17);
    for (const [at,loud,high] of [[0,1,1500],[.009,.8,1900],[.021,1.1,1250]] as const) hiss(out,roll,t=>loud*Math.exp(-t*150),()=>high,.5,at,.12);
    hiss(out,roll,t=>.1*Math.exp(-t*9),t=>1300-500*Math.min(1,t),.7,.02);
    for (const [at,loud,high] of [[.42,.11,900],[.47,.08,760],[.93,.045,620]] as const) hiss(out,roll,t=>loud*Math.exp(-t*26),()=>high,.5,at,.35);
    return done(out);
  },
  /** A small hard foot, or a knuckle. */
  knock(key: number,seconds: number) {
    const hz=hertz(key), out=empty(seconds), roll=dice(key);
    strike(out,0,[[hz,1,.13],[hz*1.52,.5,.08],[hz*2.65,.35,.045],[hz*4.7,.2,.02]]);
    hiss(out,roll,t=>.5*Math.exp(-t*320),()=>3200,.8,0,.05);
    return done(out);
  },
  /** One drop on stone. Its pitch goes up as the bubble in it closes. */
  drop(key: number,seconds: number) {
    const out=empty(seconds), roll=dice(key*5+2), hz=hertz(key);
    let turn=0;
    for (let i=0;i<out.length;i++) {
      const t=i/RATE;
      turn+=2*Math.PI*hz*(1+t*9)/RATE;
      out[i]=t<.012 ? 0 : Math.sin(turn)*Math.exp(-(t-.012)*52);
    }
    hiss(out,roll,t=>.7*Math.exp(-t*260),()=>4300,.7,0,.04);
    return done(out);
  },
  /** Rain on a great deal of moss, a long time ago. */
  rain(which: number,seconds: number) {
    const out=empty(seconds), roll=dice(which+5), swell=(t: number)=>Math.sin(Math.PI*Math.min(1,t/seconds))**.8;
    hiss(out,roll,t=>.35*swell(t)*(1+.2*Math.sin(t*3.1)),()=>3600,1.1);
    hiss(out,roll,t=>.3*swell(t),()=>700,.9);
    for (let t=0;t<seconds;t+=.02*roll()+.004) hiss(out,roll,s=>.9*swell(t)*Math.exp(-s*400),()=>1800+4200*roll()%4000,.6,t,.02);
    return done(out);
  },
  /** Something as large as a sofa that likes you. */
  purr(which: number,seconds: number) {
    const out=empty(seconds), roll=dice(which+31), swell=(t: number)=>Math.sin(Math.PI*t/seconds)**.6;
    let at=0;
    while (at<seconds-.08) {
      const strong=swell(at)*(.7+.3*roll());
      hiss(out,roll,t=>strong*Math.exp(-t*55),()=>160,.5,at,.08);
      strike(out,at,[[62,.5,.09],[118,.35,.06],[205,.14,.04]],strong);
      at+=1/(23.5+1.5*Math.sin(at*1.7));
    }
    return done(out);
  },
  /** Flint. */
  spark(which: number,seconds: number) {
    const out=empty(seconds), roll=dice(which+61);
    strike(out,0,[[2640,1,.05],[4130,.8,.04],[6900,.6,.02]]);
    hiss(out,roll,t=>.8*Math.exp(-t*60),()=>5200,.8);
    // It crackles on its way.
    for (let t=.05;t<seconds;t+=.03+.09*roll()) hiss(out,roll,s=>.3*(1-t/seconds)*Math.exp(-s*700),()=>4000+3000*roll(),.6,t,.012);
    return done(out);
  },
  /** A stone lid on stone, slowly. */
  grind(which: number,seconds: number) {
    const out=empty(seconds), roll=dice(which+43), swell=(t: number)=>Math.min(1,t/.1)*Math.min(1,(seconds-t)/.3);
    let rough=0;
    hiss(out,roll,t=>{ if (roll()<.004) rough=roll(); return swell(t)*(.35+.65*rough); },()=>330,.35);
    hiss(out,roll,t=>.25*swell(t),()=>1100,.7);
    return done(out);
  },
  /** Every rattle there is, as hard as it can. That is how snakes clap. */
  applause(which: number,seconds: number) {
    const out=empty(seconds), roll=dice(which+71), swell=(t: number)=>Math.min(1,t/.5)*Math.min(1,(seconds-t)/2.4);
    for (let who=0;who<9;who++) {
      const pace=44+14*roll(), high=3800+3600*roll(), from=.5*roll();
      hiss(out,roll,t=>swell(t+from)*(.5+.5*Math.sin(2*Math.PI*pace*t))**3,()=>high,.6,from);
    }
    return done(out);
  },
} as const;
export type Instrument=keyof typeof WAYS;

const known=new Map<string, Samples>();
/** The samples of a sound. The last number is what the instrument makes of it. */
export function sample(kind: Instrument,key: number,seconds: number,also=0): Samples {
  const name=kind+key+"/"+seconds+"/"+also;
  let out=known.get(name);
  if (!out) {
    // Phones have little room, and it takes a moment to make one again.
    if (known.size>90) known.delete(known.keys().next().value!);
    out=WAYS[kind](key,seconds,also);
    known.set(name,out);
  }
  return out;
}

/** Who hears it, and what plays it. `index.ts` says so before anything else in each frame. */
export const ears: { now: Now | null; sound: Sound | null }={now:null,sound:null};
const right=new THREE.Vector3();
/** Play one sound at a place, or everywhere if there is none. `reach` is how far off it can still be heard. */
export function play(kind: Instrument,key: number,seconds: number,from: { x: number; z: number } | null,{loud,reach=40,delay=0,also=0,rate=1}: { loud: number; reach?: number; delay?: number; also?: number; rate?: number }) {
  const {now,sound}=ears;
  if (!now || !sound) return;
  let near=1, pan=0;
  if (from) {
    const dx=from.x-now.focus.x, dz=from.z-now.focus.z, away=Math.hypot(dx,dz);
    near=Math.max(0,1-away/reach)**1.6;
    right.setFromMatrixColumn(now.camera.matrixWorld,0);
    pan=.8*(dx*right.x+dz*right.z)/Math.max(3,away);
  }
  if (near>.002) sound.play(sample(kind,key,seconds,also),loud*near,pan,delay,rate);
}
/** The music steps back, for this many seconds. */
export const hush=(seconds: number)=>ears.sound?.hush(seconds);
