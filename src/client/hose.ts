// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The hose between two hikers who share their air. The rule is in
// `server/src/game/hose.rt`. Everybody near sees it, and sees which way the
// air goes: it swells along the hose from the fuller tank to the emptier, and
// the pale arrows on it point the same way.
import * as THREE from "three";
import type { Actor } from "./actor.ts";
import { gripAt } from "./bushcraft.ts";
import { makeCord } from "./cord.ts";
import type { Cord } from "./cord.ts";
import { approach } from "./motion.ts";

/** Hose between the two, in meters. It hangs lower as they come closer. */
const LENGTH=2.9;
/** Seconds that it takes to reach across, or to come back. */
const REACHES=.45;
/** How fast the air is seen to go, in hoses a second. */
const FLOWS=.55;

interface Drawn {
  cord: Cord;
  ends: [THREE.Mesh, THREE.Mesh];
  flow: { value: number };
  /** How far it reaches, from 0 to 1. */
  across: number;
  /** Who holds it, while it is on. */
  pair: [Actor, Actor] | null;
  from: THREE.Vector3;
  to: THREE.Vector3;
}

const brass=new THREE.MeshStandardMaterial({color:0xc9963f,metalness:.75,roughness:.34});
const cap=new THREE.CylinderGeometry(.026,.022,.06,12).rotateX(Math.PI/2);

/** Dark rubber with ribs, and pale arrows that go along with the air. They glow
 *  a little, as the tape on a diver's hose does, because air runs short at night. */
function rubber(flow: { value: number }) {
  const look=new THREE.MeshStandardMaterial({color:0x25302f,roughness:.62});
  look.onBeforeCompile=shader=>{
    shader.uniforms.flow=flow;
    shader.vertexShader="varying vec2 on;\n"+shader.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\non=uv;");
    shader.fragmentShader="varying vec2 on;\nuniform float flow;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float rib=.82+.18*sin(on.y*420.);
      // An arrow is drawn for whoever looks: its point is in the middle of the
      // side they see. Painted all round, it would point back from some sides.
      vec3 at=-vViewPosition, over=normalize(vNormal), across=dFdx(at), down=dFdy(at);
      vec3 one=cross(down,over), two=cross(over,across);
      vec3 along=normalize(sign(dot(across,one))*(dFdx(on.y)*one+dFdy(on.y)*two)+vec3(0.,0.,1e-7));
      float side=abs(dot(over,normalize(cross(along,normalize(vViewPosition))+vec3(1e-7,0.,0.))));
      float head=fract(on.y*7.+.42*side-flow*7.);
      float arrow=smoothstep(.0,.05,head)*(1.-smoothstep(.2,.25,head));
      diffuseColor.rgb=mix(diffuseColor.rgb*rib,vec3(.6,.86,.74),arrow*.85);`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      totalEmissiveRadiance+=vec3(.6,.86,.74)*arrow*.22;`);
  };
  return look;
}

const ray=new THREE.Raycaster(), chest=new THREE.Vector3(), ahead=new THREE.Vector3();

/** A brass joint on the left strap of the pack. It is fitted to whatever they wear, and goes with the chest. */
function fit(actor: Actor) {
  const {group}=actor, bone=group.getObjectByName("Bip01_Spine2") ?? group;
  group.updateWorldMatrix(true,true);
  chest.set(.105,1.34-.36*(actor.crouch ?? 0),.7);
  ahead.set(0,0,-1).transformDirection(group.matrixWorld);
  ray.set(group.localToWorld(chest),ahead);
  ray.far=1;
  const hit=ray.intersectObject(group,true).find(({object})=>object.visible && object!==actor.tool);
  const joint=actor.valve ?? new THREE.Object3D();
  bone.attach(joint);
  joint.position.copy(bone.worldToLocal(hit ? hit.point : chest.addScaledVector(ahead,.58)));
  actor.valve=joint;
}

export function makeHoses(scene: THREE.Object3D) {
  const hoses=new Map<string, Drawn>(), point=new THREE.Vector3(), next=new THREE.Vector3();

  function start(): Drawn {
    const flow={value:0}, cord=makeCord(rubber(flow),()=>.017);
    const ends: Drawn["ends"]=[new THREE.Mesh(cap,brass),new THREE.Mesh(cap,brass)];
    cord.mesh.castShadow=true;
    scene.add(cord.mesh,...ends);
    return {cord,ends,flow,across:0,pair:null,from:new THREE.Vector3(),to:new THREE.Vector3()};
  }

  /** The left hand is on the hose, at this place in the world. */
  function hold(actor: Actor,place: THREE.Vector3,share: number) {
    if (!actor.mixer || actor.fallen || share<.05) return;
    const before=new Map<THREE.Object3D, THREE.Quaternion>();
    actor.group.getObjectByName("Bip01_L_UpperArm")?.traverse(one=>before.set(one,one.quaternion.clone()));
    gripAt(actor,"L",actor.group.worldToLocal(place));
    for (const [one,rest] of before) one.quaternion.copy(rest.slerp(one.quaternion,share));
  }

  /** Whoever stands still turns to the other one. */
  function face(actor: Actor & { heading?: number },other: Actor) {
    if ((actor.stride ?? 0)<.05) actor.heading=Math.atan2(other.group.position.x-actor.group.position.x,other.group.position.z-actor.group.position.z);
  }

  /** `pairs` are those who share now, the giver first. */
  return (pairs: [giver: Actor, taker: Actor][],ground: (x: number,z: number) => number,time: number,dt: number)=>{
    const now=new Set<string>();
    for (const [giver,taker] of pairs) {
      const id=giver.group.uuid+taker.group.uuid;
      now.add(id);
      let hose=hoses.get(id);
      if (!hose) {
        hoses.set(id,hose=start());
        fit(giver);
        fit(taker);
      }
      hose.across=Math.min(1,hose.across+dt/REACHES);
      hose.pair=[giver,taker];
      face(giver,taker);
      face(taker,giver);
      giver.valve!.getWorldPosition(hose.from);
      taker.valve!.getWorldPosition(hose.to);
    }
    for (const [id,hose] of hoses) {
      if (!now.has(id)) {
        // It goes back to whoever brought it.
        hose.pair=null;
        hose.across=approach(hose.across,0,dt,.12);
        if (hose.across<.03) {
          scene.remove(hose.cord.mesh,...hose.ends);
          hose.cord.mesh.geometry.dispose();
          hose.cord.mesh.material.dispose();
          hoses.delete(id);
          continue;
        }
      }
      const {from,to,cord,ends,across}=hose, apart=from.distanceTo(to)*across, floor=Math.min(ground(from.x,from.z),ground(to.x,to.z))+.03;
      const sag=Math.min(.6,Math.sqrt(Math.max(.01,.375*apart*Math.max(.04,LENGTH*across-apart))));
      const at=(along: number,out: THREE.Vector3)=>{
        out.lerpVectors(from,to,along*across);
        out.y=Math.max(floor,out.y-4*sag*along*(1-along));
      };
      hose.flow.value=(time*FLOWS)%1;
      const swell=(along: number)=>{
        const near=((along*3-time*FLOWS*3)%1+1)%1-.5;
        return .019+.013*Math.exp(-((near/.13)**2));
      };
      cord.lay(at,swell);
      hose.pair?.forEach((one,i)=>{
        at(i ? .91 : .09,point);
        hold(one,point,across);
      });
      ends.forEach((end,i)=>{
        at(i,point);
        at(i ? .94 : .06,next);
        end.position.copy(point);
        end.lookAt(next);
      });
    }
  };
}
