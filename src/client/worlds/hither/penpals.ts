// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The end of *Pen Pals*, on both worlds at once. Somebody on Hither holds a
// snake out over the ring at the Post Office. The ring opens, and somebody on
// Yon is holding another. `hither.rt` says when each step begins.
//
// Everything is a line for a snake to lie along: out over the ring, up from it,
// round the other one, round the staff, and into a nest for two. Lines go from
// the head to the tail.
import * as THREE from "three";
import type { SnakeSeen } from "../../api.ts";
import type { Traits } from "../../snake-skin.ts";
import { faceWest, noise, rise, speck } from "../painter.ts";
import type { Now, Cue, Stage } from "../painter.ts";
import { stranger } from "../parade.ts";
import { between, posed, threaded } from "../posed.ts";
import type { Knot, Line, Posed } from "../posed.ts";
import { painted, put } from "../props.ts";
import { REACH } from "../../angler.ts";
import { cues, playing } from "../scene.ts";
import type { Play } from "../scene.ts";
import { portrait } from "./faraway.ts";
import { neighbor, SOMEBODY } from "./neighbor.ts";
import { TWIN } from "./sky.ts";
import type { Heavens } from "./sky.ts";
import { opening, shaft, SILL } from "./window.ts";

const V=THREE.Vector3, UP=new V(0,1,0);
/** Where a hiker stands to hold something out over the ring, from its middle. */
const EDGE=2.75;
/** The staff on its own axis: the fork, and where there is room beside the hands. */
const FORK=.82, HANDS=.12;
/** How close to the ring a snake on a staff leans toward it, as in `hither.rt`. */
const LEANS=9;
/** Seconds that two in the nest take to make room for the next two. */
const DOWN=1.1;
/** The two of them lie this far apart in the nest, and their heads this far from its middle. */
const PITCH=.15, HEART=.17;

interface Place { x: number; z: number }

/** How deep the stone is cut here, from 0 to 1, and for which of the two: 0 or 1. The cuts are where `arm` lays them. */
function cut(away: number,round: number): [deep: number,which: number] {
  const row=(away-HEART)/PITCH-(round-.5)/Math.PI, nearest=Math.round(row);
  return [(1-rise(.1,.43,Math.abs(row-nearest)))*rise(HEART-.09,HEART,away)*(1-rise(.66,.74,away)),((nearest%2)+2)%2];
}

/** A flat stone, cut for two to lie in at once. One half is blue and the other is gold, and nobody is in either. */
export function nestStone() {
  const rings=40, sides=96, wide=.86, tall=.17, spots: number[]=[], shades: number[]=[], faces: number[]=[];
  const slate=new THREE.Color(0x77868d), dark=new THREE.Color(0x4b585f), inks=[new THREE.Color(0x3f8fd0),new THREE.Color(0xe0a02c)], shade=new THREE.Color();
  for (let i=0;i<=rings+2;i++) for (let k=0;k<=sides;k++) {
    // The last two rows are the side of the stone, down into the ground.
    const round=2*Math.PI*k/sides, away=wide*Math.min(1,i/rings)+(i>rings ? .05*(i-rings) : 0), [deep,which]=cut(away,round), rough=.012*speck(i,k%sides)+.03*noise(6*away*Math.cos(round),6*away*Math.sin(round));
    spots.push(away*Math.cos(round),i>rings ? tall-.05-.16*(i-rings) : tall-.03*rise(.93,1,away/wide)-.062*deep+rough*(1-deep)*.6,away*Math.sin(round));
    shade.copy(slate).lerp(dark,.35+5*rough).lerp(inks[which]!,.62*deep).multiplyScalar(1-.25*deep);
    shades.push(shade.r,shade.g,shade.b);
    if (i<rings+2 && k<sides) { const a=i*(sides+1)+k, b=a+sides+1; faces.push(a,a+1,b,b,a+1,b+1); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  const one=new THREE.Group();
  put(one,shape,painted(),0,0,0);
  return faceWest(one);
}

/**
 * `post` is the ring, and `nest` is where the two of them settle, on the world
 * where they do. `theirs` is the sky of the other world.
 */
export function penPals(stage: Stage,theirs: Heavens,post: Place,nest: Place | null) {
  const {group,height,sound,cast}=stage, home=nest!==null, own=home ? 0 : 1;
  const middle=new V(post.x,height(post.x,post.z),post.z), level=middle.y+SILL;
  const them=neighbor("neighbor"), staffs=[new THREE.Matrix4(),new THREE.Matrix4()] as const;
  /** From whoever holds the snake toward the ring, and to their right. */
  const toward=new V(1,0,0), across=new V(0,0,1);
  const beacon=shaft(group,middle), says=cues();
  /** `guest` is a player who is the snake. The scene draws them as long as they lie where the rules have put them. */
  let brought: SnakeSeen | null=null, ring: ReturnType<typeof opening> | null=null, holder: string | null=null, guest: string | null=null, before=-1, wanted="", stood: Place={x:0,z:0};

  // ---- The two of them ----

  const snakes: (Posed | null)[]=[null,null];
  const looks: Traits[]=[{...stranger(14,"hither"),pattern:"diamond",contrast:"sharp"},{...stranger(22,"yon"),pattern:"banded",contrast:"sharp"}];
  function fetch(which: number) {
    const look=looks[which]!, want=which+JSON.stringify(look);
    posed(look,post).then(snake=>{
      // Somebody has brought another one in the meantime.
      if (want!==which+JSON.stringify(looks[which])) return snake.free();
      snakes[which]?.free();
      snakes[which]=snake;
      snake.object.visible=false;
      group.add(snake.object);
      ring?.through(snake.object,true);
    }).catch(error=>console.error(error));
  }
  function prepare() {
    if (ring) return;
    ring=opening(group,middle,theirs);
    fetch(0); fetch(1);
  }
  const asSeen=(seen: SnakeSeen)=>({...seen,stance:undefined} as Traits);
  /** While two others still lie in the nest, whoever comes next is made in the meantime. */
  let spare: { id: string; snake: Posed } | null=null, making="";
  function comes(seen: SnakeSeen) {
    if (making===seen.id) return;
    making=seen.id;
    posed(asSeen(seen),post).then(snake=>{
      if (making!==seen.id) return snake.free();
      spare?.snake.free();
      snake.object.visible=false;
      group.add(snake.object);
      ring?.through(snake.object,true);
      spare={id:seen.id,snake};
    }).catch(error=>console.error(error));
  }
  /** Whoever is about to be held out keeps their own colors for the rest of it. */
  function meet(seen: SnakeSeen) {
    if (wanted===seen.id) return;
    wanted=seen.id;
    looks[0]=asSeen(seen);
    if (spare?.id!==seen.id) return fetch(0);
    snakes[0]?.free();
    snakes[0]=spare.snake;
    spare=null;
    making="";
  }

  // ---- The lines ----

  /** A point beside a staff: how far up it, which way round it, and how far out. */
  const beside=(staff: THREE.Matrix4,up: number,round: number,out: number): Knot=>{
    const at=new V(out*Math.cos(round),up,out*Math.sin(round)).applyMatrix4(staff);
    return [at,at.clone().sub(new V(0,up,0).applyMatrix4(staff)).normalize()];
  };
  /** Which way is up for whoever holds this staff. */
  const upright=(staff: THREE.Matrix4)=>new V(0,0,1).transformDirection(staff).y<=0 ? UP : UP.clone().negate();
  const curve=(points: THREE.Vector3[],back: (share: number)=>THREE.Vector3,count: number): Knot[]=>
    new THREE.CatmullRomCurve3(points,false,"centripetal").getPoints(count).map((at,i)=>[at,back(i/count)]);
  /** Round a staff from the fork toward the hands, with the rest hanging down. */
  function wound(staff: THREE.Matrix4,turns: number,start: number,from: number,to: number,sway: number): Knot[] {
    const count=Math.ceil(16*turns), up=upright(staff);
    const coil=Array.from({length:count+1},(_,i)=>beside(staff,from+(to-from)*i/count,start+2*Math.PI*turns*i/count,.085));
    const last=coil[count]![0], aside=coil[count]![1];
    const down=(far: number,out: number)=>last.clone().addScaledVector(up,-far).addScaledVector(aside,out);
    return [...coil,...curve([last,down(.14,.05),down(.5,.09+sway),down(.84,.02+1.6*sway),down(1.1,.12+2*sway)],()=>aside,12).slice(1)];
  }
  /** Held out: the neck reaches from the fork to `nose`, and arrives there going `way`. */
  function out(staff: THREE.Matrix4,nose: THREE.Vector3,way: THREE.Vector3,back: THREE.Vector3): Line {
    const coil=wound(staff,1.2,Math.PI/2,FORK+.02,FORK-.2,0), start=coil[0]![0], up=upright(staff);
    const bend=start.distanceTo(nose);
    const neck=new THREE.CubicBezierCurve3(nose,nose.clone().addScaledVector(way,-.42*bend),start.clone().addScaledVector(toward,.3*bend*(staff===staffs[0] ? 1 : -1)).addScaledVector(up,.14*bend),start);
    return threaded([...neck.getSpacedPoints(16).map((at,i): Knot=>[at,back.clone().lerp(up,rise(0,.6,i/16))]).slice(0,-1),...coil]).line;
  }
  /** Both necks, round each other, over the ring. */
  function twined(which: number,staff: THREE.Matrix4,top: number,turn: number): Line {
    const from=new V(middle.x,level+.16*(staff===staffs[0] ? 1 : -1),middle.z), knots: Knot[]=[], count=26, turns=1.35, start=which*Math.PI;
    for (let i=0;i<=count;i++) {
      const share=i/count, round=start+turn+2*Math.PI*turns*share, wide=.075+.07*(1-rise(0,.16,share)), side=new V().addScaledVector(across,Math.cos(round)).addScaledVector(toward,Math.sin(round));
      knots.push([new V(middle.x,level+top-(top-(from.y-level))*share,middle.z).addScaledVector(side,wide),side]);
    }
    const coil=wound(staff,.8,Math.PI/2,FORK+.02,FORK-.14,0), last=knots[count]![0], first=coil[0]![0], up=upright(staff);
    const link=new THREE.CubicBezierCurve3(last,last.clone().addScaledVector(up,-.12).addScaledVector(toward,staff===staffs[0] ? -.35 : .35),first.clone().addScaledVector(toward,staff===staffs[0] ? .4 : -.4).addScaledVector(up,.1),first);
    return threaded([...knots,...link.getSpacedPoints(12).slice(1,-1).map((at): Knot=>[at,up]),...coil]).line;
  }
  /** Both of them on one staff, with their heads up at the end of it. */
  function shared(which: number,staff: THREE.Matrix4,sway: number): Knot[] {
    const start=which*Math.PI, coil=wound(staff,2.1,start,FORK-.02,HANDS,.03*sway*(which ? 1 : -1)), up=upright(staff);
    const side=coil[0]![1].clone().addScaledVector(up,-coil[0]![1].dot(up)).normalize(), first=coil[0]![0], ahead=new V(0,1,0).transformDirection(staff);
    const head=new V(0,FORK,0).applyMatrix4(staff).addScaledVector(up,.44+.02*sway).addScaledVector(ahead,.24).addScaledVector(side,.2+.015*sway);
    const neck=curve([head,head.clone().addScaledVector(up,-.12).addScaledVector(side,.09),first.clone().addScaledVector(ahead,.2).addScaledVector(up,.06),first],()=>side,10);
    return [...neck.slice(0,-1),...coil];
  }
  /** The nest: two arms of one spiral, with a head at the inner end of each. */
  function arm(which: number,long: number,stir: number,sunk=0): Knot[] {
    const knots: Knot[]=[], floor=height(nest!.x,nest!.z)+.15-sunk;
    let far=0, round=which*Math.PI+.5;
    for (let away=HEART;far<long+.4;) {
      const lifts=.1*(1-rise(.1,.42,far))+.24*rise(long-.34,long,far);
      knots.push([new V(nest!.x+away*Math.cos(round),floor+lifts+stir*.01*(1-rise(0,.3,far)),nest!.z+away*Math.sin(round)),UP]);
      const step=.055/away;
      round+=step;
      away+=2*PITCH*step/(2*Math.PI);
      far+=.055;
    }
    return knots;
  }
  /** All the way from the staff into the nest. `share` is how far along they are. */
  function slide(which: number,staff: THREE.Matrix4,long: number,share: number): Line {
    const own=arm(which,long,0), begun=shared(which,staff,0), head=begun[0]![0], side=begun[0]![1], last=own[own.length-1]![0], next=own[own.length-2]![0];
    const ground=(x: number,z: number)=>height(x,z)+.055, leave=last.clone().sub(next).normalize();
    const foot=head.clone().addScaledVector(side,.34), far=last.clone().addScaledVector(leave,.4), steps=Math.max(4,Math.ceil(Math.hypot(foot.x-far.x,foot.z-far.z)/.16));
    const wave=new V(foot.z-far.z,0,far.x-foot.x).normalize(), walk=Array.from({length:steps+1},(_,i)=>{
      const at=far.clone().lerp(foot,i/steps).addScaledVector(wave,.13*Math.sin(i*.16*2*Math.PI/.95+which*2)*rise(0,.2,i/steps)*(1-rise(.8,1,i/steps)));
      at.y=ground(at.x,at.z);
      return at;
    });
    const down=foot.clone();
    down.y=ground(foot.x,foot.z)+.06;
    const drop=curve([walk[steps]!,down.clone().addScaledVector(side,-.05).setY(down.y+.2),head.clone().addScaledVector(side,.3).addScaledVector(UP,-.16),head.clone().addScaledVector(side,.12).addScaledVector(UP,.1),head],i=>UP.clone().lerp(side,rise(.1,.5,i)),14);
    const before=threaded([...own,...walk.slice(0,-1).map((at): Knot=>[at,UP]),...drop]), all=threaded([...own,...walk.slice(0,-1).map((at): Knot=>[at,UP]),...drop.slice(0,-1),...begun]);
    return (behind,at,back)=>all.line(behind+before.long*(1-share),at,back);
  }

  // ---- What can be heard ----

  function hear(play: Play,far: number) {
    // Close by, all of it. From farther off, only what calls somebody over.
    const loud=1-rise(10,60,far);
    if (far>16) {
      says(play,"open",()=>sound.tone(110,3.2,.05*loud,"sine",164),.05);
      for (let i=0;i<9;i++) says(play,"argue",()=>sound.shake(.4*loud,i%2 ? .3 : -.3,i%2 ? .86 : 1.08),.4+1.15*i);
      return;
    }
    const at=(step: string,after: number,what: () => void)=>{ const since=play.since(step), was=since-(play.age-before); if (was<after && since>=after) what(); };
    at("open",.05,()=>{ sound.tone(110,3.2,.05,"sine",164); sound.tone(220,2.6,.02,"triangle",330,.3); sound.rustle(2.4,.02,900); });
    at("noses",.15,()=>{ sound.tone(660,.5,.05,"sine",880); sound.tone(990,.7,.03,"sine",990,.12); });
    // One side, and then the other, and then both at once.
    for (let i=0;i<9;i++) at("argue",.4+1.15*i,()=>sound.shake(.5,i%2 ? .5 : -.5,i%2 ? .86 : 1.08));
    at("wrap",.2,()=>sound.rustle(3,.03,1500));
    at("wrap",3.4,()=>{ sound.shake(.3,-.4,1.08); sound.shake(.3,.4,.86); });
    at("yours",.2,()=>sound.rustle(2.2,.03,1100));
    at("settle",.3,()=>sound.rustle(4,.025,1300));
    at("settle",15,()=>{ sound.shake(.22,-.3,1.08); sound.shake(.22,.3,.86); });
  }

  // ---- Every frame ----

  const nose=[new V(),new V()], fall=new V(), quiet=new THREE.Quaternion(), turned=new THREE.Quaternion();
  /** What a staff does that nobody has in their hands just now. */
  function propped(staff: THREE.Matrix4,x: number,z: number) {
    turned.setFromEuler(new THREE.Euler(1.23,Math.atan2(toward.x,toward.z),0,"YXZ"));
    staff.compose(fall.set(x,middle.y+1.12,z).addScaledVector(toward,.27),turned,new V(1,1,1));
    staff.setPosition(fall.addScaledVector(new V(0,1,0).transformDirection(staff),REACH));
  }
  /** Whoever stands at the edge on the other side, upside down. */
  const below=(at: Place): Partial<Cue>=>({
    height:level+SILL,turn:quiet.setFromEuler(new THREE.Euler(Math.PI,Math.atan2(-toward.x,toward.z),0,"XYZ")).clone(),
    dress:object=>ring!.through(object),faces:at,
  });

  /** Seconds since the ring began to shut, or below zero. */
  const closes=(play: Play)=>play.since("lights")+(home ? 2 : -4);

  return (now: Now)=>{
    const play=playing(now,home ? "introduced" : "hither/introduced"), away=Math.hypot(now.focus.x-post.x,now.focus.z-post.z), near=away<70;
    const settled=home && now.there.marks.some(mark=>mark.kind==="pair");
    beacon(play ? Math.min(1,play.age/2.6)*(1-rise(0,2.4,closes(play))) : 0,away,now.time);
    if (near) prepare();
    const {view,you}=now, people=[{id:you.id,x:you.x,z:you.z,role:you.role},...(view.hikers ?? [])];
    // A snake on a staff beside the ring might be about to meet somebody, and leans that way.
    const close=(view.snakes ?? []).filter(snake=>snake.carriedBy && Math.hypot(snake.x-post.x,snake.z-post.z)<LEANS);
    for (const {id} of close) cast.push({id,leans:post});
    const begins=({carriedBy}: SnakeSeen)=>play && (carriedBy===you.id ? play.mine : view.hikers.some(one=>one.id===carriedBy && one.name===play.by));
    const held=home && (!play || play.since("hands")<0) && (close.find(begins) ?? close[0]);
    // Those in the nest keep their own colors until they have gone.
    if (held) brought=held; else if (!play) brought=null;
    if (brought && (!settled || play && play.age>DOWN)) meet(brought);
    else if (brought && ring) comes(brought);
    if (!play || !near || !ring) {
      before=-1; holder=null; guest=null;
      says(null,"open",()=>{});
      ring?.show(0,{camera:now.camera,time:now.time,touched:-1});
      snakes.forEach((snake,which)=>{
        if (!snake) return;
        snake.object.visible=settled && near;
        if (!snake.object.visible) return;
        const other=snakes[1-which]?.head, row=Math.sin(now.time*.21+which)>.93 ? 1 : 0;
        snake.pose({line:threaded(arm(which,snake.long,Math.sin(now.time*1.1+which*2))).line,looks:other && fall.copy(other).setY(other.y+.02),rattles:row},now.time,now.dt);
      });
      return;
    }

    // Its age can step back a little when a message comes. More than that, and it is another one.
    if (before<0 || play.age<before-1) {
      before=play.age;
      // Whoever carries a snake here began it. Without them, it comes from where the trail does.
      const bring=held || brought, carrier=bring ? bring.carriedBy : null, who=people.find(one=>one.id===carrier);
      holder=who?.id ?? null;
      // A wild one is home again at once, and only a player still has to be somewhere.
      guest=bring && !bring.finish ? bring.id : null;
      stood=who ?? {x:post.x-EDGE,z:post.z};
      toward.set(post.x-stood.x,0,post.z-stood.z);
      if (toward.length()<.5) toward.set(1,0,0);
      toward.normalize();
      across.set(-toward.z,0,toward.x);
      // Everybody who stands there looks, on both worlds. A little to one side, so that nobody has to look through their own head, and less so from farther off.
      const back=rise(3,10,away);
      if (play.age<2 && away<16) stage.glance(Math.atan2(now.focus.x-post.x,now.focus.z-post.z),-.42+.16*back,(.5-.22*back)*(portrait() ? .35 : 1));
    }
    const {age}=play, {time}=now, since=play.since, watching=away<16;
    hear(play,away);
    const lies=guest && since("hands")>=0 && since("settle")<15.5 && (view.snakes ?? []).find(snake=>snake.id===guest);
    if (lies && nest && Math.hypot(lies.x-nest.x,lies.z-nest.z)<2.4) cast.push({id:lies.id,gone:true});
    const just=(step: string,after=0)=>watching && since(step)>=after && since(step)-(age-before)<after;
    // Whoever is the snake has just been set down beside the nest, and looks at the ring from there.
    const low=now.you.role==="snake";
    if (low && just("hands",.7)) stage.glance(Math.atan2(now.you.x-post.x,now.you.z-post.z),-.16,.12);
    if (just("lights")) stage.glance(Math.atan2(-TWIN.x,-TWIN.z),low ? .34 : portrait() ? .3 : .2);
    // They are on their way down, and it is worth watching where to.
    if (home && just("settle",4)) {
      const back=rise(3,9,Math.hypot(now.focus.x-nest.x,now.focus.z-nest.z));
      stage.glance(Math.atan2(now.focus.x-nest.x,now.focus.z-nest.z),-.4+.06*back,portrait() ? -.62+.42*back : -.42);
    }
    before=Math.max(before,age);

    const shuts=closes(play);
    ring.show(Math.min(1,age/2.6)*(1-rise(0,2.4,shuts)),{camera:now.camera,time,touched:since("noses")});

    // ---- Who holds them ----
    const [top,under]=staffs, x=post.x-EDGE*toward.x, z=post.z-EDGE*toward.z, far={x:post.x+EDGE*toward.x,z:post.z+EDGE*toward.z};
    const hands=rise(0,1.2,since("hands"));
    const waits: Cue=home
      ? them.part(far.x,far.z,false,{...below(post),staff:under})
      : {id:"somebody",extra:{look:SOMEBODY,x:far.x,z:far.z},...below(post),staff:under};
    if (shuts<2.6) cast.push(waits);
    const leaves=since("settle"), carried=since("settle")<8;
    if (home) {
      const hiker=people.find(one=>one.id===holder);
      // Their arms are theirs again as soon as the two of them have gone.
      if (hiker && since("hands")>=0 && carried) cast.push({id:hiker.id,staff:top,steady:hands*(1-rise(6.4,8,leaves)),...(since("yours")<3 ? {faces:post} : {})});
      if (!hiker || Math.hypot(hiker.x-post.x,hiker.z-post.z)>40) propped(top,x,z);
    } else {
      // Then they put the staff away, look up for a while, and go round behind the stone.
      const goes=rise(0,14,leaves-1), spot={x:x+(5.2-(x-post.x))*goes,z:z+(-9-(z-post.z))*goes};
      if (play.ending(1)>0) cast.push(them.part(spot.x,spot.z,goes>0,{faces:since("lights")<0 ? post : {x:x+TWIN.x*9,z:z+TWIN.z*9},...(since("yours")<5 ? {staff:top} : {})}));
    }

    // ---- And the two of them ----
    const lean=rise(0,3.6,since("hands")), up=rise(0,2.2,since("argue")), wraps=rise(0,1,since("wrap")/5), yours=since("yours")/4.2, goal=home ? top : under;
    snakes.forEach((snake,which)=>{
      if (!snake) return;
      // Two who lie there already go down under their stone, to make room.
      if (settled && age<DOWN) {
        snake.object.visible=true;
        return snake.pose({line:threaded(arm(which,snake.long,0,.7*rise(0,DOWN,age))).line,rattles:0},time,now.dt);
      }
      const mine=which===own, staff=staffs[which===own ? 0 : 1], sign=mine ? 1 : -1, side=which ? 1 : -1;
      snake.object.visible=age>1.5 && (home || since("settle")<4);
      if (!snake.object.visible) return;
      // Each jabs at the other in turn. It is about a rock.
      const beat=since("argue")/1.15, turn=Math.floor(beat)%2===which ? Math.sin(Math.PI*(beat%1)) : 0, cross=up*(1-wraps), jab=now.still ? 0 : cross*turn;
      const ease=now.still ? 0 : Math.sin(time*1.3+which*2.2);
      const meets=nose[which]!.set(middle.x,level,middle.z);
      const start=new V(0,FORK,0).applyMatrix4(staff).addScaledVector(toward,.35*sign).addScaledVector(UP,.12*sign);
      // Over the ring, with a nose at the water. Then up, face to face.
      const low=meets.clone().addScaledVector(UP,sign*(snake.snout+.015+.2*(1-rise(2.4,4.4,since("hands")))));
      const high=meets.clone().addScaledVector(UP,.62+.03*ease).addScaledVector(across,side*(.1+snake.snout+.16*cross-.13*jab));
      const spot=start.lerp(low,lean).lerp(high,up), way=UP.clone().multiplyScalar(-sign).lerp(across.clone().multiplyScalar(-side),up).normalize();
      const back=toward.clone().multiplyScalar(-1).lerp(UP,up).normalize();
      let line: Line=out(staff,spot,up<1 ? way : way.clone().addScaledVector(UP,.9).normalize(),back);
      if (wraps>0) line=between(line,twined(which,staff,.66,.12*ease),wraps,snake.long);
      if (yours>0) line=between(line,threaded(shared(which,goal,ease)).line,yours,snake.long);
      if (home && leaves>0) line=leaves<16 ? slide(which,goal,snake.long,rise(0,15.5-which,leaves-.6*which)) : threaded(arm(which,snake.long,ease)).line;
      const other=snakes[1-which]?.head, sees=up>.2 && other && !(leaves>0 && leaves<13) ? fall.copy(other) : null;
      const cross2=since("wrap")<0 ? cross*(turn>.05 ? 1 : .25) : Math.sin(age*.9+which*2)>.86 ? .8 : 0;
      snake.pose({line,looks:sees,rattles:cross2,gape:.5*jab},time,now.dt);
    });
  };
}
