// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Two places on Umbra where a voice goes further than it should: a canyon that
// gives it back, and two stone seats that hand it across a hundred meters.
// A ring of light goes along with it, so that it can also be followed by eye.
// `server/src/game/voices.rt` says who hears what, and when.
import * as THREE from "three";
import { fading, voices } from "../../voices.ts";
import type { Voice } from "../../voices.ts";
import { rise, speck } from "../painter.ts";
import type { Model, Now, Painter, Stage } from "../painter.ts";
import { layered, lump, put } from "../props.ts";
import { paint } from "./land.ts";
import { cry, heard, shade, X } from "./waves.ts";

/** The far wall of the Long Echo, and how high its words come out. */
const WALL={x:X-70,z:140,up:7};
/** How high the middle of a dish is, how far it is from where people stand, and how long a whisper takes to gather in it. */
const EAR=1.55, DISH=1.35, GATHERS=.5;

// ---- What stands there ----

/** One stone seat: a dish as tall as two people, hollowed as smooth as an egg, with a place worn into its foot. It looks to +x. */
function seat(): THREE.Object3D {
  const one=new THREE.Group(), stone=paint({side:THREE.DoubleSide},1.6), rim=2.1, deep=1.15;
  // The hollow: a part of a ball, a little rough outside and smooth inside.
  const dish=(size: number,rough: number,low: number,high: number)=>{
    const shape=new THREE.SphereGeometry(size,40,22,0,2*Math.PI,0,1.12).rotateZ(Math.PI/2), at=shape.attributes.position!, shades=new Float32Array(3*at.count), dark=new THREE.Color(low), pale=new THREE.Color(high), shade=new THREE.Color();
    for (let i=0;i<at.count;i++) {
      const y=at.getY(i), z=at.getZ(i), out=1+rough*(speck(Math.round(y*5),Math.round(z*5))-.5);
      at.setXYZ(i,(at.getX(i)+size*.44)*out*deep,y*out,z*out);
      // Rings, where it was turned. Nobody knows on what.
      const round=Math.hypot(y,z);
      shade.copy(dark).lerp(pale,.5+.32*Math.sin(round*17)*(rough ? .3 : 1)+.25*(y/size));
      shades.set([shade.r,shade.g,shade.b],3*i);
    }
    shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
    shape.computeVertexNormals();
    return shape;
  };
  put(one,dish(rim,0,0x6f6783,0xc8bfd6),stone,.25,1.75,0);
  put(one,dish(rim*1.07,.09,0x4a4560,0x837a96),stone,.06,1.75,0);
  // The place to sit, worn by more people than live here.
  put(one,layered(new THREE.CylinderGeometry(.92,1.12,.52,26,3),[0x5c5674,0x7d7591,0x8f87a3],.17,4),paint(),.42,.2,0).scale.z=1.25;
  put(one,new THREE.SphereGeometry(.62,20,10,0,2*Math.PI,0,Math.PI/2).scale(1,.12,1.1),heard(0xb9afc9,{roughness:.45},1.4),.52,.43,0);
  for (let i=0;i<9;i++) {
    const turn=i*2.4, out=1.5+1.1*speck(i,2);
    put(one,lump(.16+.2*speck(i,3),i+40,.3,1),heard([0x5c5674,0x766e8c,0x8d849f][i%3]!),-.4+out*Math.cos(turn)*.8,.04,out*Math.sin(turn));
  }
  return one;
}

/** One buttress of the canyon: old rock in layers, leaning in a little, with ledges where sound can sit down. */
const wall=(seed: number): Model=>()=>{
  const one=new THREE.Group(), tall=[11,13.5,9.5][seed-1]!, shape=new THREE.CylinderGeometry(2.7,4.1,tall,13,16), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), turn=Math.atan2(x,z), up=y/tall+.5;
    const ledge=1+.13*Math.sign(Math.sin(up*tall*1.25+seed*2+.5*Math.sin(turn*3)))+.24*(speck(Math.round(turn*3)+9,seed)-.5)+.1*(speck(Math.round(turn*5),Math.round(up*9)+seed)-.5);
    at.setXYZ(i,x*ledge,y+(up>.98 ? 1.1*(speck(Math.round(turn*2)+5,seed+3)-.5) : 0),z*ledge);
  }
  shape.computeVertexNormals();
  put(one,layered(shape,[0x3f3a54,0x57506e,0x4a4560,0x6f6783,0x524b69,0x7f7694],.62,seed),paint({flatShading:true},1.3),0,tall/2-.6,0);
  // What has come off it, at its foot.
  for (let i=0;i<6;i++) {
    const turn=i*1.9+seed, out=3.6+1.1*speck(i,seed);
    put(one,lump(.3+.5*speck(i,seed+4),i+seed*20,.3,1),heard([0x57506e,0x6f6783,0x4a4560][i%3]!,{},1.3),out*Math.sin(turn),.1,out*Math.cos(turn));
  }
  return one;
};

export const carriers: Painter["models"]={"whisper-seat":seat,"echo-wall":[wall(1),wall(2),wall(3)]};

// ---- A voice on its way ----

/** How each phrase goes, without a word of it: a few notes, down at the end, or up if it is not sure. */
function speak(stage: Stage,{words,beats}: Voice,loud: number,low=1) {
  const asks=words.endsWith("?");
  for (let i=0;i<beats;i++) {
    const last=i===beats-1, hz=low*(196+26*(speck(words.length,i)-.5)*2);
    stage.sound.tone(hz,last ? .34 : .17,loud,"triangle",hz*(last ? asks ? 1.5 : .8 : 1.04),.21*i);
  }
}
/** The same without a voice, only breath. */
function breathe(stage: Stage,{beats}: Voice,loud: number) {
  for (let i=0;i<beats+1;i++) stage.sound.rustle(.13,loud*(1-.12*i),2300+900*speck(i,beats),.17*i);
}

/** Three rings, one behind the other, as wide as they are told to be. */
function pulse() {
  const one=new THREE.Group(), rings=[1,.55,.3].map(bright=>{
    const look=new THREE.MeshBasicMaterial({color:0xd3e9ff,transparent:true,depthWrite:false,fog:false}), ring=new THREE.Mesh(new THREE.TorusGeometry(1,.03,6,56),look);
    ring.renderOrder=3;
    one.add(ring);
    return {ring,look,bright};
  });
  one.visible=false;
  return {one,show(at: { x: number; y: number; z: number },turn: number,wide: number,strong: number,apart: number) {
    one.visible=strong>.01;
    one.position.set(at.x,at.y,at.z);
    one.rotation.y=turn;
    rings.forEach(({ring,look,bright},i)=>{
      ring.position.z=-apart*i;
      ring.scale.set(wide*(1-.1*i),wide*(1-.1*i),1+wide*.4);
      look.opacity=strong*bright;
    });
  }};
}

/** Show every voice that is under way. It runs for each frame. */
export function carryVoices(stage: Stage) {
  const {group,height}=stage, pulses=Array.from({length:4},pulse);
  group.add(...pulses.map(({one})=>one));
  const begun=new WeakMap<Voice, string>();
  /** Something that happens once for each voice. */
  const once=(voice: Voice,name: string,happens: () => void)=>{
    const done=begun.get(voice) ?? "";
    if (done.includes(name)) return;
    begun.set(voice,done+name);
    happens();
  };
  return (now: Now)=>{
    const strong=.62+.3*shade(now), here=voices.filter(one=>one.world==="umbra" && one.how!=="lamp"), {focus,still}=now;
    const close=(x: number,z: number,far: number)=>Math.max(0,1-Math.hypot(focus.x-x,focus.z-z)/far);
    pulses.forEach(({one,show},i)=>{
      const voice=here[here.length-1-i];
      one.visible=false;
      if (!voice) return;
      const {from,to,age,after,how}=voice, out=age/after;
      if (how==="whisper") {
        once(voice,"a",()=>{ if (close(from.x,from.z,14)+close(to.x,to.z,12)>0) stage.sound.hush(after+2); if (!voice.waited) breathe(stage,voice,.09*close(from.x,from.z,14)); });
        // It gathers in one dish, right in front of whoever said it, and then goes, over their head, into the other.
        const share=voice.waited ? 1 : Math.min(1,Math.max(0,age-GATHERS)/(after-GATHERS)), deep=Math.sign(to.x-from.x)*DISH;
        const x=from.x-deep+(to.x-from.x+2*deep)*share, z=from.z+(to.z-from.z)*share;
        voice.at??=new THREE.Vector3(to.x+deep,height(to.x,to.z)+1.9,to.z);
        if (!voice.waited) once(voice,"c",()=>cry(from.x-deep,from.z,5,.5));
        if (age>=after) once(voice,"b",()=>{ breathe(stage,voice,.12*close(to.x,to.z,12)); cry(to.x,to.z,7,.7); });
        // For those who asked for less motion, it leaves one seat, and is in the other.
        const shown=still && !voice.waited ? out<.4 ? {x:from.x-deep,z:from.z} : {x:to.x+deep,z:to.z} : {x,z};
        const gone=age<after ? 1 : fading(age-after);
        if (voice.waited && age<after) return;
        // It is narrow where it is said, and where it is heard, and wide between.
        const wide=.35+.3*Math.min(1,age/GATHERS)+.75*Math.sin(Math.PI*share)+(age>after ? .9*(1-gone) : 0);
        show({...shown,y:height(shown.x,shown.z)+EAR},Math.atan2(to.x-from.x,to.z-from.z),wide,strong*gone,still ? 0 : .8);
        return;
      }
      // An echo goes to the wall, and is back when `after` has gone. The late one only comes back.
      const late=voice.words.endsWith("?"), far=late ? Math.max(0,1-out) : 1-Math.abs(1-2*Math.min(1,out));
      voice.at??=new THREE.Vector3(WALL.x,height(WALL.x,WALL.z)+WALL.up,WALL.z-4);
      // Whoever shouts would like to hear what comes of it.
      once(voice,"a",()=>{ if (close(from.x,from.z,60)>0) stage.sound.hush(after+2); if (!late) speak(stage,voice,.1*close(from.x,from.z,60)); });
      if (late || out>=.5) once(voice,"b",()=>{ cry(WALL.x,WALL.z-3,34,late ? .7 : 1,"echo"); speak(stage,voice,.018); });
      if (out>=1) once(voice,"c",()=>{ speak(stage,voice,late ? .07 : .05,.94); cry(from.x,from.z,14,.5,"echo"); });
      const x=from.x+(WALL.x-from.x)*far, z=from.z+(WALL.z-from.z)*far, back=late || out>.5;
      const seen=still ? out<.3 || out>1 ? from : {x:WALL.x,z:WALL.z-3} : {x,z}, gone=out<1 ? 1 : fading(age-after);
      // In the dark it draws the walls that it passes. Glass answers a shout, but not the echo of one.
      for (let k=1;k<8;k++) if (k!==4 && out>=k/8 && !late) once(voice,String(k),()=>k<4 ? cry(x,z,17,.8) : cry(x,z,17,.45,"echo"));
      // It fills the canyon from side to side, and comes back weaker than it went.
      const wide=out<1 ? 1.2+3.9*rise(0,.16,Math.min(late ? 1 : out,1-out)) : 1.2+2*(1-gone);
      show({x:seen.x,y:height(seen.x,seen.z)+2.4,z:seen.z},Math.atan2(WALL.x-from.x,WALL.z-from.z)+(back ? Math.PI : 0),wide,strong*gone*(late ? .6 : back ? .75 : 1),still ? 0 : 1.7);
    });
  };
}
