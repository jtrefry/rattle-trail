// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Going along with a creature. The rules are in `server/src/game/rides.rt`:
// they say who goes along, and in which place. Here, everybody is put in that
// place beside the creature as it is drawn, so that nobody ever slides about
// next to it.
import * as THREE from "three";
import type { Along, Realm } from "./api.ts";
import type { Actor } from "./actor.ts";
import type { Creature } from "./worlds/painter.ts";
import { gripAt } from "./bushcraft.ts";
import { makeCord } from "./cord.ts";
import { approach } from "./motion.ts";
import { treadOf } from "./worlds/tread.ts";

/** Where somebody is drawn who goes along. */
export interface Seat {
  /** Their feet. */
  at: THREE.Vector3;
  heading: number;
  /** How fast they go, in meters a second. */
  pace: number;
  /** For whoever hangs in the air, how far they lean forward. */
  lean: number | null;
  /** The body to walk round on the way there, if it is low over the ground: its middle, and which way it goes. */
  round?: Round | null;
}

interface Round { x: number; z: number; heading: number }

/** How far beside the middle of a Hauler somebody has to be, when they are this far ahead of it. `room_beside` in `server/src/game/rides.rt` is the same. */
export const roomBeside=(fore: number)=>Math.min(1.7,4.8-fore,2*(fore+3.4));

// ---- The creature's own way ----

interface Spot { x: number; z: number }

/** A creature that is this much farther off than two seconds of its way, in meters, has not walked there: nobody heard of it for a while. */
const LOST=5;
/** A creature's way over the ground: even, although its place comes only a few times a second. */
export function makeStroll() {
  let x=NaN, z=0, up=0, pace=0;
  /** Where the server had it last, how long ago, and how fast it was going. */
  let last={x:0,z:0}, age=0, vx=0, vz=0;
  return {
    get pace() { return pace; },
    step(object: THREE.Object3D,to: Spot & { up: number },height: (x: number,z: number) => number,dt: number,slow=1) {
      if (Number.isNaN(x) || Math.hypot(to.x-x,to.z-z)>LOST+2*Math.hypot(vx,vz)) { ({x,z,up}=to); last=to; age=vx=vz=0; }
      else if (to.x!==last.x || to.z!==last.z) {
        if (age>.02) { vx+=.4*((to.x-last.x)/age-vx); vz+=.4*((to.z-last.z)/age-vz); }
        last=to;
        age=0;
      } else if (age>1) vx=vz=0;
      age+=dt;
      const ahead=slow*Math.min(age,.5), eased=dt*slow*slow, dx=approach(0,last.x+vx*ahead-x,eased,.5), dz=approach(0,last.z+vz*ahead-z,eased,.5), went=Math.hypot(dx,dz);
      x+=dx; z+=dz;
      up=approach(up,to.up,dt,.5);
      pace=approach(pace,dt ? went/dt : 0,dt,.33);
      object.position.set(x,height(x,z)+up,z);
      // It looks where it walks. When it stops, it comes back a little from where it was thought to go on to, and does not turn round for that.
      if (Math.hypot(vx,vz)>.05) {
        const gap=Math.atan2(vx,vz)-object.rotation.y;
        object.rotation.y+=approach(0,Math.atan2(Math.sin(gap),Math.cos(gap)),dt,.35);
      }
    },
  };
}

// ---- The places beside it ----

/** From the feet of a hiker with both arms up to what the hands hold, and how far that is before the face, in meters. */
const REACH=1.93, BEFORE=.18;
/** How far hands hang below the middle of a creature that flies. */
const LOW=.1;

/** The places beside every creature of a world, and what there is to hold on to. */
export function makeCompany(rides: Realm["rides"],creatures: Creature[],group: THREE.Object3D) {
  const on={x:0,z:0,dx:0,dz:1}, at=new THREE.Vector3(), root=new THREE.Vector3(), end=new THREE.Vector3(), feet=new THREE.Vector3();
  /** The way that this company follows. A creature has none before it is drawn, and whoever loads the page beside it is there sooner. */
  const trodden=({follows,which}: Realm["rides"][number])=>{
    const tread=follows ? treadOf(creatures[which]!.object) : null;
    return tread && !Number.isNaN(tread.gone) ? tread : null;
  };
  const spot=(ride: Realm["rides"][number],place: number,y: number,out: THREE.Vector3)=>{
    const [left,ahead]=ride.places[place] ?? [0,0], {object}=creatures[ride.which]!, tread=trodden(ride);
    if (tread?.walk) {
      // They walk where it walked a moment ago, and turn where it turned.
      const {x,z,dx,dz}=tread.walk.at(tread.gone+ahead,on);
      return out.set(x+dz*left,object.position.y+y,z-dx*left);
    }
    object.updateMatrixWorld();
    return object.localToWorld(out.set(left,y,ahead));
  };
  const seat=(ride: number,place: number,pace: number): Seat | null=>{
    const one=rides[ride], creature=one && creatures[one.which];
    if (!creature) return null;
    if (!one.hangs) {
      spot(one,place,0,at);
      const {position:{x,z},rotation}=creature.object;
      return {at,heading:trodden(one)?.walk ? Math.atan2(on.dx,on.dz) : rotation.y,pace,lean:null,round:one.follows ? {x,z,heading:rotation.y} : null};
    }
    const heading=creature.object.rotation.y;
    // The faster it goes, the more they lie in the air behind it.
    const lean=.42+.72*THREE.MathUtils.smoothstep(pace,.4,5);
    spot(one,place,-LOW,at);
    const ahead=REACH*Math.sin(lean)+BEFORE*Math.cos(lean), up=REACH*Math.cos(lean)-BEFORE*Math.sin(lean);
    return {at:at.sub(feet.set(Math.sin(heading)*ahead,up,Math.cos(heading)*ahead)),heading,pace,lean};
  };
  const strands=rides.flatMap(ride=>ride.hangs ? ride.places.map((_,place)=>{
    const cord=makeCord(tail(),along=>.034-.02*along+.05*Math.exp(-12*along)+.02*Math.exp(-Math.pow((along-.95)/.035,2)));
    cord.mesh.castShadow=true;
    cord.mesh.name="tail";
    group.add(cord.mesh);
    return {ride,place,cord};
  }) : []);
  return {
    seat,
    /** The tails that stream out behind, one to each place, whether or not somebody holds on. */
    stream(taken: (ride: number,place: number) => boolean,time: number,pace: (which: number) => number) {
      for (const {ride,place,cord} of strands) {
        const creature=creatures[ride.which]!, held=taken(rides.indexOf(ride),place), quick=THREE.MathUtils.smoothstep(pace(ride.which),.4,5);
        cord.mesh.visible=creature.object.visible;
        if (!cord.mesh.visible) continue;
        if (creature.tail) creature.tail.getWorldPosition(root);
        else root.copy(creature.object.position);
        spot(ride,place,-LOW,end);
        // With nobody on it, it waves, and it hangs lower the slower it goes.
        const free=held ? .12 : 1, droop=(1-quick)*1.5*free, own=place*1.9+ride.which;
        cord.lay((along,out)=>{
          out.lerpVectors(root,end,along);
          out.y-=droop*along*along+.25*free*Math.sin(Math.PI*along);
          const wave=.22*free*along*Math.sin(time*(1.1+1.6*quick)-along*4.2+own);
          out.x+=wave*Math.cos(creature.object.rotation.y);
          out.z-=wave*Math.sin(creature.object.rotation.y);
          out.y+=.6*wave;
        });
      }
    },
  };
}

/** Green where it grows, and pale and a little clear at the end. */
function tail() {
  const look=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.55,emissive:0x2c3a26,emissiveIntensity:.5});
  look.onBeforeCompile=shader=>{
    shader.vertexShader="varying float gone;\n"+shader.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\ngone=uv.y;");
    shader.fragmentShader="varying float gone;\n"+shader.fragmentShader.replace("#include <color_fragment>",
      "#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.13,.21,.1),vec3(.5,.56,.26),smoothstep(.05,.9,gone))*(.9+.1*sin(gone*90.))+vec3(.4,.2,.02)*smoothstep(.93,.97,gone);");
  };
  return look;
}

// ---- For the player who goes along ----

const arc=(gap: number)=>Math.atan2(Math.sin(gap),Math.cos(gap));

/**
 * The eyes of a player who goes along. At first they come round to look where
 * the creature goes, unless the player looks somewhere else. From then on they
 * turn with it, as anybody's do who is carried. Returns how far to turn now.
 */
export function makeLook(still: boolean) {
  let was: number | null=null, comes=false;
  return (seat: Seat | null,yaw: number,looks: boolean,dt: number)=>{
    if (!seat) { was=null; return 0; }
    if (was===null) { was=seat.heading; comes=true; }
    const turned=arc(seat.heading-was), gap=arc(seat.heading+Math.PI-yaw);
    was=seat.heading;
    if (looks) comes=false;
    if (!comes) return turned;
    if (still || Math.abs(gap)<.02) comes=false;
    return still ? gap : approach(0,gap,dt,.7);
  };
}

/** Whether a step counts. One that began before the creature was joined does not end it. */
export function makeSteps() {
  let old=false, was=false;
  return (along: boolean,steps: boolean)=>{
    if (along && !was) old=true;
    was=along;
    if (!steps || !along) old=false;
    return steps && !old;
  };
}

/** What to say while they go along: with whom, and what it is good for. */
export function sayCompany(world: Realm | null | undefined,along: Along | null | undefined) {
  const ride=along && world?.rides[along.ride];
  if (!ride) return "";
  // Whoever was short of air holds on for one reason only.
  if (along!.nearer) return ride.says+" · It goes your way · Any step ends it";
  const gives=ride.gives.map(one=>GIFTS[one]).filter(Boolean).join(", ");
  return ride.says+" · "+gives.charAt(0).toUpperCase()+gives.slice(1)+" · Any step ends it";
}
const GIFTS: Record<string, string>={shade:"shade",warmth:"warmth",air:"clean air",speed:"faster than walking",path:"a safe path",light:"light"};

// ---- Whoever goes along ----

/** How fast somebody steps into their place, as the server has it. */
const STEP_IN=3.4;
/** Seconds to be taken up into the air, and to be on their own way again after it. */
const LIFTED=3.4, FREE=1.1;
/** Nobody takes longer than this to step into their place or out of it, in seconds, however far a slow page fell behind. */
const LONGEST=2;
/** Whoever is further than this from where they were drawn, in meters, has not walked. They went through a ring, or fainted and woke up at home. A creature that is drawn late is never this far off. */
const AWAY=60;

/** What is remembered of somebody who goes along, or has just stopped. */
export interface Going {
  /** Where they would be without the creature. */
  base: THREE.Vector3;
  /** Where they were drawn last. Here, and in `from`, y is counted from the ground. */
  drawn: THREE.Vector3;
  /** Where they came from, counted from where they should be. */
  from: THREE.Vector3;
  /** How much of that is left, from 1 to 0, and how much of it goes in a second. */
  left: number;
  rate: number;
  eases: boolean;
  with: boolean;
  /** On which side they walk round it: 1 on its left, or -1. */
  side: number;
  /** How far they hang from their hands, or sink through the air, from 0 to 1. */
  hang: number;
  sink: number;
  slung: number;
  lean: number;
}

type Goer = Actor & { going?: Going | null; heading?: number; up?: number };

/** Before anything else is worked out: put them back where they would be by themselves. */
export function stepOff(actor: Goer) {
  if (actor.going) actor.group.position.copy(actor.going.base);
}

/** How far ahead of a body somebody is, and how far to its left. */
function beside(one: Spot,{x,z,heading}: Round) {
  const dx=one.x-x, dz=one.z-z, sin=Math.sin(heading), cos=Math.cos(heading);
  return {fore:dx*sin+dz*cos,left:dx*cos-dz*sin};
}

const goal=new THREE.Vector3();
/**
 * Put somebody in their place, or let them go back to their own way. Either
 * takes a moment, so that nobody ever jumps. Returns how fast they walk, or
 * null if that is for others to say.
 */
export function stepIn(actor: Goer,seat: Seat | null,ground: (x: number,z: number) => number,dt: number): number | null {
  const {position,rotation}=actor.group;
  // From there it is thousands of meters to the valley. Nobody walks them, so nobody is drawn on the way.
  if (actor.going && Math.hypot(position.x-actor.going.drawn.x,position.z-actor.going.drawn.z)>AWAY) actor.going=null;
  if (!seat && !actor.going) return null;
  const hangs=seat?.lean!=null, up=actor.up ?? 0;
  const going=actor.going ??= {base:new THREE.Vector3(),drawn:new THREE.Vector3(position.x,up,position.z),from:new THREE.Vector3(),left:0,rate:1,eases:false,with:false,side:1,hang:0,sink:0,slung:0,lean:0};
  going.base.copy(position);
  if (seat) goal.set(seat.at.x,hangs ? seat.at.y-ground(seat.at.x,seat.at.z) : 0,seat.at.z);
  else goal.set(position.x,up,position.z);
  if (going.with!==Boolean(seat)) {
    // Go on from wherever they were drawn last.
    going.from.copy(going.drawn).sub(goal);
    going.left=1;
    going.eases=hangs || going.hang>.1;
    going.rate=hangs ? 1/LIFTED : going.eases ? 1/FREE : Math.max(1/LONGEST,STEP_IN/Math.max(.05,going.from.length()));
    going.with=Boolean(seat);
    if (seat?.round) going.side=beside(going.drawn,seat.round).left<0 ? -1 : 1;
  }
  going.left=Math.max(0,going.left-going.rate*dt);
  const share=going.eases ? going.left*going.left*(3-2*going.left) : going.left;
  going.drawn.copy(goal).addScaledVector(going.from,share);
  if (seat?.round && share>0) {
    // Whoever comes from before it walks round it, and not through the wool.
    const {round}=seat, {fore,left}=beside(going.drawn,round), room=going.side*roomBeside(fore)-left;
    if (room*going.side>0) { going.drawn.x+=Math.cos(round.heading)*room; going.drawn.z-=Math.sin(round.heading)*room; }
  }
  const {x,z}=going.drawn, high=actor.up=Math.max(0,going.drawn.y);
  position.set(x,ground(x,z)+high,z);
  // Nobody stands on the air: as soon as the feet are off the ground, they hang.
  going.hang=approach(going.hang,hangs ? Math.max(1-share,Math.min(1,high/1.2)) : 0,dt,.25);
  going.sink=approach(going.sink,!seat && high>.9 ? 1 : 0,dt,.18);
  going.slung=approach(going.slung,going.hang>.15 || going.sink>.15 ? 1 : 0,dt,.12);
  going.lean=approach(going.lean,seat?.lean ?? 0,dt,.4);
  const walks=Boolean(seat) && !hangs && going.left*going.from.length()>.25;
  // Whoever is still on the way to their place looks where they are going.
  if (seat) actor.heading=walks ? Math.atan2(-going.from.x,-going.from.z) : seat.heading;
  else if (!going.left && !high && Math.max(going.hang,going.sink,going.slung)<.01) actor.going=null;
  if (going.hang>.001) {
    rotation.order="YXZ";
    rotation.x=going.lean*going.hang;
  }
  return !seat ? going.sink>.1 ? 0 : null : hangs ? 0 : walks ? STEP_IN : seat.pace;
}

const SLUNG=new THREE.Vector3(.5,.86,.05).normalize(), pole=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),SLUNG);
const behind=SLUNG.clone().multiplyScalar(.2).add(new THREE.Vector3(0,1.24,-.41));
/** Whatever they had in hand goes across the pack, since hanging on takes both. */
function sling(tool: THREE.Object3D,share: number) {
  tool.position.lerp(behind,share);
  tool.quaternion.slerp(pole,share);
  tool.scale.y=THREE.MathUtils.lerp(tool.scale.y,1,share);
}

const across=new THREE.Vector3(1,0,0), turn=new THREE.Quaternion(), lift=new THREE.Quaternion();
/**
 * With both hands on the tail, the head is up, and the legs are left to the
 * wind. Whoever has let go sinks with the arms out, and lands on bent knees.
 */
export function poseHang(actor: Goer,time: number) {
  const {going,group}=actor;
  if (!going || actor.fallen || Math.max(going.hang,going.sink,going.slung)<.02) return;
  const {hang,sink,lean}=going, bone=(name: string)=>group.getObjectByName("Bip01_"+name);
  const tilt=(name: string,angle: number)=>{
    const one=bone(name);
    if (!one) return;
    if (!actor.grip!.some(([other])=>other===one)) actor.grip!.push([one,one.quaternion.clone()]);
    const local=across.clone().applyQuaternion(group.getWorldQuaternion(turn)).applyQuaternion(one.parent!.getWorldQuaternion(lift).invert());
    one.quaternion.premultiply(turn.setFromAxisAngle(local,angle));
    one.updateMatrixWorld(true);
  };
  actor.grip ??= [];
  tilt("Spine1",-.16*hang+.1*sink);
  tilt("Neck",-.55*lean*hang+.22*sink);
  ["L","R"].forEach((side,i)=>{
    const swing=.1*Math.sin(time*1.7+i*2.2);
    tilt(side+"_Thigh",(.2+swing+.12*i)*hang-(.5-.24*i+swing)*sink);
    tilt(side+"_Calf",(.34+.5*i*(1-.5*lean)+swing)*hang+(.72-.1*i)*sink);
    tilt(side+"_Foot",.55*hang+.2*sink);
  });
  if (actor.tool) sling(actor.tool,going.slung);
  // The arms last, since they start from wherever the back has gone.
  const reach=(side: "L" | "R",to: THREE.Vector3,share: number)=>{
    const before=new Map<THREE.Object3D, THREE.Quaternion>();
    bone(side+"_UpperArm")?.traverse(one=>before.set(one,one.quaternion.clone()));
    gripAt(actor,side,to);
    for (const [one,rest] of before) one.quaternion.copy(rest.slerp(one.quaternion,share));
    group.updateMatrixWorld(true);
  };
  for (const side of ["L","R"] as const) {
    const out=side==="L" ? 1 : -1, sway=.05*Math.sin(time*2.3+out);
    if (sink>.02) reach(side,new THREE.Vector3(.68*out,1.34+sway,.2),sink);
    // On the way up they are still reaching.
    if (hang>.02) reach(side,new THREE.Vector3(.05*out,side==="L" ? REACH : REACH-.12,BEFORE),hang);
  }
}
