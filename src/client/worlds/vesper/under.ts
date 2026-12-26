// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Who lives under the Listening Ice. Three singers, of whom nobody has ever
// seen more than their lights, and one that is a good deal larger, and curious.
// `server/src/game/worlds/vesper/ice.rt` says how loud they sing, what the ice
// taps, and when somebody looks up.
import * as THREE from "three";
import { taps, waits } from "../../beat.ts";
import { rise, speck, WORKED_RATE } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { cues, playing } from "../scene.ts";
import { LIGHTS } from "./ice.ts";
import type { Ice } from "./ice.ts";

/** Where the singers begin in the server's list of creatures, and how many lights each has. */
const FIRST=8, SINGERS=3, EACH=5;
/** The last light answers whoever taps. */
const KNOCK=LIGHTS-1;
const TINTS=[new THREE.Color(.10,.85,1),new THREE.Color(.16,1,.62),new THREE.Color(.42,.55,1)];
const WARM=new THREE.Color(.30,1,.80);
/** One song each, a fifth or a fourth apart, so that whoever sings over another fits it. */
const NOTES=[196,146.8,261.6];

/** A long note that slides, swells and trembles, as it comes through water and a meter of ice. */
function song(hz: number,seed: number) {
  const long=3.6, samples=new Float32Array(Math.round(long*WORKED_RATE));
  let turn=0, over=0;
  for (let i=0;i<samples.length;i++) {
    const t=i/WORKED_RATE, part=t/long;
    // Up a little, and then a slow fall, with a curl at the end.
    const bend=1+.12*Math.sin(Math.PI*Math.min(1,part*2.4))-.22*rise(.35,.9,part)+.10*rise(.88,1,part), shake=1+.006*Math.sin(t*(29+3*seed))*rise(.2,.6,part);
    turn+=2*Math.PI*hz*bend*shake/WORKED_RATE;
    over+=2*Math.PI*hz*2.01*bend/WORKED_RATE;
    const swell=rise(0,.22,part)*(1-rise(.62,1,part));
    samples[i]=swell*(.62*Math.sin(turn)+.20*Math.sin(over)*(1-part)+.07*Math.sin(3*turn));
  }
  return samples;
}
/** The sound of a lake: a crack runs through the ice, and its high notes arrive first. */
function ping(seed: number) {
  const long=.7, samples=new Float32Array(Math.round(long*WORKED_RATE));
  let turn=0;
  for (let i=0;i<samples.length;i++) {
    const t=i/WORKED_RATE;
    turn+=2*Math.PI*(150+(2600+400*seed)*Math.exp(-t*24))/WORKED_RATE;
    samples[i]=.8*Math.sin(turn)*Math.exp(-t*6.5)*Math.min(1,t*600);
  }
  return samples;
}

export function under(stage: Stage,ice: Ice,middle: { x: number; z: number }) {
  const {sound}=stage, cue=cues(), songs=NOTES.map(song), pings=[ping(0),ping(1)];
  const bodies=Array.from({length:SINGERS},()=>({x:middle.x,z:middle.z,way:0,sings:-9,next:0}));
  let clock=0, gather=0, near=0, first=true, seen=new Set<number>(), tapped=taps(), knocked=-9, flash=0;
  let told=-1, begins=0, beat=0, quietly=0;
  let blink=3, here=false;
  const eye={x:0,z:0,deep:3,open:0,east:0,south:0};

  /** From -1 on the left to 1 on the right of the camera. */
  const side=(now: Now,x: number,z: number)=>{
    const at=now.camera.matrixWorld.elements, dx=x-at[12]!, dz=z-at[14]!, away=Math.max(1,Math.hypot(dx,dz));
    return THREE.MathUtils.clamp((dx*at[0]!+dz*at[2]!)/away,-1,1)*.8;
  };
  /** One beat, from below or from somebody's knuckles. */
  function knock(now: Now,x: number,z: number,below: boolean,loud=1) {
    const near=1-rise(4,34,Math.hypot(now.focus.x-x,now.focus.z-z));
    if (near<=0) return;
    sound.tone(below ? 92 : 168,.30,.20*loud*near,"sine",below ? 58 : 96);
    sound.rustle(.05,.10*loud*near,below ? 420 : 1500);
    ice.ring(x,z,below ? .75*loud : 1);
  }

  return (now: Now)=>{
    clock+=now.dt;
    const {there,focus}=now, away=Math.hypot(focus.x-middle.x,focus.z-middle.z);
    if (away>150) return;
    const loud=there.marks.find(one=>one.kind==="singing")?.value ?? 1, scene=playing(now,"listener"), crouched=now.you.stance==="crouch" || now.you.stance==="coil";
    // They come to whoever creeps out over them and keeps low.
    const wanted=!scene && crouched && away<38 && loud>.9 ? 1 : 0;
    gather+=THREE.MathUtils.clamp(wanted-gather,-now.dt/3,now.dt/9);
    near+=((away<90 ? 1 : 0)-near)*Math.min(1,now.dt);

    const hush=scene ? 1-rise(0,2.5,scene.age)*(1-rise(scene.lasts-3,scene.lasts,scene.age)) : 1;
    bodies.forEach((body,i)=>{
      const at=there.creatures[FIRST+i];
      if (!at) return;
      const round=clock*.35+i*2.09, goal={x:THREE.MathUtils.lerp(at[0],focus.x+2.3*Math.sin(round),gather*.94),z:THREE.MathUtils.lerp(at[1],focus.z+2.3*Math.cos(round),gather*.94)};
      const dx=goal.x-body.x, dz=goal.z-body.z, gone=Math.hypot(dx,dz);
      if (first || gone>25) { body.x=goal.x; body.z=goal.z; }
      else {
        const step=Math.min(1,now.dt*.8);
        if (gone>.05) { const way=Math.atan2(dx,dz), turn=Math.atan2(Math.sin(way-body.way),Math.cos(way-body.way)); body.way+=turn*Math.min(1,now.dt*1.4); }
        body.x+=dx*step; body.z+=dz*step;
      }
      if (clock>body.next) {
        const waits_=2.4+3.8*speck(Math.floor(clock*7),i);
        body.next=clock+waits_;
        const reach=1-rise(10,88,Math.hypot(focus.x-body.x,focus.z-body.z)), much=.30*loud*hush*reach*(crouched && away<40 ? 1.35 : 1);
        if (much>.01) {
          body.sings=clock;
          sound.play(songs[i]!,much,side(now,body.x,body.z),0,[1,.8908,1.1225][Math.floor(3*speck(Math.floor(clock*3),i+9))]);
          // Whoever is nearest answers.
          bodies[(i+1)%SINGERS]!.next=Math.min(bodies[(i+1)%SINGERS]!.next,clock+1.5);
        }
      }
      const age=clock-body.sings, voice=rise(0,.5,age)*(1-rise(1.8,3.4,age));
      for (let k=0;k<EACH;k++) {
        // The lights run back along it, a little after one another, and none of it is ever clear.
        const back=.55*k, sway=.22*Math.sin(clock*1.5-k*.9+i)*(now.still ? 0 : 1), x=body.x-Math.sin(body.way)*back+Math.cos(body.way)*sway, z=body.z-Math.cos(body.way)*back-Math.sin(body.way)*sway;
        const pulse=.75+1.7*voice*(.5+.5*Math.sin(clock*5-k*1.1)), size=(k===0 ? 1 : .62-.09*k)*(.10+.16*gather);
        ice.light(i*EACH+k,x,z,2.9-1.1*gather+.5*i+1.6*(1-loud),size*pulse*(.04+.96*loud)*hush,TINTS[i]);
      }
    });
    first=false;
    // The lake itself talks now and then.
    if (near>.5 && clock>quietly) {
      quietly=clock+9+22*speck(Math.floor(clock),5);
      if (clock>12) { const turn=6.28*speck(Math.floor(clock),6); sound.play(pings[Math.floor(clock)%2]!,.10*(1-rise(20,90,away)),Math.sin(turn)*.7,0,.8+.5*speck(Math.floor(clock),7)); }
    }

    // ---- The beat ----
    flash=Math.max(0,flash-now.dt*3.2);
    const act=there.acts.find(one=>one.what==="beat");
    if (taps()!==tapped) { tapped=taps(); knocked=clock; if (act) knock(now,focus.x,focus.z,false); begins=clock+3.4; beat=0; }
    for (const mark of there.marks) if (mark.kind==="beat" && !seen.has(mark.which)) {
      seen.add(mark.which);
      // Their own they have heard already.
      if (Math.hypot(mark.x-now.you.x,mark.z-now.you.z)>.8) knock(now,mark.x,mark.z,false,.8);
    }
    if (seen.size>200) seen=new Set([...seen].slice(-40));
    if (act && !scene) {
      if (act.value!==told) { told=act.value; begins=clock+(clock-knocked<3 ? 1.3 : .7); beat=0; }
      const all=waits(act.value);
      if (clock>=begins) {
        const at=all.slice(0,beat).reduce((sum,one)=>sum+one,0);
        if (clock>=begins+at) {
          knock(now,focus.x+.35,focus.z+.2,true,.9);
          flash=1;
          beat++;
          if (beat>all.length) { beat=0; begins=clock+4.2; }
        }
      }
    } else told=-1;
    if (!scene) ice.light(KNOCK,focus.x+.35,focus.z+.2,1.5,.55*flash,WARM);

    // ---- And somebody comes to see who that is ----
    if (!scene) { cue(null,"",()=>{}); if (here) { here=false; eye.open=0; ice.watch(eye); ice.pass(0,0,4,0,0); for (let i=0;i<LIGHTS;i++) ice.light(i,0,0,3,0); } return; }
    here=true;
    // It comes up in front of them and not below, or they would sit on it.
    const x=scene.x+.12, z=scene.z+1.2, {age}=scene, comes=scene.since("eye"), adds=scene.since("ninth"), sinks=Math.max(0,scene.since("sinks"));
    cue(scene,"rolls",()=>{ sound.hush(scene.lasts-age); sound.tone(44,6.5,.30,"sine",33); sound.rustle(6,.10,90); });
    for (const [i,at] of [.6,1.7,2.3,3.6,4.4].entries()) cue(scene,"rolls",()=>sound.play(pings[i%2]!,.20,[-.7,.5,-.2,.8,-.5][i],0,.6+.12*i),at);
    cue(scene,"eye",()=>{ sound.tone(65.4,5,.16,"sine",73.4); sound.tone(98,5,.08,"sine",110,.6); });
    cue(scene,"ninth",()=>{ knock(now,x,z,true,1.6); sound.tone(49,2.4,.34,"sine",36); ice.ring(x+.01,z,1); });
    cue(scene,"sinks",()=>{ sound.tone(73.4,5,.14,"sine",41); sound.rustle(5,.06,110); });
    // Before anything else the whole length of it goes by below, turns over, and stops with its head under them. It takes its time.
    const passes=THREE.MathUtils.clamp(age/7,0,1), stays=rise(0,1.6,age)*(1-rise(1,6,sinks)), goes=15*(1-passes)**2-11*rise(0,7,sinks);
    ice.pass(x-4.9-goes,z+.05,3.3-1.5*rise(0,5,comes)+2.6*rise(0,6,sinks),stays,-2.6*(1-rise(.4,6.6,age))+.10*Math.sin(clock*.5)+1.2*rise(0,6,sinks));
    for (let i=0;i<LIGHTS;i++) ice.light(i,x,z,3,0);
    const lid=rise(0,1.6,comes)*(1-rise(.2,1.8,sinks));
    blink-=now.dt;
    if (blink<-.24) blink=2.2+3*speck(Math.floor(clock*3),8);
    const shut=blink<0 && comes>2 ? 1-Math.abs(blink+.12)/.12 : 0;
    // It looks at whoever is there, and then all over their face.
    const dx=now.camera.position.x-x, dz=now.camera.position.z-z, far=Math.max(.8,Math.hypot(dx,dz)), roams=now.still ? 0 : .28*Math.sin(clock*.9)*Math.sin(clock*.37);
    Object.assign(eye,{x,z,deep:.42+2.4*(1-rise(0,4,comes))+2.6*rise(0,5,sinks),open:Math.max(0,lid*(1-shut)*(1+.12*rise(0,.3,adds)*(1-rise(.6,1.6,adds)))),east:dx/far*.75+roams,south:dz/far*.75-roams*.6});
    ice.watch(eye);
    if (scene.mine) {
      // First from high up, so that all of it goes by below. Then down to its eye, and up again when it leaves.
      const share=rise(.3,2.2,age)*(1-rise(scene.lasts-2.5,scene.lasts-.2,age)), low=rise(5.2,8,age)*(1-rise(0,3,sinks)), high=1-low;
      stage.close(new THREE.Vector3(x-2.2*high,0,z-.3*high),new THREE.Vector3(x+.25-1.2*high,1.15+4.6*high,z+.85+4.4*high),share);
    }
  };
}
