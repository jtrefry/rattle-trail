// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How somebody in the air is drawn, and how a player steers. The rules are in
// `server/src/game/glide.rt`, which says ten times a second where a flyer is.
// Between two views they go on as they were going.
import * as THREE from "three";
import type { Actor } from "./actor.ts";
import type { Branch, Flight, Realm } from "./api.ts";
import { gripAt, save } from "./bushcraft.ts";
import { tilt } from "./crouch.ts";
import { carryHead } from "./lunge.ts";
import { advanceSnakeRig, approach } from "./motion.ts";
import { greatLeaf, HOLDS } from "./worlds/leaf.ts";
import { rise, speck, underfoot } from "./worlds/painter.ts";

/** Somebody in the air, at this moment. */
export interface Sky {
  x: number;
  z: number;
  /** Meters over the world's zero. */
  high: number;
  /** Where they go: 0 is south, and a quarter turn is east. */
  way: number;
  turning: number;
  ahead: number;
  climb: number;
  wing: string;
  /** How far they lean, from -1 on the left to 1 on the right. */
  bank: number;
  /** Seconds since they left the ground. */
  age: number;
}

const arc=(turn: number)=>Math.atan2(Math.sin(turn),Math.cos(turn));

/** Follows one flyer without steps. */
export function follower() {
  let told: Flight | null=null, truth: Sky | null=null, shown: Sky | null=null;
  /** On by this much time, at the pace that the server gave. */
  const go=(one: Sky,dt: number)=>{
    one.way-=truth!.turning*dt;
    one.x+=Math.sin(one.way)*truth!.ahead*dt;
    one.z+=Math.cos(one.way)*truth!.ahead*dt;
    one.high+=truth!.climb*dt;
  };
  return (body: { x: number; z: number; flight?: Flight | null },dt: number): Sky | null=>{
    const {flight}=body;
    if (!flight) return told=truth=shown=null;
    // The same step can be told twice, and by then it is old.
    const fresh=!told || told.high!==flight.high || told.way!==flight.way || told.ahead!==flight.ahead;
    if (truth) go(truth,dt);
    if (fresh || !truth) {
      truth={x:body.x,z:body.z,...flight,bank:0,age:0};
      told=flight;
    }
    if (!shown || Math.hypot(truth.x-shown.x,truth.z-shown.z)>12) shown={...truth,age:shown?.age ?? 0};
    else {
      go(shown,dt);
      const share=-Math.expm1(-dt/.16);
      shown.x+=(truth.x-shown.x)*share;
      shown.z+=(truth.z-shown.z)*share;
      shown.high+=(truth.high-shown.high)*share;
      shown.way+=arc(truth.way-shown.way)*share;
      shown.ahead+=(truth.ahead-shown.ahead)*share;
      shown.climb+=(truth.climb-shown.climb)*share;
    }
    shown.turning=truth.turning;
    shown.wing=truth.wing;
    shown.age+=dt;
    shown.bank=approach(shown.bank,THREE.MathUtils.clamp(truth.turning/1.05,-1,1),dt,.18);
    return shown;
  };
}

/** What a flyer asks for: `lean` is -1 to the left and 1 to the right, and `pull` is 1 to slow down. */
export function steering(keys: Set<string>,finger: { x: number; y: number } | null) {
  const held=(...names: string[])=>names.some(name=>keys.has(name));
  let lean=Number(held("d","arrowright"))-Number(held("a","arrowleft")), pull=Number(held("s","arrowdown"));
  if (finger) {
    if (Math.abs(finger.x)>.2) lean+=finger.x;
    if (finger.y>.6) pull=1;
  }
  return {lean:THREE.MathUtils.clamp(Math.round(lean*20)/20,-1,1),pull};
}

/** The branch that somebody is on, or on the way up to. */
export function branchAt(realm: Pick<Realm,"loft"> | null,x: number,z: number): (Branch & { way: number }) | null {
  let best: Branch | null=null, least=Infinity;
  for (const one of [...realm?.loft?.launches ?? [],...realm?.loft?.perches ?? []]) {
    // Anywhere between the foot and the tip.
    const dx=one.tip.x-one.foot.x, dz=one.tip.z-one.foot.z, t=THREE.MathUtils.clamp(((x-one.foot.x)*dx+(z-one.foot.z)*dz)/(dx*dx+dz*dz || 1),0,1);
    const away=Math.hypot(x-one.foot.x-dx*t,z-one.foot.z-dz*t);
    if (away<least) { least=away; best=one; }
  }
  return best && least<2 ? {...best,way:Math.atan2(best.tip.x-best.foot.x,best.tip.z-best.foot.z)} : null;
}

// ---- A hiker ----

interface Limbs { hips: THREE.Object3D; spine: THREE.Object3D; neck: THREE.Object3D; legs: [thigh: THREE.Object3D, calf: THREE.Object3D, foot: THREE.Object3D][] }

/** The bones that a pose turns. Each is remembered once, so that the next step of the animation starts from its own. */
function limbs(actor: Actor): Limbs | null {
  const get=(name: string)=>actor.group.getObjectByName("Bip01_"+name);
  const hips=get("Pelvis"), spine=get("Spine1"), neck=get("Neck");
  if (!hips || !spine || !neck) return null;
  const legs=["L","R"].map(side=>["Thigh","Calf","Foot"].map(name=>get(side+"_"+name)!) as Limbs["legs"][number]);
  for (const bone of [spine,neck,...legs.flat()]) save(actor,bone);
  actor.group.updateMatrixWorld(true);
  return {hips,spine,neck,legs};
}

/** Turn both legs at the hip, the knee, and the ankle. Forward is above zero at the hip, and a bent knee is above zero. */
function legsTo(actor: Actor,{legs}: Limbs,turn: (side: -1 | 1) => [hip: number, knee: number, ankle: number]) {
  const across=new THREE.Vector3(1,0,0).applyQuaternion(actor.group.quaternion);
  legs.forEach(([thigh,calf,foot],i)=>{
    const [hip,knee,ankle]=turn(i ? 1 : -1);
    tilt(thigh,across,-hip);
    thigh.updateMatrixWorld(true);
    tilt(calf,across,knee);
    calf.updateMatrixWorld(true);
    tilt(foot,across,ankle);
  });
}

/** Turn the whole body about a point inside it. That moves its feet, so where they belong is kept, or the next frame would take it for a step. */
function swing(actor: Actor,pitch: number,yaw: number,roll: number,pivot: THREE.Vector3) {
  const {group}=actor;
  actor.planted??=group.position.clone();
  group.rotation.set(pitch,yaw,roll,"YXZ");
  group.position.add(pivot).sub(pivot.clone().applyQuaternion(group.quaternion));
  group.updateMatrixWorld(true);
}

/** The leaf over somebody's head. It belongs to the scene and not to the body, so that whoever looks through their own eyes sees it too. */
export type Sail=ReturnType<typeof greatLeaf>;
export function carrySail(actor: Actor & { sail?: Sail | null },scene: THREE.Object3D,has: boolean) {
  if (has && !actor.sail) {
    actor.sail=greatLeaf();
    actor.sail.object.traverse(one=>{ one.castShadow=true; });
    scene.add(actor.sail.object);
  } else if (!has && actor.sail) {
    dropped(scene,actor.sail.object);
    actor.sail=null;
  }
}

/** Hang on to the leaf with both hands, and put it where the hands are. `raised` is where they reach for, from the feet. */
function holdSail(actor: Actor & { sail?: Sail | null },raised: THREE.Vector3,pitch: number) {
  const {group,sail}=actor;
  const hands=(["L","R"] as const).map((side,i)=>gripAt(actor,side,raised.clone().add(HOLDS[i]!)));
  if (!sail) return;
  const at=hands[0]!.add(hands[1]!).multiplyScalar(.5), turned=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),pitch);
  // The hands are a little lower than its middle.
  at.sub(new THREE.Vector3(0,HOLDS[0].y,HOLDS[0].z).applyQuaternion(turned));
  sail.object.position.copy(group.localToWorld(at));
  sail.object.quaternion.copy(group.quaternion).multiply(turned);
}

const HANDS=new THREE.Vector3(0,2.05,.12);

/** Under a leaf, or falling without one, or on the way down a trunk. `time` stands still for less motion. */
export function poseFlyer(actor: Actor & { sail?: Sail | null },sky: Sky,time: number) {
  const {group}=actor, slow=1-rise(5,8,sky.ahead), own=group.id;
  group.position.y=sky.high;
  if (sky.wing==="bark") {
    // Both arms and both legs round it, and down. Near the ground both feet push off from it.
    const push=rise(.5,4,-sky.ahead);
    swing(actor,.1-.3*push,sky.way,.03*Math.sin(time*11)*(1-push),new THREE.Vector3(0,1,0));
    const body=limbs(actor);
    if (!body) return;
    legsTo(actor,body,side=>[.95-.5*push+.05*side*Math.sin(time*9),1.25-.95*push,-.2]);
    for (const [side,x] of [["L",.3],["R",-.3]] as const) gripAt(actor,side,new THREE.Vector3(x*(1+1.1*push),1.5-.1*push+.03*Math.sin(time*10+x*9),.5-.15*push));
    slingSail(actor);
    return;
  }
  if (sky.wing==="nothing") {
    const flail=Math.min(1,sky.age*1.5), beat=time*7+own;
    swing(actor,-.3*flail+.12*Math.sin(time*2.3),sky.way,.16*flail*Math.sin(time*3.1),new THREE.Vector3(0,1,0));
    const body=limbs(actor);
    if (!body) return;
    legsTo(actor,body,side=>[.5+.45*side*Math.sin(beat),.9-.4*side*Math.cos(beat),.3]);
    for (const [side,s] of [["L",1],["R",-1]] as const)
      gripAt(actor,side,new THREE.Vector3(s*(.62+.08*Math.sin(beat+s)),1.62+.3*Math.sin(beat+s*1.3),.1+.3*Math.cos(beat+s*1.3)));
    return;
  }
  // The legs come after the hands, and forward again to slow down or to land.
  const down=Math.max(0,sky.high-(underfoot.height?.(sky.x,sky.z) ?? 0)), land=1-rise(.6,4,down), lazy=.05*Math.sin(time*1.7+own);
  const trail=.55*(1-slow)+.12-.42*Math.max(land,slow*.6)+lazy;
  swing(actor,trail,sky.way,.62*sky.bank+.03*Math.sin(time*1.1+own),HANDS);
  const body=limbs(actor);
  if (body) {
    const across=new THREE.Vector3(1,0,0).applyQuaternion(group.quaternion);
    tilt(body.spine,across,-.22*trail);
    tilt(body.neck,across,-.75*trail);
    const kick=.09*Math.sin(time*2.1+own);
    legsTo(actor,body,side=>[-.1-.07*side+side*kick+.75*land,.26+.09*side-side*kick+.2*land,.55*(1-land)]);
  }
  // The leaf stays flatter than the body, and its front comes up to slow down.
  holdSail(actor,HANDS,-trail*.8-.3*Math.max(slow,land));
  actor.sail?.ease(.1+.05*Math.sin(time*5+own)-.1*slow+.03*Math.sin(time*13));
}

/** Held up by nothing but warm air. The legs hang, and each goes its own way. So do the arms, with nothing in the hands. */
export function poseFloat(actor: Actor,time: number) {
  const body=limbs(actor), beat=time*1.1+actor.group.id;
  if (!body) return;
  tilt(body.spine,new THREE.Vector3(1,0,0).applyQuaternion(actor.group.quaternion),-.08);
  legsTo(actor,body,side=>[.2+.22*side*Math.sin(beat),.5-.2*side*Math.sin(beat+.7),.55]);
  if (actor.tool) return;
  for (const [side,s] of [["L",1],["R",-1]] as const)
    gripAt(actor,side,new THREE.Vector3(s*(.58+.05*Math.sin(beat*.8)),1.24+.1*Math.sin(beat+s),.16+.1*Math.cos(beat*.7+s)));
}

/** On the ground a leaf is carried as an ant would: overhead, folded, and on edge. */
export function poseCarrier(actor: Actor & { sail?: Sail | null },time: number) {
  actor.group.updateMatrixWorld(true);
  const stride=actor.stride ?? 0;
  holdSail(actor,new THREE.Vector3(0,2-.3*(actor.crouch ?? 0)+.02*stride*Math.sin(time*9),.1),-.02+.05*stride*Math.sin(time*4.5));
  // Most of it is in front, where it hides nobody.
  actor.sail?.object.translateZ(.95);
  actor.sail?.ease(1.46+(.02+.05*stride)*Math.sin(time*(3+6*stride)));
}

/** Folded, tip up, and over one shoulder while both hands are busy. */
export function slingSail({group,sail}: Actor & { sail?: Sail | null }) {
  if (!sail) return;
  sail.object.position.copy(group.localToWorld(new THREE.Vector3(-.62,1.35,-.3)));
  sail.object.quaternion.copy(group.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2-.1,.5,.22)));
  // Folded in two, like a letter.
  sail.ease(1.4);
}

/** How far the vine hangs from whoever climbs it. The branches in a world's folder are drawn to fit. */
export const ROPE=.4;
/** Up a vine, hand over hand. `up` is how high they are, in meters. */
export function poseClimber(actor: Actor & { sail?: Sail | null },branch: { way: number; wind: boolean },up: number,time: number) {
  const {group}=actor;
  if (branch.wind) {
    // The wind does all of it, and turns them about as it likes.
    return poseFlyer(actor,{x:group.position.x,z:group.position.z,high:group.position.y,way:branch.way+up*.35,turning:0,ahead:4,climb:4,wing:"leaf",bank:.25,age:9},time);
  }
  swing(actor,.06,branch.way+Math.PI,.05*Math.sin(up*5.7),new THREE.Vector3(0,1,0));
  const body=limbs(actor), reach=up*5.7;
  if (!body) return;
  tilt(body.neck,new THREE.Vector3(1,0,0).applyQuaternion(group.quaternion),-.4);
  legsTo(actor,body,side=>[.85+.4*side*Math.sin(reach),1.35+.25*side*Math.sin(reach),.35]);
  for (const [side,s] of [["L",1],["R",-1]] as const) gripAt(actor,side,new THREE.Vector3(s*.05,1.62+.27*s*Math.sin(reach),ROPE));
  slingSail(actor);
}

/** The end of a long fall: over once, and then a while on hands and knees. `age` is in seconds. True until they are up again. */
export function poseRoll(actor: Actor,age: number,still: boolean): boolean {
  if (age<0 || age>3) return false;
  const over=still ? 1 : rise(0,.85,age), low=1-rise(1.9,2.9,age);
  if (over<1) {
    // Low and round, about the middle of the body.
    actor.group.position.y-=.42*Math.sin(Math.PI*Math.min(1,over*1.1));
    swing(actor,2*Math.PI*over,actor.group.rotation.y,0,new THREE.Vector3(0,.72,0));
  } else swing(actor,.3*low,actor.group.rotation.y,.06*low*Math.sin(age*5),new THREE.Vector3());
  const body=limbs(actor);
  if (!body) return true;
  const tuck=over<1 ? Math.sin(Math.PI*Math.min(1,over+.15)) : 0;
  tilt(body.spine,new THREE.Vector3(1,0,0).applyQuaternion(actor.group.quaternion),.95*tuck+.35*low);
  legsTo(actor,body,()=>[1.9*tuck,2.1*tuck,.2*tuck]);
  if (over<1) for (const [side,x] of [["L",.2],["R",-.2]] as const) gripAt(actor,side,new THREE.Vector3(x,.95,.45));
  return true;
}

/** How much slower and higher a jump is than at home, from 0 there to 1 where it lasts twice as long. */
export const lightness=(gravity: number)=>THREE.MathUtils.clamp(1/gravity-1,0,1);

/**
 * A jump: a push with one leg behind, both knees up, and both feet reaching for
 * the ground. Where little pulls anybody down it is the same jump, only longer,
 * larger, and with a while of hanging there. `part` goes from 0 to 1, and past
 * it on the ground.
 */
export function poseLeap(actor: Actor,part: number,light: number) {
  if (part<=0 || part>=1) return;
  // The first moment is still the pose they jumped from, and the last is already the one they stand in.
  const much=(.86+.14*light)*rise(0,.15-.08*light,part)*(1-rise(.93,1,part));
  const push=(1-rise(.1,.34,part))*much, hang=rise(.12,.4,part)*(1-rise(.68,.96,part))*much, reach=rise(.7,.95,part)*much;
  swing(actor,.2*push+.1*hang-.08*reach,actor.group.rotation.y,0,new THREE.Vector3(0,1,0));
  const body=limbs(actor);
  if (!body) return;
  tilt(body.neck,new THREE.Vector3(1,0,0).applyQuaternion(actor.group.quaternion),-.2*push-.1*hang);
  // One leg pushes longest, both fold and float, and both reach down for the ground.
  legsTo(actor,body,side=>[side>0 ? -.45*push+.75*hang+.35*reach : .7*push+.35*hang+.2*reach,side>0 ? .1*push+1.15*hang+.3*reach : .9*push+.8*hang+.2*reach,(side>0 ? .75 : .3)*push+.5*hang-.15*reach]);
  const wide=.32+.34*hang+.14*reach, high=.95+.5*push+.42*hang+.2*reach, holds=Math.min(1,2.4*(push+hang+reach));
  const hands=([["L",1],["R",-1]] as const).map(([side,s])=>reachFor(actor,side,new THREE.Vector3(s*wide,high+.1*s*push,.28+.2*push-.12*hang),holds));
  // Whatever is in the right hand goes where that goes. A stick hangs from it, and its foot trails.
  if (actor.tool?.name!=="staff") return;
  actor.tool.position.lerp(hands[1]!,holds);
  actor.tool.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(.25+.3*push,0,-.12*hang)),holds);
}

/** Where a hand holds something, as `gripAt` has it. */
const PALM=new THREE.Vector3(.084,.028,0);
/** Move a hand part of the way from where it is, from 0 to 1, so that it neither leaves nor comes back all at once. */
function reachFor(actor: Actor,side: "L" | "R",to: THREE.Vector3,share: number) {
  const hand=actor.group.getObjectByName(`Bip01_${side}_Hand`);
  if (hand) to.lerpVectors(actor.group.worldToLocal(hand.localToWorld(PALM.clone())),to,share);
  return gripAt(actor,side,to);
}

// ---- A snake ----

/** How much wider a snake is with its ribs spread, in steps. */
const SPREAD=[0,.35,.7,1] as const;
type Skin=THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
interface Ribs { meshes: { geometry: THREE.BufferGeometry; shapes: Skin[] }[]; step: number }

/** Work out once how a snake looks flat. Its head and its rattle stay as they are. */
function ribsOf(animal: NonNullable<Actor["animal"]>): Ribs {
  const neck=animal.motion.v0b.z, long=animal.motion.TL, made=new Map<Skin,Skin[]>(), meshes: Ribs["meshes"]=[];
  animal.object.traverse(node=>{
    const {geometry}=node as Partial<THREE.Mesh>, shape=geometry?.getAttribute("position");
    if (!geometry || !shape || !geometry.getAttribute("aTint")) return;
    let shapes=made.get(shape);
    if (!shapes) {
      shapes=SPREAD.map(share=>{
        if (!share) return shape;
        const own=shape.clone() as THREE.BufferAttribute;
        for (let i=0;i<own.count;i++) {
          const back=(neck-own.getZ(i))/long, flat=share*rise(.02,.12,back)*(1-rise(.72,.9,back));
          own.setX(i,own.getX(i)*(1+1.5*flat));
        }
        return own;
      });
      made.set(shape,shapes);
    }
    meshes.push({geometry,shapes});
  });
  return {meshes,step:0};
}
function spread(ribs: Ribs,step: number) {
  if (ribs.step===step) return;
  ribs.step=step;
  for (const {geometry,shapes} of ribs.meshes) geometry.setAttribute("position",shapes[step]!);
}

export interface Glider extends Actor { ribs?: Ribs; spreading?: number; swims?: { x: number; z: number } | null }

/** Flat as a ribbon, swimming through the air behind its own head, or straight up a trunk. `steep` is how far down it looks. */
export function poseGlider(actor: Glider,at: { x: number; y: number; z: number },way: number,steep: number,wide: boolean,bank: number,dt: number,time: number) {
  const {animal}=actor;
  if (!animal) return;
  if (!actor.swims) {
    // It crawls straight on, on a flat floor of its own, and all of it is carried to where it belongs.
    actor.swims={x:at.x,z:at.z};
    actor.motion=null;
    animal.motion.layer.coiled=false;
    animal.play("stand");
    animal.motion.reset(new THREE.Vector3(at.x,0,at.z),0);
  }
  actor.swims.z+=1.1*dt;
  animal.follow(new THREE.Vector3(actor.swims.x,0,actor.swims.z),new THREE.Vector3(0,0,1.1),{heading:0});
  advanceSnakeRig(animal,dt,false,false);
  actor.spreading=approach(actor.spreading ?? 0,wide ? 1 : 0,dt,.16);
  spread(actor.ribs ??= ribsOf(animal),Math.round(actor.spreading*(SPREAD.length-1)));
  const root=animal.object;
  actor.restPose={root,pos:root.position.clone(),rotation:root.quaternion.clone()};
  // From side to side, as if the air were water.
  const weave=wide ? .16*Math.sin(time*3.4) : .05*Math.sin(time*5), level=Math.cos(steep);
  const ahead=new THREE.Vector3(Math.sin(way+weave)*level,-Math.sin(steep),Math.cos(way+weave)*level);
  carryHead(animal,new THREE.Vector3(at.x,at.y+(wide ? .25 : 0),at.z),ahead,1);
  if (bank) {
    const roll=new THREE.Quaternion().setFromAxisAngle(ahead,.5*bank), head=new THREE.Vector3(at.x,at.y+.25,at.z);
    root.position.sub(head).applyQuaternion(roll).add(head);
    root.quaternion.premultiply(roll);
    root.updateMatrixWorld(true);
  }
  animal.object.visible=actor.visible!==false;
  actor.crawlX=actor.guideX=actor.lastX=at.x;
  actor.crawlZ=actor.guideZ=actor.lastZ=at.z;
}

/** Back on something to lie on. */
export function settleGlider(actor: Glider,at: THREE.Vector3,heading: number) {
  if (!actor.swims || !actor.animal) return;
  actor.swims=null;
  actor.animal.motion.reset(at,heading);
  actor.motion=null;
  actor.spreading=0;
  if (actor.ribs) spread(actor.ribs,0);
}

// ---- The air itself ----

/** How far ahead of a flyer, for each meter of height, they would come down. In air that rises, as if they left it now. */
const slope=({ahead,climb}: Sky)=>ahead/Math.max(2+.5*rise(5,8,ahead),-climb);

/** A shadow for everybody in the air, and for the player the wind. */
export function openAir(scene: THREE.Object3D,still: boolean) {
  const leaf=blot(true), slim=blot(false), shades: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[]=[];
  let used=0, reach=.5;
  const count=still ? 0 : 44, ends=new Float32Array(count*6), lines=new THREE.BufferGeometry();
  lines.setAttribute("position",new THREE.BufferAttribute(ends,3));
  const wind=new THREE.LineSegments(lines,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,fog:false}));
  wind.frustumCulled=false;
  scene.add(wind);
  return {
    begin() { used=0; },
    /** A dark leaf on the ground, or on top of the fog, `ahead` meters on. Under a snake it is slim. */
    shade(sky: Pick<Sky,"x"|"z"|"high"|"way">,ahead: number,snake: boolean,seenFrom: THREE.Vector3) {
      const x=sky.x+Math.sin(sky.way)*ahead, z=sky.z+Math.cos(sky.way)*ahead;
      const mesh=shades[used] ?? (()=>{
        const one=new THREE.Mesh(new THREE.PlaneGeometry(1.7,2.6).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:leaf,transparent:true,depthWrite:false,fog:false,color:0x000000,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}));
        one.renderOrder=5;
        shades.push(one);
        scene.add(one);
        return one;
      })();
      used++;
      mesh.visible=true;
      mesh.material.map=snake ? slim : leaf;
      mesh.position.set(x,(underfoot.top?.(x,z) ?? 0)+.12,z);
      // It is never so small that it could not be seen from up there.
      const away=mesh.position.distanceTo(seenFrom);
      mesh.scale.setScalar((snake ? .8 : 1.5)*Math.max(1,away/30));
      mesh.rotation.y=sky.way;
      mesh.material.opacity=.8*(1-rise(90,150,away));
    },
    end() { for (let i=used;i<shades.length;i++) shades[i]!.visible=false; },
    /** The player's own shadow goes ahead, to where they would come down. */
    own(sky: Sky,camera: THREE.Vector3,dt: number) {
      reach=approach(reach,slope(sky),dt,.35);
      let ahead=0;
      for (let i=0;i<4;i++) {
        const ground=underfoot.top?.(sky.x+Math.sin(sky.way)*ahead,sky.z+Math.cos(sky.way)*ahead) ?? 0;
        ahead=Math.min(110,Math.max(0,sky.high-ground)*reach);
      }
      this.shade(sky,ahead,false,camera);
    },
    /** Threads of air that go by. */
    rush(sky: Sky | null,camera: THREE.Vector3,dt: number) {
      const look=wind.material, fast=sky ? Math.hypot(sky.ahead,sky.climb) : 0;
      look.opacity=approach(look.opacity,sky ? .05+.02*Math.min(12,fast) : 0,dt,.3);
      wind.visible=look.opacity>.01;
      if (!sky || !count) return;
      const vx=Math.sin(sky.way)*sky.ahead, vz=Math.cos(sky.way)*sky.ahead, box=26, wrap=(v: number)=>((v%box)+box)%box-box/2;
      for (let i=0;i<count;i++) {
        const x=camera.x+wrap(speck(i,1)*box-camera.x), y=camera.y+wrap(speck(i,2)*box-camera.y)*.6, z=camera.z+wrap(speck(i,3)*box-camera.z), long=.05+.09*speck(i,4);
        ends.set([x,y,z,x+vx*long,y+sky.climb*long,z+vz*long],6*i);
      }
      lines.attributes.position!.needsUpdate=true;
    },
  };
}

/** The shape of a leaf with its tip in front, or of somebody long and slim. It has a soft edge. */
function blot(leaf: boolean) {
  const wide=64, high=96, dots=new Uint8Array(wide*high*4);
  for (let i=0;i<wide*high;i++) {
    const u=((i%wide)+.5)/wide*2-1, along=1-(Math.floor(i/wide)+.5)/high;
    // From its stalk at 0, round at the shoulders, and long and thin to its tip at 1.
    const v=(along-.14)/.84, bend=.16*Math.sin(along*9), out=leaf ? Math.abs(u) : Math.abs(u-bend);
    const half=v<=0 || v>=1 ? 0 : leaf ? .92*(v**.55*(1-v)**.8)/.52 : .24*Math.sin(Math.PI*v**.7)**.5;
    const blade=1-rise(half-.13,half+.02,out), stalk=leaf && along>.02 && along<.3 ? 1-rise(.02,.075,out) : 0;
    // The sun comes through beside its rib.
    const rib=leaf && v>0 ? .34*(1-rise(0,.05,Math.abs(out-.055)))*(1-v) : 0;
    dots.set([255,255,255,255*Math.max(stalk,half>0 ? blade-rib : 0)],4*i);
  }
  const map=new THREE.DataTexture(dots,wide,high);
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// ---- What is let go of ----

const falling=new Set<{ object: THREE.Object3D; age: number; x: number; z: number }>();
/** Down it goes, from side to side, and lies there for a moment. */
function dropped(scene: THREE.Object3D,object: THREE.Object3D) {
  scene.add(object);
  falling.add({object,age:0,x:object.position.x,z:object.position.z});
}
export function letFall(dt: number) {
  for (const one of falling) {
    const {object}=one, ground=(underfoot.top?.(object.position.x,object.position.z) ?? 0)+.3;
    one.age+=dt;
    if (object.position.y>ground+.05) {
      object.position.y=Math.max(ground,object.position.y-1.7*dt);
      const sway=Math.sin(one.age*1.9);
      object.position.x=one.x+1.3*sway;
      object.rotation.set(.25*Math.cos(one.age*1.3),object.rotation.y+.4*dt,-.5*Math.cos(one.age*1.9));
      if (one.age>30) one.age=40;
    } else {
      object.rotation.set(0,object.rotation.y,0);
      one.age=Math.max(one.age,34);
    }
    if (one.age>40) { object.removeFromParent(); falling.delete(one); }
  }
}
