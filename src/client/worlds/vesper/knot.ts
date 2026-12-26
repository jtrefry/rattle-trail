// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A leaf from the bright side and a mitten from the dark one, tied to a stone
// where they meet. Whoever tied them had no hands, and took all evening over it.
// The harder somebody pulls, the closer the two of them get. Both keep a little
// light of their own, so they can be found in the dark.
import * as THREE from "three";
import { cord } from "../loft.ts";
import { phone, rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { matte, put, rock } from "../props.ts";
import { clearest } from "../inview.ts";
import { cues, playing } from "../scene.ts";
import { stony } from "../clad.ts";
import { mitten, yarn } from "../valley/wool.ts";
import { lit } from "./mittens.ts";
import { looseSail, picked } from "./sails.ts";

/** Where the stone stands, as on the server. Its flat side looks south, to whoever comes from the trail. */
const X=6196, Z=-15;
/** The middle of the knot: how high, and how far in front of the middle of the stone. */
const HIGH=.92, FRONT=.3;
const RED=0xb0322b, STEM=0x5c4a5e;

/** One of the two threads of the knot. Each goes five times over and under the other, so neither can leave first. */
function thread(which: 0 | 1) {
  const points=Array.from({length:120},(_,i)=>{
    const t=2*Math.PI*i/120, wave=5*t+which*Math.PI, out=.092+.04*Math.cos(wave);
    return new THREE.Vector3(out*Math.sin(3*t),out*Math.cos(3*t),.02*Math.sin(wave));
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),phone ? 150 : 300,.0105,phone ? 5 : 8,true);
}

/** Old frost lies on it, so it is paler than the rock that it is a piece of. */
function pale(shape: THREE.BufferGeometry,much: number) {
  const at=shape.attributes.position!, shades=shape.attributes.color!;
  for (let i=0;i<at.count;i++) { const more=much*(1+.9*rise(.5,1.35,at.getY(i))); shades.setXYZ(i,.92*more*shades.getX(i),.96*more*shades.getY(i),1.08*more*shades.getZ(i)); }
  return shape;
}

/** The stone, for the crowd of things that stand about. What hangs on it moves, and is below. */
export function stake() {
  const one=new THREE.Group(), look=stony("vesper-rock",{size:1.5,deep:1.2,black:.3});
  const shape=pale(rock(.5,23,{color:0xffffff,top:0xffffff,cut:.7,detail:phone ? 3 : 4}).scale(.82,1.5,.52).translate(0,.62,0),2.1), at=shape.attributes.position!;
  put(one,shape,look);
  put(one,pale(rock(.2,29,{color:0xffffff,top:0xffffff,detail:2}),2),look,.5,.03,.24);
  /** How far the stone reaches at the height of the knot, this way round. */
  const girth=(turn: number)=>{
    let most=.1;
    for (let i=0;i<at.count;i++) {
      const x=at.getX(i), z=at.getZ(i);
      if (Math.abs(at.getY(i)-HIGH)<.09) most=Math.max(most,x*Math.sin(turn)+z*Math.cos(turn));
    }
    return most;
  };
  // Red thread, three times round it, and tight.
  const round=Array.from({length:91},(_,i)=>{ const t=2*Math.PI*3*i/90, out=girth(t)+.004; return new THREE.Vector3(out*Math.sin(t),HIGH+.03*(i/90-.5)*3+.008*Math.sin(3*t),out*Math.cos(t)); });
  put(one,cord(round,.009,{steps:phone ? 90 : 180,around:5}),matte(RED,{roughness:1}));
  one.userData.fixed=true;
  return one;
}

export function knot({group,height,close,sound}: Stage) {
  const all=new THREE.Group(), wool=matte(RED,{roughness:1,emissive:RED,emissiveIntensity:.2}), stem=matte(STEM,{roughness:.7,emissive:STEM,emissiveIntensity:.2}), tied=new THREE.Group();
  all.position.set(X,height(X,Z)+HIGH,Z+FRONT);
  group.add(all);
  all.add(tied);
  put(tied,thread(0),wool);
  put(tied,thread(1),stem);
  // A bow, with both of its loops exactly as long.
  for (const side of [-1,1]) for (const [much,look] of [[1,wool],[.72,stem]] as const) {
    const loop=[[0,0,.03],[.09,.05,.05],[.17,.1,.045],[.2,.055,.035],[.13,.0,.03],[.0,-.005,.035]].map(([x,y,z])=>new THREE.Vector3(side*x!*much,.1+y!*much,z!));
    put(tied,cord(loop,.0085,{steps:phone ? 18 : 36,around:5}),look);
  }
  // Each hangs from the knot by its own thread, and swings there.
  const leaf=new THREE.Group(), glove=new THREE.Group();
  leaf.position.set(-.085,-.06,.03);
  glove.position.set(.085,-.06,.03);
  all.add(leaf,glove);
  const sail=put(leaf,looseSail(.56,1),picked(),0,-.36,.02);
  // It hangs by its stalk, tip down, with its black side to whoever looks.
  sail.rotation.set(Math.PI,-Math.PI/2,0,"YXZ");
  leaf.add(yarn([new THREE.Vector3(.03,.03,-.01),new THREE.Vector3(0,-.02,0),new THREE.Vector3(0,-.1,.01)],STEM,.011));
  const hand=lit(mitten(RED,{left:true}));
  hand.scale.setScalar(1.7);
  // Its cuff is up, and its thumb is toward the leaf.
  hand.rotation.set(Math.PI/2,0,0);
  hand.position.set(0,-.22,-.02);
  glove.add(hand);
  glove.add(yarn([new THREE.Vector3(-.03,.03,-.01),new THREE.Vector3(0,-.02,.01),new THREE.Vector3(.0,-.12,.015)],RED,.009));
  const at=new THREE.Vector3(X,all.position.y-.2,Z+FRONT), ways=[[.12,1.12],[.1,.74],[.95,.8],[-.95,.8]].map(([x,z])=>new THREE.Vector3(X+x!,all.position.y+.16,Z+FRONT+z!)), cue=cues();
  let tight=0, from: THREE.Vector3 | null=null;
  return (now: Now)=>{
    all.visible=Math.hypot(now.focus.x-X,now.focus.z-Z)<70;
    if (!all.visible) return;
    const play=playing(now,"tied"), t=play ? play.since("pull") : -1;
    // Three pulls, each harder than the last. Nothing gives, except them.
    const pulls=t<0 ? 0 : [0,.95,1.9].reduce((sum,begin,i)=>sum+(.5+.25*i)*rise(begin,begin+.35,t)*(1-rise(begin+.45,begin+.8,t)),0);
    const goal=play ? rise(.4,3,t)*play.ending(3) : 0;
    tight+=(goal-tight)*Math.min(1,now.dt*6);
    tied.scale.set(1-.22*tight+.05*pulls,1-.22*tight-.03*pulls,1+.3*tight);
    tied.rotation.z=(now.still ? 0 : .06*pulls*Math.sin(now.time*31));
    const breeze=.05*Math.sin(now.time*1.3)+.03*Math.sin(now.time*2.9);
    // They hang apart, as if they had never met, and end up side by side.
    leaf.rotation.z=-.3+.34*tight+.35*pulls+breeze;
    glove.rotation.z=.34-.4*tight-.35*pulls+.8*breeze;
    leaf.rotation.y=.25*breeze;
    if (!play) { from=null; return; }
    [0,.95,1.9].forEach((begin,i)=>cue(play,"pull",()=>{ sound.rustle(.3,.05+.02*i,900+300*i); sound.tone(120+50*i,.28,.05,"triangle",150+90*i); },begin));
    cue(play,"tighter",()=>sound.tone(392,.5,.05,"sine",370));
    // On a phone held upright they need more room, and the buttons lie over what is below.
    if (play.mine) close(at,from??=clearest(now,at,ways).clone().sub(at).multiplyScalar(THREE.MathUtils.clamp(.75/(now.camera as THREE.PerspectiveCamera).aspect,1,1.6)).add(at),rise(0,1,play.age)*play.ending(1.6));
  };
}
