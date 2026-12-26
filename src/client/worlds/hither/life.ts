// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything alive on Hither and Yon that is not a snake.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Companion, Creature, Now, Source, Stage } from "../painter.ts";
import { blades, leaves } from "../cover.ts";
import { limb, lump, matte, painted, put, rock, weld } from "../props.ts";
import { playing } from "../scene.ts";
import type { Play } from "../scene.ts";
import { blinks, lookBeside, nearestTo, whose } from "./faraway.ts";
import { arrow, at, INK, lines, paper, picture, planet, scrawl, stamp } from "./paper.ts";
import type { Pen } from "./paper.ts";
import { TWIN } from "./sky.ts";
import { oneSided } from "../ink.ts";

/** Which way to turn, and to look up, to see the other world. */
const HOMEWARD=Math.atan2(TWIN.x,TWIN.z), UPWARD=Math.asin(TWIN.y);

// No picture on the website yet: hither-garden, yon-garden. See NOT_YET in tools/pictures/shots.mjs.
/** Flowers from the other world. When they have air, every one of them faces home. */
export function garden(petal: number,heart: number): Source & { show(full: boolean,now: Pick<Now, "dt" | "time">): void } {
  const object=new THREE.Group(), rest=new THREE.Group(), stalk=matte(0x4f6b4a), leaf=painted({side:THREE.DoubleSide}), shine=painted({side:THREE.DoubleSide,emissive:petal,emissiveIntensity:.22,roughness:.55});
  // Many gardens are in sight at once, so each is drawn in a few pieces: all that stands still, and six of one flower.
  const spots=Array.from({length:6},(_,i)=>{
    const turn=i*2.4, out=i ? .35+.55*speck(i,31) : 0, tall=.75+.75*speck(i,32), x=out*Math.sin(turn), z=out*Math.cos(turn);
    put(rest,limb([[x*.6,0,z*.6],[x*.75+.05,tall*.5,z*.75],[x,tall,z]],.03,.016,5,6),stalk);
    put(rest,leaves({count:4,long:.34,wide:.1,rise:.3,from:.05,to:tall*.55,root:0x2f5a44,tip:0x8fb878,seed:i}).translate(x*.72,0,z*.72),leaf).castShadow=false;
    return new THREE.Vector3(x,tall,z);
  });
  for (let i=0;i<8;i++) put(rest,rock(.19,i+70,{color:0x666c6a,top:0xa8b0a0,detail:1}),painted(),1.15*Math.sin(i*.785),.04,1.15*Math.cos(i*.785));
  object.add(weld(rest));
  // A long row of petals, a short row in front of it, and a heart full of seeds.
  const flower=new THREE.Group();
  put(flower,leaves({count:13,long:.36,wide:.12,rise:.12,root:petal,tip:heart,seed:1}).rotateX(Math.PI/2),shine);
  put(flower,leaves({count:9,long:.21,wide:.1,rise:.34,root:heart,tip:petal,seed:10}).rotateX(Math.PI/2),shine,0,0,.02);
  put(flower,new THREE.SphereGeometry(.1,10,8),matte(heart,{emissive:heart,emissiveIntensity:.7}),0,0,.04).scale.z=.55;
  for (let k=0;k<14;k++) put(flower,new THREE.OctahedronGeometry(.014),stalk,.024*Math.sqrt(k)*Math.sin(k*2.4),.024*Math.sqrt(k)*Math.cos(k*2.4),.095-.0022*k);
  const parts=weld(flower).children.map(child=>{
    const {geometry,material,castShadow}=child as THREE.Mesh, all=new THREE.InstancedMesh(geometry,material,spots.length);
    all.castShadow=castShadow;
    all.receiveShadow=true;
    object.add(all);
    return all;
  });
  const head=new THREE.Object3D();
  head.rotation.order="YXZ";
  /** Turn every flower home, as far as it is awake. */
  const turnHome=(awake: number,time: number)=>{
    spots.forEach((spot,i)=>{
      head.position.copy(spot);
      head.rotation.set(THREE.MathUtils.lerp(1.15,-UPWARD,awake)+.05*Math.sin(time*1.3+i),HOMEWARD+.25*(speck(i,33)-.5),i*1.7);
      head.scale.setScalar(.6+.4*awake);
      head.updateMatrix();
      for (const part of parts) part.setMatrixAt(i,head.matrix);
    });
    for (const part of parts) part.instanceMatrix.needsUpdate=true;
  };
  turnHome(0,0);
  // Good air shimmers, as it does everywhere.
  const column=new THREE.CylinderGeometry(.7,1,2.6,18,1,true), up=column.attributes.position!;
  // It fades to nothing at the top.
  column.setAttribute("color",new THREE.Float32BufferAttribute(Array.from({length:up.count*3},(_,i)=>up.getY(Math.floor(i/3))>0 ? 0 : 1),3));
  const shimmer=new THREE.Mesh(column,new THREE.MeshBasicMaterial({color:petal,vertexColors:true,transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  shimmer.position.y=1.4;
  object.add(shimmer);
  let awake=-1;
  return {object,show(full,{dt,time}) {
    awake=awake<0 ? Number(full) : awake+(Number(full)-awake)*Math.min(1,dt*1.5);
    turnHome(awake,time);
    shimmer.visible=awake>.05;
    shimmer.material.opacity=awake*(.07+.02*Math.sin(time*1.7));
  }};
}

// No picture on the website yet: hither-looker. See NOT_YET in tools/pictures/shots.mjs.
/** As tall as a door, all eyes, and not looking at you. */
export function looker(): Creature {
  const object=new THREE.Group(), body=new THREE.Group(), fur=painted({side:THREE.DoubleSide,roughness:1}), skin=matte(0x7a819c,{roughness:1}), dark=matte(0x20222e,{roughness:.2});
  const DARK=0x565c78, PALE=0xb9c0dc, BIB=0xe4e6f2, lock=(long: number,root: number,tip: number)=>blades({count:4,tall:long,wide:.045,spread:.05,lean:.3,root,tip,seed:7});
  // Fur over a body, all of it lying down and back. What is white hangs in front, like a napkin.
  const pelt=(parent: THREE.Object3D,many: number,[x,y,z]: [number, number, number],[wide,high,deep]: [number, number, number],long: number,where: (way: THREE.Vector3)=>"back" | "front" | "none")=>{
    const way=new THREE.Vector3(), hang=new THREE.Vector3(), tuft=new THREE.Group();
    for (let i=0;i<many;i++) {
      const up=1-2*(i+.5)/many, flat=Math.sqrt(1-up*up);
      way.set(flat*Math.sin(i*2.4),up,flat*Math.cos(i*2.4));
      const kind=where(way);
      if (kind==="none") continue;
      const one=put(tuft,lock(long*(.8+.5*speck(i,many)),kind==="front" ? 0xa8aec8 : DARK,kind==="front" ? BIB : PALE),fur,x+way.x*wide,y+way.y*high,z+way.z*deep);
      one.quaternion.setFromUnitVectors(UP,hang.copy(way).add({x:0,y:-1.1,z:-.12}).normalize());
      one.castShadow=false;
    }
    parent.add(weld(tuft));
  };
  put(body,new THREE.SphereGeometry(.5,18,14),skin,0,.95,0).scale.set(.95,1.25,1.05);
  put(body,new THREE.CylinderGeometry(.19,.4,.85,16),skin,0,1.58,.03);
  pelt(body,420,[0,.95,0],[.48,.63,.53],.17,way=>way.z>.55 && way.y>-.75 ? "front" : "back");
  pelt(body,120,[0,1.58,.03],[.3,.42,.3],.15,way=>way.z>.5 ? "front" : "back");
  // It moves over inside of where the server says that it is.
  const whole=new THREE.Group();
  object.add(whole);
  whole.add(body);
  const feet=[-.24,.24].map(x=>{ const foot=put(whole,lump(.17,83,.1),dark,x,.14,.16); foot.scale.set(.9,.6,1.5); return foot; });
  const arms=[-1,1].map(side=>{
    const arm=new THREE.Group();
    put(arm,new THREE.CapsuleGeometry(.07,.45,4,8),skin,0,-.26,0);
    pelt(arm,46,[0,-.26,0],[.08,.32,.08],.12,()=>"back");
    // Pale underneath, so that a foot that is put up is seen from far off, by night too.
    const paw=new THREE.Group(), pale=matte(0xe9e4f4,{roughness:.9,emissive:0x8f94b8,emissiveIntensity:.35});
    put(paw,lump(.105,31+side,.06),pale,0,-.6,.02).scale.set(1.15,1,.7);
    for (const x of [-.075,0,.075]) {
      put(paw,new THREE.CapsuleGeometry(.035,.07,3,8),pale,x,-.71,.03).rotation.z=x*4;
      put(paw,new THREE.CapsuleGeometry(.014,.05,3,6),dark,x*1.35,-.785,.035);
    }
    arm.add(weld(paw));
    arm.position.set(side*.47,1.3,.08);
    whole.add(arm);
    return arm;
  });
  const head=new THREE.Group();
  put(head,new THREE.SphereGeometry(.35,18,14),skin,0,.12,0).scale.set(1.16,.9,.93);
  pelt(head,230,[0,.12,0],[.4,.31,.32],.12,way=>way.z>.52 ? "none" : "back");
  const lids=[-.19,.19].map(x=>{
    // Each eye sits in a dish of short feathers, which gathers light as a dish does.
    const dish=leaves({count:26,long:.27,wide:.06,rise:.13,root:0xf4f2ff,tip:0x6a7090,seed:x>0 ? 2 : 5}).rotateX(Math.PI/2);
    put(head,dish,fur,x,.16,.27).castShadow=false;
    put(head,new THREE.SphereGeometry(.175,20,16),matte(0xf2b43c,{emissive:0xffb648,emissiveIntensity:.35,roughness:.08}),x,.16,.24);
    put(head,new THREE.TorusGeometry(.115,.012,6,22),matte(0x7a4a18),x,.165,.37);
    put(head,new THREE.SphereGeometry(.11,16,12),dark,x,.165,.325);
    put(head,new THREE.SphereGeometry(.03,8,6),matte(0xffffff,{emissive:0xffffff,emissiveIntensity:.8}),x+.035,.215,.425);
    // Tufts above, for whoever thinks that they are ears.
    for (let i=0;i<5;i++) put(head,lock(.26-.03*i,DARK,0xe4e6f2),fur,x*(1.3+.14*i),.38-.03*i,-.02).rotation.z=-x*(1.6+.7*i);
    const lid=put(head,new THREE.SphereGeometry(.194,22,12,0,2*Math.PI,0,1.5).scale(1,1.2,1),matte(0x9aa2c4,{roughness:1}),x,.16,.243);
    lid.castShadow=false;
    return lid;
  });
  put(head,rock(.05,3,{color:0x2a2c38,top:0x50546a,cut:0,detail:1}),painted(),0,.03,.36).scale.set(.8,1.3,1);
  head.position.set(0,1.95,.08);
  head.rotation.order="YXZ";
  whole.add(head);
  // The way it moves over, and on which side of it somebody stands.
  const away=new THREE.Vector3(), local=new THREE.Vector3();
  let beside=1, waving=1;
  return {object,move(now,pace) {
    const {there,time,dt}=now, night=1-rise(-.05,.1,there.dials[0] ?? 0), {x,z}=object.position, about=(play: Play | null)=>play && Math.hypot(play.x-x,play.z-z)<9 ? play : null;
    const wave=playing(now,"wave"), room=about(playing(now,"looker-2")), friend=about(playing(now,"looker-3"));
    // At night the whole animal turns to face the other world.
    if (night>.5) object.rotation.y+=Math.sin(HOMEWARD-object.rotation.y)*Math.min(1,dt*1.5);
    // Somebody stands beside it. It looks round, moves over, pats the ground there, and goes back to looking.
    const over=room ? room.through("room",2.2)*room.ending(3) : 0, sees=room ? rise(0,.5,room.since("room"))*(1-rise(5.6,6.8,room.since("room"))) : 0, pats=room ? rise(2.3,2.8,room.since("room"))*(1-rise(5,5.7,room.since("room"))) : 0;
    if (room && room.since("room")<.1) {
      const by=nearestTo(now,{x,z},9);
      away.set(by ? x-by.x : 0,0,by ? z-by.z : 0);
      if (away.length()<.1) away.set(1,0,0);
      away.normalize();
      beside=local.copy(away).applyAxisAngle(UP,-object.rotation.y).x<0 ? 1 : 0;
    }
    whole.position.copy(local.copy(away).applyAxisAngle(UP,-object.rotation.y)).multiplyScalar(.95*over);
    const shuffles=room ? Math.sin(Math.PI*Math.min(1,Math.max(0,room.since("room")/2.2))) : 0;
    whole.rotation.z=.05*shuffles*Math.sin(time*9);
    const toYou=Math.atan2(-local.x,-local.z);
    head.rotation.x=-UPWARD*night*(1-sees)+.24*sees+.05*Math.sin(time*.7+x);
    head.rotation.y=THREE.MathUtils.lerp((1-night)*.5*Math.sin(time*.4),Math.max(-1.3,Math.min(1.3,toYou)),sees);
    // Now and then it blinks. When it means something by it, it blinks twice, and slowly.
    const shut=Math.max(now.still ? 0 : rise(.988,.997,Math.sin(time*.53+x)),friend ? Math.max(blinks(friend.since("blinks")),blinks(friend.since("always")-.8),blinks(friend.since("always")-6)) : 0);
    for (const lid of lids) lid.rotation.x=-1.15+2.35*shut;
    const stride=Math.max(Math.min(1,pace/.5),shuffles);
    feet.forEach((foot,i)=>{ foot.position.z=.16+.2*stride*Math.sin(time*5+i*Math.PI); foot.position.y=.14+.08*stride*Math.max(0,Math.cos(time*5+i*Math.PI)); });
    // The one nearest to whoever waved is the first to see it. It puts up the foot on their side, or its own back would be in front of it.
    if (wave && wave.since("beside")<0) {
      const by=whose(now,wave);
      if (by) waving=local.set(by.x-x,0,by.z-z).applyAxisAngle(UP,-object.rotation.y).x<0 ? 0 : 1;
    }
    const waves=wave ? rise(0,.7,wave.since("beside")-(about(wave) ? 0 : .8))*wave.ending(1.5) : 0;
    arms.forEach((arm,i)=>{
      const pat=i===beside ? pats : 0;
      const up=i===waving ? waves : 0;
      arm.scale.y=1+.5*up;
      arm.rotation.z=(i ? 1 : -1)*(.12+up*(2.35+.38*Math.sin(time*6))+pat*(.62+.2*Math.abs(Math.sin(time*5))));
    });
  }};
}

/** Whoever a Looker makes room for is turned toward it, or they would miss it. */
export function makesRoom(stage: Stage) {
  let seen=false;
  return (now: Now)=>{
    const play=playing(now,"looker-2");
    if (play?.mine && !seen && play.age<1) lookBeside(stage,now,play);
    seen=Boolean(play);
  };
}

const UP=new THREE.Vector3(0,1,0);

/** A tube that winds inward and out to one side, a little narrower with every turn, and striped where it stopped for the winter. */
function shellShape() {
  const steps=90, around=10, points=Array.from({length:26},(_,i): [number, number, number]=>{ const turn=i*.72-1.4, out=.31*(1-i/27)**.9; return [.02+.26*(i/25)**1.3,out*Math.cos(turn),-out*Math.sin(turn)]; });
  const shape=limb(points,.24,.02,around,steps), count=shape.attributes.position!.count, shades=new Float32Array(3*count), dark=new THREE.Color(0x6e3526), pale=new THREE.Color(0xf0c98c), shade=new THREE.Color();
  for (let i=0;i<count;i++) {
    const step=Math.floor(i/(around+1)), k=i%(around+1);
    shade.copy(dark).lerp(pale,.5+.5*Math.sin(step*1.15)*(.6+.4*Math.sin(k*1.9)));
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  return shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
}

/** A snail with somewhere to be. */
function snail(wide: number) {
  const object=new THREE.Group(), skin=matte(0xc9a878,{roughness:.45});
  const foot=put(object,new THREE.CapsuleGeometry(.2,1.05,6,14),skin,0,.13,.05);
  foot.rotation.x=Math.PI/2;
  foot.scale.set(1.1,1,.62);
  const neck=put(object,new THREE.CapsuleGeometry(.13,.3,5,12),skin,0,.34,.62);
  neck.rotation.x=.55;
  // Its skin is all small stones, and it has a frill to feel the way with.
  const rough=new THREE.Group();
  for (let i=0;i<34;i++) { const side=i%2 ? 1 : -1; put(rough,rock(.035+.02*speck(i,1),i,{color:0xb08a5c,top:0xe8cfa0,cut:0,detail:0}),painted(),side*(.12+.09*speck(i,2)),.1+.16*speck(i,3),-.6+1.2*speck(i,4)); }
  put(rough,leaves({count:30,long:.13,wide:.09,rise:-.15,out:.3,root:0xc9a878,tip:0x8f6a48,seed:4}).scale(.72,1,2.1),painted({side:THREE.DoubleSide}),0,.07,.05);
  object.add(weld(rough));
  put(object,shellShape(),painted({roughness:.35}),0,.55,-.12);
  // The post, tied on with string.
  const letter=put(object,new THREE.BoxGeometry(.42,.03,.3),matte(0xf3ead2),0,1.03,-.12);
  letter.rotation.z=.08;
  put(object,new THREE.BoxGeometry(.03,.04,.31),matte(0xa8323a),0,1.035,-.12).rotation.z=.08;
  put(object,new THREE.CylinderGeometry(.05,.05,.02,10),matte(0xa8323a),.1,1.06,-.06);
  const eyes=[-1,1].map(side=>{
    const eye=new THREE.Group();
    put(eye,new THREE.CylinderGeometry(.018,.028,.3,6),skin,0,.15,0);
    put(eye,new THREE.SphereGeometry(.05,10,8),matte(0x2a211c,{roughness:.2}),0,.32,0);
    eye.position.set(side*.08,.5,.74);
    eye.rotation.set(.3,0,-side*.3);
    object.add(eye);
    return eye;
  });
  object.scale.setScalar(wide);
  return {object,eyes,neck,crawl(time: number,moving: boolean) {
    const push=moving ? .05*Math.sin(time*3) : 0;
    foot.scale.y=1+push;
    neck.position.z=.62+push;
    eyes.forEach((eye,i)=>{ eye.rotation.x=.3+.15*Math.sin(time*1.1+i*2); });
  }};
}

/** What it says for one seed: more than anybody needs to know, and a stamp. */
function receipt(pen: Pen) {
  paper(pen,0,0,160,1280,"#fbf7ea");
  at(pen,80,64,.7,0,()=>planet(pen,INK.yon)); at(pen,80,156,1,Math.PI,()=>arrow(pen,42,INK.plain,6)); at(pen,80,238,.7,0,()=>planet(pen,INK.hither));
  pen.fillStyle="#8a5a2a"; pen.beginPath(); pen.ellipse(56,322,18,11,-.5,0,7); pen.fill();
  scrawl(pen,"x 1",88,334,30,INK.plain);
  lines(pen,20,380,120,17,28,INK.plain,31);
  pen.fillStyle=INK.plain; for (let i=0;i<30;i++) pen.fillRect(20+4*i,880,1+2.6*speck(i,3),70);
  lines(pen,20,990,120,4,26,INK.plain,55);
  at(pen,80,1180,.95,-.12,()=>stamp(pen,INK.hither));
}

// No picture on the website yet: yon-post. See NOT_YET in tools/pictures/shots.mjs.
/** Give it a seed, and it will do this properly. */
export function slowPost(): Creature {
  const {object,crawl,eyes,neck}=snail(1.15), LONG=1.9;
  const seed=new THREE.Group(), husk=put(seed,new THREE.SphereGeometry(.06,12,9),matte(0x9a6230,{roughness:.4,emissive:0xffb84a,emissiveIntensity:.35}),0,0,0);
  husk.scale.set(.75,.62,1.25);
  put(seed,new THREE.ConeGeometry(.018,.05,6),matte(0xbfe08a),0,.012,.085).rotation.x=Math.PI/2;
  const strip=new THREE.PlaneGeometry(.26,LONG,1,36).translate(0,-LONG/2,0), rest=strip.attributes.position!.clone(), spots=strip.attributes.position!;
  let slip: THREE.Mesh | null=null, near=1;
  const hand=new THREE.Vector3(), face=new THREE.Vector3(0,.55,1.02), shell=new THREE.Vector3(.02,1.09,.02), from=new THREE.Vector3(), slot=new THREE.Vector3();
  seed.visible=false;
  object.add(seed);
  return {object,move(now,pace) {
    const {time,still}=now, given=playing(now,"post-3");
    crawl(time,pace>.05);
    neck.rotation.z=0;
    seed.visible=false;
    if (slip) slip.visible=false;
    if (!given) return;
    slip??=(()=>{ const one=put(object,strip,oneSided(new THREE.MeshStandardMaterial({map:picture(160,1280,receipt),roughness:.8,emissive:0xffffff,emissiveIntensity:.08})),0,0,0); one.castShadow=false; return one; })();
    const takes=given.since("takes"), prints=given.since("receipt"), by=nearestTo(now,object.position,8);
    if (by) hand.set(by.x,object.position.y+1.12,by.z); else object.localToWorld(hand.set(1,1,1));
    from.copy(hand);
    object.worldToLocal(from);
    // It turns the side with the drawer in it to them.
    if (given.age<.6) near=from.x<0 ? -1 : 1;
    slot.set(.27*near,.98,-.1);
    // Both eyes go to whoever has something for it.
    const looks=rise(0,.4,given.age)*(1-rise(given.lasts-2,given.lasts-1,given.age)), side=Math.max(-1,Math.min(1,from.x));
    for (const [i,eye] of eyes.entries()) eye.rotation.z=THREE.MathUtils.lerp(-(i ? 1 : -1)*.3,-.85*side,looks*(1-.6*rise(1.3,2,takes)*(1-rise(2.4,3,takes))));
    neck.rotation.z=-.35*side*looks;
    // Very gently: to its face, to be looked at, and then up beside the letter.
    if (takes>0 && given.ending(1)>0) {
      const comes=rise(0,1.1,takes), up=rise(1.7,2.6,takes);
      seed.visible=true;
      seed.position.lerpVectors(from,face,comes).lerp(shell,up);
      seed.position.y+=.3*Math.sin(Math.PI*up)+.22*Math.sin(Math.PI*comes);
      seed.rotation.set(0,still ? 0 : takes*2*(1-up),.3*Math.sin(takes*5)*(1-up));
      seed.scale.setScalar(1.25*given.ending(1));
    }
    // It prints, and it goes on printing. Then it tears off, and goes to the hand that gave.
    if (prints>0) {
      const out=Math.min(1,Math.floor(prints/.09)*.09/2.1), torn=rise(2.4,2.6,prints), goes=rise(2.6,4,prints), curl=1.5*(1-goes)+.5*Math.sin(prints*3)*goes;
      slip.visible=goes<1;
      slip.position.copy(slot).lerp(from,goes);
      slip.position.y+=.32*Math.sin(Math.PI*goes)-.05*torn;
      slip.rotation.set(0,near*Math.PI/2+(still ? 0 : 2.4*goes),0);
      slip.scale.setScalar(1-.75*rise(.7,1,goes));
      for (let i=0;i<spots.count;i++) {
        // What has not come out yet waits in the slot. What has goes over the edge of the shell, and curls up at its end.
        const down=-rest.getY(i), shown=Math.max(0,down-LONG*(1-out)), bend=Math.min(1,shown/.3), end=Math.max(0,shown-1);
        spots.setXYZ(i,rest.getX(i),-shown*bend*(1-.32*end)+.03*bend,.3*bend*(1-bend*.45)+.22*end*curl+.02*Math.sin(shown*9+prints*6)*(still ? 0 : 1));
      }
      spots.needsUpdate=true;
      strip.computeVertexNormals();
    }
  }};
}

/** A very small one, who keeps up somehow. */
export function postSnail(): Companion {
  const {object,crawl}=snail(.34), group=new THREE.Group();
  group.add(object);
  return {group,fly:0,side:.6,tick:crawl};
}
