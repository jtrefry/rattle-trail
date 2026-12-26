// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where a creature puts its feet. The server says where it walks through a
// whole year, so the place of every step is known: the ones it takes now, the
// ones it took before anybody came, and the ones it will take. A foot comes
// down on its place, stays there while the body goes over it, and leaves a
// print there. So no foot ever slides, and everybody sees the same prints.
import * as THREE from "three";
import type { Realm } from "../api.ts";
import { rise } from "./painter.ts";

export interface Gait {
  /** How far it goes with one step of each foot, and for how much of that a foot stands. */
  stride: number;
  stands: number;
  /** How high a foot is lifted. */
  lift: number;
  /** Where each foot belongs, to the side and ahead of the middle, and when in the round it is its turn. */
  feet: readonly (readonly [side: number, ahead: number, turn: number])[];
  /** What each foot leaves, if it leaves anything: how wide it is from its middle, and how many toes it has. */
  print?: { wide: number; toes: number };
  /** It goes the same way so often that nothing grows there. */
  worn?: boolean;
}

/** A place on a way, and which way it goes there, one meter long. */
export interface Along { x: number; z: number; dx: number; dz: number }

export interface Walk {
  /** How long the whole way is, in meters. */
  long: number;
  /** How far it has gone at this share of the year. */
  gone(phase: number): number;
  /** Where that is. Before the year began it is where last year ended. */
  at(gone: number,out: Along): Along;
}

/** The way that the server gave, as a smooth line. In a world without an end, `loops` is how far it is round. */
export function makeWalk(way: Realm["rides"][number]["way"],loops: number): Walk {
  const many=way.length, xs: number[]=[], zs: number[]=[], far: number[]=[0];
  let x=way[0]?.[0] ?? 0;
  for (let i=0;i<=many;i++) {
    const [ax,az]=way[i%many] ?? [0,0], before=xs[i-1];
    // Going over the end of the world is one more step, and not a jump back to its beginning.
    x=before===undefined || !loops ? ax : before+(ax-before)-loops*Math.round((ax-before)/loops);
    if (i) far.push(far[i-1]!+Math.hypot(x-before!,az-zs[i-1]!));
    xs.push(x);
    zs.push(az);
  }
  const long=far[many] || 1, over=xs[many]!-xs[0]!;
  const px=(i: number)=>i<0 ? xs[i+many]!-over : i>many ? xs[i-many]!+over : xs[i]!, pz=(i: number)=>zs[(i+many)%many]!;
  return {
    long,
    gone(phase) {
      const at=(phase-Math.floor(phase))*many, i=Math.min(many-1,Math.floor(at));
      return far[i]!+(far[i+1]!-far[i]!)*(at-i);
    },
    at(gone,out) {
      const years=Math.floor(gone/long), rest=gone-years*long;
      let low=0, high=many;
      while (high-low>1) { const middle=(low+high)>>1; if (far[middle]!<=rest) low=middle; else high=middle; }
      const step=far[low+1]!-far[low]! || 1, t=(rest-far[low]!)/step;
      // A curve through four points, and its slope.
      const curve=(a: number,b: number,c: number,d: number)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
      const slope=(a: number,b: number,c: number,d: number)=>.5*(c-a+2*(2*a-5*b+4*c-d)*t+3*(3*b-a-3*c+d)*t*t);
      const x4=[px(low-1),px(low),px(low+1),px(low+2)] as const, z4=[pz(low-1),pz(low),pz(low+1),pz(low+2)] as const, sx=slope(...x4), sz=slope(...z4), size=Math.hypot(sx,sz) || 1;
      out.x=curve(...x4)+years*over;
      out.z=curve(...z4);
      out.dx=sx/size;
      out.dz=sz/size;
      return out;
    },
  };
}

/** How far behind somebody another one walks in the same prints, up to `most` meters. */
export function followed(walk: Walk,others: readonly Walk[],most: number): number {
  const PHASE=.1, on: Along={x:0,z:0,dx:0,dz:1}, came: Along={...on}, gone=walk.gone(PHASE);
  for (let by=2;by<most;by+=.5) {
    walk.at(gone-by,came);
    for (const other of others) { other.at(other.gone(PHASE),on); if (Math.hypot(on.x-came.x,on.z-came.z)<.6) return by; }
  }
  return most;
}

/** Whether a place is on a worn way: where a foot comes down again and again. */
export function wornBy(treads: readonly Tread[]): (x: number,z: number) => boolean {
  const cells=new Map<string, number[]>(), on: Along={x:0,z:0,dx:0,dz:1}, name=(x: number,z: number)=>Math.floor(x)+","+Math.floor(z);
  for (const {gait,walk} of treads) if (gait.worn && walk) for (const side of new Set(gait.feet.map(foot=>foot[0]))) {
    const wide=(gait.print?.wide ?? .2)+.22;
    for (let gone=0;gone<walk.long;gone+=.4) {
      walk.at(gone,on);
      const x=on.x+on.dz*side, z=on.z-on.dx*side;
      for (const cell of new Set([[-1,-1],[-1,1],[1,-1],[1,1]].map(([i,j])=>name(x+i!*wide,z+j!*wide)))) {
        const held=cells.get(cell);
        if (held) held.push(x,z,wide); else cells.set(cell,[x,z,wide]);
      }
    }
  }
  return (x,z)=>{
    const near=cells.get(name(x,z));
    if (near) for (let i=0;i<near.length;i+=3) if (Math.hypot(near[i]!-x,near[i+1]!-z)<near[i+2]!) return true;
    return false;
  };
}

/** One foot, seen from the creature: to its side, up from the ground under its middle, and ahead. */
export interface Foot { x: number; y: number; z: number; /** From 0, on the ground, to 1, as high as it goes. */ up: number }

const treads=new WeakMap<THREE.Object3D, Tread>();
export type Tread=ReturnType<typeof makeTread>;
/** The feet of this creature, if it leaves prints. */
export const treadOf=(object: THREE.Object3D)=>treads.get(object);

/** The feet of a creature. Its `move` asks where they are. */
export function makeTread(object: THREE.Object3D,gait: Gait) {
  const {stands,lift,feet}=gait, spots: Foot[]=feet.map(([x,z])=>({x,y:0,z,up:0})), on: Along={x:0,z:0,dx:0,dz:1}, last=new THREE.Vector3(NaN);
  let walk: Walk | null=null, loops=0, stride=gait.stride, gone=NaN, was=NaN, before=NaN, stood=0;
  /** Where a foot comes down for the nth time, counted along the way. */
  const lands=(foot: number,n: number)=>feet[foot]![1]+stride*stands/2+stride*(n-feet[foot]![2]);
  const round=(gap: number)=>loops ? gap-loops*Math.round(gap/loops) : gap;

  /** How far along its way it is as it is drawn, which is a moment behind the server. */
  function follow(phase: number) {
    const {x,z}=object.position, want=walk!.gone(phase), gap=(to: number)=>{ walk!.at(to,on); return Math.hypot(round(x-on.x),z-on.z); };
    if (!(Math.abs(gone-want)<30)) {
      let best=Infinity;
      for (let by=-14;by<=6;by+=.5) { const away=gap(want+by); if (away<best) { best=away; gone=want+by; } }
    }
    for (let k=0;k<2;k++) {
      walk!.at(gone,on);
      gone+=THREE.MathUtils.clamp(round(x-on.x)*on.dx+(z-on.z)*on.dz,-1,1);
    }
  }

  const tread={
    gait,
    get stride() { return stride; },
    /** How far it has come, in meters, or none before it is drawn. */
    get gone() { return gone; },
    get walk() { return walk; },
    lands,
    /** The way that the server says it goes. Its strides fit the year, so that no step is lost when a new one begins. */
    follow(way: Walk,round: number) {
      walk=way;
      loops=round;
      stride=way.long/Math.max(1,Math.round(way.long/gait.stride));
    },
    /** Where a foot comes down in the world for the nth time. */
    spot(foot: number,n: number,out: Along) {
      walk!.at(lands(foot,n),out);
      const side=feet[foot]![0];
      out.x+=out.dz*side;
      out.z-=out.dx*side;
      return out;
    },
    /** How many times each foot has come down. */
    steps:(foot: number)=>Math.floor(gone/stride+feet[foot]![2]),
    /** Where the feet are now. `ground` is how high it is anywhere. */
    step(phase: number,ground: (x: number,z: number) => number): readonly Foot[] {
      const at=object.position;
      if (walk) follow(phase);
      else gone=(Number.isNaN(gone) ? 0 : gone)+(Number.isNaN(last.x) ? 0 : Math.min(.5,Math.hypot(at.x-last.x,at.z-last.z)));
      last.copy(at);
      // One that stands still puts all its feet down. It does so for a reason, such as a flare, and not between two steps.
      if (walk && phase!==was) { stood=THREE.MathUtils.clamp(stood+(Math.abs(gone-before)<.12*walk.long*Math.abs(phase-was) ? .05 : -.1),0,1); was=phase; before=gone; }
      const up=1-rise(0,1,stood);
      const cos=Math.cos(object.rotation.y), sin=Math.sin(object.rotation.y);
      spots.forEach((spot,foot)=>{
        const turns=gone/stride+feet[foot]![2], n=Math.floor(turns), part=turns-n, over=rise(stands,1,part);
        spot.up=part<stands ? 0 : up*Math.sin(Math.PI*(part-stands)/(1-stands));
        if (!walk) { spot.x=feet[foot]![0]; spot.z=lands(foot,n)+stride*over-gone; spot.y=lift*spot.up; return; }
        tread.spot(foot,n,on);
        let {x,z}=on;
        if (over>0) { tread.spot(foot,n+1,on); x+=(on.x-x)*over; z+=(on.z-z)*over; }
        const dx=round(x-at.x), dz=z-at.z;
        spot.x=dx*cos-dz*sin;
        spot.z=dx*sin+dz*cos;
        spot.y=ground(at.x+dx,z)-at.y+lift*spot.up;
      });
      return spots;
    },
  };
  treads.set(object,tread);
  return tread;
}
