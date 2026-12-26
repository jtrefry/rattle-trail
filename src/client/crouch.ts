// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A crouch: the hips sink, the knees bend, and the back leans. The walk goes on
// underneath, since each foot stays where the animation put it.
import * as THREE from "three";

/** How far the hips sink and move back, in meters. */
const DROP = .4, BACK = .07;
const LEAN = .5;

/** A body that can crouch. */
export interface Croucher {
  group: THREE.Object3D;
  /** From 0, standing, to 1. */
  crouch?: number;
  /** From 0, standing still, to 1, walking. */
  stride?: number;
  /** What the animation left, while the body is bent. */
  bent?: { hips: THREE.Object3D; at: THREE.Vector3; turns: [THREE.Object3D, THREE.Quaternion][] } | null;
}

/** Put the bones back before the animation takes its next step. */
export function restoreCrouch(actor: Croucher) {
  if (!actor.bent) return;
  actor.bent.hips.position.copy(actor.bent.at);
  for (const [bone,rest] of actor.bent.turns) bone.quaternion.copy(rest);
  actor.bent = null;
}

// The server owns the 700 ms window. Load the legs, take off, then
// absorb the landing. During flight the knees rise toward the body.
export function jumpPose(remaining: number) {
  const t=THREE.MathUtils.clamp(1-remaining/700,0,1);
  const flight=THREE.MathUtils.clamp((t-.15)/.66,0,1);
  const arc=4*flight*(1-flight);
  const load=Math.sin(Math.PI*Math.min(1,t/.15));
  const land=Math.sin(Math.PI*Math.max(0,(t-.81)/.19));
  return {height:.55*arc, bend:.26*load+.32*land+.18*arc, tuck:arc*arc};
}

export function poseCrouch(actor: Croucher, brace=0, sink=0, tuck=0) {
  const amount = Math.max(actor.crouch || 0,sink), { group } = actor;
  const get = (name: string) => group.getObjectByName("Bip01_"+name);
  const hips = get("Pelvis"), spine = get("Spine1"), neck = get("Neck");
  if (amount<.001 || !hips || !spine || !neck) return;
  const legs = (["L","R"] as const).map(side => {
    const [thigh,calf,foot] = ["Thigh","Calf","Foot"].map(name => get(side+"_"+name)!);
    return { side, thigh: thigh!, calf: calf!, foot: foot!, ankle: foot!.getWorldPosition(new THREE.Vector3()), sole: foot!.getWorldQuaternion(new THREE.Quaternion()) };
  });
  const bones = [spine,neck,...legs.flatMap(leg => [leg.thigh,leg.calf,leg.foot])];
  actor.bent = { hips, at: hips.position.clone(), turns: bones.map(bone => [bone,bone.quaternion.clone()]) };

  const facing = group.getWorldQuaternion(new THREE.Quaternion());
  const ahead = new THREE.Vector3(0,0,1).applyQuaternion(facing), across = new THREE.Vector3(1,0,0).applyQuaternion(facing);
  const size = hips.getWorldScale(new THREE.Vector3()).y;
  const low = hips.getWorldPosition(new THREE.Vector3()).addScaledVector(ahead,-BACK*size*amount);
  low.y -= DROP*size*amount;
  hips.position.copy(hips.parent!.worldToLocal(low));
  tilt(spine,across,LEAN*amount);
  tilt(neck,across,-.7*LEAN*amount);

  // Standing still, one foot goes ahead and the other rests on its toes.
  const still = amount*(1-(actor.stride || 0));
  for (const { side, thigh, calf, foot, ankle, sole } of legs) {
    const front = side==="L";
    if (tuck) {
      ankle.y+=size*tuck*(front ? .18 : .12);
      ankle.addScaledVector(ahead,size*tuck*(front ? .12 : -.15));
      sole.premultiply(new THREE.Quaternion().setFromAxisAngle(across,.35*tuck));
    } else if (brace) {
      // Widen the stance and keep both heels down throughout the stroke.
      ankle.addScaledVector(across,(front ? .075 : -.075)*size*brace);
      ankle.addScaledVector(ahead,(front ? .15 : -.13)*size*brace);
    } else if (!sink) ankle.addScaledVector(ahead,(front ? .15 : -.2)*size*still);
    if (!front && !brace && !sink) {
      ankle.y += .085*size*still;
      sole.premultiply(new THREE.Quaternion().setFromAxisAngle(across,.62*still));
    }
    bend(thigh,calf,foot,ankle,ahead.clone().addScaledVector(across,front ? .3 : -.3));
    foot.quaternion.copy(foot.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(sole));
  }
}

function tilt(bone: THREE.Object3D,axis: THREE.Vector3,angle: number) {
  const local = axis.clone().applyQuaternion(bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert());
  bone.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(local,angle));
}

/** Bend a knee toward `pole`, so that the ankle comes to `target`. */
function bend(thigh: THREE.Object3D,calf: THREE.Object3D,foot: THREE.Object3D,target: THREE.Vector3,pole: THREE.Vector3) {
  const hip = thigh.getWorldPosition(new THREE.Vector3()), knee = calf.getWorldPosition(new THREE.Vector3());
  const upper = hip.distanceTo(knee), lower = knee.distanceTo(foot.getWorldPosition(new THREE.Vector3()));
  const axis = target.clone().sub(hip);
  const reach = THREE.MathUtils.clamp(axis.length(),Math.abs(upper-lower)+.001,upper+lower-.001);
  axis.normalize();
  pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  const along = (upper*upper+reach*reach-lower*lower)/(2*reach);
  aim(thigh,calf,hip.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along))));
  aim(calf,foot,hip.addScaledVector(axis,reach));
}

function aim(bone: THREE.Object3D,child: THREE.Object3D,target: THREE.Vector3) {
  bone.parent!.updateWorldMatrix(true,false);
  const to = bone.parent!.worldToLocal(target.clone()).sub(bone.position).normalize();
  const from = child.position.clone().normalize().applyQuaternion(bone.quaternion);
  bone.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(from,to));
}
