// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// One of the game's own snakes, with every scale and its own traits, laid along
// any line: round a staff, out over a ring, into a nest made for two. A crowd is
// cheaper with `parade.ts`. This is for the few that everybody looks at.
import * as THREE from "three";
import type { TrailAnimal } from "../animal.ts";
import type { Traits } from "../snake-skin.ts";

/** Writes where a point of the body is, this many meters behind the head, and which way its back is there. */
export type Line=(behind: number,at: THREE.Vector3,back: THREE.Vector3) => void;

export interface Pose {
  line: Line;
  /** What it looks at. Without it, it looks where its neck points. */
  looks?: THREE.Vector3 | null;
  /** How hard it shakes its rattle, from 0 to 1. */
  rattles?: number;
  /** How far its mouth is open, from 0 to 1. */
  gape?: number;
}

export interface Posed {
  /** From the neck to the tail, in meters. */
  long: number;
  /** From the neck to the tip of the nose. */
  snout: number;
  object: THREE.Object3D;
  /** Where its head was last. */
  head: THREE.Vector3;
  /** `time` moves the rattle, and stands still for whoever asked for less motion. */
  pose(pose: Pose,time: number,dt: number): void;
  free(): void;
}

/** The part of the rig that this takes over. Its joints run from the neck to the tail. */
type Rig=TrailAnimal["motion"] & {
  N: number;
  bodyLen: number;
  headLen: number;
  len: Float64Array;
  sig: Float64Array;
  px: Float64Array; py: Float64Array; pz: Float64Array;
  lat: THREE.Vector3[];
  spine: THREE.Bone[];
  P: { headYaw: number; headPitch: number; headRoll: number; stabW: number; look: null; lookW: number; gape: number };
  hYaw: { reset(to: number): void }; hPitch: { reset(to: number): void }; hRoll: { reset(to: number): void };
  solveBody(): void;
};

export async function posed(look: Traits,middle: { x: number; z: number }): Promise<Posed> {
  // Only when a scene asks for one, because it needs a whole browser, and the lines do not.
  const {createTrailSnake}=await import("../snake.ts");
  const animal=await createTrailSnake({...look,stance:"crawl"},{quality:"medium",onTrail:true,ground:()=>-50,position:new THREE.Vector3(middle.x,-50,middle.z)});
  const rig=animal.motion as Rig, {N}=rig, spots=Array.from({length:N+1},()=>new THREE.Vector3()), backs=spots.map(()=>new THREE.Vector3());
  const ahead=new THREE.Vector3(), side=new THREE.Vector3(), up=new THREE.Vector3(), before=new THREE.Vector3(), head=new THREE.Vector3();
  let now: Pose | null=null, time=0;
  animal.object.traverse(part=>{ part.frustumCulled=false; });
  rig.solveBody=()=>{
    if (!now) return;
    const {line,looks,rattles=0,gape=0}=now;
    for (let i=0;i<=N;i++) line(rig.sig[i]!,spots[i]!,backs[i]!);
    // No bone grows or shrinks, so each joint is as near its place as the one before it allows.
    for (let i=0;i<N;i++) {
      ahead.subVectors(spots[i+1]!,spots[i]!);
      spots[i+1]!.copy(spots[i]!).addScaledVector(ahead,rig.len[i]!/(ahead.length() || 1));
    }
    for (let i=0;i<=N;i++) {
      const {x,y,z}=spots[i]!;
      rig.px[i]=x; rig.py[i]=y; rig.pz[i]=z;
    }
    for (let i=N-1;i>=0;i--) {
      ahead.subVectors(spots[i]!,spots[i+1]!).normalize();
      up.copy(backs[i]!).addScaledVector(ahead,-backs[i]!.dot(ahead));
      // Its back stays its back, also where the line says nothing about it.
      if (i<N-1) { before.addScaledVector(ahead,-before.dot(ahead)).normalize(); up.lerp(before,1-THREE.MathUtils.smoothstep(up.length(),.15,.6)); }
      up.normalize();
      before.copy(up);
      side.crossVectors(up,ahead);
      // The rattle is on the last bones, and they are what shakes.
      const tail=rattles*THREE.MathUtils.smoothstep(i/N,.93,1);
      if (tail>0) {
        const swing=.55*tail*Math.sin(time*71+i);
        ahead.addScaledVector(side,swing).normalize();
        side.crossVectors(up,ahead).normalize();
      }
      rig.lat[i]!.copy(side);
      rig.spine[i]!.matrixWorld.makeBasis(side,before.copy(ahead).negate(),up).setPosition(spots[i]!);
      before.copy(up);
    }
    // The head turns by itself, from where the neck points.
    ahead.subVectors(spots[0]!,spots[1]!).normalize();
    const neck=Math.atan2(ahead.x,ahead.z), climbs=Math.atan2(ahead.y,Math.hypot(ahead.x,ahead.z));
    if (looks) ahead.subVectors(looks,spots[0]!).normalize();
    up.copy(backs[0]!);
    const yaw=Math.atan2(ahead.x,ahead.z), pitch=Math.asin(THREE.MathUtils.clamp(ahead.y,-1,1));
    side.set(Math.cos(yaw),0,-Math.sin(yaw));
    before.crossVectors(ahead,side);
    const {P}=rig;
    P.look=null; P.lookW=0; P.stabW=0;
    P.headYaw=Math.atan2(Math.sin(yaw-neck),Math.cos(yaw-neck));
    P.headPitch=pitch-.25*climbs;
    P.headRoll=Math.atan2(-up.dot(side),up.dot(before));
    P.gape=gape;
    // The line moves smoothly already, and an angle that goes round must not swing the head all the way back.
    rig.hYaw.reset(P.headYaw); rig.hPitch.reset(pitch); rig.hRoll.reset(P.headRoll);
    head.copy(spots[0]!);
  };
  return {
    long:rig.bodyLen,snout:rig.headLen,object:animal.object,head,
    pose(next,at,dt) { now=next; time=at; animal.update(dt); },
    free() { animal.object.removeFromParent(); animal.dispose(); },
  };
}

/** Points on the way from the head to the tail, and which way the back is at each. */
export type Knot=[at: THREE.Vector3,back: THREE.Vector3];

/** A line through these points. Beyond the last one it goes straight on. */
export function threaded(knots: readonly Knot[]): { line: Line; long: number } {
  const far=[0];
  for (let i=1;i<knots.length;i++) far.push(far[i-1]!+knots[i]![0].distanceTo(knots[i-1]![0]));
  const long=far[far.length-1]!;
  return {long,line(behind,at,back) {
    let i=0;
    while (i<knots.length-2 && far[i+1]!<behind) i++;
    const [a,up]=knots[i]!, [b,other]=knots[i+1]!, share=(behind-far[i]!)/(far[i+1]!-far[i]! || 1);
    at.lerpVectors(a,b,share);
    back.copy(up).lerp(other,THREE.MathUtils.clamp(share,0,1));
  }};
}

const place=new THREE.Vector3(), way=new THREE.Vector3();
/** From one line to another. The head goes first, and the rest of the body follows it. */
export const between=(from: Line,to: Line,share: number,long: number): Line=>share<=0 ? from : share>=1 ? to : (behind,at,back)=>{
  const part=THREE.MathUtils.smoothstep(share*1.7-.7*behind/long,0,1);
  from(behind,at,back);
  to(behind,place,way);
  at.lerp(place,part);
  back.lerp(way,part);
};
