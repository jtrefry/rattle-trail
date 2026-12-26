// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The biggest moment of the game, as it sounds and as it is seen. Somebody
// pushes the last server in. The whole hall goes out, one long breath of all
// its fans at once, and then it wakes: rack after rack, each with the weight
// of a door, away to both sides and down into the ground.
import * as THREE from "three";
import { rise, speck, WORKED_RATE } from "../painter.ts";
import type { Now, Sound, Stage } from "../painter.ts";
import type { Play } from "../scene.ts";
import { SLOT_HIGH } from "./racks.ts";
import { reached, WIDE } from "./wave.ts";

type Samples=Float32Array<ArrayBuffer>;
/** Work out a sound of so many seconds, and make it as loud as it can be. */
function work(seconds: number,at: (t: number,i: number) => number): Samples {
  const all=new Float32Array(Math.round(seconds*WORKED_RATE));
  let most=.001;
  for (let i=0;i<all.length;i++) { all[i]=at(i/WORKED_RATE,i); most=Math.max(most,Math.abs(all[i]!)); }
  // The end of it goes out gently, so that nothing clicks.
  const last=Math.min(all.length,WORKED_RATE*.05);
  for (let i=0;i<all.length;i++) all[i]=all[i]!/most*Math.min(1,(all.length-i)/last);
  return all;
}
const round=(turns: number)=>Math.sin(2*Math.PI*turns);
/** Noise that has lost what is above `share` of it: 1 is all of it. */
function dull(share: () => number,from: number) {
  let held=0;
  return (i: number)=>held+=(2*speck(i,from)-1-held)*share();
}

/** How the steel of a rack rings: how high, how loud, and how soon it ends. */
const RINGS=[[212,.2,12],[347,.2,13],[561,.3,14],[934,.32,16],[1487,.27,20],[2310,.18,27]] as const;
/** A rack that comes on: a switch as big as a hand, and the floor under it. */
function thud(far: boolean) {
  const noise=dull(()=>far ? .06 : .7,far ? 31 : 11), echo=new Float32Array(Math.round(WORKED_RATE*.19));
  return work(far ? 2.2 : .9,(t,i)=>{
    // A low note that falls as it goes out.
    const low=round(38*t+(far ? 2.2 : 3.4)*(1-Math.exp(-t*17)))*Math.exp(-t*(far ? 3.2 : 6));
    // Then the switch itself, twice, and the breath of the first air. A small speaker plays no low note, so this part has to carry it alone there.
    const click=noise(i)*(far ? .9*Math.exp(-t*20) : 2.1*Math.exp(-t*70)+1.6*Math.exp(-Math.abs(t-.052)*90)+.5*rise(.05,.22,t)*Math.exp(-t*5));
    const metal=far ? 0 : RINGS.reduce((sum,[hz,loud,ends])=>sum+loud*round(hz*t)*Math.exp(-t*ends),0);
    // The hall gives it back, a little duller each time.
    const k=i%echo.length, back=echo[k]!, one=low+click+metal;
    echo[k]=one*.3+back*(far ? .55 : .34);
    return one+back*.8;
  });
}

/** Every fan runs down at once. */
function out() {
  let sinks=1, turns=0;
  const noise=dull(()=>.32*sinks+.01,17);
  return work(2.4,(t,i)=>{
    sinks=Math.exp(-t*1.9);
    turns+=(26+190*sinks)/WORKED_RATE;
    return (.5*round(turns)+.3*round(turns*2.01)+.2*round(turns*3.02)+.8*noise(i))*Math.exp(-t*1.1)+1.3*round(41*t+2.6*(1-Math.exp(-t*15)))*Math.exp(-t*4.5);
  });
}

/** And they all start again, from far below. */
function up() {
  let comes=0, turns=0;
  const noise=dull(()=>.02+.34*comes,23);
  return work(8,(t,i)=>{
    comes=rise(0,4.6,t);
    turns+=(29+58.3*comes)/WORKED_RATE;
    return (.75*round(turns)+.4*round(turns*1.5)+.2*round(turns*2)+.26*round(turns*6)+.22*round(turns*9.02)+.16*round(turns*12.03)+1.1*noise(i))*(.12+.88*comes)*(1-rise(5.4,8,t));
  });
}

/** What it says when everything is on: one wide chord, low to high, as the ring hums. */
function whole() {
  const notes=[[87.31,.9],[130.81,.5],[174.61,.6],[261.63,.34],[349.23,.3],[440,.24],[523.25,.16],[698.46,.12]] as const;
  return work(6,t=>notes.reduce((sum,[hz,loud],k)=>{
    const from=t-.05*k;
    return from<0 ? sum : sum+loud*(round(hz*from)+.4*round(hz*1.003*from))*Math.min(1,from*14)*Math.exp(-from*(.55+.09*k));
  },0));
}

interface Set { near: Samples; far: Samples; out: Samples; up: Samples; whole: Samples }
let worked: Set | null=null;
/** It takes a moment to work them out, so ask for it before they are needed. */
export const ready=()=>worked??={near:thud(false),far:thud(true),out:out(),up:up(),whole:whole()};

/** How it is heard. Call this for each frame, with the ending if there is one, and with how far somebody here has pushed, from 0 to 1. */
export function waking(sound: Sound) {
  const seen=new THREE.Vector3();
  let begun=false, next=0, last=0, sung=false, scraped=0;
  return (now: Now,ending: Play | null,pushed: number)=>{
    if (pushed>0 && pushed<1) {
      ready();
      // Metal on metal, the whole way in.
      if (pushed-scraped>.045 || pushed<scraped) {
        scraped=pushed;
        sound.rustle(.14,.09+.08*pushed,620+900*pushed);
        sound.tone(62+30*pushed,.2,.05,"sawtooth",58+30*pushed);
      }
    } else scraped=0;
    if (!ending) { begun=sung=false; next=0; return; }
    const {near,far,out,up,whole}=ready(), runs=ending.since("lights"), away=Math.abs(now.focus.x-ending.x), loud=1/(1+Math.max(0,away-9)/16);
    // Which way is it from here to the racks on the east side: to the right, or to the left?
    now.camera.getWorldDirection(seen);
    const east=-seen.z;
    if (!begun) {
      begun=true;
      // Whoever comes late has missed the beginning.
      if (ending.age<1.2) {
        sound.hush(ending.lasts-4);
        sound.play(near,.95*loud,0,0,.86);
        sound.play(out,.6*loud,0,.05);
      } else if (runs>0) next=Math.floor(reached(runs)/WIDE);
      if (ending.since("name")>1) sung=true;
    }
    // One rack after another, to both sides at once. When they come faster than anybody can count, only some of them are heard.
    while (runs>0 && reached(runs)>next*WIDE && next<150) {
      const gone=next*WIDE, share=gone/(gone+7), deep=1-.5*rise(0,75,gone), closer=1/(1+gone/11);
      if (next===0) { sound.play(near,.85*loud,0,0,1.06); sound.play(up,.42*loud); }
      else if (runs-last>.12) {
        last=runs;
        for (const side of [-1,1]) {
          const pan=side*east*Math.min(.9,share*1.3), late=side<0 ? 0 : .021;
          sound.play(near,.52*loud*closer,pan,late,deep*(1+.03*side));
          sound.play(far,.36*loud*share*(1-.5*rise(60,120,gone)),pan,late+.03,deep*1.1);
        }
      }
      next++;
    }
    if (next===0) last=0;
    if (!sung && ending.since("name")>0) { sung=true; sound.play(whole,.55*loud); sound.play(far,.6*loud,0,0,.6); }
  };
}

const at=new THREE.Vector3(), from=new THREE.Vector3(), other=new THREE.Vector3(), turned=new THREE.Vector3();
/**
 * What the player sees of it who has done it. Their own back would hide the
 * slot, so the camera comes round to the side: first to the slot, then down the
 * hall as it wakes, then to the name and to whoever reads it, and at last to
 * something at the next rack that has noticed.
 */
export function watching(stage: Stage,slot: { x: number; z: number },snake: { x: number; z: number }) {
  let near=0;
  return (now: Now,ending: Play | null,pushed: number)=>{
    const {you,dt}=now, mine=ending ? ending.mine : pushed>0, beside=mine && Math.hypot(you.x-slot.x,you.z-slot.z)<5;
    const over=ending ? ending.since("eye")-5.2 : -1;
    near+=((beside && over<0 ? 1 : 0)-near)*(1-Math.exp(-dt*(near>.98 || !beside ? 2.4 : 3.2)));
    if (near<.004) { near=0; return; }
    // An upright screen shows less to each side, so it stands farther back, and chooses.
    const tall=innerWidth<innerHeight, back=tall ? 1.4 : 1;
    // The slot, and whoever pushes, from beside them.
    at.set(slot.x+.05,SLOT_HIGH+.12,slot.z+.32); from.set(slot.x+1.25*back,SLOT_HIGH+.62,slot.z+.85*back);
    if (ending) {
      const go=(share: number,x: number,y: number,z: number,fx: number,fy: number,fz: number)=>{ at.lerp(other.set(x,y,z),share); from.lerp(turned.set(fx,fy,fz),share); };
      const lights=ending.since("lights"), name=ending.since("name"), reads=ending.since("reads"), nod=ending.since("nod"), eye=ending.since("eye");
      // Down the hall. The floor shows it too.
      go(rise(-.9,.5,lights),slot.x+9,1.25,-.5,slot.x-2.6,1.75,1.7);
      // Up to the name.
      go(rise(-1.1,.3,name),slot.x+.02,1.47,slot.z,slot.x+.15,1.56,slot.z+1.2*back);
      // Room for the robot on one side, that has come to read it, and for its owner on the other.
      go(rise(-.3,1.6,reads),slot.x+(tall ? -.72 : 0),1.2,slot.z+.6,slot.x+(tall ? .5 : .1),1.6,slot.z+(tall ? 4.9 : 4.2));
      // It turns round to them.
      go(rise(-.2,1.1,nod),slot.x-(tall ? 1.12 : .75),.98,slot.z+1.1,slot.x+(tall ? .1 : .55),1.4,slot.z+3.5);
      go(rise(-.4,1,eye),snake.x-.05,1.12,snake.z+.32,snake.x-.62*back,1.36,snake.z+1.25*back);
    }
    stage.close(at,from,near*near*(3-2*near));
  };
}
