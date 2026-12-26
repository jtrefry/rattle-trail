// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The handle of the big lamp. Whoever flashes it is seen to pull it, the slats
// of the lamp open, and so nobody has to stand in the light.
import * as THREE from "three";
import { matte, put, weld } from "../props.ts";
import type { Now, Stage } from "../painter.ts";
import { nearestTo } from "./faraway.ts";
import { HANDLE } from "./places.ts";
import { slats } from "./signal.ts";
import { TWIN } from "./sky.ts";

export interface Handle {
  /** The knob, for whoever looks at it. */
  at: { x: number; z: number };
  /** Where a hand on it is, from the feet up. */
  grip: { x: number; y: number; z: number };
  /** How far it is down in this frame, from 0 to 1, and how firmly the nearest hiker holds it. */
  pull(down: number, held: number): void;
  follow(now: Now): void;
}

export function handle({group,height,cast}: Stage,middle: { x: number; z: number }): Handle {
  const parts=new THREE.Group(), at={x:middle.x+HANDLE.x,z:middle.z+HANDLE.z}, grip={x:.12,y:0,z:.42};
  put(parts,new THREE.CylinderGeometry(.018,.022,.46,7).rotateZ(Math.PI/2).translate(-.2,0,0),matte(0x3b4146)).castShadow=false;
  put(parts,new THREE.SphereGeometry(.055,12,9),matte(0xb03a2c),-.44,0,0).castShadow=false;
  const bar=weld(parts);
  bar.position.set(at.x,height(middle.x,middle.z)+HANDLE.high,at.z);
  const shutter=slats(TWIN);
  shutter.object.position.add(bar.position.clone().sub({x:HANDLE.x,y:HANDLE.high,z:HANDLE.z}));
  group.add(bar,shutter.object);
  let most=0, firm=0;
  return {at,grip,
    pull(down,held) { most=Math.max(most,down); firm=Math.max(firm,held); },
    follow(now) {
      bar.rotation.z=-.5+.85*most;
      shutter.open(most);
      grip.y=1.36-.34*most;
      const who=firm>0 ? nearestTo(now,at,3) : null;
      if (who) cast.push({id:who.id,faces:at,hand:grip,steady:firm});
      most=firm=0;
    }};
}
