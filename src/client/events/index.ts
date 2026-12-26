// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The great events of the far worlds, as they are seen and heard. The rules
// are in `server/src/game/wonders.rt`, and the words in `../omens.ts`.
import * as THREE from "three";
import type { OmenKind } from "../api.ts";
import { rise } from "../worlds/painter.ts";
import type { Now, Stage } from "../worlds/painter.ts";
import type { Maker, Show } from "./stage.ts";
import { sails } from "./sails.ts";
import { seeds } from "./seeds.ts";
import { spring } from "./spring.ts";
import { hum } from "./hum.ts";
import { letters } from "./letters.ts";
import { lamps } from "./lamps.ts";
import { restart } from "./restart.ts";

const SHOWS: Partial<Record<OmenKind, Maker>>={sails,seeds,spring,hum,letters,lamps,restart};

/** Draws whichever event is on in this world. It is built when it begins, and all of it goes when it ends. */
export function makeEvents(stage: Stage) {
  let on: { kind: OmenKind; group: THREE.Group; show: Show; age: number } | null=null;
  function clear() {
    if (!on) return;
    stage.group.remove(on.group);
    on.group.traverse(one=>{ if (one instanceof THREE.InstancedMesh) one.dispose(); else (one as THREE.Mesh).geometry?.dispose(); });
    on=null;
  }
  return (now: Now)=>{
    const event=now.view.omen, make=event && SHOWS[event.kind];
    if (!event || !make) return clear();
    if (on?.kind!==event.kind) {
      clear();
      const group=new THREE.Group();
      stage.group.add(group);
      on={kind:event.kind,group,show:make({...stage,group}),age:0};
    }
    on.age+=now.dt;
    on.show(event,now,Math.min(rise(0,1.6,on.age),rise(0,2500,event.left)));
  };
}
