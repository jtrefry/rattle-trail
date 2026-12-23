// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";

// One stride is two steps. Angles are measured from straight down toward
// forward in the hiker's sagittal plane. Each row gives the thigh, shin,
// toe pitch from horizontal and upper arm, from landing through push-off,
// heel recovery, knee drive and the next landing.
type Pose = [thigh: number, shin: number, toe: number, arm: number];

const poses: Pose[] = [
  [34,-4, 4,-50], [25,-21,-5,-42], [10,-30,-10,-26], [-7,-31,-18,-6],
  [-18,-47,-38,12], [-23,-73,-51,25], [-21,-95,-61,32], [-9,-112,-68,33],
  [10,-110,-70,29], [30,-90,-65,20], [47,-68,-50,3], [57,-47,-34,-12],
  [59,-27,-18,-29], [54,-9,-6,-41], [47,4,4,-50], [40,6,7,-54],
];

export function stridePose(t: number): Pose {
  const f=(t%1)*poses.length, i=Math.floor(f);
  const row=(k: number)=>poses[(i+k+poses.length)%poses.length];
  const t0=f-i;
  return row(0).map((b,j)=>{
    const a=row(-1)[j], c=row(1)[j], d=row(2)[j];
    return b+.5*t0*(c-a+t0*(2*a-5*b+4*c-d+t0*(3*(b-c)+d-a)));
  }) as Pose;
}

const rad=Math.PI/180;
const xAxis=new THREE.Vector3(1,0,0);
const yAxis=new THREE.Vector3(0,1,0);

// Bake once per rig, using the imported skeleton's actual local axes and
// segment lengths. The resulting clip blends with the existing idle and walk.
export function runClip(model: THREE.Object3D) {
  const key=(name: string)=>model.getObjectByName("Bip01_"+name)!;
  const pelvis=key("Pelvis"), spine=key("Spine1"), neck=key("Neck");
  const legs=["L_","R_"].map(id=>["Thigh","Calf","Foot","Toe0","UpperArm","Forearm","Hand"].map(n=>key(id+n)));
  const bones=[spine,neck,...legs.flatMap(([thigh,calf,foot,,arm,forearm])=>[thigh,calf,foot,arm,forearm])];
  const rest=bones.map(b=>b.quaternion.clone());
  const frames=bones.map((): number[]=>[]);
  const times: number[]=[],positions: number[]=[];
  const point=new THREE.Vector3(), rotation=new THREE.Quaternion(), parent=new THREE.Quaternion();
  const origin=new THREE.Vector3();
  const direction=new THREE.Vector3();
  const aim=(bone: THREE.Object3D,child: THREE.Object3D,angle: number,flare: number)=>{
    const from=point.copy(child.position).normalize().applyQuaternion(bone.quaternion);
    const to=direction.set(flare,-Math.cos(angle*rad),Math.sin(angle*rad)).normalize();
    to.applyQuaternion(bone.parent!.getWorldQuaternion(parent).invert());
    bone.quaternion.premultiply(rotation.setFromUnitVectors(from,to));
  };
  const turn=(bone: THREE.Object3D,axis: THREE.Vector3,a: number)=>{
    const local=point.copy(axis).applyQuaternion(bone.parent!.getWorldQuaternion(parent).invert());
    bone.quaternion.premultiply(rotation.setFromAxisAngle(local,a*rad));
  };
  const scale=model.scale.x;
  model.getWorldPosition(origin);
  const y=(bone: THREE.Object3D)=>(bone.getWorldPosition(point).y-origin.y)/scale;
  const hipHeight=pelvis.position.y;
  for (let i=0;i<=32;i++) {
    const phase=i/32;
    times.push(.57*phase);
    bones.forEach((b,j)=>b.quaternion.copy(rest[j]));
    turn(spine,xAxis,13);
    turn(spine,yAxis,9*Math.cos(phase*Math.PI*2));
    turn(neck,xAxis,-9);
    let bottom=Infinity;
    for (const [side,[thigh,calf,foot,toe,arm,forearm,hand]] of legs.entries()) {
      const sign=side ? -1 : 1;
      const [lift,knee,pitch,swing]=stridePose(phase+side*.5);
      aim(thigh,calf,lift,-sign*.06);
      aim(calf,foot,knee,-sign*.045);
      // The toe joint sits below the ankle even with the sole flat.
      aim(foot,toe,66+pitch,sign*.09);
      aim(arm,forearm,swing,sign*.14);
      aim(forearm,hand,swing+91,-sign*.18);
      bottom=Math.min(bottom,y(foot)-.088,y(toe)-.032);
    }
    // One boot stays planted during stance. Both clear the ground in flight.
    const step=(phase*2)%1;
    const contact=hipHeight-bottom;
    const airborne=THREE.MathUtils.smoothstep(step,.39,.62)*(1-THREE.MathUtils.smoothstep(step,.78,1));
    const flight=hipHeight-.018+.055*Math.sin(Math.PI*(step-.4)/.6);
    positions.push(pelvis.position.x,Math.max(contact,THREE.MathUtils.lerp(contact,flight,airborne)),pelvis.position.z);
    bones.forEach((b,j)=>b.quaternion.toArray(frames[j],4*i));
  }
  bones.forEach((b,j)=>b.quaternion.copy(rest[j]));
  return new THREE.AnimationClip("sprint",.57,[
    new THREE.VectorKeyframeTrack(pelvis.name+".position",times,positions),
    ...bones.map((b,j)=>new THREE.QuaternionKeyframeTrack(b.name+".quaternion",times,frames[j])),
  ]);
}
