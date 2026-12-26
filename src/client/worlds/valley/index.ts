// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The stories of the valley and its mines. The server says what stands where,
// what each player knows, and when something happens. Here each kind of thing
// finds its model, and is told about the moment it is in.
import * as THREE from "three";
import type { Home, View, You } from "../../api.ts";
import { evenly } from "../scene.ts";
import { concertGround } from "./concert.ts";
import { deer } from "./deer.ts";
import { halving, shingle } from "./growing.ts";
import { hive } from "./hive.ts";
import { bush } from "./knitter.ts";
import { arrow, backSoon, canteen, getUsedToTheDark, hummingCrystal, lamp, seam, bellBoard, whiteBell } from "./mines.ts";
import { chest, nest, notice, thread } from "./mittens.ts";
import { bell, bullfrog } from "./night.ts";
import { finishSign, mailbox, numberedStone } from "./oddities.ts";
import { regular } from "./regular.ts";
import type { Build, Now, Prop, Setting, Spot } from "./setting.ts";
import { ring } from "./stones.ts";
import { stumpTop } from "./stump.ts";

/** Everything that `THINGS` in the server's valley and mines may name. */
export const MODELS: Record<string, Build>={
  arrow, "back-soon":backSoon, bell, "bell-board":bellBoard, "white-bell":whiteBell, bullfrog, bush, canteen, chest, deer, "finish-sign":finishSign, halving, hive,
  "humming-crystal":hummingCrystal, lamp, mailbox, nest, notice, "numbered-stone":numberedStone, regular, ring, seam, shingle, stage:concertGround, "stump-top":stumpTop, thread,
};
/** Things this near are drawn, unless they say otherwise. */
const REACH=48;

export function valleyStories(home: Home,setting: Omit<Setting, "home">) {
  const {forest,scene,ground,still}=setting, scenes=evenly();
  const all=home.things.flatMap(({kind,at})=>{
    const build=MODELS[kind];
    if (!build) { console.warn("Nothing draws "+kind); return []; }
    return at.map(([x,z,,,turn])=>({build,at:{x:x!,z:z!,y:0,turn:turn!} satisfies Spot,prop:null as Prop | null}));
  });

  /** Built when somebody first comes near, so that the valley opens as quickly as before. */
  function stand(one: typeof all[number]) {
    const {at,build}=one;
    at.y=ground(at.x,at.z);
    const prop=build(at,{...setting,home}), {object}=prop;
    if (!object.position.lengthSq()) object.position.set(at.x,at.y,at.z);
    if (!object.rotation.y) object.rotation.y=at.turn;
    // The mines are far to the west of the woods, and the woods are not drawn there.
    (at.x>-200 ? forest.surface : scene).add(object);
    void setting.warm(object);
    return one.prop=prop;
  }

  /** Call for each frame. */
  return {draw({you,view,focus,camera,dt,frame}: { you: You; view: View; focus: THREE.Vector3; camera: THREE.PerspectiveCamera; dt: number; frame: number }) {
    if (!you.home) { for (const {prop} of all) if (prop?.object.visible) { prop.object.visible=false; prop.leave?.(); } return; }
    const there={scenes:scenes(you.home.scenes,dt)}, {known}=you.home;
    let lit=0;
    const now: Now={
      realm:home, there, you, view, focus, camera, dt, still, time:still ? 0 : frame, away:0,
      known:id=>known.includes(id),
      lamp(x,y,z,color,strength) {
        const light=forest.lights[lit++];
        if (!light) return;
        light.position.set(x,y,z);
        light.color.setHex(color);
        light.intensity=strength;
      },
    };
    getUsedToTheDark(now);
    for (const one of all) {
      now.away=Math.hypot(one.at.x-you.x,one.at.z-you.z);
      const near=now.away<(one.prop?.reach ?? REACH);
      if (!near && !one.prop) continue;
      const prop=one.prop ?? stand(one);
      if (near) prop.move?.(now);
      else if (prop.object.visible) prop.leave?.();
      prop.object.visible=near;
    }
  }};
}
