// SPDX-License-Identifier: MIT

// How the giant overtakes itself. Its front is cold and has stopped. Its back
// has not heard yet, and goes on. So the middle of it folds twice, the last
// fold goes by the head, and at the end of all that comes its own rattle, and
// the head has to watch. `snakes.rt` says when that is, and how far along.
//
// The body is one line of joints, and only the way that each part of it points
// is worked out here. So no part of it is ever stretched. The front lies as it
// lay. Behind the first fold a part lies the other way round, and that part
// grows until the rattle is where it should be.
import type { TrailAnimal } from "../../animal.ts";
import { goOnFrom, lay, smooth, turned } from "./joints.ts";
import type { Rig } from "./joints.ts";

/** How far its tail has come, from 0 to 1, or null when nothing like that is going on. The world sets it for each frame. */
export const overtaking={share:null as number | null};

/** How much of the front has stopped, and how much of the body one fold takes, in lengths of the snake. */
const STOPPED=.2, FOLD=.13;
/** How far beyond its head the rattle comes to rest, in lengths of the snake. */
const BEYOND=.13;
/** It winds a little as it goes, by this many radians, and one wave is this much of it. */
const WINDS=.13, WAVE=.34;

/** Let this giant overtake itself when its time comes. */
export function overtake(animal: TrailAnimal) {
  const rig=animal.motion as Rig, {N,sig}=rig, size=rig.TL;
  const base=rig.basePose.bind(rig), crawl=rig.locomote.bind(rig), begin=rig.startScript.bind(rig);
  const x=new Float64Array(N+1), z=new Float64Array(N+1), lift=new Float64Array(N+1), lay0=new Float64Array(N+1);
  /** How far along it is, for how long, which way its front points, and to which side it goes by itself. */
  let share=-1, long=0, axis=0, side=1;

  function start() {
    share=long=0;
    // From the head to the tail.
    for (let k=0;k<N;k++) lay0[k]=Math.atan2(rig.gx[k+1]!-rig.gx[k]!,rig.gz[k+1]!-rig.gz[k]!);
    const part=(share: number)=>{ let k=0; while (k<N && sig[k]!<share*size) k++; return Math.atan2(rig.gx[k]!-rig.gx[0]!,rig.gz[k]!-rig.gz[0]!); };
    // It winds as it crawls, so the way it goes is the mean over a whole wave or two. The front of it lies
    // aslant to that, and what comes by has to go by on the side that leads away from the head.
    axis=part(.72);
    side=turned(axis,part(STOPPED+FOLD/2))<0 ? -1 : 1;
  }

  /**
   * Lay it out from the head back with this much of it the other way round.
   * Behind both folds it points a little to the side, so that nothing slides.
   * Returns how far ahead of the head the rattle is, and how far to the side.
   */
  function out(turnedRound: number,slant: number) {
    const from=STOPPED*size, fold=FOLD*size, calms=smooth(0,2.4,long);
    let ahead=0, aside=0, atX=rig.gx[0]!, atZ=rig.gz[0]!;
    x[0]=atX; z[0]=atZ;
    for (let k=0;k<N;k++) {
      const s=(sig[k]!+sig[k+1]!)/2, step=sig[k+1]!-sig[k]!;
      const first=smooth(from,from+fold,s), second=smooth(from+turnedRound,from+turnedRound+fold,s);
      // What still goes on winds along its own way. What has stopped stays as it is.
      const winds=WINDS*Math.sin(2*Math.PI*(s/size/WAVE))*second;
      const lies=turned(axis,lay0[k]!)*(1-calms*smooth(.12*size,.3*size,s))+winds*calms;
      const yaw=lies+side*(Math.PI*(first-second)-slant*second);
      ahead-=Math.cos(yaw)*step; aside+=side*Math.sin(yaw)*step;
      atX+=Math.sin(axis+yaw)*step; atZ+=Math.cos(axis+yaw)*step;
      x[k+1]=atX; z[k+1]=atZ;
    }
    return {ahead,aside};
  }

  /** Solve for where the rattle is now. */
  function pose() {
    const most=(1-STOPPED-FOLD)*size*.98, first=out(0,0), to=first.ahead+(BEYOND*size-first.ahead)*smooth(0,1,share);
    // It ends beside itself, by the width of its two folds.
    let turnedRound=0, slant=0;
    for (let round=0;round<3;round++) {
      let low=0, high=most;
      for (let i=0;i<16;i++) { const middle=(low+high)/2; if (out(middle,slant).ahead<to) low=middle; else high=middle; }
      turnedRound=(low+high)/2;
      const straight=out(turnedRound,0).aside, rest=Math.max(.1*size,(1-STOPPED-FOLD)*size-turnedRound);
      slant=Math.asin(Math.max(-.6,Math.min(.6,(straight-first.aside-(straight-first.aside)*smooth(0,.7,share))/rest)));
    }
    out(turnedRound,slant);
  }

  rig.locomote=dt=>{
    const to=overtaking.share;
    if (to==null || rig.script) { rest(); return crawl(dt); }
    if (share<0) start();
    crawl(dt);
    long+=dt;
    // Whoever comes by in the middle of it sees it catch up, and not jump.
    share=Math.min(1,share+Math.max(0,Math.min(to-share,dt*.22)));
    // It sees something go by. It knows that rattle. It does not turn so far that its head would lie on what goes by.
    const {look}=rig.input;
    if (!look || share<.35) return;
    const off=turned(axis+Math.PI,Math.atan2(x[N]!-x[0]!,z[N]!-z[0]!)), yaw=axis+Math.PI+Math.max(-.6,Math.min(.6,off));
    look.set(x[0]!+Math.sin(yaw)*size/2,look.y,z[0]!+Math.cos(yaw)*size/2);
  };
  rig.startScript=script=>{ rest(); begin(script); };
  function rest() {
    if (share<0) return;
    share=-1;
    goOnFrom(rig);
  }
  rig.basePose=()=>{
    if (share<0) return base();
    rig._baseVer=-1;
    base();
    rig._baseVer=-1;
    pose();
    lift.fill(0);
    lay(rig,x,z,lift,1);
  };
}
