// SPDX-License-Identifier: MIT

// The snakes of the dark side hum. Each shivers the muscles of its rattle to
// keep warm, and that is heard from farther off than anybody can see out there.
// Whoever cannot hear it has the same news in words.
import type { View, You } from "../../api.ts";
import { WORKED_RATE } from "../painter.ts";
import type { Now, Sound } from "../painter.ts";

/** From this far away it can be heard, in meters. */
const HEARD=36;
/** From this near the words say no more than what can be seen. */
const SEEN=6;
/** A hum lasts this many seconds, and the next begins this long after it. */
const LASTS=2.8, AGAIN=2.1;

const hums=(view: View)=>view.snakes.filter(one=>one.finish==="vesper-dark" && !one.carriedBy);
const away=(one: { x: number; z: number },you: { x: number; z: number })=>Math.hypot(one.x-you.x,one.z-you.z);

/** Which way the nearest hum comes from, in words. `yaw` is the way the page looks. */
export function humWords(you: You,view: View,yaw: number) {
  const [near]=hums(view).sort((a,b)=>away(a,you)-away(b,you));
  if (!near || away(near,you)>HEARD || away(near,you)<SEEN) return "";
  const turn=Math.atan2(you.x-near.x,you.z-near.z)-yaw, side=-Math.sin(turn);
  return "Something hums "+(Math.abs(side)>.7 ? side<0 ? "on your left" : "on your right" : Math.cos(turn)>0 ? "ahead of you" : "behind you")
    +(away(near,you)>22 ? ", a way off" : "");
}

/** One long note, low, with a flutter in it. The upper tones are for small speakers, which have no low ones. */
function note(high: number) {
  const long=Math.round(LASTS*WORKED_RATE), out=new Float32Array(long);
  for (let i=0;i<long;i++) {
    const t=i/WORKED_RATE, shape=Math.min(1,t/.7)*Math.min(1,(LASTS-t)/.7), beat=.82+.18*Math.sin(2*Math.PI*23*t);
    let sum=0;
    for (const [times,loud] of [[1,.34],[1.006,.2],[2,.2],[3,.13],[4.02,.07],[6,.035]] as const) sum+=loud*Math.sin(2*Math.PI*high*times*t);
    out[i]=sum*beat*shape*shape*(3-2*shape);
  }
  return out;
}

/** Hum for the two nearest snakes, each from its own side. */
export function humming(sound: Sound) {
  const notes=[62,58.3,65.4].map(note);
  let next=0;
  return ({view,camera,you,still}: Now,clock: number)=>{
    if (clock<next) return;
    next=clock+AGAIN;
    const near=hums(view).map(one=>({one,far:away(one,you)})).filter(({far})=>far<HEARD).sort((a,b)=>a.far-b.far).slice(0,2);
    const right=camera.matrixWorld.elements;
    near.forEach(({one,far},i)=>{
      const side=((one.x-you.x)*right[0]!+(one.z-you.z)*right[2]!)/Math.max(1,far), which=[...one.id].reduce((sum,sign)=>sum+sign.charCodeAt(0),0)%notes.length;
      sound.play(notes[which]!,(i ? .5 : .85)*(1-far/HEARD)**1.5,Math.max(-1,Math.min(1,side)),i*.35,still ? 1 : .97+.06*Math.random());
    });
  };
}
