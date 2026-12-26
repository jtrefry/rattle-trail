// SPDX-License-Identifier: MIT

// Two ways of going on Vesper are its own: sideways, and past oneself. Both say
// where each joint of a snake lies on the ground, and the rig does the rest.
import type { TrailAnimal } from "../../animal.ts";

/** The parts of the rig that this takes over. `gx`, `gy`, and `gz` are the joints on the ground, from the head to the tail, and `sig` is how far from the head each is. */
export type Rig=TrailAnimal["motion"] & {
  N: number;
  nx: Float64Array; ny: Float64Array; nz: Float64Array;
  gx: Float64Array; gy: Float64Array; gz: Float64Array;
  byaw: Float64Array; byawU: Float64Array; blh: Float64Array; bch: Float64Array; bsin: Float64Array;
  hwMax: number;
  reseed: boolean;
  _baseVer: number;
  trail: { clear(): void; push(x: number,y: number,z: number,s: number): void };
  leader: { set(x: number,y: number,z: number): unknown };
  pursuit: { on: boolean };
  terrainH(x: number,z: number): number;
  terrainN(x: number,z: number,out: Float64Array): void;
  basePose(): void;
  startScript(script: object): void;
};

export const smooth=(a: number,b: number,x: number)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };
export const turned=(from: number,to: number)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

const normal=new Float64Array(3);
/** Lay the body at `x`, `z`, after the rig has laid it its own way. `lift` is how far each joint will be held up, and `share` how much of this counts. */
export function lay(rig: Rig,x: Float64Array,z: Float64Array,lift: Float64Array,share: number) {
  const {N}=rig;
  for (let k=0;k<=N;k++) {
    rig.gx[k]!+=(x[k]!-rig.gx[k]!)*share;
    rig.gz[k]!+=(z[k]!-rig.gz[k]!)*share;
    lift[k]!*=share;
    rig.gy[k]=rig.terrainH(rig.gx[k]!,rig.gz[k]!);
    rig.terrainN(rig.gx[k]!,rig.gz[k]!,normal);
    rig.nx[k]=normal[0]!; rig.ny[k]=normal[1]!; rig.nz[k]=normal[2]!;
  }
  for (let k=0;k<N;k++) {
    const dx=rig.gx[k]!-rig.gx[k+1]!, dz=rig.gz[k]!-rig.gz[k+1]!, dy=rig.gy[k]!-rig.gy[k+1]!, level=Math.hypot(dx,dz);
    // The rig bends the body up by `lift` and keeps its length, so it has to know the length with that.
    const long=Math.hypot(level,dy+lift[k]!-lift[k+1]!);
    rig.byaw[k]=Math.atan2(dx,dz); rig.blh[k]=level; rig.bch[k]=long; rig.bsin[k]=long>1e-9 ? dy/long : 0;
    rig.byawU[k]=k ? rig.byawU[k-1]!+turned(rig.byaw[k-1]!,rig.byaw[k]!) : rig.byaw[0]!;
  }
}

/** The rig goes on from here: the way that it remembers is the body as it lies now. */
export function goOnFrom(rig: Rig) {
  const {N}=rig;
  rig.trail.clear();
  let s=0;
  for (let i=N;i>=0;i--) {
    if (i<N) s+=Math.hypot(rig.gx[i]!-rig.gx[i+1]!,rig.gy[i]!-rig.gy[i+1]!,rig.gz[i]!-rig.gz[i+1]!);
    rig.trail.push(rig.gx[i]!,rig.gy[i]!,rig.gz[i]!,s);
  }
  rig.leader.set(rig.gx[0]!,rig.gy[0]!,rig.gz[0]!);
  rig.pursuit.on=false;
  rig.reseed=true;
}
