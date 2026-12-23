// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";

export const CONTACTS={knees:.49,hands:1.12,body:1.36};

// Time, pelvis pitch, total trunk pitch, shoulder roll, chin tuck, head turn,
// followed by left and right [thigh, shin, toe, upper arm, forearm, elbow flare].
// Limb angles run from straight down toward forward. The left knee gives
// first. The hands reach out, then the elbows fold under the pack's weight.
type Limb = [thigh: number, shin: number, toe: number, arm: number, forearm: number, flare: number];

const beats: [number, number, number, number, number, number, Limb, Limb][] = [
  [0,    0,  8,  0,  2,  0, [  4, -5, 60, -8, 16,.11], [  0, -4, 60,-10, 16,.11]],
  [.16,  3, 17, -6, 12,  4, [ 18,-23, 58,-18, 22,.30], [ 10,-18, 58, -4, 32,.21]],
  [.34,  7, 25,-10, 16,  8, [ 28,-50, 36,-12, 33,.58], [ 39,-34, 54, 14, 44,.44]],
  [CONTACTS.knees, 12, 30, -9,  7, 10, [ 24,-95,-54, 12, 46,.64], [ 55,-81,-42, 21, 58,.55]],
  [.58, 15, 33, -4, 18,  7, [ 22,-96,-56, 20, 52,.56], [ 35,-90,-44, 30, 63,.46]],
  [.71, 11, 27,  3, 14,  4, [ 11,-95,-58, 31, 59,.40], [ 19,-94,-48, 36, 65,.32]],
  [.86, 23, 42,  5,  0,  6, [ -9,-95,-60, 32, 56,.26], [  1,-95,-57, 30, 58,.21]],
  [1.02,45, 66,  1, -9, 13, [-33,-95,-61,  6, 20,.20], [-22,-96,-58,  9, 19,.22]],
  [CONTACTS.hands,56, 79, -4, -5, 24, [-46,-95,-62,-14, 23,.38], [-39,-95,-59,  5, 22,.28]],
  [1.24,70, 86, -6, -2, 45, [-64,-95,-62,-31, 55,.88], [-56,-95,-59, 24, 53,.56]],
  [CONTACTS.body,86, 94, -3,  0, 69, [-83,-90,-71,-55, 91,1.2], [-80,-89,-68, 65, 91,.48]],
  [1.44,83, 91, -2, -5, 74, [-82,-91,-69,-53, 85,1.2], [-79,-90,-67, 62, 86,.46]],
  [1.62,86, 93, -2, -2, 77, [-83,-90,-71,-54, 89,1.2], [-80,-89,-68, 64, 88,.45]],
  [1.88,86, 93, -2, -2, 80, [-83,-90,-71,-54, 89,1.2], [-80,-89,-68, 64, 88,.45]],
];
const FALL_SECONDS=beats.at(-1)![0];

const rad=Math.PI/180;
const axisX=new THREE.Vector3(1,0,0), axisY=new THREE.Vector3(0,1,0), axisZ=new THREE.Vector3(0,0,1);

// Bake in the unrotated model's idle pose. Solve in world space since the
// two imported rigs have different bone axes and segment lengths.
export function collapseClip(model: THREE.Object3D) {
  const get=(name: string)=>model.getObjectByName("Bip01_"+name)!;
  const pelvis=get("Pelvis"), spine=get("Spine1"), neck=get("Neck"), head=get("Head");
  const limbs=["L_","R_"].map(id=>["Thigh","Calf","Foot","Toe0","UpperArm","Forearm","Hand"].map(name=>get(id+name)));
  const bones=[pelvis,get("Spine"),spine,get("Spine2"),neck,head,get("L_Clavicle"),get("R_Clavicle"),...limbs.flat()];
  const rest=bones.map(b=>b.quaternion.clone());
  const original=new Map(bones.map(b=>[b,b.getWorldQuaternion(new THREE.Quaternion())]));
  const frames=bones.map((): number[]=>[]), times: number[]=[], positions: number[]=[];
  const v=new THREE.Vector3(), q=new THREE.Quaternion(), parent=new THREE.Quaternion();
  const origin=model.getWorldPosition(new THREE.Vector3());
  const pos=(b: THREE.Object3D)=>b.getWorldPosition(v).sub(origin).divideScalar(model.scale.x);
  function tilt(bone: THREE.Object3D,axis: THREE.Vector3,degrees: number) {
    v.copy(axis).applyQuaternion(bone.parent!.getWorldQuaternion(parent).invert());
    bone.quaternion.premultiply(q.setFromAxisAngle(v,degrees*rad));
  }
  function aim(bone: THREE.Object3D,child: THREE.Object3D,angle: number,flare: number) {
    const from=v.copy(child.position).normalize().applyQuaternion(original.get(bone)!);
    const to=new THREE.Vector3(flare,-Math.cos(angle*rad),Math.sin(angle*rad)).normalize();
    q.setFromUnitVectors(from,to).multiply(original.get(bone)!);
    bone.quaternion.copy(bone.parent!.getWorldQuaternion(parent).invert()).multiply(q);
  }
  for (const [time,hip,lean,roll,tuck,turn,left,right] of beats) {
    bones.forEach((b,i)=>b.quaternion.copy(rest[i]));
    tilt(pelvis,axisX,hip);
    // Compensate for the rigs' different resting shoulder angles.
    const settle=THREE.MathUtils.smoothstep(time,1.12,1.36);
    tilt(spine,axisX,lean-hip);
    const rise=pos(neck).y-pos(pelvis).y;
    tilt(spine,axisX,settle*Math.atan2(rise-.013,.36)/rad);
    tilt(spine,axisZ,roll);
    tilt(neck,axisX,tuck);
    tilt(head,axisY,turn*Math.cos(lean*rad));
    tilt(head,axisZ,turn*Math.sin(lean*rad));
    let floor=Math.min(pos(pelvis).y-.14,pos(neck).y-.13,pos(head).y-.125);
    for (const [i,[thigh,shin,foot,toe,arm,elbow,wrist]] of limbs.entries()) {
      const sign=i ? -1 : 1;
      const [lift,bend,pitch,reach,brace,flare]=i ? right : left;
      aim(thigh,shin,lift,sign*(i ? .18 : .08));
      aim(shin,foot,bend,sign*.06);
      aim(foot,toe,pitch,sign*(.15+.36*settle));
      aim(arm,elbow,reach,sign*flare);
      aim(elbow,wrist,brace,-sign*.18);
      // Extend the palm for impact, then relax it alongside the forearm.
      const catchWeight=THREE.MathUtils.smoothstep(time,.86,1.12)*(1-THREE.MathUtils.smoothstep(time,1.12,1.36));
      tilt(wrist,axisX,-35*catchWeight);
      floor=Math.min(floor,pos(shin).y-.077,pos(foot).y-.085,pos(toe).y-.03,
        pos(arm).y-.083,pos(elbow).y-.055,pos(wrist).y-.042);
    }
    // Keep the trailing boot planted, then pivot over the grounded knee.
    const [,knee,ankle]=limbs[0];
    const planted=-pos(ankle).z;
    const kneeling=.31-pos(knee).z;
    const advance=THREE.MathUtils.lerp(planted,kneeling,THREE.MathUtils.smoothstep(time,.16,.49));
    positions.push(pelvis.position.x,pelvis.position.y-floor,pelvis.position.z+advance);
    times.push(time);
    bones.forEach((b,i)=>b.quaternion.toArray(frames[i],4*(times.length-1)));
  }
  bones.forEach((b,i)=>b.quaternion.copy(rest[i]));
  return new THREE.AnimationClip("collapse",FALL_SECONDS,[
    new THREE.VectorKeyframeTrack(pelvis.name+".position",times,positions),
    ...bones.map((b,i)=>new THREE.QuaternionKeyframeTrack(b.name+".quaternion",times,frames[i])),
  ]);
}
