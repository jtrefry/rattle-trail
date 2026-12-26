// SPDX-License-Identifier: MIT

// The two asleep, back to back: one of the pale snakes and one of the dark. Each
// faces its own side, for appearances, and their rattles touch. Whoever is loud
// wakes them. Then they have never met. `snakes.rt` says when that is. Whoever
// comes from the camp sees the rattles first.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { posed, threaded } from "../posed.ts";
import type { Knot, Posed } from "../posed.ts";
import type { Traits } from "../../snake-skin.ts";

const PALE: Traits={palette:"cream",pattern:"diamond",contrast:"high",belly:"cream",eye:"copper",tailBand:"double",build:"medium",headMark:"band",markSeed:23,rattleCount:8,finish:"vesper-sun"};
const DARK: Traits={palette:"slate",pattern:"banded",contrast:"high",belly:"gray",eye:"silver",tailBand:"single",build:"heavy",headMark:"mask",markSeed:58,rattleCount:8,finish:"vesper-dark"};
/** From the middle between them to the middle of each coil, and how wide a coil is, in meters. */
const APART=.6, OUTER=.43, INNER=.17;

export function pair({group,height,sound}: Stage,{x,z}: { x: number; z: number }) {
  const both: { snake: Posed; side: number; looks: THREE.Vector3; seed: number }[]=[], floor=(px: number,pz: number)=>height(x+px,z-pz);
  for (const [look,side,seed] of [[PALE,-1,0],[DARK,1,1.7]] as const) posed({...look,size:.96},{x,z}).then(snake=>{
    group.add(snake.object);
    both.push({snake,side,seed,looks:new THREE.Vector3(x+side*9,1,z)});
  }).catch(console.error);

  /** Where one lies: `up` is from 0 asleep to 1 awake, and `swell` is its breath. */
  function lies(long: number,side: number,up: number,swell: number,fat: number) {
    const knots: Knot[]=[], over=new THREE.Vector3(0,1,0), middle=side*(APART+.16*up), turns=1.42, start=side>0 ? 0 : Math.PI;
    const push=(px: number,high: number,pz: number,back=over)=>knots.push([new THREE.Vector3(x+px,floor(px,pz)+high,z-pz),back.clone()]);
    // The head: on its own coil with its chin toward its own side, or up in the air, as if it had heard something interesting far away.
    const chin=2.75*fat;
    push(middle+side*(.30-.06*up),chin+.36*up,.02);
    push(middle+side*(.19-.05*up),chin+.02+.33*up,.03);
    push(middle+side*(.05-.02*up),chin+.01+.20*up,.09);
    push(middle-side*.10,chin-.03+.05*up,.10);
    // The coil, from the inside out.
    const many=34;
    for (let i=0;i<=many;i++) {
      const t=i/many, turn=start+side*(Math.PI*.72+2*Math.PI*turns*t), out=(INNER+(OUTER-INNER)*t)*(1+.022*swell*(1-t*.5));
      push(middle+out*Math.cos(turn),fat*(1+.10*swell)+1.35*fat*(1-rise(0,.3,t)),out*Math.sin(turn));
    }
    // Its tail comes round to the front, where the other one's is, and stands up against it. Awake, it is nowhere near.
    const [last]=knots[knots.length-1]!, from=last.clone();
    const to=[side*(.045+.27*up),.36,.50], bend=[side*(.10+.24*up),.10,.52];
    for (let i=1;i<=8;i++) {
      const t=i/8, a=(1-t)**2, b=2*t*(1-t), c=t*t;
      const px=a*(from.x-x)+b*bend[0]!+c*to[0]!, pz=a*(z-from.z)+b*bend[2]!+c*to[2]!, high=a*fat+b*bend[1]!*.7+c*to[1]!;
      push(px,high,pz,new THREE.Vector3(0,1-.9*t,t));
    }
    const line=threaded(knots), spare=line.long-long;
    // What is too long stays behind the head: the rattles are what has to meet.
    return (behind: number,at: THREE.Vector3,back: THREE.Vector3)=>line.line(Math.max(0,behind+spare),at,back);
  }

  let up=0, woke=false, clock=0;
  return ({there,time,dt,focus}: Now)=>{
    const near=Math.hypot(focus.x-x,focus.z-z), awake=(there.marks ?? []).some(one=>one.kind==="sleepers" && one.value>0);
    for (const {snake} of both) snake.object.visible=near<60;
    if (near>=60) return;
    clock+=dt;
    // They start up at once, and it takes them a long time to be sure that nobody looks.
    up+=(Number(awake)-up)*(1-Math.exp(-dt*(awake ? 7 : .7)));
    if (awake && !woke) { sound.shake(.3*(1-near/60),-.1); sound.shake(.25*(1-near/60),.1,.8); }
    woke=awake;
    for (const {snake,side,looks,seed} of both) {
      const breath=Math.sin(time*(side>0 ? .8 : .95)+seed), fat=side>0 ? .092 : .064;
      // Each has found something to look at, on its own side, and high up.
      looks.set(x+side*9,floor(0,0)+.2+up*(3.4+1.2*Math.sin(clock*.5+seed)),z+up*(4*Math.sin(clock*.37+seed)));
      snake.pose({line:lies(snake.long,side,up,breath,fat),looks,rattles:awake ? .5*up*Math.max(0,Math.sin(clock*1.3+seed)) : .05*Math.max(0,Math.sin(time*.31+seed)-.8)},time,dt);
    }
  };
}
