// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The end of the bet. The light draws back, and then it is morning, everywhere,
// for the first time ever: see `sunrise.ts`. Both sides come out to look, and
// find each other: see `sides.ts`. This file is for the rest: the Regular, who
// has left its chair at last and blows its whistle on top of the stair, what all
// of it sounds like, and where to look. Nobody loses hold of their hiker, and
// anybody may look away. It only turns the view once for each thing there is to see.
import * as THREE from "three";
import { clearest } from "../inview.ts";
import { rise, speck } from "../painter.ts";
import type { Light, Now, Stage } from "../painter.ts";
import { overland } from "../parade.ts";
import type { Way } from "../parade.ts";
import { cues, playing } from "../scene.ts";
import type { Play } from "../scene.ts";
import { star } from "../star.ts";
import type { Star } from "../star.ts";
import { REGULAR } from "../thaw/shift.ts";
import { chorus, morning, pea, SLOW } from "./noises.ts";
import { RING } from "./ring.ts";
import { whistle } from "./referee.ts";
import { lamplight } from "./shadow-room.ts";
import { sides } from "./sides.ts";
import { along, holds, spot, TOP } from "./stair.ts";
import { THIN } from "./whole.ts";

/** Where the view is at one time, which way it looks from north by way of east, and how far up, in degrees. */
interface Key { t: number; from: THREE.Vector3; turn: number; up: number }

/** How far above the haze whoever looks is, from 0 on the ground to 1 on top of the Sunstair. */
export const above=({camera,focus}: Pick<Now,"camera" | "focus">)=>Math.max(raised,rise(9,21,Math.max(focus.y,Math.min(camera.position.y,focus.y+3)))*(focus.x<5700 ? 1 : 0));
/** The same for somebody farther down on the stair, whose view the scene has taken up there. */
let raised=0;

/** From high up the haze lies below, and is thin. Nothing is built any farther away for that: see `whole.ts`. */
export function fromAbove(light: Light,high: number): Light {
  if (high<=0) return light;
  const [near,far]=light.haze;
  return {...light,haze:[near+(THIN[0]-near)*high,far+(THIN[1]-far)*high**2],mist:(light.mist ?? 0)*(1-high),reach:far};
}

/** The line that both sides follow begins here, on the open side of the stair, right under whoever stands on top. */
const AROUND=[spot(170,36),spot(78,26),spot(30,21),spot(2,20),spot(-27,10)] as const;
/** Where the Regular comes up, and where it stops, beside the wall on the open side. */
const COMES=[spot(4,1.5),spot(9,1.4),spot(15,1.4),spot(18.9,1.7)] as const, BLOWS=spot(21.2,3), SIZE=2.2;

/** Beside the first turn of the stair's open side, where the view can go down and up without going through the rock. */
const over=(up: number,left: number,y: number)=>{ const {x,z}=spot(up,left); return new THREE.Vector3(x,TOP+y,z); };
/** Where to look at the whistle from, beginning at the head behind it. */
const ASIDE=[[.35,.16,-1.3],[1.3,.2,-.3],[-1.1,.2,-.8],[.5,.25,1.25]].map(([x,y,z])=>new THREE.Vector3(x,y,z));

/** `level` is what a snake moves on, which is water where there is some. `chair` draws the Regular where it usually is. */
export function ending(stage: Stage,level: (x: number,z: number) => number,chair: (now: Now,away: boolean) => void) {
  const {sound,close,glance}=stage, rows=sides(stage,AROUND,level), cue=cues(), all=chorus(), blow=pea(), dawn=morning();
  let who: Star | null=null, way: Way | null=null, next=0, looked="";
  const looks=new THREE.Vector3(), at=new THREE.Vector3(), from=new THREE.Vector3();
  // ---- Through whose eyes ----
  /** The snakes are drawn for these eyes, and not for those that were here before. */
  const eyes=new THREE.PerspectiveCamera(), heads=new THREE.Vector3();
  let side: THREE.Vector3 | null=null, behind: THREE.Vector3 | null=null, stood: { x: number; z: number; turn: number } | null=null, free=1;
  /** Whoever walks, or looks somewhere else, has their own eyes back, until they have stood still for a while. */
  function own({you,camera,dt}: Now): number {
    const way=camera.getWorldDirection(heads), turn=Math.atan2(way.x,way.z);
    const moved=!stood || Math.hypot(you.x-stood.x,you.z-stood.z)>.5 || Math.abs(Math.atan2(Math.sin(turn-stood.turn),Math.cos(turn-stood.turn)))>.12 && !turning;
    if (moved && stood) free=0;
    if (moved || turning) stood={x:you.x,z:you.z,turn};
    turning=Math.max(0,turning-dt);
    free=Math.min(1,free+dt/2.5);
    return free;
  }
  let turning=2;
  /** Where the view is at a time, from one key to the next. `turn` counts from north by way of east, and may go round the long way. */
  function path(keys: readonly Key[],age: number,still: boolean) {
    const next=keys.findIndex(({t})=>t>age), to=keys[next<0 ? keys.length-1 : next]!, was=keys[Math.max(0,(next<0 ? keys.length : next)-1)]!;
    const gone=to===was ? 1 : rise(was.t,to.t,age), share=still ? Number(gone>.5) : gone;
    from.lerpVectors(was.from,to.from,share);
    // Beside a rock as high as this one, the view goes out first and then down, and up before it comes in.
    const falls=was.from.y-to.from.y, part=(age-was.t)/(to.t-was.t);
    if (Math.abs(falls)>8 && !still) {
      const [aside,up]=falls>0 ? [rise(0,.62,part),rise(.14,1,part)] : [rise(.38,1,part),rise(0,.86,part)];
      from.lerpVectors(was.from,to.from,aside).setY(was.from.y-falls*up);
    }
    const turn=THREE.MathUtils.degToRad(was.turn+(to.turn-was.turn)*share), up=THREE.MathUtils.degToRad(was.up+(to.up-was.up)*share);
    at.set(Math.sin(turn)*Math.cos(up),Math.sin(up),-Math.cos(turn)*Math.cos(up)).multiplyScalar(30).add(from);
  }
  /** Which way something is from somewhere. */
  const toward=(t: number,here: THREE.Vector3,there: THREE.Vector3): Key=>{
    const way=there.clone().sub(here), turn=THREE.MathUtils.radToDeg(Math.atan2(way.x,-way.z));
    return {t,from:here,turn:(turn+360)%360,up:THREE.MathUtils.radToDeg(Math.atan2(way.y,Math.hypot(way.x,way.z)))};
  };
  /** What there is to see, one thing after another, for whoever stands still and lets it happen. */
  function watch(now: Now,scene: Play,pair: ReturnType<typeof rows.pair>,high: boolean): boolean {
    raised=0;
    const {age}=scene, {focus,still}=now, whistled=age-scene.since("whistle"), touch=age-scene.since("noses"), sets=age-scene.since("home");
    let share=0;
    const low=level(pair.x,pair.z), noses=new THREE.Vector3(pair.x,low+.3,pair.z);
    if (age>21 && age<sets) side??=clearest(now,noses,[-1,1].map(way=>new THREE.Vector3(pair.x+1.6*way*pair.east.x-.3*pair.east.y,low+.6,pair.z+1.6*way*pair.east.y+.3*pair.east.x))).clone();
    else side=null;
    if (high) {
      const blows=who?.object.visible && who.head.y>20 ? who.head.clone() : over(21.2,3,1.4);
      if (!behind || age<sets-3) behind=clearest(now,BLOWS,[2.5,3.6,1.4].map(left=>over(18.2,left,1.25)));
      const keys: Key[]=[
        // The light goes, and comes back over the whole land, and at the end of it stands the ring.
        {t:1,from:over(19.3,2.6,2.5),turn:102,up:-5},{t:9,from:over(18.6,2.6,2.9),turn:100,up:-4},{t:17,from:over(18.2,2.6,3.4),turn:97,up:3},{t:21.5,from:over(18.2,2.6,3.4),turn:96,up:5},
        // Round by the south, to the sun.
        {t:24.5,from:over(18.4,2.8,2),turn:275,up:15},{t:28.5,from:over(18.4,2.8,1.9),turn:275,up:25},
        // Out over the wall, and down to where both lines come, on either side of the way.
        {t:32,from:over(21.5,8,3),turn:122,up:-24},{t:36,from:over(24,20,-20.5),turn:102,up:-9},{t:43,from:over(19,20,-21.5),turn:99,up:-6},{t:46,from:over(20,12,3.5),turn:140,up:-12},
        // The whistle.
        toward(whistled-1.1,blows.clone().add(ASIDE[0]!),blows),toward(whistled+1.3,blows.clone().add(ASIDE[0]!),blows),
      ];
      // Over the wall and down to them, where all of them rattle.
      const down=[toward(whistled+2.6,over(17,15,3),noses),toward(whistled+4.4,(side ?? noses).clone().add(new THREE.Vector3(0,.35,0)),noses),toward(touch+1.5,side ?? noses,noses),toward(sets-.8,side ?? noses,noses)];
      keys.push(...down);
      // Up again, for the first evening; down, behind those who go after the sun; and up for the last of it.
      const {x,z}=spot(27,19.4), below=new THREE.Vector3(x,level(x,z)+1.5,z);
      keys.push({t:sets+.8,from:over(17,15,3),turn:275,up:2},{t:sets+2.4,from:behind,turn:275,up:3},{t:sets+5.6,from:behind,turn:275,up:2},{t:sets+7.4,from:over(20,15,3),turn:273,up:-6},{t:sets+9.2,from:below,turn:275,up:-2},{t:sets+13.6,from:below,turn:275,up:-2},{t:sets+15.4,from:over(20,15,3),turn:274,up:-2},{t:sets+17.2,from:behind,turn:275,up:2},{t:sets+19.5,from:behind,turn:275,up:2});
      // Nobody turns farther than they have to, but for the one time that is meant.
      for (let i=1;i<keys.length;i++) while (Math.abs(keys[i]!.turn-keys[i-1]!.turn)>180) keys[i]!.turn+=360*Math.sign(keys[i-1]!.turn-keys[i]!.turn);
      path(keys,age,still);
      share=rise(1,2.6,age)*(1-rise(sets+17.6,sets+19.4,age));
    } else {
      // From above one's own head, so that nobody has to look round themselves. And if the lines pass near by, a little nearer to them, and slowly down to two noses.
      const mine=new THREE.Vector3(focus.x,focus.y+1.5,focus.z), close=Math.hypot(pair.x-focus.x,pair.z-focus.z)<90;
      const back=new THREE.Vector3(pair.east.x,0,pair.east.y).multiplyScalar(side && (side.x-pair.x)*pair.east.x+(side.z-pair.z)*pair.east.y>0 ? 1 : -1), 
        // On a phone held upright both lines only fit in from farther away.
        wide=Math.min(1.5,1/Math.min(1,.4+.6*(now.camera as THREE.PerspectiveCamera).aspect)), along=(far: number,up: number)=>noses.clone().addScaledVector(back,far*wide).setY(low+up), beyond=(far: number)=>noses.clone().addScaledVector(back,-far*wide);
      const keys: Key[]=[
        toward(0,mine,at.set(RING.x,RING.y*.8,RING.z)),toward(21.5,mine,at),{t:24.5,from:mine,turn:275,up:16},{t:28.5,from:mine,turn:275,up:20},
        ...close ? [toward(32.5,along(9,3.6),beyond(5)),toward(whistled,along(6.5,2.4),beyond(5)),toward(touch-.5,along(4,1.3),beyond(3)),toward(touch+1.5,side ?? noses,noses),toward(sets-.8,side ?? noses,noses)] : [],
        {t:sets+2.4,from:mine,turn:275,up:4},{t:sets+20,from:mine,turn:275,up:4},
      ];
      for (let i=1;i<keys.length;i++) while (Math.abs(keys[i]!.turn-keys[i-1]!.turn)>180) keys[i]!.turn+=360*Math.sign(keys[i-1]!.turn-keys[i]!.turn);
      path(keys,age,still);
      share=rise(14.5,16.5,age)*(1-rise(sets+17.5,sets+19.5,age))*(close ? 1 : 1-rise(27,29,age)*(1-rise(sets+1,sets+2.6,age)));
    }
    share*=own(now);
    if (still) share=Number(share>.5);
    // In the room under the blank stone there is a lamp, and no sky.
    if (share<=0 || lamplight(now)) return false;
    if (high) raised=share;
    close(at,from,share);
    eyes.copy(now.camera as THREE.PerspectiveCamera,false);
    const looks=eyes.quaternion.clone();
    eyes.position.lerp(from,share);
    eyes.lookAt(at);
    eyes.quaternion.slerpQuaternions(looks,eyes.quaternion.clone(),Math.min(1,share*1.6));
    eyes.updateMatrixWorld();
    return true;
  }
  return (now: Now)=>{
    const scene=playing(now,"sunrise"), {focus,you}=now;
    // It gets up while it is dark. Nobody has ever seen it leave.
    chair(now,Boolean(scene) && scene!.since("hush")>3.2 && scene!.since("back")<1);
    if (!scene) { rows.play(null,now); if (who) { who.leave(); who=null; } looked=""; stood=null; turning=2; free=1; raised=0; return; }
    const high=holds(...along(you.x,you.z)), lines=scene.since("lines"), blown=scene.since("whistle"), noses=scene.since("noses"), home=scene.since("home");
    // ---- What is too small to be seen from here ----
    const pair=rows.pair(focus.x,focus.z), shown=watch(now,scene,pair,high);
    rows.play(scene,shown ? {...now,camera:eyes} : now);
    // ---- The Regular ----
    if (Math.hypot(focus.x-BLOWS.x,focus.z-BLOWS.z)<130) {
      if (!who) {
        // Built as soon as the light goes, because that takes a while.
        who=star(stage,REGULAR,SIZE*1.2);
        const pipe=whistle();
        pipe.scale.setScalar(7);
        pipe.position.set(0,-.16,.33);
        who.wear(pipe);
        way=overland(level,[...COMES.map(({x,z})=>[x,z] as const),[BLOWS.x,BLOWS.z,"coil"]],SIZE);
      }
      const far=2.6+1.25*Math.max(0,lines-4), rest=way!.rests[0]!, come=Math.min(far,rest), there=rise(rest-1.4,rest,come);
      who.object.visible=lines>4 && scene.since("back")<2;
      const puff=rise(-.5,-.1,blown)*(1-rise(1.2,1.7,blown));
      looks.set(BLOWS.x+30,4,BLOWS.z+(noses>0 ? 10 : 4));
      // Once it has blown, it looks at whoever is there. It is as surprised as they are.
      if (blown>7.5 && noses<1.5) looks.set(you.x,focus.y+1.4,you.z);
      if (home>0) looks.set(BLOWS.x-60,24,BLOWS.z-2);
      if (who.object.visible) who.play({way:way!,at:come,neck:.62*there+.12*puff,tail:.3*there,looks:there>.4 ? looks : null,winds:1-.4*there,rattles:rise(.6,.8,blown)*(1-rise(4,5.4,blown)),gape:.12*puff},now);
    }
    // ---- What it sounds like ----
    const {near,much}=rows.loud, east=focus.x-6000;
    cue(scene,"hush",()=>{ sound.hush(scene.lasts-scene.age); sound.rustle(3.6,.09,240); });
    // The light needs a few seconds to draw back, and that is time enough to work out what its coming sounds like.
    const chord=dawn();
    cue(scene,"light",()=>{ if (chord) sound.play(chord,.5,0,0,SLOW); sound.rustle(4,.14,520,Math.max(0,(east+420)/88)); });
    cue(scene,"whistle",()=>sound.play(blow,high ? 1 : .62));
    cue(scene,"whistle",()=>{ sound.play(all,1,-.35); sound.play(all,.85,.35,.013,.94); },.62);
    // While they stand there, somebody always has the last word.
    if (blown<-.8 && near>.05 && now.time>next) { next=now.time+.09+.5*speck(Math.floor(now.time*10),3)*(1.2-much); sound.shake(.05+.13*near*speck(Math.floor(now.time*7),5),1.6*speck(Math.floor(now.time*9),1)-.8,.8+.5*speck(Math.floor(now.time*8),2)); }
    if (noses>1.8 && noses<2.4) cue(scene,"noses",()=>{ sound.tone(660,.5,.05,"sine",880); sound.tone(990,.7,.035,"sine",1320,.12); },1.9);
    // ---- Where to look ----
    const look=(name: string,x: number,z: number,up: number,aside=0)=>{ if (looked===name) return; looked=name; turning=1.8; glance(Math.atan2(you.x-x,you.z-z),up,aside); };
    if (scene.age<4.5) high ? look("back",RING.x,RING.z,-.1) : look("back",you.x-100,you.z-6,.06);
    else if (scene.since("ring")<-4.5) high || look("comes",you.x-100,you.z-8,.12);
    else if (scene.since("ring")<4) look("ring",RING.x,RING.z,high ? .02 : .1);
    else if (lines<-.5) look("sun",you.x-100,you.z-10,.42);
    else if (home<0) { if (high) look("lines",spot(-34,9).x,spot(-34,9).z,-.34,.2); else look("lines",pair.x+30*pair.east.x,pair.z+30*pair.east.y,-.04); }
    else if (scene.since("stars")<0) look("home",you.x-100,you.z-(high ? 2 : 10),high ? -.12 : .03);
    else look("stars",you.x-100,you.z-10,.3);
  };
}
