// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// One rattlesnake with a part to play: the same model as those on the trail,
// with every scale, but it does what a scene says. It takes the same orders as
// the crowd in `parade.ts`, so a story can be tried with one and shown with the other.
import * as THREE from "three";
import type { TrailAnimal } from "../animal.ts";
import type { Traits } from "../snake-skin.ts";
import { bear, HALF, LONG, makePosture, widthAt } from "./parade.ts";
import type { Doing, Posture } from "./parade.ts";
import type { Now, Stage } from "./painter.ts";

export interface Star {
  /** Nothing is in it until the snake is built, which takes a moment. */
  object: THREE.Group;
  /** Its length in meters, without the rattle. */
  long: number;
  /** Where it is and what it does in this frame. */
  play(doing: Doing,now: Pick<Now,"dt" | "time">): void;
  /** Where its head is, as it was last played. */
  head: THREE.Vector3;
  /** Something small that it has on its head. It stands on y = 0 and looks at +z, in the snake's own size: 1 is as wide as its head. */
  wear(object: THREE.Object3D): void;
  /** It has done its part, and will not come back. */
  leave(): void;
}

const X=new THREE.Vector3(1,0,0);

/** A snake this many meters `long`, that looks like this. */
export function star({group,phone}: Pick<Stage,"group" | "phone">,look: Traits,long=2.4*LONG): Star {
  const object=new THREE.Group(), posture=makePosture(), head=new THREE.Vector3(), shade=shadow(posture);
  object.visible=false;
  group.add(object);
  let pose: ReturnType<typeof puppet> | null=null, left=()=>{}, over=false;
  const crown=new THREE.Group();
  crown.matrixAutoUpdate=false;
  object.add(crown);
  // Only when a scene asks for one, because it needs a whole browser: the lines that others follow do not.
  import("../snake.ts").then(({createTrailSnake})=>createTrailSnake({...look,stance:"rest",size:long/LONG/2.4},{quality:phone ? "low" : "medium",ground:()=>0,water:()=>null,position:new THREE.Vector3(),heading:0,onTrail:true})).then(animal=>{
    pose=puppet(animal);
    animal.object.traverse(one=>{
      one.castShadow=false;
      // An eye that is seen from across a clearing does with a seventh of its corners.
      const {geometry}=one as THREE.Mesh;
      if (geometry instanceof THREE.SphereGeometry) (one as THREE.Mesh).geometry=new THREE.SphereGeometry(geometry.parameters.radius,24,15);
    });
    left=()=>animal.dispose();
    if (over) left(); else object.add(animal.object,shade.mesh);
  }).catch(console.error);
  const one: Star={object,long,head,wear:worn=>{ crown.add(worn); },leave() { over=true; object.removeFromParent(); shade.mesh.geometry.dispose(); left(); },play(doing,{dt,time}) {
    if (!pose) return;
    one.long=pose.long;
    bear(posture,doing,pose.long,pose.stout);
    head.copy(posture.points[0]!);
    pose.move(posture,doing,dt,time);
    crown.matrix.copy(pose.crown);
    shade.follow(pose.long,pose.stout);
  }};
  return one;
}

/** Every scale would be drawn again for its shadow. A smooth shape of the same size throws the same one. */
function shadow({points,ups,ahead}: Posture) {
  const SIDES=6, rows=points.length, spots=new THREE.BufferAttribute(new Float32Array(3*rows*SIDES),3), shape=new THREE.BufferGeometry(), faces: number[]=[];
  for (let j=0;j<rows-1;j++) for (let k=0;k<SIDES;k++) { const a=j*SIDES+k, b=j*SIDES+(k+1)%SIDES; faces.push(a,b,a+SIDES, b,b+SIDES,a+SIDES); }
  shape.setAttribute("position",spots);
  shape.setIndex(faces);
  const mesh=new THREE.Mesh(shape,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide})), across=new THREE.Vector3(), spot=new THREE.Vector3();
  mesh.castShadow=true;
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  return {mesh,follow(long: number,stout: number) {
    points.forEach((point,j)=>{
      const wide=widthAt(j/(rows-1))*long/LONG*stout*(j ? 1 : 1.5);
      if (j) across.subVectors(points[j-1]!,point).normalize(); else across.copy(ahead);
      across.cross(ups[j]!).normalize();
      for (let k=0;k<SIDES;k++) {
        const turn=2*Math.PI*k/SIDES;
        spot.copy(point).addScaledVector(across,wide*Math.cos(turn)).addScaledVector(ups[j]!,wide*Math.sin(turn));
        spots.setXYZ(j*SIDES+k,spot.x,spot.y,spot.z);
      }
    });
    spots.needsUpdate=true;
  }};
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
  return {
    long,stout:rig.hwMax/(HALF*long),crown,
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
