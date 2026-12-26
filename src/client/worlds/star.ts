// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// One rattlesnake with a part to play: the same model as those on the trail,
// with every scale, but it does what a scene says. It takes the same orders as
// the crowd in `parade.ts`, so a story can be tried with one and shown with the other.
import * as THREE from "three";
import type { TrailAnimal } from "../animal.ts";
import type { Traits } from "../snake-skin.ts";
import { bear, HALF, LONG, makePosture } from "./parade.ts";
import type { Doing } from "./parade.ts";
import type { Now, Stage } from "./painter.ts";

export interface Star {
  /** Nothing is in it until the snake is built, which takes a moment. */
  object: THREE.Group;
  /** Its length in meters, without the rattle. */
  long: number;
  /** Whether it is built. */
  ready: boolean;
  /** Where it is and what it does in this frame. */
  play(doing: Doing,now: Pick<Now,"dt" | "time">): void;
  /** Where its head is, as it was last played. */
  head: THREE.Vector3;
  /** Something small that it has on its head. It stands on y = 0 and looks at +z, in the snake's own size: 1 is as wide as its head. */
  wear(object: THREE.Object3D): void;
  /** Its eyelids, from 0, which is none, to 1, which is shut. No snake has any, but one that sleeps in a story has to look asleep. */
  lids(share: number): void;
  /** It has done its part, and will not come back. */
  leave(): void;
}

const X=new THREE.Vector3(1,0,0);

/** A snake this many meters `long`, that looks like this. */
export function star({group}: Pick<Stage,"group">,look: Traits,long=2.4*LONG): Star {
  const object=new THREE.Group(), posture=makePosture(), head=new THREE.Vector3();
  object.visible=false;
  group.add(object);
  let pose: ReturnType<typeof puppet> | null=null, left=()=>{}, over=false, shut=0;
  const crown=new THREE.Group();
  crown.matrixAutoUpdate=false;
  object.add(crown);
  // Only when a scene asks for one, because it needs a whole browser: the lines that others follow do not.
  import("../snake.ts").then(({createTrailSnake})=>createTrailSnake({...look,stance:"rest",size:long/LONG/2.4},{ground:()=>0,water:()=>null,position:new THREE.Vector3(),heading:0,onTrail:true,first:true})).then(animal=>{
    pose=puppet(animal);
    left=()=>animal.dispose();
    if (over) left(); else object.add(animal.object);
  }).catch(console.error);
  const one: Star={object,long,head,ready:false,wear:worn=>{ crown.add(worn); },lids:share=>{ shut=share; },leave() { over=true; object.removeFromParent(); left(); },play(doing,{dt,time}) {
    if (!pose) return;
    one.long=pose.long;
    one.ready=true;
    bear(posture,doing,pose.long,pose.stout);
    head.copy(posture.points[0]!);
    pose.move(posture,doing,dt,time);
    pose.close(shut);
    crown.matrix.copy(pose.crown);
  }};
  return one;
}

/** The bones of a snake, moved by hand. */
function puppet(animal: TrailAnimal) {
  const rig=animal.motion, {spine,sig,bodyLen: long}=rig, count=spine.length;
  const joints=Array.from({length:count+1},()=>new THREE.Vector3()), whole=new THREE.Matrix4(), part=new THREE.Matrix4(), more=new THREE.Matrix4();
  const left=new THREE.Vector3(), back=new THREE.Vector3(), third=new THREE.Vector3(), over=new THREE.Vector3();
  /** Turned by this much about an axis across the head, through a point of the model. */
  const hinge=(out: THREE.Matrix4,{x,y,z}: THREE.Vector3,turn: number)=>out.makeTranslation(x,y,z).multiply(more.makeRotationAxis(X,turn)).multiply(more.makeTranslation(-x,-y,-z));
  // The middle of the top of its head, from its neck, and how wide it is there.
  const skull=new THREE.Vector3().subVectors(rig.tongueBaseB,rig.v0b), wide=2.3*rig.hwMax, crown=new THREE.Matrix4();
  const {eyes}=animal.render, lids: THREE.Mesh[]=[];
  return {
    long,stout:rig.hwMax/(HALF*long),crown,
    /** Half a ball over each eye comes down like the lid of a chest. */
    close(share: number) {
      if (share>0 && !lids.length) for (const {userData:{r}} of eyes) {
        const lid=new THREE.Mesh(new THREE.SphereGeometry(1.13*r,18,8,0,2*Math.PI,0,Math.PI/2).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:0xa3b6c6,roughness:.75}));
        const lash=new THREE.Mesh(new THREE.TorusGeometry(1.13*r,.2*r,6,18,Math.PI).rotateY(-Math.PI/2).rotateZ(Math.PI/2),new THREE.MeshStandardMaterial({color:0x12181d,roughness:.9}));
        lid.add(lash);
        lid.matrixAutoUpdate=false;
        lids.push(lid);
        animal.object.add(lid);
      }
      lids.forEach((lid,i)=>{ lid.visible=share>.02; lid.matrix.copy(eyes[i]!.matrix).multiply(part.makeRotationX(-1.9*(1-share))); });
    },
    move({points,ups,ahead,up}: ReturnType<typeof makePosture>,{gape=0,rattles=0,looks=null}: Doing,dt: number,time: number) {
      const most=points.length-1, at=(i: number)=>points[Math.max(0,Math.min(most,i))]!;
      joints.forEach((joint,i)=>{
        const t=Math.min(most-.001,sig[i]!/long*most), k=Math.floor(t), f=t-k, a=at(k-1), b=at(k), c=at(k+1), d=at(k+2);
        for (const axis of ["x","y","z"] as const) joint[axis]=.5*(2*b[axis]+(c[axis]-a[axis])*f+(2*a[axis]-5*b[axis]+4*c[axis]-d[axis])*f*f+(3*b[axis]-a[axis]-3*c[axis]+d[axis])*f*f*f);
      });
      spine.forEach((bone,i)=>{
        const t=Math.min(most-.001,(sig[i]!+sig[i+1]!)/2/long*most), k=Math.floor(t), shake=rattles*THREE.MathUtils.smoothstep(i/count,.86,1);
        back.subVectors(joints[i+1]!,joints[i]!).normalize();
        over.lerpVectors(ups[k]!,ups[k+1]!,t-k);
        left.crossVectors(back,over).normalize();
        if (shake) back.addScaledVector(left,.45*shake*Math.sin(time*61)).normalize();
        left.addScaledVector(back,-left.dot(back)).normalize();
        third.crossVectors(left,back);
        bone.matrixWorld.makeBasis(left,back,third).setPosition(joints[i]!);
        if (shake) joints[i+1]!.copy(joints[i]!).addScaledVector(back,sig[i+1]!-sig[i]!);
      });
      left.crossVectors(up,ahead);
      crown.makeBasis(left,up,ahead).setPosition(third.copy(points[0]!).addScaledVector(ahead,.55*skull.z).addScaledVector(up,.02*wide)).scale(over.setScalar(wide));
      whole.makeBasis(left,up,ahead).setPosition(points[0]!).multiply(more.makeTranslation(-rig.v0b.x,-rig.v0b.y,-rig.v0b.z));
      rig.bHead.matrixWorld.multiplyMatrices(whole,rig.bindHead);
      rig.bFang.matrixWorld.multiplyMatrices(whole,hinge(part,rig.fangBaseB,-1.75*THREE.MathUtils.smoothstep(gape,.35,.9))).multiply(rig.bindFang);
      whole.multiply(hinge(part,rig.hingeB,gape));
      rig.bJaw.matrixWorld.multiplyMatrices(whole,rig.bindJaw);
      rig.solveTongue(dt,gape);
      const {extD,pitch,tip}=rig.tongue;
      whole.multiply(part.makeTranslation(rig.tongueDirB.x*extD,rig.tongueDirB.y*extD,rig.tongueDirB.z*extD)).multiply(hinge(part,rig.tongueBaseB,pitch));
      rig.bTongue.matrixWorld.multiplyMatrices(whole,rig.bindTongue);
      rig.bTip.matrixWorld.multiplyMatrices(whole,hinge(part,rig.tongueForkB,tip)).multiply(rig.bindTip);
      animal.render.update({dt,time,motion:{state:{eyelid:0},input:{look:looks}}});
    },
  };
}
