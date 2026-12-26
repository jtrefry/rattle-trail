// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything alive on Thaw that is not a flower. Whoever sleeps through the
// winter is in `sleepers.ts`, whoever overslept is in `ending.ts`, and whoever
// is too big for this file is in `hauler.ts`.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Companion, Creature, Now } from "../painter.ts";
import { limb, lump, matte, put } from "../props.ts";
import { playing } from "../scene.ts";
import { isFrozen, phone } from "./seasons.ts";
import { spoken } from "./spoken.ts";
import { coatOf, whole } from "./whole.ts";

/** One frog, without the crowd. It is cut off in the middle of a word whenever it freezes, so its mouth is made to open. */
export function frog() {
  const group=new THREE.Group(), coat=coatOf(), skin=new THREE.MeshStandardMaterial({color:0x5c9a3c}), body=new THREE.Group(), head=new THREE.Group(), jaw=new THREE.Group();
  put(body,lump(.16,66,.06),skin,0,.15,0).scale.set(1,.8,1.15);
  put(body,new THREE.SphereGeometry(.1,12,8),matte(0xe9e6b8),0,.15,.1).scale.set(1,.9,.75);
  for (const side of [-1,1]) {
    put(body,lump(.09,68,.05),skin,side*.17,.1,-.05).scale.set(.7,.8,1.4);
    put(body,new THREE.CylinderGeometry(.03,.045,.012,7),skin,side*.165,.012,.04).scale.z=1.7;
  }
  // The wide mouth of a frog: a lid, a floor that drops, and something pink between them.
  const lid=new THREE.SphereGeometry(.135,16,9,0,2*Math.PI,0,Math.PI/2);
  put(head,lid,skin,0,0,.02).scale.set(1.12,.78,1.05);
  put(jaw,new THREE.SphereGeometry(.13,16,6,0,2*Math.PI,Math.PI/2,Math.PI/2),matte(0xdfe3a4),0,0,.02).scale.set(1.12,.45,1.05);
  put(jaw,new THREE.SphereGeometry(.07,10,6),matte(0xe58a94,{roughness:.3}),0,-.008,.07).scale.set(.9,.3,1.1);
  put(head,new THREE.CircleGeometry(.132,16).rotateX(Math.PI/2),matte(0x5b2028),0,-.002,.02).scale.set(1.1,1,1.03);
  put(jaw,new THREE.CircleGeometry(.126,16).rotateX(-Math.PI/2),matte(0x7c2f38),0,-.012,.02).scale.set(1.1,1,1.03);
  for (const side of [-1,1]) {
    put(head,new THREE.SphereGeometry(.05,12,9),skin,side*.085,.095,.045);
    put(head,new THREE.SphereGeometry(.042,12,9),matte(0xf6d24a,{roughness:.2}),side*.095,.103,.063);
    put(head,new THREE.SphereGeometry(.022,9,7),matte(0x14110c,{roughness:.1}),side*.107,.106,.093).scale.set(1.35,.8,.7);
  }
  head.position.set(0,.27,.06);
  jaw.position.copy(head.position);
  const arms=[-1,1].map(side=>{
    const arm=new THREE.Group();
    put(arm,limb([[0,0,0],[side*.035,-.07,.02],[side*.02,-.16,.05]],.026,.02,6,4),skin);
    for (let k=-1;k<=1;k++) put(arm,new THREE.SphereGeometry(.014,6,5),skin,side*.02+.022*k,-.165,.068);
    whole(arm,coat,skin).castShadow=false;
    arm.position.set(side*.1,.18,.1);
    return arm;
  });
  // On a phone only its body throws a shadow. It is most of the frog.
  whole(body,coat,skin); body.add(...arms);
  for (const part of [head,jaw]) { const {position}=part, at=position.clone(); position.set(0,0,0); whole(part,coat,skin).castShadow=part===head && !phone; position.copy(at); }
  group.add(body,head,jaw);
  const thawed=new THREE.Color(0x5c9a3c), glass=new THREE.Color(0xa6dbe6);
  return {group,
    /** 1 is hard as glass. */
    freeze(hard: number) {
      coat.tint.value.copy(thawed).lerp(glass,.72*hard);
      coat.rough.value=.4-.36*hard;
    },
    /** How much light of its own it has, for whoever sits in a wall. */
    glow(light: number) { coat.light.value=light; },
    /** How far its mouth is open, from 0 to 1. */
    speak(open: number) { head.rotation.x=-.42*open; jaw.rotation.x=.4*open; },
    /** Where it looks, in radians to the side and up, and how far it has lifted its arms, from 0 to 1. */
    look(turn: number,up: number,arms_=0) {
      head.rotation.y=jaw.rotation.y=turn;
      head.rotation.x-=up; jaw.rotation.x-=up;
      arms.forEach((arm,i)=>{ arm.rotation.set(-2.1*arms_,0,(i ? .5 : -.5)*arms_); });
    }};
}
export type Frog=ReturnType<typeof frog>;

/** Opening and closing, as in a long story. Everybody has their own. */
const chatter=(time: number,seed: number)=>rise(-.1,.5,Math.sin(time*.9+seed*2.3))*Math.max(0,Math.sin(time*(8+seed)+seed));

/** A frog that is a glass ornament for half the year. It is a small crowd in summer. */
/** It was in the middle of a word when the frost came, to somebody who came from the camp. */
const CAMPWARD=Math.atan2(-92,-34);

// No picture on the website yet: thaw-clink. See NOT_YET in tools/pictures/shots.mjs.
export function clink(): Creature {
  const object=new THREE.Group(), way=new THREE.Vector3();
  const homes=Array.from({length:5},(_,i)=>({x:i ? 1.4*Math.sin(i*2.4) : 0,z:i ? 1.4*Math.cos(i*2.4) : 0,turn:i ? i*2.4+Math.PI+.5*speck(i,3) : CAMPWARD}));
  const frogs=homes.map(({x,z,turn},i)=>{
    const one=frog();
    one.group.scale.setScalar(i ? .8+.2*speck(i,8) : 1.35);
    one.group.position.set(x,0,z);
    one.group.rotation.y=turn;
    object.add(one.group);
    return one;
  });
  // The first half of a word hangs over it all winter.
  const half=spoken(["SPRI"],{frozen:true}), rest=spoken(["NG?","OH.","PUT ME BACK, PLEASE."]);
  half.object.position.y=rest.object.position.y=.98;
  // In summer they go on where they were when the frost came. Who says each line, and when.
  const talk=spoken(["THIS ONE!","AS I WAS SAYING,","WHERE WERE WE?","AT SPRING."]), TURNS=[[0,.8,4.4],[1,5,2.6],[3,7.8,2.4],[2,10.4,3]] as const;
  object.add(half.object,rest.object,talk.object);
  /** Where whoever this is about stands, as this frog sees it. */
  const guest=(now: Now,scene: { x: number; z: number; mine: boolean },from: THREE.Object3D)=>{
    const {you,view}=now;
    let near: { x: number; z: number }=you, least=scene.mine ? -1 : Infinity;
    if (!scene.mine) for (const one of view.hikers ?? []) { const away=Math.hypot(one.x-scene.x,one.z-scene.z); if (away<least) { least=away; near=one; } }
    return from.worldToLocal(way.set(near.x,object.position.y,near.z));
  };
  return {object,move(now) {
    const {time}=now, hard=isFrozen() ? 1 : 0, warmed=playing(now,"clink-2"), glad=playing(now,"clink-3");
    // Whichever way it was going, this is how it sits when the frost has it.
    if (hard) object.rotation.y=0;
    frogs.forEach(({group,freeze,speak,look},i)=>{
      const home=homes[i]!;
      freeze(hard);
      // Whatever it was saying in autumn, it goes on saying in spring.
      speak(hard ? .3+.5*speck(i,6) : chatter(time,i));
      look(0,0);
      group.position.set(home.x,hard ? 0 : .4*Math.max(0,Math.sin(time*2.1+i*1.3))**2*(Math.sin(time*.31+i*2)>0 ? 1 : 0),home.z);
      group.rotation.y=home.turn;
    });
    const {group,freeze,speak,look}=frogs[0]!;
    const near=Math.hypot(now.focus.x-object.position.x,now.focus.z-object.position.z)<26;
    rest.hush();
    half.hush();
    talk.hush();
    if (hard && near && !(warmed && warmed.since("speaks")>0 && warmed.since("hardens")<1)) half.say(0,9,now.camera);
    if (warmed) {
      // Soft, and it finishes its word. Then the snow, and then you, and then: would you mind.
      const soft=warmed.through("softens",2)*(1-warmed.through("hardens",1.6)), says=warmed.since("speaks"), snow=warmed.through("snow",.5)*(1-warmed.through("you",.4)), sees=warmed.through("you",.5), asks=warmed.through("please",.8);
      const said=warmed.since("please")>0 ? 2 : warmed.since("snow")>.4 ? 1 : 0, lasts=[2.4,2,3][said]!, age=warmed.since((["speaks","snow","please"] as const)[said]!)-(said===1 ? .4 : 0);
      if (age>0 && age<lasts) rest.say(said,age,now.camera);
      freeze(1-soft);
      speak(says<0 ? .6 : says<1.5 ? .5+.5*Math.sin(says*11) : says<1.9 ? .5*(1.9-says)/.4 : warmed.since("hardens")>0 ? .55*warmed.through("hardens",.4) : .75*asks*Math.max(0,Math.sin(time*7)));
      const {x,z}=guest(now,warmed,group), away=Math.atan2(x,z), to=THREE.MathUtils.clamp(away,-1.2,1.2);
      // It cannot turn its head very far, so it moves its feet. It freezes again as it sits then.
      homes[0]!.turn+=Math.max(0,Math.abs(away)-.9)*Math.sign(away)*sees*(1-warmed.through("hardens",.5))*Math.min(1,now.dt*5);
      look(snow*.9*Math.sin(Math.max(0,warmed.since("snow"))*2.6)+sees*to,-.45*snow+.5*sees,asks);
      group.position.y=.16*Math.max(0,Math.sin(Math.min(1,Math.max(0,warmed.since("snow")+.3)/.45)*Math.PI));
    }
    if (glad) {
      // Twice round whoever warmed it, with something to say at every hop.
      const {x,z}=guest(now,glad,object), far=Math.max(.01,Math.hypot(x,z)), first=Math.atan2(-x,-z), goes=glad.through("round",1), back=glad.through("home",2.2), round=Math.max(0,glad.since("round")-.8);
      const turn=first+2*Math.PI*2*Math.min(1,round/8.2), ring=Math.min(1.25,far), hops=round*2.1%1, out=Math.min(goes,1-back);
      const was=group.position.clone();
      group.position.set(THREE.MathUtils.lerp(0,x+ring*Math.sin(turn),out),out>.02 && back<1 ? .42*Math.sin(Math.PI*hops) : 0,THREE.MathUtils.lerp(0,z+ring*Math.cos(turn),out));
      const dx=group.position.x-was.x, dz=group.position.z-was.z;
      group.rotation.y=out>.98 ? turn+Math.PI/2 : Math.atan2(dx,dz);
      speak(.5+.5*Math.sin(time*13));
      look(out>.98 ? 1 : 0,.35);
      const told=glad.since("round"), line=TURNS.findLastIndex(([,from])=>told>=from), one=TURNS[line];
      if (one && told<one[1]+one[2]) { const by=frogs[one[0]]!.group; talk.object.position.set(by.position.x,by.position.y+.72*by.scale.y,by.position.z); talk.say(line,told-one[1],now.camera); }
      // The others look up from their own conversation.
      frogs.slice(1).forEach((one,k)=>{ const {x,z}=one.group.worldToLocal(way.set(group.position.x+object.position.x,object.position.y,group.position.z+object.position.z)); one.look(THREE.MathUtils.clamp(Math.atan2(x,z),-1,1),.2); one.speak(Math.max(0,Math.sin(time*9+k*2))); });
    }
  }};
}

/** Ping. It freezes now and then, and is always surprised. */
export function ping(): Companion {
  const {group,freeze,speak}=frog();
  return {group,fly:0,side:.55,tick(t,moving) {
    const hard=moving ? 0 : rise(.55,.7,Math.sin(t*.35));
    freeze(hard);
    speak(hard ? .7*hard : chatter(t,3));
    group.position.y=moving ? .16*Math.abs(Math.sin(t*7)) : .02*Math.sin(t*3)*(1-hard);
  }};
}
