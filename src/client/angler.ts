// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { gripAt, carryTool, plantStick, poseWork, workTime } from "./bushcraft.ts";
import { IMPACT, BANKS, CAST_MS, REEL_MS } from "../fishing.ts";
import { waterSurface } from "../layout.ts";
import type { Point } from "../layout.ts";
import type { Actor, Ground, Tool } from "./actor.ts";
import { carve } from "./worlds/valley/staff.ts";
import { trailTime } from "./clock.ts";
import { pulling } from "./gear/wear.ts";
import type { Hiker, Kit, You } from "./api.ts";

type Spot = [x: number, y: number, z: number];
type Add = (geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number) => void;
type Stick = (from: Spot, to: Spot, r: number, R: number, color: number) => void;

export type RiverGear = ReturnType<typeof riverGear> & {
  /** The floor under a hiker's feet, which is not always the ground. */
  floor: Ground;
};

const V=THREE.Vector3;
const up=new V(0,1,0);
const surface=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,side:THREE.DoubleSide});
function model(build: (add: Add, stick: Stick) => void) {
  const parts: THREE.BufferGeometry[]=[];
  function add(geometry: THREE.BufferGeometry,color: number,x: number,y: number,z: number) {
    const g=geometry.index ? geometry.toNonIndexed() : geometry;
    g.translate(x,y,z);
    g.deleteAttribute("uv");
    const tint=new THREE.Color(color);
    const colors=new Float32Array(g.attributes.position!.count*3);
    for (let i=0;i<colors.length;i+=3) tint.toArray(colors,i);
    g.setAttribute("color",new THREE.BufferAttribute(colors,3));
    parts.push(g);
  }
  function stick(from: Spot,to: Spot,r: number,R: number,color: number) {
    const a=new V(...from),b=new V(...to),d=b.clone().sub(a);
    const shape=new THREE.CylinderGeometry(R,r,d.length(),9);
    shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,d.normalize()));
    add(shape,color,...a.lerp(b,.5).toArray() as Spot);
  }
  build(add,stick);
  const mesh=new THREE.Mesh(mergeGeometries(parts),surface);
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

function blade(axe: boolean) {
  return model((add,stick)=>{
    const h=axe ? .61 : .14;
    stick([0,-.14,0],[0,h,0],.027,.021,0xa96634);
    for(let i=0;i<7;i++) stick([0,-.12+i*.027,0],[0,-.096+i*.027,0],.03,.03,0x462820);
    if (!axe) {
      add(new THREE.ConeGeometry(.044,.29,4).scale(.22,1,1),0xbfc9c9,0,h+.13,0);
      return;
    }
    const steel=new THREE.BoxGeometry(.072,.108,.27);
    const pos=steel.attributes.position!;
    for (let i=0;i<pos.count;i++) if (pos.getZ(i)>0) pos.setXYZ(i,pos.getX(i)*.16,pos.getY(i)*1.85,pos.getZ(i));
    steel.computeVertexNormals();
    add(steel,0x526068,0,h-.04,.055);
    add(new THREE.BoxGeometry(.013,.198,.023),0xd3d0bc,0,h-.04,.19);
  });
}

export function riverGear(scene: THREE.Object3D,ground: Ground) {
  const axe=blade(true),knife=blade(false);
  const stump=model((add,stick)=>{
    stick([0,-.06,0],[0,.6,0],.39,.31,0x503221);
    stick([0,.6,0],[0,.613,0],.3,.299,0xc89150);
    for(let i=0;i<18;i++){
      const a=i*2.4;
      stick([.36*Math.cos(a),0,.36*Math.sin(a)],[.3*Math.cos(a),.59,.3*Math.sin(a)],.035,.023,i%2 ? 0x734835:0x362a22);
    }
    for(let i=1;i<6;i++) add(new THREE.TorusGeometry(.045*i,.004,4,24).rotateX(Math.PI/2),0x85532c,0,.615,0);
  });
  const willow=model((add,stick)=>{
    stick([0,0,0],[.09,2.4,.04],.062,.019,0x887046);
    for (let i=0;i<13;i++) {
      const a=i*2.4,y=.54+i*.143,r=.5-.018*i;
      const x=r*Math.cos(a),z=r*Math.sin(a);
      stick([0,y,0],[x,y+.5,z],.018,.005,0x71602d);
      for(let j=0;j<17;j++) {
        const k=.42+.05*j;
        const leaf=new THREE.SphereGeometry(1,5,3).scale(.036,.145,.01).rotateZ(.45*Math.sin(j)).rotateY(a+j);
        add(leaf,[0xa1af51,0x567435,0x75913c][j%3]!,x*k,y+.51-.29*k*k+.09*Math.sin(j),z*k);
      }
    }
    for(const y of [.57,.64]) stick([0,y,0],[0,y+.045,0],.066,.066,0xffae42);
  });
  const flax=model((add,stick)=>{
    for(let i=0;i<27;i++) {
      const a=i*2.4,x=.32*Math.cos(a),z=.32*Math.sin(a),y=.53+.31*Math.sin(i*1.4)**2;
      stick([x*.45,0,z*.45],[x,y,z],.011,.006,0x879c46);
      for(let k=0;k<4;k++) add(new THREE.SphereGeometry(1,5,3).scale(.028,.15,.012).rotateZ(.63).rotateY(a+k*2),0x658937,x*.73,y*(.3+.13*k),z*.73);
      for(let k=0;k<5;k++) add(new THREE.SphereGeometry(.032,5,3).scale(1,.38,1),0x91b5ff,x+.033*Math.sin(k*1.257),y,z+.033*Math.cos(k*1.257));
      add(new THREE.SphereGeometry(.022,5,3),0xffcf62,x,y+.007,z);
    }
  });
  const sites=BANKS.map(bank=>{
    function place(source: THREE.Object3D,point: Point) {
      const obj=source.clone();
      obj.position.set(point.x,ground(point.x,point.z),point.z);
      scene.add(obj);
      return obj;
    }
    place(stump,bank.tools);
    const hatchet=place(axe,bank.tools);
    hatchet.rotation.x=2.48;
    hatchet.position.y+=1.15;
    const cutter=place(knife,bank.tools);
    cutter.rotation.x=2.97;
    cutter.position.y+=.88;
    cutter.position.x+=.18;
    const butt=model((add,stick)=>stick([0,0,0],[.025,.62,.01],.061,.053,0x97603a));
    const debris=new THREE.InstancedMesh(new THREE.BoxGeometry(.056,.016,.022),
      new THREE.MeshStandardMaterial({color:0xe8b776}),13);
    debris.frustumCulled=false;
    scene.add(debris);
    return {bank,hatchet,cutter,debris,butt:place(butt,bank.willow),tree:place(willow,bank.willow),plants:place(flax,bank.flax)};
  });
  const staff=model((add,stick)=>{
    stick([0,-1.015,0],[0,.14,0],.018,.026,0x775032);
    stick([0,.14,0],[0,.71,0],.026,.021,0x916038);
    for (const side of [-1,1]) {
      stick([0,.68,0],[side*.053,.84,.009],.016,.009,0xb9814c);
      stick([side*.053,.84,.009],[side*.055,.875,.009],.009,.008,0xe2bd86);
    }
    for (let i=0;i<12;i++) {
      const y=-.11+i*.018;
      stick([0,y,0],[0,y+.016,0],.029,.029,i%3 ? 0x502f21 : 0x6e4631);
    }
    stick([0,-1.04,0],[0,-.98,0],.021,.022,0x38352e);
  });
  const rod=model((add,stick)=>{
    stick([0,-.23,0],[0,2.12,0],.024,.007,0xc18a41);
    for(let i=0;i<14;i++) stick([0,-.19+i*.025,0],[0,-.168+i*.025,0],.029,.028,0x573a22);
    for(const y of [.21,1,1.65,2.07]) stick([0,y,0],[0,y+.036,0],.022-y*.005,.022-y*.005,0xf3dd94);
  });
  const bobber=model((add,stick)=>{
    stick([0,-.1,0],[0,.24,0],.017,.014,0xff4b13);
    add(new THREE.SphereGeometry(.069,12,8).scale(1,1.4,1),0xfaf5d7,0,.034,0);
    stick([0,.051,0],[0,.108,0],.076,.061,0xe83f19);
  });
  const cord=new THREE.LineBasicMaterial({color:0xf7efce,transparent:true,opacity:.87});
  const ring=new THREE.Mesh(new THREE.RingGeometry(.94,1,36).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:0xfff4ce,transparent:true,opacity:.66,depthWrite:false}));
  let carved: THREE.Object3D | undefined;
  return {
    ground,
    update(kit: Kit | null | undefined,now=trailTime()) {
      for (const {bank,hatchet,cutter,tree,plants,butt,debris} of sites) {
        hatchet.visible=cutter.visible=!kit?.tools;
        const t=kit?.job ? workTime(kit,now)-IMPACT : 1;
        const cutting=kit?.job==="chop" && kit.target?.z===bank.willow.z;
        const hit=cutting && t>0;
        const felled=kit?.willow?.z===bank.willow.z && kit.cuts===3;
        const fall=hit && felled ? THREE.MathUtils.smoothstep(t,0,.394) : 0;
        tree.rotation.x=fall*1.8+(hit ? .09*Math.sin(t*26)*Math.max(0,1-t*3) : 0);
        tree.position.y=ground(tree.position.x,tree.position.z)-fall*.32;
        tree.visible=!felled || (cutting && t<.395);
        butt.visible=felled && !tree.visible;
        plants.visible=kit?.flaxAt?.z!==bank.flax.z || (kit.job==="cut" && t<=0);
        debris.visible=hit && t<.4;
        if(debris.visible) {
          const chip=new THREE.Object3D();
          for(let i=0;i<debris.count;i++) {
            chip.position.copy(butt.position);
            chip.position.x+=t*1.48*Math.sin(i*2.4);
            chip.position.z+=t*1.48*Math.cos(i*2.4);
            chip.position.y+=.64+t*(i%4)*.48-5*t*t;
            chip.rotation.set(t*17,i,t*23);
            chip.updateMatrix();
            debris.setMatrixAt(i,chip.matrix);
          }
          debris.instanceMatrix.needsUpdate=true;
        }
      }
    },
    axe,knife,staff,rod,bobber,ring,cord,
    /** The staff of whoever has met the carver. Nobody else needs it built. */
    get carved() { return carved??=carve(staff); },
  };
}

export function restoreGrip(actor: Actor) {
  // A bone may have been moved twice, so the last move goes first.
  for (const [bone,rest] of (actor.grip ?? []).reverse()) bone.quaternion.copy(rest);
  actor.grip=null;
}

export function poseGear(actor: Actor,p: Hiker,gear: RiverGear) {
  const kit=p.kit, remaining=kit?.busy!-trailTime();
  const job=remaining>0 && kit!.job;
  const line=p.line;
  const sweep=(trailTime()-(p.sweepUntil!-12000))/580;
  const sweeping=sweep>=0 && sweep<1;
  const idle=p.water || p.climb?.how || pulling(p,actor.group.position) || p.stance==="crouch" || (p as Partial<You>).cellar || kit?.hand==="empty" || kit?.hand==="pick"
    ? null : kit?.hand;
  const tool=job==="twist" ? null : line || job==="craft" ? "rod" : job==="chop" ? "axe" :
    job==="cut" ? "knife" : p.carrying || sweeping ? "staff" : idle;
  if (tool!=="staff" || p.carrying || sweeping) {
    actor.plant=null;
    if (actor.tool) actor.tool.scale.y=1;
  }
  const made=tool==="staff" && p.carved ? "carved" : tool;
  if (actor.tool && actor.tool.userData.made!==made) {
    actor.group.remove(actor.tool);
    actor.tool=null;
  }
  if (!line && actor.tackle) {
    actor.tackle.wire.geometry.dispose();
    actor.group.remove(actor.tackle.group);
    actor.tackle=null;
  }
  if(actor.flax) actor.flax.visible=false;
  if ((!tool && job!=="twist") || !actor.mixer || actor.fallen) return;
  const group=actor.group;
  if (tool && !actor.tool) {
    actor.tool=gear[made as Tool | "carved"].clone();
    actor.tool!.name=tool;
    actor.tool!.userData={made};
    group.add(actor.tool!);
  }
  if (["chop","cut","twist","craft"].includes(job as string))
    return poseWork(actor,kit!,gear.ground,workTime(kit!));
  if (tool==="staff" && p.carrying) {
    actor.tool!.position.copy(gripAt(actor,"R",new V(-.33,1.11,.4)));
    actor.tool!.rotation.set(1.23,0,-.08,"YXZ");
    return;
  }
  if (tool==="staff" && !sweeping) return plantStick(actor,actor.tool!,(x,z)=>gear.floor(x,z)+(actor.shelf ?? 0));
  if (!line && !sweeping) return carryTool(actor,actor.tool!);
  const arm=group.getObjectByName("Bip01_R_UpperArm")!;
  const elbow=group.getObjectByName("Bip01_R_Forearm")!;
  const hand=group.getObjectByName("Bip01_R_Hand")!;
  // Animate between server snapshots, including the release and the backswing.
  const now=performance.now();
  if (actor.lastLine!==line) {
    actor.lastLine=line;
    actor.lineAt=now;
  }
  const age=line ? line.age+now-actor.lineAt! : 0;
  const smooth=(t: number)=>t>=1 ? 1 : t*t*(3-2*t);
  const cast=line ? smooth(age/CAST_MS) : 1;
  const pull=line?.reel!=null ? smooth((line.reel+now-actor.lineAt!)/REEL_MS) : 0;
  const lift=tool==="staff" ? .19 : .24+.45*(1-cast)+.28*pull;
  actor.grip=[[arm,arm.quaternion.clone()],[elbow,elbow.quaternion.clone()]];
  function point(bone: THREE.Object3D,child: THREE.Object3D,y: number) {
    const from=child.position.clone().normalize().applyQuaternion(bone.quaternion);
    const to=new V(.09,y,1).normalize().applyQuaternion(group.quaternion)
      .applyQuaternion(bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert());
    bone.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(from,to));
  }
  point(arm,elbow,lift-.98);
  point(elbow,hand,lift);
  actor.tool!.position.copy(group.worldToLocal(hand.getWorldPosition(new V())));
  actor.tool!.rotation.set(.95*cast-.4*pull-.32*Math.sin(Math.PI*cast)+.024*Math.sin(age*.004),0,0);
  if (tool==="staff") {
    actor.tool!.rotation.set(1.34,sweeping ? (sweep-.5)*2.9 : 0,-.12,"YXZ");
  }
  if (!line) return;
  if (!actor.tackle) {
    const rope=new THREE.BufferGeometry();
    rope.setAttribute("position",new THREE.BufferAttribute(new Float32Array(33*3),3));
    const wire=new THREE.Line(rope,gear.cord);
    wire.frustumCulled=false;
    const tackle=new THREE.Group(),float=gear.bobber.clone(),wave=gear.ring.clone();
    tackle.add(wire,float,wave);
    group.add(tackle);
    actor.tackle={group:tackle,wire,float,wave};
  }
  const {wire,float,wave}=actor.tackle;
  const tip=group.worldToLocal(actor.tool!.localToWorld(new V(0,2.12,0)));
  const at=group.worldToLocal(new V(line.x,waterSurface(line.x,line.z)!,line.z));
  at.x*=1-.78*pull;
  at.z*=1-.78*pull;
  wave.position.copy(at);
  wave.position.y+=.024;
  wave.visible=cast>=1;
  const beat=age*(line.tug ? .022 : .005);
  wave.scale.setScalar((line.tug ? .49 : .26)+.1*Math.sin(beat));
  float.position.lerpVectors(tip,at,cast);
  float.position.y+=1.08*Math.sin(cast*Math.PI)+(line.tug ? -.09 : .02)+Math.sin(beat)*(line.tug ? .079 : .016)+pull*.66;
  const points=wire.geometry.attributes.position as THREE.BufferAttribute;
  for(let i=0;i<points.count;i++){
    const s=i/(points.count-1);
    const v=tip.clone().lerp(float.position,s);
    points.setXYZ(i,v.x,v.y-.32*Math.sin(s*Math.PI)*(line.tug ? .12 : 1),v.z);
  }
  points.needsUpdate=true;
}

/** Put the free hand here, from the feet up, for somebody who faces z. `share` is how far it has got, from 0 to 1. */
export function giveHand(actor: Actor,to: {x: number,y: number,z: number},share: number) {
  const hand=actor.group.getObjectByName("Bip01_L_Hand");
  if (hand && share>0) gripAt(actor,"L",actor.group.worldToLocal(hand.getWorldPosition(new V())).lerp(to,share));
}

/** How far the staff slides forward through both hands when it is held out, in meters. */
export const REACH=.42;
/** Hold the staff out in front, with both hands. `share` is how far they have got with it, from 0 to 1. */
export function holdOut(actor: Actor,share=1) {
  const staff=actor.tool!, loose=actor.group.getObjectByName("Bip01_L_Hand");
  // This frame has seated the staff once already, and a grip is measured from the resting arms.
  restoreGrip(actor);
  staff.position.copy(gripAt(actor,"R",new V(-.33,1.11,.4).lerp(new V(-.13,1.12,.27),share)));
  staff.rotation.set(1.23,.06*share,-.08,"YXZ");
  staff.position.addScaledVector(new V(0,1,0).applyQuaternion(staff.quaternion),REACH*share);
  staff.updateMatrix();
  const grip=new V(0,.21-REACH*share,0).applyMatrix4(staff.matrix);
  if (loose && share<1) grip.lerp(actor.group.worldToLocal(loose.getWorldPosition(new V())),1-share);
  gripAt(actor,"L",grip);
}
