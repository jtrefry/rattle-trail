// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { CONTACTS } from "./collapse.ts";
import type { Hiker } from "./api.ts";
import type { Point } from "../layout.ts";
import type { Rand } from "./maps.ts";

export type Cue = "bite" | "stagger" | keyof typeof CONTACTS;

/** What of a hiker can be heard. */
export type Heard = Pick<Hiker, "id" | "x" | "z" | "bites" | "stagger" | "water"> & Partial<Pick<Hiker, "fallAge">> & { look?: { body: string } | null };

type Place = Point & { id: string };

/** What a hiker's last reaction was. */
export interface Reactions {
  bites?: number;
  episode?: number;
  time?: number | null;
}

// Short, original effects. Mix at 24 kHz so generating one impact takes
// the same amount of work on headphones and high sample rate interfaces.
export const HIKER_RATE=24000;
const tau=2*Math.PI;
const contacts=Object.entries(CONTACTS) as [keyof typeof CONTACTS, number][];

// Snapshots repeat the same injury. Only play a new bite or loss of
// balance once, and take fall contacts from the rig's actual playback.
export function syncReaction(state: Reactions,person: Pick<Heard, "bites" | "stagger" | "fallAge">,fallTime: number | null | undefined,now: number,play: (cue: Cue) => void) {
  const episode=person.stagger;
  if (person.bites && episode && episode.at!==state.episode) {
    if (state.bites!==undefined && person.bites>state.bites) play("bite");
    else if (state.bites===person.bites && person.bites<3 && now-episode.at<episode.duration) play("stagger");
  }
  if (person.bites>=3 && fallTime!=null) {
    const previous=state.time ?? (person.fallAge || 0)/1000;
    for (const [cue,at] of contacts) if (previous<at && fallTime>=at) play(cue);
  }
  state.time=fallTime;
  state.episode=episode?.at;
  state.bites=person.bites;
}

export function reactionMix(listener: Place,person: Place,yaw: number) {
  if (person.id===listener.id) return {gain:.87,pan:0};
  const dx=person.x-listener.x,dz=person.z-listener.z;
  const distance=Math.hypot(dx,dz);
  const right=dx*Math.cos(yaw)-dz*Math.sin(yaw);
  return {
    gain:.76*Math.max(0,1-distance/12)**1.6,
    pan:.7*right/Math.max(1,distance),
  };
}

// A damped resonance excited by the air or by irregular impacts.
function resonator(hz: number,width: number) {
  const r=Math.exp(-Math.PI*width/HIKER_RATE);
  const a=2*r*Math.cos(tau*hz/HIKER_RATE);
  const gain=Math.sin(tau*hz/HIKER_RATE)*Math.sqrt(2*(1-r*r));
  let x=0,y=0;
  return (input: number)=>{
    const value=gain*input+a*x-r*r*y;
    y=x;
    return x=value;
  };
}

// The intake catches briefly in the throat. A short, uneven voiced pulse
// gives way to air through a more open mouth as the chest loses pressure.
function breath(out: Float32Array,offset: number,length: number,level: number,female: boolean,voiced: number,rand: Rand) {
  const scale=(female ? 1.14 : 1)*(.94+.12*rand());
  const pitch=(female ? 215 : 132)*(.83+.34*rand());
  const throat=resonator(475*scale,185);
  const open=resonator(765*scale,245);
  const mouth=resonator(1280*scale,290);
  const air=resonator(2460*scale,680);
  const onset=Math.floor(offset*HIKER_RATE);
  const samples=Math.floor(length*HIKER_RATE);
  let phase=0,jitter=1,pressure=1;
  for (let i=0;i<samples && i+onset<out.length;i++) {
    const t=i/samples;
    const rise=Math.min(1,t*7);
    const shape=rise*(1-t)**1.35;
    const noise=rand()*2-1;
    phase+=pitch*jitter*(1.04+.42*rise-.89*t)/HIKER_RATE;
    if (phase>=1) {
      phase-=1;
      jitter=.91+.18*rand();
      pressure=.62+.38*rand();
    }
    const pulse=phase<.56 ? Math.sin(tau*phase/.56) : 0;
    const voice=voiced*pressure*pulse*Math.max(0,1-1.55*t);
    const source=noise+voice;
    const vowel=throat(source)*(.85-.63*rise+.5*t)+open(source)*(.21+.52*rise-.46*t);
    out[i+onset]+=level*shape*(.34*voice+vowel+.48*mouth(source)+.22*air(noise));
  }
}

export function reactionSamples(cue: Cue,{female=false,water=false,bites=1}: {female?: boolean, water?: string | boolean | null, bites?: number}={},rand=Math.random) {
  const out=new Float32Array(HIKER_RATE*(cue==="body" ? .85 : .72));
  const vary=()=>.87+.26*rand();
  function texture(at: number,length: number,hz: number,volume: number,attack=.08,width=.75) {
    const filter=resonator(hz*vary(),hz*width);
    const start=Math.floor(at*HIKER_RATE);
    const count=Math.floor(length*HIKER_RATE);
    for (let i=0;i<count && start+i<out.length;i++) {
      const t=i/count;
      const shape=Math.min(1,t/attack)*(1-t)**2;
      out[start+i]+=volume*shape*filter(rand()*2-1);
    }
  }
  function cloth(at: number,level: number) {
    texture(at,.27*vary(),780,.038*level,.31);
    texture(at+.04,.21*vary(),3200,.016*level,.23);
  }
  function contact(at: number,level: number,heavy=false) {
    if (water) {
      texture(at,.51,330,.074*level,.09);
      texture(at+.018,.45,1190,.054*level,.15);
      for (let j=0;j<22;j++) texture(at+rand()**2*.39,.035+.057*rand(),750+rand()*2900,.019*level,.14,.13);
      return;
    }
    // A sudden load excites the ground, dropping in pitch as it damps.
    const start=Math.floor(at*HIKER_RATE);
    const base=(heavy ? 59 : 112)*vary();
    for (let i=0;i<.25*HIKER_RATE && start+i<out.length;i++) {
      const t=i/HIKER_RATE;
      const phase=tau*base*(t+.012*(1-Math.exp(-t*78)));
      out[start+i]+=.17*level*Math.min(1,t*440)*Math.exp(-t*(heavy ? 22 : 39))*Math.sin(phase);
    }
    texture(at,heavy ? .41 : .17,heavy ? 103 : 197,.12*level,.035,.68);
    texture(at+.006,.13,360,.084*level,.05);
    texture(at,.09,1650,.046*level,.04);
    // Scattered grit under a boot or palm, with a few loose bits trailing.
    for (let j=0;j<17;j++) texture(at+rand()**2*.19,.008+.042*rand(),460+rand()*3700,.031*level);
  }

  if (cue==="bite") {
    texture(0,.046,1850,.095,.04);
    texture(.009,.084,565,.082);
    cloth(.018,1.1);
    if (bites===1) {
      breath(out,.055,.28*vary(),.139,female,1.42,rand);
      breath(out,.29+.07*rand(),.30*vary(),.036,female,.1,rand);
    } else if (bites===2) {
      breath(out,.038,.135*vary(),.059,female,.28,rand);
      breath(out,.15,.46*vary(),.103,female,2.1,rand);
    } else {
      breath(out,.041,.17*vary(),.124,female,1.5,rand);
      breath(out,.16,.25*vary(),.065,female,.42,rand);
    }
  } else if (cue==="stagger") {
    cloth(0,.85);
    contact(.035,.44);
    if (!water) texture(.045,.31*vary(),1150,.042,.26);
    contact(.19*vary(),bites===2 ? .75 : .38);
    if (bites===2) breath(out,.11,.43*vary(),.061,female,.24,rand);
  } else if (cue==="knees") {
    contact(0,.79);
    contact(.085*vary(),.5);
    cloth(.026,1.2);
  } else if (cue==="hands") {
    cloth(0,.95);
    contact(.007,.52);
    contact(.052*vary(),.38);
  } else if (cue==="body") {
    contact(0,1.15,true);
    cloth(.027,1.4);
    // The loaded pack lands just behind the shoulders.
    texture(.093,.29,152,.135,.045,.55);
    texture(.145,.069,1930,.038,.05,.13);
    breath(out,.046,.65*vary(),.078,female,.61,rand);
  }
  return out;
}
