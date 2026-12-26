// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The three sounds of the end that no single tone can make: a whistle with a pea
// in it, some hundreds of rattles at once, and a morning. Each is worked out
// once, when somebody first comes to Vesper, sample by sample.
import { rise, speck } from "../painter.ts";
import { WORKED_RATE as RATE } from "../painter.ts";

function worked(seconds: number,each: (t: number,i: number) => number): Float32Array<ArrayBuffer> {
  const out=new Float32Array(Math.floor(seconds*RATE));
  let most=.001;
  for (let i=0;i<out.length;i++) { out[i]=each(i/RATE,i); most=Math.max(most,Math.abs(out[i]!)); }
  for (let i=0;i<out.length;i++) out[i]!/=most;
  return out;
}
const hiss=(i: number)=>2*speck(i,77)-1;

/** The pea goes round some thirty times a second, and shuts the hole each time. */
export const pea=()=>{
  let turn=0;
  return worked(1.25,(t,i)=>{
    const on=rise(0,.03,t)*(1-rise(1.08,1.24,t)), pea=.5+.5*Math.sin(2*Math.PI*34*t+1.2*Math.sin(9*t));
    turn+=2*Math.PI*(2780+170*pea+90*rise(0,.12,t))/RATE;
    return on*(.45+.55*pea)*(Math.sin(turn)+.28*Math.sin(2*turn)+.1*hiss(i));
  });
};

/** Every rattle at once. Each ring of each rattle is a click some sixty times a second, and no two keep the same time. */
export function chorus() {
  const voices=Array.from({length:26},(_,k)=>({every:RATE/(48+26*speck(k,1)),next:RATE*.12*speck(k,2),loud:.35+.65*speck(k,3)**2,rings:0,low:0,mild:.35+.4*speck(k,4)}));
  let last=0;
  return worked(4.4,(t,i)=>{
    let sum=0;
    const white=hiss(i);
    for (const one of voices) {
      if (i>=one.next) { one.next+=one.every*(.93+.14*speck(i,5)); one.rings=1; }
      one.rings*=.972;
      one.low+=(white-one.low)*one.mild;
      sum+=one.loud*one.rings*(white-one.low);
    }
    // All of them together are a rush of dry leaves behind the nearest ones.
    const bed=white-last;
    last=white;
    return (sum+.9*bed)*rise(0,.16,t)*(1-rise(3.1,4.4,t));
  });
}

/** The light comes: a chord from low to high, as if somebody opened a very large door. */
export function morning() {
  const notes=[[55,0,1],[82.5,.6,.8],[110,1.1,.8],[165,2.1,.6],[220,3.1,.55],[277.2,4.2,.5],[330,5.2,.42],[440,6.2,.34],[554.4,7,.24],[660,7.8,.2],[880,8.6,.13]] as const;
  return worked(15,t=>notes.reduce((sum,[hz,from,loud],k)=>{
    const on=rise(from,from+2.4,t);
    if (on<=0) return sum;
    const w=2*Math.PI*hz*t;
    return sum+loud*on*(.8+.2*Math.sin(t*(1.1+.23*k)))*(Math.sin(w)+.5*Math.sin(1.003*w)+.24*Math.sin(2*w)+.1*Math.sin(3.004*w));
  },0)*(1-rise(9.5,15,t)));
}
