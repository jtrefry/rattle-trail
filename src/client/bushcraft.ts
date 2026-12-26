// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";
import { ACTION_MS, IMPACT } from "../fishing.ts";
import type { Actor, Ground } from "./actor.ts";
import { trailTime } from "./clock.ts";
import type { Kit } from "./api.ts";

const V=THREE.Vector3,Q=THREE.Quaternion;
const ease=THREE.MathUtils.smoothstep;
const up=new V(0,1,0);
const fibers=new THREE.CylinderGeometry(1,1,1,6);
const flax=new THREE.MeshStandardMaterial({roughness:.93});
const point=(root: THREE.Object3D,bone: THREE.Object3D)=>root.worldToLocal(bone.getWorldPosition(new V()));

/** Remember how the animation left a bone, for `restoreGrip`. */
export function save(actor: Actor,bone: THREE.Object3D) {
  actor.grip ||= [];
  actor.grip.push([bone,bone.quaternion.clone()]);
}

// Solve each elbow from the actual limb lengths. The two Rocketbox rigs
// differ in height, and both the stance and slope change the wrist target.
export function gripAt(actor: Actor,side: "L" | "R",target: THREE.Vector3,roll=0) {
  const root=actor.group;
  const bone=(name: string)=>root.getObjectByName("Bip01_"+side+"_"+name);
  const arm=bone("UpperArm"),fore=bone("Forearm"),hand=bone("Hand"),finger=bone("Finger2");
  if(!arm || !fore || !hand || !finger) return target;
  const a=point(root,arm),b=point(root,fore),c=point(root,hand);
  const len=a.distanceTo(b),lower=b.distanceTo(c);
  const palm=new V(side==="R" ? .22 : -.22,-.18,1).normalize();
  const axis=target.clone().addScaledVector(palm,-.073).sub(a);
  const d=THREE.MathUtils.clamp(axis.length(),Math.abs(len-lower)+.001,len+lower-.001);
  axis.normalize();
  const pole=new V(side==="R" ? -.72 : .72,-1,-.48);
  pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  const along=(len*len+d*d-lower*lower)/(2*d);
  function turn(joint: THREE.Object3D,child: THREE.Object3D,destination: THREE.Vector3,twist=0) {
    save(actor,joint);
    const dir=joint.parent!.worldToLocal(root.localToWorld(destination.clone())).sub(joint.position).normalize();
    const before=child.position.clone().normalize().applyQuaternion(joint.quaternion);
    joint.quaternion.premultiply(new Q().setFromUnitVectors(before,dir));
    if(twist) joint.quaternion.premultiply(new Q().setFromAxisAngle(dir,twist));
  }
  turn(arm,fore,a.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,len*len-along*along))));
  turn(fore,hand,a.clone().addScaledVector(axis,d));
  turn(hand,finger,point(root,hand).add(palm),roll);
  // Fold the fingers toward the thumb around the grip.
  for(let n=1;n<=4;n++) for(const suffix of ["","1","2"]) {
    const joint=bone("Finger"+n+suffix);
    if(!joint) continue;
    save(actor,joint);
    joint.rotateZ(suffix ? .67 : .84);
  }
  return root.worldToLocal(hand.localToWorld(new V(.084,.028,0)));
}

// Sample the blended elbows BEFORE placing either tool. Their separation
// follows the legs through walk/run transitions, even on uneven frame times.
export function carryMotion(actor: Actor) {
  const root=actor.group;
  if (!actor.stride || actor.fallen) return 0;
  const right=root.getObjectByName("Bip01_R_Forearm");
  const left=root.getObjectByName("Bip01_L_Forearm");
  if(!right || !left) return 0;
  const spread=point(root,right).z-point(root,left).z;
  return THREE.MathUtils.clamp(spread/(.4*(actor.mixer!.getRoot() as THREE.Object3D).scale.x),-1,1);
}

// Anchor the ferrule in world space for the pressure phase. Advancing
// by distance keeps a pause mid-step from sliding the tip along the trail.
export function plantStick(actor: Actor,tool: THREE.Object3D,floor: Ground) {
  const root=actor.group;
  const previous=actor.plant;
  const travel=previous ? root.position.distanceTo(previous.last) : 0;
  const next=root.localToWorld(new V(-.45,0,.49));
  next.y=floor(next.x,next.z);
  if (!previous || travel>1 || next.distanceTo(previous.tip)>1.35) {
    actor.plant={last:root.position.clone(),tip:next,phase:0};
  }
  const plant=actor.plant!;
  plant.last.copy(root.position);
  plant.phase=(plant.phase+travel/1.36)%1;
  const t=ease(plant.phase,.38,1);
  if (t>0) plant.tip.lerp(next,Math.min(1,travel*9*t));
  const tip=root.worldToLocal(plant.tip.clone());
  tip.y+=Math.sin(Math.PI*t)*.145*(actor.stride || 0);
  const grip=new V(-.34,0,.26+.28*(tip.z-.22));
  grip.y=tip.y+Math.sqrt(Math.max(.55,1.04**2-(tip.x-grip.x)**2-(tip.z-grip.z)**2));
  tool.position.copy(gripAt(actor,"R",grip));
  const axis=tool.position.clone().sub(tip);
  // In a jump it comes along, and does not grow until it reaches the ground.
  tool.scale.y=Math.min(1.06,axis.length()/1.04);
  tool.quaternion.setFromUnitVectors(up,axis.normalize());
}

export function carryTool(actor: Actor,tool: THREE.Object3D,swing=0) {
  const drive=actor.armDrive || 0;
  const stride=actor.stride || 0;
  const run=stride*(actor.sprint || 0);
  // A crouch takes the shoulders down, and the tools with them.
  const low=.36*(actor.crouch || 0);
  const right=new V(-.32,1.04-low+.085*run+.108*drive+.25*swing,
    .31-.135*stride+.235*drive+.12*swing);
  tool.position.copy(gripAt(actor,"R",right));
  tool.rotation.set(.46-.29*drive+1.03*swing,-Math.PI/2,0);
}

/** The torch of a mine, upright in the left hand. While both hands are busy it is
 *  in a strap of the pack, behind the shoulder. */
export function carryTorch(actor: Actor,torch: THREE.Object3D,free: boolean) {
  const drive=actor.armDrive || 0, run=(actor.stride || 0)*(actor.sprint || 0), low=.36*(actor.crouch || 0);
  if (!free) {
    torch.position.set(.23,1.36-low,-.2);
    torch.rotation.set(-.24,0,-.2);
    return;
  }
  // The left elbow absorbs most of the stride to keep the flame upright.
  torch.position.copy(gripAt(actor,"L",new V(.39,1.15-low+.025*run-.035*drive,.35-.078*drive)));
  torch.rotation.set(.075*drive,0,-.22);
}

// The procedural rig writes attachment matrices in solver coordinates.
// Derive an absolute transform from them. Reading last frame's world head
// and adding another correction makes a carried snake alternate positions.
export function releasePose(actor: Actor) {
  if (!actor.restPose) return;
  const {root,pos,rotation}=actor.restPose;
  root.position.copy(pos);
  root.quaternion.copy(rotation);
  root.updateMatrixWorld(true);
  actor.restPose=null;
}

/** `drawn` is how much it hangs toward a place, from 0 to 1, and which. */
export function seatSnake(actor: Actor,fork: THREE.Object3D,time: number,drawn?: { much: number; x: number; z: number }) {
  const rig=actor.animal;
  const root=rig?.object || actor.group;
  const skull=rig?.attachments.head || root.getObjectByName("snake-head");
  if (!skull) return;
  actor.restPose={root,pos:root.position.clone(),rotation:root.quaternion.clone()};
  const head=rig ? new V().setFromMatrixPosition(skull.matrix) : skull.position.clone();
  const back=rig ? new V().setFromMatrixPosition(rig.attachments.back.matrix) : new V();
  const hang=new V(-.46+.055*Math.sin(time*2),-.85,.18).normalize()
    .applyQuaternion(fork.parent!.getWorldQuaternion(new Q()));
  if (drawn?.much) {
    const from=fork.getWorldPosition(new V()), way=new V(drawn.x-from.x,0,drawn.z-from.z).normalize();
    hang.addScaledVector(way,drawn.much*(1.05+.12*Math.sin(time*1.7))).normalize();
  }
  root.quaternion.setFromUnitVectors(back.sub(head).normalize(),hang);
  const socket=fork.localToWorld(new V(0,.82,.016));
  root.position.copy(socket).sub(head.multiply(root.scale).applyQuaternion(root.quaternion));
  root.updateMatrixWorld(true);
}

function thread(actor: Actor,right: THREE.Vector3,left: THREE.Vector3,t: number,binding: boolean) {
  if(!actor.flax) {
    const strands=new THREE.InstancedMesh(fibers,flax,144);
    strands.frustumCulled=false;
    for(let i=0;i<144;i++) strands.setColorAt(i,new THREE.Color([0xd3ac5a,0xf4d589,0x998746][i%3]!));
    actor.group.add(strands);
    actor.flax=strands;
  }
  const strands=actor.flax,part=new THREE.Object3D();
  strands.visible=true;
  for(let k=0;k<3;k++) {
    let prev=right;
    for(let i=1;i<=48;i++) {
      const f=i/48;
      const a=k*2.094+f*(4+t*38)+t*21;
      const radius=Math.sin(Math.PI*f)*(.004+.012*(1-t));
      const v=right.clone().lerp(left,f);
      v.y+=Math.sin(a)*radius-.06*(1-t)*Math.sin(Math.PI*f);
      v.z+=Math.cos(a)*radius;
      if(binding && f<.68) {
        const turn=f*38;
        v.copy(right).add(new V(.09+f*.13,.033*Math.sin(turn),.033*Math.cos(turn)));
      }
      const delta=v.clone().sub(prev);
      part.position.lerpVectors(prev,v,.5);
      part.scale.set(.0038,delta.length()+.003,.0038);
      part.quaternion.setFromUnitVectors(up,delta.normalize());
      part.updateMatrix();
      strands.setMatrixAt((i-1)*3+k,part.matrix);
      prev=v;
    }
  }
  strands.instanceMatrix.needsUpdate=true;
}

export function workTime(kit: Kit,now=trailTime()) {
  return 1-(kit.busy-now)/ACTION_MS[kit.job as keyof typeof ACTION_MS];
}

export function poseWork(actor: Actor,kit: Kit,ground: Ground,t: number) {
  const {group}=actor, tool=actor.tool!;
  const chop=kit.job==="chop",bind=kit.job==="craft";
  if(bind || kit.job==="twist") {
    const phase=8*Math.PI*t,roll=Math.sin(phase);
    const spread=bind ? .16 : .115+.16*ease(t,.18,.92);
    const r=gripAt(actor,"R",new V(-spread,1.17+.027*roll,.35),roll*.72);
    const l=gripAt(actor,"L",new V(spread,1.17-(bind ? .071 : .027)*roll,.35+(bind ? .074 : .03)*Math.cos(phase)),-roll*.72);
    if(bind) {
      tool.position.copy(r);
      tool.rotation.set(0,0,-Math.PI/2);
    }
    thread(actor,r,l,t,bind);
    return;
  }
  const {x,z}=kit.target!;
  const lift=ease(t,0,.34),hit=ease(t,.34,IMPACT),release=ease(t,.66,1);
  const contact=hit-release;
  const wind=lift-hit;
  const spine=group.getObjectByName("Bip01_Spine");
  if(spine) {
    save(actor,spine);
    const axis=new V(1,0,0).applyQuaternion(group.quaternion)
      .applyQuaternion(spine.parent!.getWorldQuaternion(new Q()).invert());
    spine.quaternion.premultiply(new Q().setFromAxisAngle(axis,(chop ? .49 : .89)*contact-.09*wind));
  }
  const site=group.worldToLocal(new V(x,ground(x,z)+(chop ? .646 : .49),z));
  const reach=new V(-.28,1.02,.24).lerp(new V(-.36,chop ? 1.53 : 1.16,.21),wind)
    .lerp(new V(-.075,chop ? 1.03 : .82,chop ? .45 : .52),contact);
  const hand=gripAt(actor,"R",reach,.32*wind);
  gripAt(actor,"L",new V(.28+.17*contact,1.05+.19*wind,.23-.16*contact));
  tool.position.copy(hand);
  const edge=chop ? new V(0,.57,.19) : new V(0,.418,0);
  const impact=new Q().setFromUnitVectors(edge.normalize(),site.clone().sub(hand).normalize());
  tool.rotation.set(.75-(chop ? 1.45 : -.4)*wind,0,.28*wind);
  tool.quaternion.slerp(impact,contact);
  if(!chop) tool.rotateZ((ease(t,.45,.78)-.43)*1.48*contact);
}

export function workCamera(self: Actor | null | undefined,kit: Kit,camera: THREE.Camera,look: THREE.Vector3,now: number) {
  if(!self || self.fallen || !kit || !["chop","cut","craft","twist"].includes(kit.job!)) return;
  const t=workTime(kit,now);
  if(t<0 || t>=1) return;
  const tying=kit.job==="twist" || kit.job==="craft";
  const root=self.group;
  const eye=tying ? new V(-.36,1.34,1.39) : new V(-2.21,1.43,.74);
  const focus=tying ? new V(0,1.19,.35) : new V(0,1,.51);
  const mix=ease(t,0,.19)*(1-ease(t,.8,1));
  camera.position.lerp(root.localToWorld(eye),mix);
  look.lerp(root.localToWorld(focus),mix);
  root.visible=true;
}
