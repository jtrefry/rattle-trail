// SPDX-License-Identifier: MIT

// How a snake of the sun side of Vesper goes: sideways. Hot sand is touched as
// little as can be. Half of the body lies still on two or three straight lines,
// the rest is in the air on its way to the next line, and no part that lies on
// the sand ever slides. So the tracks are a row of slanted strokes that do not
// touch, each as long as the snake. That is how real sidewinders do it.
//
// The body is one curve that runs through all of it at once. `q` counts along
// the lines, from the head to the tail. Where `q` is on the ground does not
// change while it lies there, and the head takes up or gives out just as much
// `q` as the parts in the air need.
import type { TrailAnimal } from "../../animal.ts";
import { goOnFrom, lay, smooth, turned } from "./joints.ts";
import type { Rig } from "./joints.ts";

/** Between two lines, and one wave of the body, both in lengths of the snake. */
const STRIDE=.6, WAVE=.62;
/** The angle between a line and the way it goes, and how much of the time a part lies still. */
const SLANT=55*Math.PI/180, LIES=.58;
/** How high a part is lifted on its way, and how much of the neck turns to look ahead, in lengths of the snake. */
const HIGH=.05, NECK=.17;
/** Seconds to change from lying anyhow to this, and how fast it has to go for it, in lengths a second. */
const SETTLES=.32, SLOW=.12;

/** One line in the sand. The body lies along it from `x`, `z` on. */
export interface Stroke {
  x: number; z: number;
  /** Which way it runs from where the head came down, as a vector one meter long. */
  dx: number; dz: number;
  /** How much of it has been laid so far, of how much, in meters, and how wide the snake is. */
  laid: number; long: number; wide: number;
  /** Which side its hook turns to, where the neck came down: 1 or -1. */
  hook: number;
}
/** The newest strokes of all snakes on the page. `count` never goes down, so whoever draws them knows what is new. */
export const strokes={list:[] as Stroke[],count:0};
const KEPT=160;

/** How far a part has got from one line to the next, and how fast that changes, `u` of the way through its step. */
const over=(u: number)=>smooth(LIES,1,u);
const speeds=(u: number)=>{ const t=(u-LIES)/(1-LIES); return t<=0 ? 0 : 6*t*(1-t)/(1-LIES); };

/** From one line to the next, for the same `q`: along the way it goes, and along the line. */
const gap=(length: number)=>({ahead:STRIDE,along:WAVE*(length-1)});
/** A body cannot turn a sharp corner, so each place on it is the mean of a few places on the curve: how far off those are, in lengths of the snake. */
const ROUND=[-.05,-.025,0,.025,.05];
/** So much of a step more is spent on the move because of that. */
const EDGE=.05/WAVE;
/** How long the body is for each `q` in the middle of a step. On the ground, 1. */
function stretch(u: number,length: number) {
  const {ahead,along}=gap(length), cos=Math.cos(SLANT), sin=Math.sin(SLANT);
  // The line runs `cos` ahead and `sin` aside. The next line is ahead of this one, and the body goes back from it.
  let f=0;
  for (const off of ROUND) { const at=u-off/WAVE; f+=speeds(at-Math.floor(at))/(WAVE*ROUND.length); }
  return Math.hypot(cos*(1+along*f)-ahead*f,sin*(1+along*f));
}
/** The mean of that over a step: the one length for which the waves fit the stride. */
export const LENGTH=(()=>{
  let low=1, high=40;
  for (let i=0;i<60;i++) {
    const middle=(low+high)/2, mean=Array.from({length:400},(_,k)=>stretch((k+.5)/400,middle)).reduce((sum,one)=>sum+one,0)/400;
    if (mean>middle) low=middle; else high=middle;
  }
  return low;
})();

interface Line extends Stroke { /** The `q` that lies at its beginning. */ from: number }

/** Let this snake go sideways whenever it crawls. */
export function sidewind(animal: TrailAnimal) {
  const rig=animal.motion as Rig, {N,sig}=rig, size=rig.TL, wave=WAVE*size, more=wave*(LENGTH-1);
  const base=rig.basePose.bind(rig), crawl=rig.locomote.bind(rig), begin=rig.startScript.bind(rig), pose=rig.layer.update.bind(rig.layer);
  const lines=new Map<number, Line>(), lift=new Float64Array(N+1);
  const x=new Float64Array(N+1), z=new Float64Array(N+1);
  /** Its steps so far, the `q` of its head, how much of this it does, and which side the lines run to. */
  let steps=0, head=0, share=0, side=1, going=false, was={x:0,z:0}, quiet=0;
  /** Which way it goes. The rig turns its own heading too slowly for a snake that sets out to the side. */
  let course=0;

  function start() {
    lines.clear();
    steps=0; head=0;
    // Its body already lies more to one side of its way than to the other.
    const tail=turned(course,Math.atan2(rig.gx[N]!-rig.gx[0]!,rig.gz[N]!-rig.gz[0]!));
    side=tail<0 ? -1 : 1;
    const step=STRIDE*size, sin=Math.sin(course), cos=Math.cos(course);
    // The lines that it would have made on its way here. No track of those is left.
    for (let k=-4;k<=0;k++) line(k,rig.C.x+sin*step*(k+.25),rig.C.z+cos*step*(k+.25),k*more,false);
  }
  function line(k: number,atX: number,atZ: number,from: number,leaves=true) {
    const yaw=course+side*SLANT;
    const one: Line={x:atX,z:atZ,dx:Math.sin(yaw),dz:Math.cos(yaw),from,laid:0,long:size,wide:rig.hwMax*2,hook:-side};
    lines.set(k,one);
    lines.delete(k-8);
    if (leaves) {
      strokes.list.push(one);
      strokes.count++;
      if (strokes.list.length>KEPT) strokes.list.shift();
    }
  }
  const phase=(q: number)=>steps-q/wave;
  /** Where the body is at `q`. */
  function spot(q: number,out: {x: number; z: number; u: number}) {
    let sumX=0, sumZ=0;
    for (const off of ROUND) { curve(q+off*size,out); sumX+=out.x; sumZ+=out.z; }
    out.x=sumX/ROUND.length; out.z=sumZ/ROUND.length;
    out.u=phase(q)-Math.floor(phase(q));
    return out;
  }
  function curve(q: number,out: {x: number; z: number; u: number}) {
    const all=phase(q), k=Math.floor(all), u=all-k, f=over(u), one=lines.get(k) ?? lines.get(0)!, next=f>0 ? lines.get(k+1) ?? one : one;
    out.x=(one.x+one.dx*(q-one.from))*(1-f)+(next.x+next.dx*(q-next.from))*f;
    out.z=(one.z+one.dz*(q-one.from))*(1-f)+(next.z+next.dz*(q-next.from))*f;
  }
  /** Go this many meters on. */
  function advance(way: number) {
    let left=LENGTH*way/(STRIDE*size);
    while (left>0) {
      const step=Math.min(.02,left), u=phase(head)-Math.floor(phase(head));
      left-=step;
      steps+=step;
      head+=wave*(1-1/stretch(u,LENGTH))*step;
      const k=Math.floor(phase(head)), now=phase(head)-k;
      if (now<LIES*.9 || lines.has(k+1)) continue;
      // The head is about to leave the ground. Where it comes down is a new line, a little ahead of where the snake will be.
      const rest=(LENGTH-LIES)/LENGTH+.5*LIES/LENGTH, ahead=STRIDE*size*rest;
      line(k+1,rig.C.x+Math.sin(course)*ahead,rig.C.z+Math.cos(course)*ahead,head+more);
    }
    for (const [k,one] of lines) one.laid=Math.max(one.laid,Math.min(one.long,wave*(steps-k)-one.from));
  }

  rig.locomote=dt=>{
    crawl(dt);
    const way=Math.hypot(rig.C.x-was.x,rig.C.z-was.z), jumped=way>size;
    if (rig.script || jumped) { share=0; going=false; was={x:rig.C.x,z:rig.C.z}; return; }
    quiet=way>SLOW*size*dt ? 0 : quiet+dt;
    const goes=quiet<.12;
    if (way>0) {
      const to=Math.atan2(rig.C.x-was.x,rig.C.z-was.z);
      course=share===0 ? to : course+turned(course,to)*(1-Math.exp(-dt/.2));
    }
    was={x:rig.C.x,z:rig.C.z};
    if (goes && !going && share===0) start();
    going=goes;
    share=Math.max(0,Math.min(1,share+(goes ? dt : -dt)/SETTLES));
    if (share>0 && way>0) advance(way);
  };
  // Whatever it does next, it does from where its body is.
  rig.startScript=script=>{ rest(); begin(script); };
  function rest() {
    if (!share) return;
    share=0; going=false;
    goOnFrom(rig);
  }

  const here={x:0,z:0,u:0}, there={x:0,z:0,u:0};
  rig.basePose=()=>{
    if (!share) { lift.fill(0); return base(); }
    rig._baseVer=-1;
    base();
    rig._baseVer=-1;
    // From the head back, a little of the curve at a time, until each joint has its place.
    const fine=size/220;
    let q=head, far=0, i=1;
    spot(q,here);
    x[0]=here.x; z[0]=here.z; lift[0]=raised(here.u);
    for (let guard=0;i<=N && guard<4000;guard++) {
      spot(q+=fine,there);
      // A part that is lifted reaches less far over the ground.
      const long=Math.hypot(there.x-here.x,there.z-here.z,raised(there.u)-raised(here.u));
      while (i<=N && far+long>=sig[i]!) {
        const part=long>0 ? (sig[i]!-far)/long : 0;
        x[i]=here.x+(there.x-here.x)*part; z[i]=here.z+(there.z-here.z)*part; lift[i]=raised(there.u);
        i++;
      }
      far+=long;
      here.x=there.x; here.z=there.z; here.u=there.u;
    }
    lookAhead();
    lay(rig,x,z,lift,smooth(0,1,share));
  };
  /** It is up from just before it moves until just after, so that nothing slides. */
  const raised=(u: number)=>{ const t=((u<EDGE ? u+1 : u)-LIES+EDGE)/(1-LIES+2*EDGE); return t<=0 ? 0 : HIGH*size*Math.sin(Math.PI*t)**2; };
  /** The body lies slantwise, but it looks where it is going. */
  function lookAhead() {
    let k=0;
    while (k<N && sig[k]!<NECK*size) k++;
    for (;k>0;k--) {
      const yaw=Math.atan2(x[k-1]!-x[k]!,z[k-1]!-z[k]!), long=sig[k]!-sig[k-1]!, bends=smooth(NECK*size,.02*size,sig[k-1]!);
      const bent=yaw+turned(yaw,course)*bends;
      // What was before it moves along, so only its own bend is new.
      const dx=x[k]!+Math.sin(bent)*long-x[k-1]!, dz=z[k]!+Math.cos(bent)*long-z[k-1]!;
      for (let j=0;j<k;j++) { x[j]!+=dx; z[j]!+=dz; }
      lift[k-1]=Math.max(lift[k-1]!,.03*size*bends);
    }
  }
  rig.layer.update=dt=>{
    pose(dt);
    if (share) for (let i=0;i<=N;i++) rig.P.lift[i]=Math.max(rig.P.lift[i]!,lift[i]!);
  };
}
