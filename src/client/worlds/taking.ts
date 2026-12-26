// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Somebody takes a thing that lies there. They go up to it and down on their
// knees, a hand closes on it, they hold it up and have a look at it, and then it
// goes round their side and into the pack. Everybody near sees it. When it may
// be taken, and by whom, is a `Moment` in `server/src/game/worlds/`.
import * as THREE from "three";
import { about } from "./about.ts";
import { rise } from "./painter.ts";
import type { Cue, Now, Stage } from "./painter.ts";
import type { Play } from "./scene.ts";

/** In seconds: the hand has it, it is before their eyes, it goes away again, and it is in the pack. */
const HAS=.55, UP=1.1, SEEN=1.95, PACKED=2.95;
/** How far from the thing they kneel, and how long they may take to get there. */
const KNEELS=.6, WALKS=1.8;
/** Whoever only comes into sight later sees nothing taken. */
const LATE=1.2;

type Three=readonly [x: number, y: number, z: number];
/** From their feet, while they face the thing: before their eyes, past the left
 *  shoulder, where whoever stands behind them sees it too, and in the pack. */
const LOOK: Three=[.13,1.33,.5], SIDE: Three=[.78,1.6,.1], PACK: Three=[.16,1.1,-.26];

/** Where it is after `t` seconds, from their feet, if it lay at `from`. */
export function onTheWay(t: number,from: Three): Three {
  const up=rise(HAS,UP,t), away=rise(SEEN,PACKED,t), mix=(k: 0 | 1 | 2)=>{
    const held=from[k]+(LOOK[k]-from[k])*up;
    // Round the side, because nobody passes a thing through themselves.
    return held*(1-away)**2+2*SIDE[k]*away*(1-away)+PACK[k]*away**2;
  };
  return [mix(0),mix(1),mix(2)];
}

/** One thing that can be taken: `thing` is put where it is in each frame. It says whether anybody has it in their hand. */
export function taking({cast,stroll,glance,sound,height}: Pick<Stage,"cast" | "stroll" | "glance" | "sound" | "height">,thing: THREE.Object3D,rest: THREE.Vector3) {
  let t=0, waited=0, went=false, was=false, done=false;
  const spin=thing.rotation.y;
  /** `play` is the scene of it, and `begins` is for something that takes a while: this player is at it already. */
  return ({you,view,dt}: Pick<Now,"you" | "view" | "dt">,play: Play | null,begins=false): boolean=>{
    if (!play && !begins) { t=waited=0; went=was=done=false; return false; }
    if (play && !was) { was=true; done=play.age>LATE; }
    const who=done ? null : about({you,view},play ?? {mine:true},rest,5);
    if (!who) return false;
    const dx=rest.x-who.x, dz=rest.z-who.z, away=Math.hypot(dx,dz), mine=who.id===you.id;
    waited+=dt;
    if (mine && !went) {
      went=true;
      if (away>KNEELS+.3) stroll(rest.x-dx/away*KNEELS,rest.z-dz/away*KNEELS);
      glance(Math.atan2(-dx,-dz),-.32);
    }
    // First they walk up to it. Then a hand waits on it until it is theirs.
    if (away<KNEELS+.35 || t>0 || waited>WALKS) t=Math.min(play ? PACKED : HAS,t+dt);
    if (play && t>HAS && t-dt<=HAS) sound.rustle(.3,.05,900);
    const turn=Math.atan2(dx,dz), cos=Math.cos(turn), sin=Math.sin(turn), floor=height(who.x,who.z)+who.up;
    const [x,y,z]=onTheWay(t,[0,rest.y-floor,away]);
    thing.position.set(who.x+x*cos+z*sin,floor+y,who.z-x*sin+z*cos);
    // Behind their back it is gone in no time, however long it is.
    thing.scale.setScalar(1-.99*rise(PACKED-.2,PACKED,t));
    // They turn it over once, to see what is on the other side.
    thing.rotation.y=spin+turn*rise(HAS,UP,t)+Math.PI*rise(UP,SEEN,t);
    const cue: Cue={id:who.id,hand:{x,y:y+.03,z},steady:rise(0,HAS,t)*(1-rise(PACKED-.2,PACKED,t)),low:t>0 && t<UP-.2 ? 1 : 0};
    if (t<SEEN) cue.faces={x:rest.x,z:rest.z};
    cast.push(cue);
    if (t>=PACKED) done=true;
    return Boolean(play) && !done;
  };
}
