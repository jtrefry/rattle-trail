// SPDX-License-Identifier: MIT

// How a snake holds its rattle. The rule has no exception: a rattle can always
// be seen. A coiled snake would lay it on the ground, behind its own body, so
// that half of those who come by never saw it. A real one holds it up out of
// the coil, and so do ours.
import * as THREE from "three";
import type { SnakeMotion, Winding } from "./motion.ts";

const {smoothstep}=THREE.MathUtils;

/** How much of its length stands up at the end, and how high the last of it is, in lengths of the snake. With more than a sixth of it in the air, too little of its coil would be left on the ground. */
interface Hold { long: number; high: number }
const HOLDS={
  /** Beside its coil, at rest. */
  up:{long:.13,high:.066},
  /** Shaking it at somebody. */
  buzz:{long:.15,high:.084},
  /** Out of whatever it hides in. */
  hidden:{long:.15,high:.095},
  /** Straight up: over the hot sand of Vesper, or because somebody is proud of it. */
  high:{long:.17,high:.125},
} satisfies Record<string, Hold>;
export type HoldName = keyof typeof HOLDS;

/** Shakes in a second, and how far each goes to either side, in radians. A real one is three times as fast, which no screen could show. */
const SHAKES={often:21,far:.62};
/** For somebody who asked for less motion it sways, which still tells it from a quiet one. */
const SWAYS={often:1.6,far:.4};

/** What one snake does with its rattle. */
export interface Tail { hold: HoldName; /** It lies in a coil. */ up: boolean; /** Even while it crawls. */ always: boolean; shakes: boolean; /** Somebody asked for less motion. */ calm: boolean }

/** How far it has got with its coil, from 0 to 1. The rattle goes up last. */
const settled=(winding?: Winding | null) => winding && !winding.done ? smoothstep(winding.u/winding.total,.7,1) : 1;

/**
 * Hold the rattle up from now on, whenever it lies in a coil. This is done
 * once, when a snake is built, and what it returns can be changed at any time.
 * One that holds it up `always` does so even while it crawls.
 */
export function raiseRattle({motion}: {motion: SnakeMotion},always=false): Tail {
  const {layer,TL,P,affect,sig,bodyLen}=motion;
  const tail: Tail={hold:always ? "high" : "up",up:false,always,shakes:false,calm:false};
  // Where two parts of the body lie across each other, the rig lays the front one on top. A rattle that stands
  // up beside the next turn of the coil is no part to lie on, or the whole coil would climb up after it.
  const contact=motion.selfContact.bind(motion);
  let stands=sig.length;
  motion.selfContact=() => {
    const from=stands, away=motion.px.slice(from);
    for (let i=from; i<sig.length; i++) motion.px[i]=1e6+i*TL;
    contact();
    motion.px.set(away,from);
  };
  const pose=layer.update.bind(layer), now={...HOLDS[tail.hold],shake:0,up:0};
  let time=0;
  layer.update=dt => {
    pose(dt);
    const near=1-Math.exp(-dt*6), to=HOLDS[tail.hold];
    now.long+=(to.long-now.long)*near;
    now.high+=(to.high-now.high)*near;
    now.shake+=((tail.shakes ? 1 : 0)-now.shake)*near;
    time+=dt;
    // It stays up while its neck leaves the coil to strike, and comes back.
    const lies=Math.max(0,...layer.postures.map(({w,script}) => smoothstep(w,0,1)*settled(script)));
    now.up=Math.max(lies,now.up-(tail.up ? 0 : dt*2.5));
    const up=tail.always ? 1 : Math.max(0,now.up);
    const {often,far}=tail.calm ? SWAYS : SHAKES, side=now.shake*far*Math.sin(time*often*2*Math.PI);
    stands=sig.length;
    for (let i=sig.length-1; i>=0; i--) {
      const end=1-(bodyLen-sig[i]!)/(now.long*TL);
      if (end<=0) break;
      if (up*end>.25) stands=i;
      P.lift[i]=Math.max(P.lift[i]!,up*now.high*TL*end*end);
      affect[i]=Math.max(affect[i]!,up*end);
      if (i<P.dyaw.length) P.dyaw[i]!+=up*side*smoothstep(end,.45,1);
    }
  };
  return tail;
}
