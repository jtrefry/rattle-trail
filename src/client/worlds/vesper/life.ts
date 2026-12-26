// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Dot the Shadeling, the companion of whoever has found all of Vesper's set.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Companion } from "../painter.ts";

/** It lives in your shadow, and is shy. */
export function shadeling(): Companion {
  const group=new THREE.Group(), ink=new THREE.MeshBasicMaterial({color:0x0d0a14,transparent:true,opacity:.82});
  const body=new THREE.Mesh(new THREE.SphereGeometry(.17,14,10),ink);
  body.scale.set(1,.5,1.25);
  body.position.y=.08;
  group.add(body);
  const eyes=[-.055,.055].map(x=>{
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.024,8,6),new THREE.MeshBasicMaterial({color:0xfff0c8}));
    eye.position.set(x,.13,.15);
    group.add(eye);
    return eye;
  });
  for (const x of [-.1,.1]) {
    const ear=new THREE.Mesh(new THREE.ConeGeometry(.035,.15,6),ink);
    ear.position.set(x,.2,-.02);
    ear.rotation.z=-x*3;
    group.add(ear);
  }
  return {group,fly:0,side:.45,tick(t,moving) {
    body.scale.y=.5+(moving ? .12*Math.sin(t*12) : .03*Math.sin(t*2));
    const blink=1-.9*rise(.97,1,Math.sin(t*.9));
    for (const eye of eyes) eye.scale.y=blink;
  }};
}
