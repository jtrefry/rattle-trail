// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Whoever does the repairs. They have gray overalls, a cap, and a toolbox, and
// they are not on the list of players. Nothing in the game says who they are.
import * as THREE from "three";
import type { Look } from "../../api.ts";
import type { Cue } from "../painter.ts";
import { matte, put } from "../props.ts";

const LOOK: Look={body:"Female_Adult_01",height:103,skin:"brown",hair:"gray",shirt:"slate",pants:"slate",boots:"sand",pack:"slate"};
/** Anybody else, seen from too far off to know them. */
export const SOMEBODY: Look={body:"Male_Adult_01",height:100,skin:"tan",hair:"brown",shirt:"sand",pants:"moss",boots:"clay",pack:"rust"};

function toolbox() {
  const box=new THREE.Group(), red=matte(0xa63a2c,{roughness:.5}), iron=matte(0x8d9296,{metalness:.5,roughness:.4});
  put(box,new THREE.BoxGeometry(.42,.17,.2),red,0,.095,0);
  for (const side of [-1,1]) put(box,new THREE.BoxGeometry(.42,.02,.13),red,0,.205,.05*side).rotation.x=.45*side;
  for (const side of [-1,1]) put(box,new THREE.CylinderGeometry(.008,.008,.12,6),iron,.09*side,.27,0);
  put(box,new THREE.CylinderGeometry(.013,.013,.2,8),iron,0,.33,0).rotation.z=Math.PI/2;
  for (const side of [-1,1]) put(box,new THREE.BoxGeometry(.04,.05,.01),iron,.12*side,.16,.105);
  return box;
}

/** One of them. Each world needs one at a time, and a scene says where. */
export function neighbor(id: string) {
  const down=toolbox(), up=toolbox();
  /** What to say of them to `Stage.cast`. `carries` is whether the toolbox is in their hand. */
  function part(x: number,z: number,carries: boolean,more: Partial<Cue>={}): Cue {
    down.visible=!carries;
    up.visible=carries;
    return {id,extra:{look:LOOK,x,z},...more,dress(object) { wear(object); more.dress?.(object); }};
  }
  function wear(object: THREE.Object3D) {
    object.updateMatrixWorld(true);
    // They leave their pack at home.
    for (const part of object.getObjectByName("Bip01_Spine2")?.children ?? []) if (!(part as THREE.Bone).isBone) part.visible=false;
    const cloth=matte(0x46525c), cap=new THREE.Group();
    put(cap,new THREE.SphereGeometry(.112,18,10,0,2*Math.PI,0,Math.PI/2),cloth,0,0,0).scale.set(.92,.82,1.08);
    const peak=put(cap,new THREE.CylinderGeometry(.095,.095,.012,18,1,false,-Math.PI/2,Math.PI),cloth,0,.006,.085);
    peak.scale.z=1.05;
    peak.rotation.x=.16;
    const fix=(name: string,thing: THREE.Object3D,x: number,y: number,z: number)=>{
      const bone=object.getObjectByName(name);
      if (!bone) return;
      object.add(thing);
      thing.position.copy(object.worldToLocal(bone.getWorldPosition(new THREE.Vector3()))).add(new THREE.Vector3(x,y,z));
      thing.updateMatrixWorld(true);
      bone.attach(thing);
    };
    fix("Bip01_Head",cap,0,.13,.018);
    fix("Bip01_L_Hand",up,0,-.44,.02);
    down.position.set(.62,0,.12);
    down.rotation.y=.4;
    object.add(down);
  }
  return {part};
}
