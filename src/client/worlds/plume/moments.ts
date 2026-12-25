// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The small things that happen on Plume: a drop that is judged, a seed that
// finds its note, a pebble that loses a race. The larger ones each have a file.
// `plume.rt` says when each step of them begins.
import * as THREE from "three";
import { balloon } from "../balloon.ts";
import { leaves } from "../cover.ts";
import { cupBite } from "../cup.ts";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { lump, matte, painted, put, swarm } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { lookPast } from "../still.ts";
import { writing } from "../writing.ts";
import { crop } from "./crop.ts";
import { giant } from "./giant.ts";
import { FALL, VINES, X, ridge } from "./ground.ts";
import { hollow } from "./hollow.ts";
import { queue } from "./queue.ts";
import { tune } from "./tune.ts";
import { wet } from "./water.ts";

const V=THREE.Vector3;
type Part=(now: Now) => void;

export function moments(stage: Stage): Part {
  const parts=[
    queue(stage),hollow(stage),crop(stage),tune(stage),giant(stage),
    cups(stage),cloudWater(stage),singingSeed(stage),race(stage),
    beasts(stage),
    // And what only stands there, to be looked at.
    lookPast(stage,{landings:"landings",tally:"tally",scores:"scores",queue:"queue",deckchair:"deckchair",ladder:"ladder"}),
  ];
  return now=>{ for (const part of parts) part(now); };
}

/** Look round at an animal as it begins to do something. `life.ts` does the rest. */
function beasts({glance,close,height,phone}: Stage): Part {
  const at=new V(), eye=new V(), was=new V();
  /** Which way the crab went last. Its heap is there. */
  let heads=0;
  const does=[{id:"drifter-1",which:0,step:"rolls"},{id:"drifter-2",which:0,step:"opens"},{id:"snowherd-2",which:2,step:"pats"}].map(one=>({...one,cue:cues()}));
  return now=>{
    const crab=now.there.creatures[2];
    if (crab && !playing(now,"snowherd-2") && Math.hypot(crab[0]-was.x,crab[1]-was.z)>.05) {
      heads=Math.atan2(crab[0]-was.x,crab[1]-was.z);
      was.set(crab[0],0,crab[1]);
    }
    for (const {id,which,step,cue} of does) {
      const scene=playing(now,id), beast=now.there.creatures[which];
      if (!scene || !beast) { cue(null,"",()=>{}); continue; }
      const [x,z,high]=beast, {focus}=now, away=Math.max(4,Math.hypot(x-focus.x,z-focus.z));
      // Whoever crouches in the fog sees little of a crab that works in it.
      if (scene.mine && which===2) {
        const far=phone ? 4.8 : 3.8, side=Math.sin(Math.atan2(focus.x-scene.x,focus.z-scene.z)-heads)<0 ? -1 : 1, turn=heads+.95*side;
        at.set(scene.x+.7*Math.sin(heads),height(scene.x,scene.z)+.5,scene.z+.7*Math.cos(heads));
        eye.set(at.x+far*Math.sin(turn),Math.max(at.y+1.3,ridge(now.there.dials[0] ?? 0)+.6),at.z+far*Math.cos(turn));
        close(at,eye,rise(0,1.4,scene.age)*scene.ending(1.4));
      }
      cue(scene,step,()=>{ if (scene.mine) glance(Math.atan2(focus.x-x,focus.z-z),high>1 ? Math.min(.7,Math.atan2(high-2,away)) : -.1); },.05);
    }
  };
}

/** Whoever this scene is about: this player, or else whoever is nearest to it. */
export function about({you,view}: Now,scene: { mine: boolean },at: { x: number; z: number },reach: number) {
  const me={id:you.id,x:you.x,z:you.z,up:you.up ?? 0};
  if (scene.mine) return me;
  const all=(view.hikers ?? []).map(({id,x,z,up})=>({id,x,z,up:up ?? 0})), away=(one: typeof me)=>Math.hypot(one.x-at.x,one.z-at.z);
  return all.filter(one=>away(one)<reach).sort((a,b)=>away(a)-away(b))[0] ?? null;
}

// ---- One green drop ----

/** At the top it is given a 7. On the floor there is something else that ought to have been judged. */
function cups(stage: Stage): Part {
  const {group,sound}=stage, cue=cues(), green=matte(0xa4f060,{emissive:0x4fae1c,emissiveIntensity:.9,roughness:.04});
  // A card on a stick, as judges have.
  const card=new THREE.Group(), says=balloon(group,"Did you see me land?"), over=new V(), eye=new V(), seen={position:new V()};
  put(card,new THREE.CylinderGeometry(.012,.016,.62,7),matte(0x9a7146),0,.25,-.012);
  const face=writing(["7"],{wide:.42,high:.34,ink:"#2a2018",paper:"#fff4d6",crooked:.4,lit:.25});
  face.position.y=.72;
  card.add(face);
  const back=put(card,new THREE.BoxGeometry(.45,.36,.014),matte(0xb98a52),0,.72,-.012);
  back.castShadow=true;
  card.visible=false;
  group.add(card);
  const bites=[{id:"top-cup",at:{x:X+330,z:24}},{id:"floor-cup",at:{x:X-106,z:22}}].map(({id,at},floor)=>cupBite(stage,id,at,{
    finish:"plume-glider",drop:green,falls:1.7,
    // It watches the drop all the way down. The other one has more important things on its mind.
    ...(floor ? {} : {after(cup: THREE.Vector3,out: THREE.Vector3) { out.copy(cup).setY(cup.y-.1); }}),
    also(scene,now,cup) {
      const shown=scene.since("score"), pops=shown<=0 ? 0 : (1+.35*Math.exp(-shown*5)*Math.sin(shown*16))*rise(0,.16,shown)*scene.ending(.8);
      cue(scene,"score",()=>{ if (!floor) { sound.tone(523,.16,.05,"triangle"); sound.tone(784,.4,.05,"triangle",784,.16); } else for (let i=0;i<4;i++) sound.rustle(.18,.05,700+60*i,.32*i); },.15+.01*floor);
      const {camera,focus}=now, toward=Math.atan2(focus.x-cup.x,focus.z-cup.z);
      // One drop is small. From the side they see its face, and the card.
      const comes=scene.mine ? scene.through("down",1.8)*(1-scene.through("home",1.6)) : 0, way=toward+1.75, far=stage.phone ? 1.8 : 1.35;
      eye.set(cup.x+far*Math.sin(way),cup.y+.45,cup.z+far*Math.cos(way));
      // What is held up, and what is said, is for whoever looks from there.
      seen.position.copy(camera.position).lerp(eye,comes);
      if (floor) says.show(over.set(cup.x+.34*Math.sin(toward),cup.y+.15,cup.z+.34*Math.cos(toward)),pops,seen);
      else {
        card.visible=pops>.01;
        card.position.set(cup.x-.3*Math.sin(toward)-.24*Math.cos(toward),cup.y-.1,cup.z-.3*Math.cos(toward)+.24*Math.sin(toward));
        card.scale.setScalar(Math.max(.001,pops));
        card.rotation.set(0,Math.atan2(seen.position.x-card.position.x,seen.position.z-card.position.z),.06*Math.sin(now.time*2.2));
      }
      if (comes) stage.close(over.copy(cup).setY(cup.y+.16),eye,comes);
    },
  }));
  return now=>{
    if (!playing(now,"top-cup")) card.visible=false;
    if (!playing(now,"floor-cup")) says.hide();
    if (!playing(now,"top-cup") && !playing(now,"floor-cup")) cue(null,"",()=>{});
    for (const one of bites) one(now);
  };
}

// ---- One undecided drop ----

function cloudWater(stage: Stage): Part {
  const {group,height,sound,cast}=stage, cue=cues(), own=new THREE.Group(), base=height(FALL.x,FALL.z);
  // A leaf as wide as two hands, a little hollow, with its stem toward whoever holds it.
  const shape=new THREE.PlaneGeometry(.62,.86,14,18), at=shape.attributes.position!, shades=new Float32Array(3*at.count), low=new THREE.Color(0x3f7a30), high=new THREE.Color(0xa8d860), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const v=at.getY(i)/.43, u=at.getX(i)/.31, wide=Math.max(0,1-Math.abs(v)**2.4)**.6*(1-.2*v), ribs=Math.max(0,1-8*Math.abs(((v*4-Math.abs(u)*1.3)%1+1)%1-.5)), mid=Math.max(0,1-14*Math.abs(u));
    shade.copy(low).lerp(high,.35+.4*Math.abs(u)+.35*ribs+.6*mid);
    shades.set([shade.r,shade.g,shade.b],3*i);
    at.setXYZ(i,.31*u*wide,at.getY(i),.09*u*u*wide+.07*v*v+.004*Math.sin(v*30)*(1-mid));
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.rotateX(-Math.PI/2);
  shape.computeVertexNormals();
  put(own,shape,painted({side:THREE.DoubleSide,roughness:.45,emissive:0x1f4a10,emissiveIntensity:.3}));
  put(own,new THREE.CylinderGeometry(.009,.013,.3,6),matte(0x9cb860),0,-.005,.52).rotation.x=Math.PI/2;
  const water=wet(matte(0xcdeeff,{transparent:true,opacity:.95,roughness:.02,emissive:0x5fa8c8,emissiveIntensity:.45}));
  const drop=put(group,new THREE.SphereGeometry(.1,22,16),water), shine=put(drop,new THREE.SphereGeometry(.022,8,6),new THREE.MeshBasicMaterial({color:0xffffff}),-.035,.055,.05);
  shine.castShadow=drop.castShadow=false;
  own.visible=drop.visible=false;
  group.add(own);
  const HAND={x:.3,y:1.42,z:.5}, hand=new V(), from=new V(), spot=new V(), look=new V(), eye=new V(), far=stage.phone ? 1.9 : 1.5;
  return now=>{
    const scene=playing(now,"cloud-water"), {you}=now, holding=you.chance?.id==="cloud-water" ? you.chance.done ?? 0 : 0;
    own.visible=drop.visible=false;
    if (!scene) cue(null,"",()=>{});
    if (!scene && !holding) return;
    const who=about(now,scene ?? {mine:true},FALL,9);
    if (!who) return;
    const steady=scene ? scene.ending(.7) : rise(0,.12,holding), turn=Math.atan2(FALL.x-who.x,FALL.z-who.z), cos=Math.cos(turn), sin=Math.sin(turn);
    cast.push({id:who.id,faces:FALL,hand:HAND,steady});
    hand.set(who.x+HAND.x*cos+HAND.z*sin,height(who.x,who.z)+who.up+HAND.y+.03,who.z-HAND.x*sin+HAND.z*cos);
    own.visible=true;
    const closes=scene ? 1-rise(.2,1.1,scene.lasts-scene.age) : 0, dips=scene ? .13*Math.exp(-3*Math.max(0,scene.since("rolls")))*(scene.since("rolls")>0 ? 1 : 0) : 0;
    own.position.copy(hand).add(spot.set(.36*sin,-.02,.36*cos));
    own.rotation.set(0,turn+Math.PI,0);
    own.rotateX(.12-dips*1.6);
    own.scale.set((1-.75*closes)*Math.max(.01,steady),1,Math.max(.01,steady));
    if (!scene) return;
    // It happens in front of them, so look past their shoulder.
    if (scene.mine) stage.close(look.copy(own.position).setY(own.position.y+.2),eye.set(own.position.x+far*Math.sin(turn+2),own.position.y+.5,own.position.z+far*Math.cos(turn+2)),rise(0,1.3,scene.age)*scene.ending(1.1));
    cue(scene,"rolls",()=>{ sound.tone(990,.16,.06,"sine",1320); });
    cue(scene,"lands",()=>{ for (let i=0;i<6;i++) sound.tone(1320+90*(i%2),.07,.03-.004*i,"sine",1500,.09*i); });
    drop.visible=true;
    const comes=rise(0,1.6,scene.age), rolls=Math.max(0,scene.since("rolls")), shiver=now.still ? 0 : Math.exp(-1.1*Math.max(0,scene.since("lands")))*(scene.since("lands")>0 ? 1 : 0);
    // It leaves the others, stops, thinks about it, and comes.
    from.set(FALL.x+1.5*Math.sin(turn+Math.PI),base+3.1,FALL.z+1.5*Math.cos(turn+Math.PI));
    const along=.27*Math.exp(-1.5*rolls)*Math.cos(rolls*4.2), side=.1*Math.exp(-1.5*rolls)*Math.sin(rolls*3.1);
    spot.copy(own.position).add(hand.set(along*sin+side*cos,.1+.35*along*along-.06*dips,along*cos-side*sin));
    drop.position.lerpVectors(from,spot,comes);
    drop.position.y+=.5*Math.sin(Math.PI*comes)+.06*Math.sin(now.time*2.3)*(1-comes);
    drop.position.x+=.18*Math.sin(now.time*1.9)*(1-comes);
    const flat=scene.since("rolls")>0 ? .16+.1*Math.exp(-4*rolls)*Math.cos(rolls*18) : .05*Math.sin(now.time*7), quiver=.13*shiver*Math.sin(scene.age*46);
    drop.scale.set(1+flat*.6+quiver,1-flat-quiver,1+flat*.6-.5*quiver).multiplyScalar(.75*(1-closes));
  };
}

// ---- One seed, and its note ----

function singingSeed(stage: Stage): Part {
  const {group,height,sound}=stage, cue=cues(), own=new THREE.Group(), NOTE=587.3, glow=matte(0xffe2a0,{emissive:0xffb648,emissiveIntensity:.7,roughness:.4});
  const seed=put(own,new THREE.SphereGeometry(.09,16,12),glow,0,-1.5,0), waist=put(own,new THREE.SphereGeometry(.055,14,10),matte(0x9a6a34,{roughness:.5}),0,-1.385,0);
  seed.scale.set(.8,1.35,.8);
  waist.scale.y=.8;
  // Four ribs, as a seed has that is made to be blown across.
  for (let i=0;i<4;i++) put(own,new THREE.TorusGeometry(.078,.009,5,16),matte(0x9a6a34),0,-1.5,0).rotation.set(0,i*Math.PI/4,0);
  put(own,new THREE.CylinderGeometry(.005,.005,1.4,5),matte(0xf6f0dc,{emissive:0xb8a878,emissiveIntensity:.4}),0,-.7,0).castShadow=false;
  const silk=matte(0xfffaf0,{side:THREE.DoubleSide,transparent:true,opacity:.8,emissive:0xd8c8a0,emissiveIntensity:.35});
  const tuft=put(own,leaves({count:26,long:.62,wide:.035,rise:.95,root:0xfff6e0,tip:0xffffff,seed:4}),silk);
  tuft.castShadow=false;
  own.visible=false;
  group.add(own);
  const waves=[0,1,2].map(()=>{ const ring=new THREE.Mesh(new THREE.RingGeometry(.94,1,48),new THREE.MeshBasicMaterial({color:0xffdc90,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})); group.add(ring); ring.visible=false; return ring; });
  const HAND={x:.34,y:1.3,z:.5}, palm=new V();
  const start=new V(VINES.x+2.4,height(VINES.x,VINES.z)+5.4,VINES.z+1.6), to=new V(), at=new V();
  return now=>{
    const scene=playing(now,"singing-seed");
    own.visible=Boolean(scene);
    for (const ring of waves) ring.visible=Boolean(scene);
    if (!scene) { cue(null,"",()=>{}); return; }
    const who=about(now,scene,VINES,16) ?? {x:scene.x,z:scene.z,up:0}, base=height(who.x,who.z)+who.up;
    // It lets itself be seen: beside them, and not behind their head.
    const {camera}=now, aside=Math.atan2(camera.position.x-who.x,camera.position.z-who.z)+1.15;
    to.set(who.x+.75*Math.sin(aside),base+2.75,who.z+.75*Math.cos(aside));
    const drifts=rise(0,6,scene.since("drifts")), wander=(1-drifts)*rise(0,1.5,scene.since("drifts"))*2.6, t=scene.age;
    at.lerpVectors(start,to,drifts);
    at.x+=wander*Math.sin(t*1.25); at.z+=wander*Math.cos(t*1.6+1); at.y+=.5*wander*Math.sin(t*1.9)+.05*Math.sin(t*2.2);
    const finds=scene.since("finds"), takes=rise(2.4,3.8,finds);
    // They turn to it, and in the end it comes into their hand.
    const turn=Math.atan2(to.x-who.x,to.z-who.z), cos=Math.cos(turn), sin=Math.sin(turn);
    if (drifts>.55) stage.cast.push({id:who.id,faces:to,...takes>0 ? {hand:HAND,steady:rise(0,.5,takes)*scene.ending(.7)} : {}});
    at.lerp(palm.set(who.x+HAND.x*cos+HAND.z*sin,base+HAND.y+1.62,who.z-HAND.x*sin+HAND.z*cos),takes);
    own.position.copy(at);
    own.rotation.set(.22*Math.cos(t*1.6)*(1-.8*drifts),t*.5,.22*Math.sin(t*1.25)*(1-.8*drifts));
    own.scale.setScalar(rise(-.1,.8,t)*scene.ending(.7));
    const near=1-Math.min(1,at.distanceTo(now.focus)/16), sure=rise(0,.5,finds);
    cue(scene,"lets",()=>{ sound.rustle(.5,.05,1900); sound.tone(NOTE,1.2,.04,"sine",NOTE); });
    for (let i=0;i<8;i++) cue(scene,"drifts",()=>sound.tone(NOTE*(1+.012*Math.sin(i*2.1)),.62,.02+.045*near,"sine",NOTE),.72*i+.01);
    // And now the wind sings it too.
    cue(scene,"finds",()=>{ sound.tone(NOTE,3.2,.07,"sine",NOTE); sound.tone(NOTE/2,3.2,.06,"triangle",NOTE/2); sound.rustle(3,.03,NOTE*2); });
    glow.emissiveIntensity=.6+.5*sure+.25*Math.sin(t*8.7);
    waves.forEach((ring,i)=>{
      const age=((t*(.8+.5*sure)+i/3)%1);
      ring.position.set(at.x,at.y-1.5*own.scale.y,at.z);
      ring.quaternion.copy(camera.quaternion);
      ring.scale.setScalar(.12+(.35+.75*sure)*age);
      (ring.material as THREE.MeshBasicMaterial).opacity=(.35+.55*sure)*(1-age)*scene.ending(1);
    });
  };
}

// ---- A pebble that takes its time ----

/** It is dropped from the end of the long branch, and whoever jumps after it is there first. */
function race(stage: Stage): Part {
  const {group,height,sound,cast}=stage, cue=cues(), AT={x:X+394.6,z:-10.4}, HIGH=25.1, LANDS=6.5, own=new THREE.Group();
  const pebble=put(own,lump(.15,12,.22,2),matte(0xe8e0d0,{emissive:0x8a7a58,emissiveIntensity:.35}));
  put(pebble,new THREE.TorusGeometry(.143,.016,6,24),matte(0x8a5a34)).rotation.set(1.2,.3,0);
  // What it leaves in the air shows where it is, to somebody who falls past it.
  const wake=new THREE.Mesh(new THREE.CylinderGeometry(.16,.02,3.2,10,1,true).translate(0,1.65,0),new THREE.MeshBasicMaterial({color:0xfff0c0,transparent:true,opacity:.4,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
  own.add(wake);
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x10200c,transparent:true,opacity:.4,depthWrite:false}));
  const mark=new THREE.Mesh(new THREE.RingGeometry(.9,1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xfff0c0,transparent:true,opacity:.7,depthWrite:false}));
  const dust=swarm(group,lump(.07,3,.3,1),matte(0xc8d890),12), hello=balloon(group,"Hello."), late=balloon(group,"...hello?");
  group.add(own,shadow,mark);
  const base=height(AT.x,AT.z), over=new V();
  const hide=()=>{ own.visible=shadow.visible=mark.visible=dust.mesh.visible=false; };
  hide();
  return now=>{
    const scene=playing(now,"race"), {camera}=now;
    if (!scene) { hide(); hello.hide(); late.hide(); cue(null,"",()=>{}); return; }
    own.visible=shadow.visible=mark.visible=dust.mesh.visible=true;
    const t=scene.age, speed=(HIGH-.12)/(LANDS-.4), lands=t-LANDS, hop=lands>0 ? Math.abs(Math.sin(lands*4.4))*.42*Math.exp(-2.3*lands) : 0;
    const up=lands<0 ? HIGH-speed*(t-.4*(1-Math.exp(-t/.4))) : .12+hop, rolled=.5*(1-Math.exp(-1.4*Math.max(0,lands)));
    own.position.set(AT.x+rolled,base+up,AT.z+.4*rolled);
    pebble.rotation.set(t*1.9*(lands<0 ? 1 : .2),t*.7,-3*rolled);
    wake.scale.set(1,lands<0 ? rise(0,1,t) : 1-rise(0,.25,lands),1);
    wake.visible=lands<.25;
    const near=1-Math.min(1,up/HIGH), left=scene.ending(1);
    shadow.position.set(AT.x+rolled,base+.06,AT.z+.4*rolled);
    shadow.scale.setScalar(.75-.6*near);
    (shadow.material as THREE.MeshBasicMaterial).opacity=(.15+.35*near)*left;
    mark.position.set(AT.x,base+.07,AT.z);
    mark.scale.setScalar(.45+.9*(1-near)+.05*Math.sin(now.time*5));
    (mark.material as THREE.MeshBasicMaterial).opacity=.75*(1-rise(0,.4,lands));
    for (let i=0;i<12;i++) {
      const age=Math.max(0,lands), way=i*2.4, out=.1+.9*(1-Math.exp(-2*age))*(.6+.6*speck(i,2));
      dust.place(i,AT.x+out*Math.sin(way),base+.05+.55*age*Math.exp(-1.3*age)*(1+speck(i,3)),AT.z+out*Math.cos(way),lands>0 ? (.6+.8*speck(i,4))*(1-rise(.5,1.9,age)) : 0);
    }
    cue(scene,"drops",()=>{ sound.rustle(.3,.05,1400); sound.tone(520,.2,.05,"sine",380); });
    cue(scene,"hello",()=>{ sound.tone(240,.16,.12,"triangle",150); sound.rustle(.3,.07,500); sound.tone(300,.1,.05,"triangle",200,.72); });
    const who=about(now,scene,AT,16);
    if (!who) return;
    const down=who.up<.1 && Math.hypot(who.x-AT.x,who.z-AT.z)<16, watching=down && t>3.2 && t<LANDS+4;
    if (watching) cast.push({id:who.id,faces:AT});
    // Whoever is down already looks up to see it come.
    cue(scene,"hello",()=>{ if (scene.mine && down) stage.glance(Math.atan2(now.focus.x-AT.x,now.focus.z-AT.z),-.12); },-1.3);
    const said=rise(.45,.6,lands)*(1-rise(3.4,3.7,lands));
    hello.show(over.set(who.x,height(who.x,who.z)+1.95,who.z),down ? said : 0,camera);
    // It did not say so to be answered. But it looks round.
    late.show(over.set(own.position.x,own.position.y+.12,own.position.z),down ? 0 : said,camera);
    cue(scene,"hello",()=>{ if (down) { sound.tone(392,.16,.06,"triangle",440); sound.tone(330,.24,.06,"triangle",300,.17); } },.5);
  };
}
