// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Nobody on Vesper has ever seen the sun stand clear of the horizon. So while it
// does, for that one time, every animal there stops and looks: a Pacer with one
// foot in the air, kites in the middle of the wind, beetles on their way to the
// water. Then a whistle blows, and all of them remember what they were doing.
import { makeLate } from "../late.ts";
import { rise } from "../painter.ts";
import type { Now } from "../painter.ts";
import { playing } from "../scene.ts";

/** They stop when the day has come to all of the Band, and go on just before the whistle. Slowly, both times, in seconds. */
const FROM=19, UNTIL=46, SLOWS=3;
/** Then they are late, and hurry a little, until here. */
const HURRY=[52,102] as const;

/** How far a clock has fallen behind that begins to slow down at 0 seconds. */
const behind=(seconds: number)=>{
  const part=Math.max(0,seconds)/SLOWS;
  return part<1 ? SLOWS*(part**3-part**4/2) : Math.max(0,seconds)-SLOWS/2;
};
/** How many seconds behind the clock the animals are, at this second of the scene. */
export const lateBy=(age: number)=>(behind(age-FROM)-behind(age-UNTIL))*(1-rise(HURRY[0],HURRY[1],age));
/** How much of their mind is on the sun, from 0 to 1. */
export function awed(now: Pick<Now,"there" | "realm">): number {
  const play=playing(now,"sunrise");
  return play ? rise(FROM-2,FROM+2.5,play.age)*(1-rise(UNTIL,UNTIL+3,play.age)) : 0;
}

const WEST=Math.atan2(-1,-.1);
/** Turn somebody who faces this way toward the sun, as far as they are awed. */
export const toSun=(turn: number,much: number)=>turn+much*Math.atan2(Math.sin(WEST-turn),Math.cos(WEST-turn));

/** What the animals think is going on. Whoever carries somebody has no time to look. */
function makeAwe() {
  const places=makeLate();
  let was=0, asked: Now | null=null, last: Now | null=null;
  return (now: Now): Now=>{
    // More than one file wants to know, in every frame.
    if (now===asked) return last!;
    asked=now;
    const play=playing(now,"sunrise"), late=play ? lateBy(play.age) : 0, dt=Math.max(0,now.dt-(late-was)), {there,realm}=now;
    was=late;
    const goers=[now.you,...now.view.hikers].flatMap(({along})=>along ? [realm.rides[along.ride]?.which] : []);
    const creatures=places(there.creatures,late,now.dt,which=>goers.includes(which));
    return last=late<=0 ? now : {...now,dt,time:now.still ? now.time : now.time-late,there:{...there,creatures,phase:(there.phase-late*1000/realm.year+1)%1}};
  };
}
export const beasts=makeAwe();
