// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The robot. It does the repairs, everywhere, and it has a great many
// servers left to do. One of them will not stay lit. It is not impressed, and
// would rather you did not ask.
import * as THREE from "three";
import { HANDED } from "../../burden.ts";
import { trailTime } from "../../clock.ts";
import { rise, speck } from "../painter.ts";
import type { Creature, Now, Sound } from "../painter.ts";
import { playing } from "../scene.ts";
import { robotBody } from "./robot-body.ts";
import type { Arm } from "./robot-body.ts";
import { rackServer, SIZE } from "./server.ts";

const V=THREE.Vector3, Q=THREE.Quaternion;
/** Everything here is in meters from where the server says it is: east, and south. */
const RACK={x:0,z:-1.3,high:.98}, TROLLEY={x:2,z:-.3,high:.86};
/** Where the ring, the empty slot, the snake, and the rack with a name are. */
const RING=new V(-17.6,1.2,2.3), SLOT=new V(4.8,1.5,-1.3), SNAKE=new V(14.4,1.08,-1.1), NAMED=new V(24,1.7,5.9);
/** Where it stands to read a name. */
const READS={x:3.62,z:.12};
const NORTH=Math.PI, EAST=Math.PI/2, WEST=Math.PI*1.5;

// ---- Its work ----

/** The whole of it, in seconds, over and over. */
const ROUND=46;
/** Where it is at each second of its round, and which way it faces. */
const WAY: [at: number, x: number, z: number, facing: number][]=[
  [0,1.14,-.3,EAST],[1,.98,-.3,EAST],[3.2,.98,-.3,WEST],[5.6,0,-.2,WEST],[7,0,-.2,NORTH],[8,0,-.5,NORTH],
  [15,0,-.5,NORTH],[15.8,0,-.24,NORTH],[17.2,0,-.24,EAST],[19,.62,-.28,EAST],
  [22.6,.62,-.28,EAST],[24.6,.62,-.28,WEST],[26,0,-.24,WEST],[27.2,0,-.24,NORTH],[28,0,-.5,NORTH],
  [35.4,0,-.5,NORTH],[36.2,0,-.24,NORTH],[37.4,0,-.24,EAST],[39.4,1.14,-.3,EAST],[ROUND,1.14,-.3,EAST],
];
const place={x:0,z:0,facing:0};
function whereAt(t: number) {
  const i=Math.max(1,WAY.findIndex(([at])=>at>t)), [a,ax,az,af]=WAY[i-1]!, [b,bx,bz,bf]=WAY[i]!, u=rise(a,b,t);
  place.x=ax+(bx-ax)*u; place.z=az+(bz-az)*u; place.facing=af+(bf-af)*u;
  return place;
}
/** From 0, in its hands, to 1, all the way in the rack. */
const slidIn=(t: number)=>rise(8.2,11,t)*(1-rise(33,35.2,t));
/** From 0, in its hands, to 1, on the trolley. */
const putDown=(t: number)=>rise(39.6,41,t)*(1-rise(44.6,45.8,t));
/** When both its hands are on the server. */
const holds=(t: number)=>t<11.2 || (t>32.4 && t<41.3) || t>44.2;
/** It is lit for four seconds. It is always four seconds. */
const lightAt=(t: number)=>t>8 && t<13.8 ? "busy" : t>=13.8 && t<18.4 ? "on" : "bad";

const turnTo=(from: number,to: number)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

/** The moments in which it has something to say. */
export const LINES=["hello","hello-again","other-way","hold-this","last-one","who"];

/** How it speaks: a few notes for each word, up at the end of a question. */
function voice(sound: Sound,line: string,loud: number) {
  const words=line==="other-way" ? 5 : line==="hold-this" ? 6 : line==="slot" ? 4 : 8;
  let at=0;
  for (let i=0;i<words;i++) {
    const last=i===words-1, asks=line!=="hold-this" && line!=="slot", hz=(330+190*speck(i,line.length)+(last && asks ? 150 : 0))*(line==="slot" ? .82 : 1);
    sound.tone(hz,.075,.032*loud,"triangle",hz*(last && asks ? 1.35 : .92),at);
    if (speck(i,line.length+7)>.45) sound.tone(hz*1.26,.05,.02*loud,"square",hz*1.2,at+.06);
    at+=.13+.12*speck(i,line.length+3);
  }
}

/** A painter's sound goes to `build` alone, which hands it on to the robot. */
let heard: Sound | null=null;
export const hearRobot=(sound: Sound)=>{ heard=sound; };

export function robot(): Creature {
  const object=new THREE.Group(), rig=robotBody(), body=rig.object, {trunk,arms}=rig, one=rackServer();
  object.add(body,one.object);
  const at={x:0,z:-.4,facing:NORTH}, gone=[0,0], aim=new V(), eye=new V(), hand=new V(), spot=new V(), turn=new Q(), more=new Q(), up=new V(0,1,0), here=new V(), held=new V(), heldTurn=new Q();
  let work=NaN, yaw=0, pitch=0, tip=0, lift=0, spoke="", clicked="", talk=0, waist=0, lean=0, offered=false, under=0, tray=0, behind=0, whirr=0, shut=0, blinkAt=2;
  const gaze: [number, number]=[0,0], open=[1,1] as [number, number];
  let lid=0, brow=0;

  /** Turn a hand so that its fingers point along `ahead` and its back is toward `back`. */
  const basis=new THREE.Matrix4(), bx=new V(), by=new V(), bz=new V();
  const handed=(ahead: THREE.Vector3,back: THREE.Vector3)=>{ bz.copy(ahead).normalize(); bx.crossVectors(back,bz).normalize(); by.crossVectors(bz,bx); return turn.setFromRotationMatrix(basis.makeBasis(bx,by,bz)); };
  function send(arm: Arm,to: THREE.Vector3,facing: THREE.Quaternion,grip: number,points: number,ease: number) {
    arm.to.lerp(to,ease);
    arm.turn.slerp(facing,ease);
    arm.grip+=(grip-arm.grip)*ease;
    arm.points+=(points-arm.points)*ease;
  }

  return {object,move(now: Now) {
    const {there,focus,dt,view,you,still}=now, time=trailTime()/1000%100000;
    // What it stands on never turns: all its turning is done by its own tracks.
    object.rotation.set(0,0,0);
    const ending=playing(now,"slot"), lines=there.scenes.filter(one=>LINES.includes(one.id)).sort((a,b)=>Number(b.mine)-Number(a.mine) || a.age-b.age);
    // With two people at once it has a word for each, and each sees it turn to them.
    const id=ending ? "slot" : lines[0]?.id ?? "", scene=ending ?? (id ? playing(now,id) : null);
    if (Number.isNaN(work)) work=time%ROUND;
    const heeds=scene && id!=="other-way";
    // Not every one of them has every step.
    const point=id==="slot" || id==="hold-this" || !heeds ? -1 : scene.since("point"), back=id==="slot" || !heeds ? -1 : scene.since("back");
    if (!heeds) {
      const was=work;
      // Its work waits until it has come back to it.
      if (behind<.5) work=(work+Math.min(dt,.1))%ROUND;
      // Nobody took it, so that one goes back into the rack.
      if (offered) { offered=false; work=7.2; }
      if (work<was) under=0;
    }
    const away=Math.hypot(focus.x-object.position.x-at.x,focus.z-object.position.z-at.z), loud=Math.max(0,1-away/15)**2, sound=heard;

    // Whoever it is talking to. Everybody sees it look at the same person.
    const who=scene ? (scene.mine ? you : view.hikers.find(({name})=>name===scene.by) ?? you) : you;
    here.set(who.x-object.position.x,1.42*(you.stance==="crouch" ? .7 : 1),who.z-object.position.z);

    // ---- Where it goes ----
    const goal=whereAt(work);
    let {x,z,facing}=goal;
    if (heeds) {
      const toward=Math.atan2(here.x-at.x,here.z-at.z);
      x=at.x; z=at.z; facing=toward;
      if (id==="hold-this" && scene.since("offer")<0) {
        // First it has to go and get it: the one that never stays lit.
        if (slidIn(work)>0) { x=0; z=-.5; facing=NORTH; } else if (putDown(work)>0) { x=1.14; z=-.3; facing=EAST; }
        if (scene.age<.7) { x=at.x; z=at.z; facing=toward; }
      }
      if (id==="hold-this" && scene.since("offer")>0) {
        // It comes up to you, as far as it can be bothered to.
        const near=Math.hypot(here.x-at.x,here.z-at.z), step=back>0 ? 0 : Math.max(0,near-.98);
        x=THREE.MathUtils.clamp(at.x+Math.sin(toward)*step,-3,3.4); z=THREE.MathUtils.clamp(at.z+Math.cos(toward)*step,-.5,2.6);
      }
      // With its wrench it can only point past its right shoulder.
      if (id==="who" && point>-1.2 && point<4.4) facing=Math.atan2(NAMED.x-at.x,NAMED.z-at.z)+.35;
      if (id==="slot") {
        const reads=scene.since("name")>.4 && scene.since("nod")<0;
        if (scene.since("name")>.4) { x=READS.x-(scene.since("nod")>0 ? .1 : 0); z=READS.z; }
        facing=reads ? Math.atan2(SLOT.x-at.x,SLOT.z-at.z) : scene.since("click")>0 && scene.since("name")<.4 ? Math.atan2(SLOT.x-at.x,SLOT.z-at.z) : toward;
        // Over to the slot, looking where it goes.
        const left=Math.hypot(x-at.x,z-at.z);
        if (left>.25) facing=Math.atan2(x-at.x,z-at.z);
      }
      if (back>0) { x=goal.x; z=goal.z; facing=goal.facing; }
    }
    behind=heeds ? 0 : Math.hypot(x-at.x,z-at.z);
    // The trolley is in the way, so it goes round.
    if (Math.sign(at.x-TROLLEY.x)!==Math.sign(x-TROLLEY.x) && Math.abs(x-TROLLEY.x)>.7) {
      const side=Math.sign(x-TROLLEY.x);
      if (at.z<.42 && Math.abs(at.x-TROLLEY.x)>.65) x=TROLLEY.x-side*.8; else x=TROLLEY.x+side*.8;
      z=.52; facing=Math.atan2(x-at.x,z-at.z);
    }
    // Tracks cannot go sideways, and take their time. It never jumps to where it should be.
    const swing=turnTo(at.facing,facing), spin=THREE.MathUtils.clamp(swing*(heeds ? 3.4 : 9),-2.9,2.9)*dt;
    const dx=x-at.x, dz=z-at.z, left=Math.hypot(dx,dz), go=Math.min(left,Math.min(1.15,left*(heeds ? 3 : 9))*dt);
    const turned=Math.abs(spin)>Math.abs(swing) ? swing : spin;
    at.facing+=turned;
    if (left>1e-4) { at.x+=dx/left*go; at.z+=dz/left*go; }
    const ahead=left>1e-4 ? go*(dx/left*Math.sin(at.facing)+dz/left*Math.cos(at.facing)) : 0;
    gone[0]!+=ahead-turned*.235; gone[1]!+=ahead+turned*.235;
    rig.roll(1,gone[0]!); rig.roll(0,gone[1]!);
    body.position.set(at.x,0,at.z);
    body.rotation.y=at.facing;
    const pace=dt>0 ? (Math.abs(ahead)+Math.abs(turned)*.2)/dt : 0;
    if (sound && pace>.05 && loud>.01 && (whirr-=dt)<0) { whirr=.09; sound.tone(72+58*pace,.13,.016*loud*Math.min(1,pace*2.4),"sawtooth",78+62*pace); }

    // ---- What it does with its hands ----
    const offers=id==="hold-this" && scene!.since("offer")>0, given=id==="hold-this" && scene!.since("hands")>0 && Boolean(who.load);
    if (offers) {
      if (given && offered) { work=41; under=1; one.object.getWorldPosition(HANDED.at); one.object.getWorldQuaternion(HANDED.turn); HANDED.since=trailTime(); }
      offered=!given;
    }
    let in_=slidIn(work), down=putDown(work), both=heeds ? in_<.5 && down<.5 : holds(work);
    if (id==="hold-this" && !given) { const out=1-rise(-1.5,-.4,scene!.since("offer")); in_*=out; down*=out; both=scene!.since("offer")>-1.9; }
    if (offers) both=!given || scene!.since("hands")<.5;
    const trot=still ? 0 : .006*Math.sin(gone[0]!*46)*Math.min(1,pace*4);
    // A look at the rack, or a word with somebody, takes its trunk along a little.
    const stoop=(heeds ? 0 : .16*in_*(holds(work) ? 1 : 0)+.17*down*(holds(work) ? 1 : 0))+(offers && !given ? .12*rise(0,.8,scene!.since("offer")) : 0)+(ending && ending.since("again")>0 && ending.since("nod")<0 ? .2*rise(0,.8,ending.since("again"))*(1-rise(3,3.9,ending.since("again"))) : 0);
    lean+=(stoop-lean)*(1-Math.exp(-dt*6));
    trunk.rotation.set(lean,waist,0,"YXZ");
    trunk.position.y=.335+trot;
    body.updateMatrixWorld(true);

    // The server: in its hands, in the rack, or on the trolley.
    held.set(.09*tray,.3+.012*Math.sin(time*1.1),.46);
    if (offers) { const out=rise(.7,1.7,scene!.since("offer")); held.set(0,.3+.13*out,.46+.14*out); }
    trunk.localToWorld(held); object.worldToLocal(held);
    heldTurn.setFromAxisAngle(up,at.facing);
    one.object.position.copy(held);
    one.object.quaternion.copy(heldTurn);
    if (in_>0) { one.object.position.lerp(spot.set(RACK.x,RACK.high,RACK.z-SIZE.long+.012),in_); one.object.quaternion.slerp(more.setFromAxisAngle(up,NORTH),in_); }
    if (down>0) { one.object.position.lerp(spot.set(TROLLEY.x,TROLLEY.high-.09*under,TROLLEY.z),down); one.object.position.y+=.09*Math.sin(Math.PI*down); one.object.quaternion.slerp(more.setFromAxisAngle(up,EAST),down); }
    one.object.visible=!given;
    one.say(offers ? "busy" : heeds && !in_ ? "bad" : lightAt(work),time);

    const ease=1-Math.exp(-dt*(both ? 16 : 7)), inTrunk=(point: THREE.Vector3)=>trunk.worldToLocal(object.localToWorld(point));
    let points: THREE.Vector3 | null=null, tool=false;
    if (heeds) {
      if (id==="hello" && point>0 && point<8) points=RING;
      if (id==="who" && point>-1.2 && point<4.4) { points=NAMED; tool=true; }
      if (id==="last-one" && point>0 && point<3) points=SLOT;
      if (id==="slot" && scene!.since("nod")>.9 && scene!.since("nod")<3.4) points=RING;
    }
    // It has a server in its hands and something to point at. So one hand has to do for the server.
    const pointer=!points ? 0 : tool ? -1 : turnTo(at.facing,Math.atan2(points.x-at.x,points.z-at.z))>=0 ? 1 : -1;
    tray+=((both && pointer ? -pointer : 0)-tray)*(1-Math.exp(-dt*7));
    for (const arm of arms as (Arm & { side: number })[]) {
      const s=arm.side;
      if (both && pointer && s!==pointer) {
        // Flat under the middle of it, as waiters do.
        hand.set(s*.05,-SIZE.high-.03,-.16).applyQuaternion(one.object.quaternion).add(one.object.position);
        inTrunk(hand);
        send(arm,hand,handed(spot.set(-s*.35,0,1),bz.set(0,-1,0).clone()),.09,0,ease);
        continue;
      }
      if (both && !pointer) {
        // Fingers over its edges and thumbs under them, nearer to the end that it is held by.
        const reach=in_>.5 ? -SIZE.long+.03 : -.1;
        hand.set(s*(SIZE.wide+.082),0,reach).applyQuaternion(one.object.quaternion).add(one.object.position);
        inTrunk(hand);
        bx.set(-s*.94,0,.34);
        send(arm,hand,handed(bx.clone(),up),2*SIZE.high,0,ease);
        continue;
      }
      // At rest its arms hang a little forward, as a boxer's do, or somebody's who has carried things for a long time.
      hand.set(s*(.285+.008*Math.sin(time*.9+s)),.1+.01*Math.sin(time*1.3+s),.17);
      let grip=.035, finger=0, face=handed(spot.set(-s*.12,-.72,.7),bz.set(s*.72,.5,.48).clone());
      if (points && s===pointer) {
        // Straight at it, as far as an arm goes.
        aim.copy(points); inTrunk(aim);
        aim.sub(spot.set(s*.232,.475,0)).normalize();
        // Not through its own trunk.
        if (aim.z<.1) aim.z=.1;
        aim.x=s>0 ? Math.max(.12,aim.x) : Math.min(-.12,aim.x);
        aim.normalize();
        hand.copy(aim).multiplyScalar(.56).add(spot.set(s*.232,.475,0));
        face=handed(aim,up); finger=tool ? 0 : 1; grip=tool ? .016 : .03;
      } else if (!heeds && s<0) {
        // Three knocks on the front of it, each less polite than the one before.
        const knock=[28.9,29.9,31.1].map((from,i)=>{ const t=work-from; return t<-.45 || t>.4 ? 0 : (t<0 ? -rise(-.45,-.08,t)*.09*(1+i*.6) : 0)+(t>=0 ? .012*(1-t/.4) : 0); });
        if (work>28.2 && work<32.2) {
          hand.set(.06,RACK.high+.06,RACK.z+.115-knock.reduce((sum,k)=>sum+k,0)); inTrunk(hand);
          face=handed(spot.set(.05,-.25,1),up); finger=1;
        } else if (work>41.4 && work<44) {
          // A hand on its chin, if that is a chin.
          hand.set(-.075,.62+.008*Math.sin(time*2.2),.205); face=handed(spot.set(.5,.72,-.1),bz.set(-.4,.1,1).clone()); grip=.05;
        }
      } else if (!heeds && s>0 && work>19.4 && work<22.4) {
        // It knew it.
        hand.set(.27,.02,.1);
      } else if (id==="slot" && scene!.since("nod")>3.4) hand.set(s*.3,.16,.2);
      if (given && scene!.since("hands")<1.4) hand.set(s*.25,.36,.42);
      send(arm,hand,face,grip,finger,ease);
    }

    // ---- What it looks at ----
    let sees: THREE.Vector3 | null=null, wide=1, tired=0, frown=0, head=0, reading=-1, nods=0;
    if (!scene || id==="other-way") {
      sees=one.object.position;
      if (work>12 && work<15) { head=.16*rise(12,12.6,work)*(1-rise(13.6,13.9,work)); wide=1.12; nods=.16*Math.sin(Math.PI*rise(13.9,14.7,work)); }
      if (work>15.6 && work<18.7) sees=spot.set(TROLLEY.x,.8,TROLLEY.z);
      if (work>=18.7 && work<22.5) {
        // It heard that. It does not want to have heard that.
        sees=work<20.6 ? spot.set(at.x+2,-.1,at.z) : work<21.9 ? spot.set(-1.8,.95,-1.4) : one.object.position;
        tired=.85; frown=.7; wide=.8;
      }
      if (work>28 && work<32.6) { frown=.55+.15*Math.floor(Math.max(0,work-28.9)); tired=-.35; head=-.1; }
      if (work>=32.6 && work<39) { tired=.5; frown=.25; }
      if (work>41.3 && work<44.2) { sees=work<42.6 ? one.object.position : spot.set(.6,2.6,-.4); head=.2; frown=.1; }
      // Between one thing and the next it looks at whoever is there.
      const idle=(work>36.4 && work<39) || (work>3 && work<5.4) || (work>25 && work<27);
      if (id==="" && idle && Math.hypot(here.x-at.x,here.z-at.z)<6.5) sees=here;
      if (id==="other-way") { frown=.35; talk=Math.max(talk,scene!.since("speak")>0 && scene!.since("speak")<1.7 ? 1 : 0); }
    } else {
      sees=here; wide=1.1;
      if (scene.age<.9) { wide=1.25; brow=-.5; }
      if (id==="hello" && (point>.1 && point<1.7 || point>4.6 && point<5.4)) sees=RING;
      if (id==="hello-again") { sees=point<0 ? here : point<1 ? RING : point<1.9 ? here : point<3 ? spot.set(here.x+(here.x>at.x ? 9 : -9),1.5,0) : here; tired=point>3 ? .45 : 0; frown=point>3 ? .4 : -.2; }
      if (id==="last-one" && point>.1 && point<2) { sees=SLOT; tired=.4; }
      if (id==="who" && point>-.2 && point<2.4) { sees=NAMED; tired=.55; }
      if (id==="hold-this") { tired=scene.since("offer")<0 ? .35 : .1; frown=scene.since("offer")<0 ? .45 : 0; if (scene.since("offer")>.1 && scene.since("offer")<1) sees=one.object.position; }
      if (id==="slot") {
        const [lights,name,reads,again,nod,opens]=(["lights","name","reads","again","nod","eye"] as const).map(step=>scene.since(step)) as [number, number, number, number, number, number];
        sees=lights<0 ? SLOT : lights<2.6 ? spot.set(SLOT.x+Math.min(30,lights*22),1.6,-.8) : lights<5 ? spot.set(SLOT.x-Math.min(30,(lights-2.6)*22),1.6,-.8) : SLOT;
        wide=1.28; brow=-.7;
        if (name>0) wide=1.05;
        if (reads>0 && reads<2.6) reading=reads/2.6;
        if (again>0 && again<3.4) { reading=again/3.4; tired=-.4; head=.09; frown=.4; }
        if (nod>0) { sees=nod<.9 ? here : nod<2.4 ? RING : here; nods=.3*Math.sin(Math.PI*rise(.1,.8,nod))+.2*Math.sin(Math.PI*rise(2.5,3.1,nod)); }
        if (opens>0 && opens<4.4) { sees=SNAKE; head=.12; }
      }
      if (back>0) { sees=one.object.position; wide=1; tired=0; }
      const says=id==="slot" ? scene.since("nod") : id==="hold-this" ? scene.since("hands") : scene.since("speak");
      talk=says>0 && says<(id==="hello-again" || id==="hello" ? 2.2 : 1.5) ? 1 : 0;
    }
    if (!scene) talk=0;
    trunk.updateMatrixWorld(true);
    eye.set(0,.8,.02); trunk.localToWorld(eye); object.worldToLocal(eye);
    aim.copy(sees ?? here).sub(eye);
    const flat=Math.hypot(aim.x,aim.z), wants=turnTo(at.facing+waist,Math.atan2(aim.x,aim.z)), looks=THREE.MathUtils.clamp(wants,-1.45,1.45), dips=THREE.MathUtils.clamp(-Math.atan2(aim.y,flat)-lean,-.5,.62)+nods+(tired>.8 ? .12 : 0);
    // Its eyes are quicker than its head, and its head is quicker than the rest of it.
    const quick=1-Math.exp(-dt*(scene ? 6.5 : 4.2));
    waist+=(THREE.MathUtils.clamp(both ? 0 : looks*.24,-.4,.4)-waist)*(1-Math.exp(-dt*2.4));
    yaw+=(looks-yaw)*quick; pitch+=(dips-pitch)*quick; tip+=(head-tip)*quick;
    lift+=((scene && scene.age<1.2 && heeds ? .03 : 0)-lift)*quick;
    if (id==="other-way" && scene!.since("speak")>-.3 && scene!.since("speak")<1.8) {
      // It does not look up. Its eyes do, once.
      gaze[0]+=(THREE.MathUtils.clamp(turnTo(at.facing+yaw,Math.atan2(here.x-at.x,here.z-at.z)),-1,1)-gaze[0])*.2; gaze[1]+=(.7-gaze[1])*.2;
    } else {
      gaze[0]+=(THREE.MathUtils.clamp((looks-yaw)*2.4,-1,1)-gaze[0])*(1-Math.exp(-dt*14));
      gaze[1]+=(THREE.MathUtils.clamp(-(dips-pitch)*2.4,-1,1)-gaze[1])*(1-Math.exp(-dt*14));
      if (reading>=0) gaze[0]=THREE.MathUtils.lerp(-.95,.95,reading);
    }
    if ((blinkAt-=dt)<0) blinkAt=1.6+4.2*speck(Math.floor(time*3),5);
    shut=blinkAt<.13 ? 1 : 0;
    for (const k of [0,1] as const) open[k]+=((shut ? .06 : wide*(1-.35*Math.max(0,tired)))-open[k])*Math.min(1,dt*(shut ? 40 : 22));
    const soften=1-Math.exp(-dt*8);
    lid+=(tired-lid)*soften; if (Math.abs(lid)<.01) lid=0;
    brow+=(frown-(scene && scene.age<.9 && heeds ? .8 : 0)-brow)*soften;
    rig.face({gaze,open,lid,brow,talk:talk ? .35+.65*Math.abs(Math.sin(time*13)*Math.sin(time*5.3)) : 0,read:reading,time});
    rig.settle({yaw,pitch,tip,rise:lift,dt,time});

    // The wrench is on its belt, or in its hand.
    if (tool) {
      rig.wrench.position.set(0,-.004,.085).applyQuaternion(arms[0]!.turn).add(arms[0]!.to);
      rig.wrench.quaternion.copy(arms[0]!.turn).multiply(more.setFromAxisAngle(bx.set(1,0,0),Math.PI/2));
    } else { rig.wrench.position.set(.236,.045,.0885+.004*Math.sin(gone[0]!*20)); rig.wrench.rotation.set(.05*Math.sin(gone[1]!*18),Math.PI/2,0); }

    // ---- What there is to hear ----
    if (sound && loud>.004) {
      const speaks=scene && (id==="slot" ? scene.since("nod")>0 : id==="hold-this" ? scene.since("hands")>0 : scene.since("speak")>0) ? id : "";
      if (speaks && spoke!==speaks) voice(sound,speaks,loud*2.4);
      spoke=speaks;
      const beats=heeds ? "" : work>10.9 && work<11.4 ? "in" : work>=13.8 && work<14.2 ? "good" : work>=18.4 && work<18.9 ? "bad" : work>28.9 && work<29.2 ? "knock" : work>29.9 && work<30.2 ? "knocks" : work>31.1 && work<31.4 ? "bang" : work>40.9 && work<41.2 ? "down" : "";
      if (beats && beats!==clicked) {
        if (beats==="in" || beats==="down") { sound.rustle(.03,.14*loud,1500); sound.tone(170,.05,.05*loud,"square",120); }
        if (beats==="good") for (const [i,hz] of [698,1047].entries()) sound.tone(hz,.16,.03*loud,"triangle",hz,.12*i);
        if (beats==="bad") for (const [i,hz] of [466,349].entries()) sound.tone(hz,.24,.034*loud,"square",hz*.97,.2*i);
        if (beats.startsWith("knock") || beats==="bang") { sound.tone(beats==="bang" ? 190 : 250,.05,(beats==="bang" ? .12 : .06)*loud,"square",140); sound.rustle(.03,.1*loud,900); }
      }
      if (!heeds) clicked=beats;
    }
  }};
}

