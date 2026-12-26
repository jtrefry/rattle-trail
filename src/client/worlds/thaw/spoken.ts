// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What a small animal says, on a small board over its head. In a hard winter
// words freeze too, and stay there, as far as they had come.
import * as THREE from "three";
import { rise } from "../painter.ts";
import { matte, put, weld } from "../props.ts";
import { writing } from "../writing.ts";

/** One board for each line, all in one place. `frozen` is a word that nobody has finished yet. */
export function spoken(lines: readonly string[],{high=.24,frozen=false}={}) {
  const object=new THREE.Group(), boards=lines.map((line,i)=>{
    const wide=.62*high*line.length+.7*high, one=new THREE.Group(), sheet=writing([line],{wide,high,paper:frozen ? "#a5d8e8" : "#fbf6e6",ink:frozen ? "#f8feff" : "#2f4526",crooked:.5,seed:i+4,lit:.6});
    one.add(sheet);
    const rest=new THREE.Group(), stuff=frozen ? matte(0xd8f2fa,{roughness:.1,emissive:0x4aa3c4,emissiveIntensity:.35}) : matte(0xfbf6e6,{emissive:0xfbf6e6,emissiveIntensity:.35});
    // It points to whoever says it. What is frozen has icicles instead.
    if (frozen) for (let k=0;k<6;k++) { const long=.4+.5*((k*3)%5)/4; put(rest,new THREE.ConeGeometry(.09*high,long*high,6).rotateX(Math.PI),stuff,wide*(k/5-.5)*.92,-high*(.5+long/2-.04),0); }
    else put(rest,new THREE.ConeGeometry(.2*high,.55*high,3).rotateX(Math.PI).scale(1,1,.1),stuff,-.12*wide,-.72*high,-.006);
    if (frozen) for (let k=0;k<7;k++) put(rest,new THREE.SphereGeometry(.13*high,8,6),stuff,wide*(k/6-.5)*.98,high*(.5+.05*(k%2)),0).scale.set(1.5,.7,.8);
    one.add(weld(rest));
    object.add(one);
    return one;
  });
  /** Each part is hidden by itself, so that nobody takes a board that is not up for a part of the animal: its drawing in the journal is measured. */
  const show=(which: number)=>boards.forEach((one,i)=>one.traverse(part=>{ part.visible=i===which; }));
  show(-1);
  return {object,
    /** Show one of them, turned to the camera, this many seconds after it was said. */
    say(which: number,age: number,camera: THREE.Camera) {
      show(which);
      const one=boards[which];
      if (!one) return;
      one.scale.setScalar(.3+.7*rise(0,.18,age));
      const from=object.getWorldPosition(new THREE.Vector3()), parent=new THREE.Quaternion();
      object.parent?.getWorldQuaternion(parent);
      object.quaternion.copy(parent.invert()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(camera.position.x-from.x,camera.position.z-from.z)));
    },
    hush() { show(-1); }};
}
