// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The game, with a camera on a stand. take.mjs builds this in place of the
// game's own script, on a practice server of its own.
import * as THREE from "three";
import type { Home, Realm, ToPlayer } from "../../src/client/api.ts";
import { groundHeight } from "../../src/client/forest.ts";

type View=Extract<ToPlayer, {type: "view"}>;
/** East, south, and meters above the ground. */
type Point=[x: number, z: number, up: number];

export interface Shot {
  /** Where the camera stands, and what it looks at. */
  eye?: Point;
  look?: Point;
  /** Or: look at a creature or a kind of thing, from `away` meters, standing
   *  `from` degrees round it (0 is north of it, 90 is east) and `up` meters. */
  of?: string;
  which?: number;
  away?: number;
  from?: number;
  up?: number;
  /** How high on it to look, above where it stands or flies, and how far to the side it stands in the picture. */
  aim?: number;
  aside?: number;
  /** Degrees from the top of the picture to the bottom. */
  lens?: number;
  /** People and snakes to put there, as [x, z, facing] with x and z from the target. */
  hikers?: [x: number, z: number, facing: number][];
  /** Rare things that somebody has looked at in this picture: they tell nothing here. See FEW in shots.mjs. */
  shows?: string[];
  snakes?: Partial<View["snakes"][number]>[];
  /** The valley's own: its time of day from 0 to 1, small animals by kind, how many trout, and a legend. */
  sky?: number;
  /** Keep the lamp of whoever stands behind the camera. */
  lamp?: boolean;
  prey?: [kind: string, x: number, z: number][];
  trout?: number;
  legend?: "stag" | "thunder";
}

interface Studio {
  shot: Shot | null;
  realm: Realm | null;
  /** The last view, as the server sent it. */
  seen: View | null;
  /** When this shot began, and how many frames have been drawn of it. */
  since: number;
  frames: number;
  take(shot: Shot | null): void;
  say(message: object): void;
  at(): {x: number, z: number, up: number} | null;
  /** Things in view that a world has only a few of, with how far away the nearest is. */
  rare(few: number): Record<string, number>;
}
declare global { interface Window { studio: Studio } }

let socket: WebSocket | null=null;
/** What stands in the valley and its mines. */
let home: Home | null=null;
const studio: Studio=window.studio={
  shot:null, realm:null, seen:null, since:0, frames:0,
  take(shot) { studio.shot=shot; studio.since=performance.now(); studio.frames=0; },
  // On a busy computer the page may be coming back just now.
  say(message) { if (socket?.readyState===WebSocket.OPEN) socket.send(JSON.stringify(message)); else setTimeout(()=>studio.say(message),200); },
  at:()=>studio.shot && target(studio.shot),
  rare(few) {
    const spots=studio.shot && stand(studio.shot), found: Record<string, number>={};
    if (!spots) return found;
    const [eye,look]=spots, camera=new THREE.PerspectiveCamera(studio.shot!.lens ?? 40,innerWidth/innerHeight,.1,120);
    camera.position.copy(eye); lookAt.call(camera,look); camera.updateMatrixWorld();
    // With a little to spare all round, for how wide a thing is.
    const view=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for (const {kind,at} of studio.realm?.things ?? home?.things ?? []) if (at.length<few) for (const [x,z] of at) {
      const middle=new THREE.Vector3(x,groundHeight(x,z)+1,z), away=middle.distanceTo(eye);
      if (away<120 && view.intersectsSphere(new THREE.Sphere(middle,1.4))) found[kind]=Math.min(found[kind] ?? Infinity,Math.round(away));
    }
    return found;
  },
};
const radians=(degrees: number)=>degrees*Math.PI/180;

/** What the shot is of. Creatures walk and fly, so this changes. */
function target(shot: Shot): {x: number, z: number, up: number} | null {
  const {seen,realm}=studio, up=0;
  if (!shot.of) return shot.look ? {x:shot.look[0],z:shot.look[1],up} : null;
  const which=shot.which ?? 0;
  const herd=(realm?.creatures ?? []).flatMap((id,i)=>id===shot.of ? [i] : []), spot=seen?.you.there?.creatures[herd[which] ?? -1];
  if (spot) return {x:spot[0],z:spot[1],up:spot[2]};
  if (shot.of==="source") { const at=realm?.sources[which]; return at ? {x:at[0],z:at[1],up} : null; }
  const thing=realm?.things.find(({kind})=>kind===shot.of)?.at[which];
  return thing ? {x:thing[0],z:thing[1],up} : null;
}

/** Where the camera is, and what it looks at, for this frame. */
function stand(shot: Shot): [THREE.Vector3, THREE.Vector3] | null {
  const point=([x,z,up]: Point)=>new THREE.Vector3(x,groundHeight(x,z)+up,z);
  const at=target(shot);
  if (!at) return null;
  if (!shot.of) return shot.eye && shot.look ? [point(shot.eye),point(shot.look)] : null;
  const from=radians(shot.from ?? 60), away=shot.away ?? 8;
  const x=at.x+Math.sin(from)*away, z=at.z-Math.cos(from)*away, look=point([at.x,at.z,at.up+(shot.aim ?? 1)]);
  const eye=shot.eye ? point(shot.eye) : point([x,z,shot.up ?? 1.6]);
  // A step to the side leaves room for what is behind it.
  const aside=shot.aside ?? 0;
  look.x+=Math.cos(from)*aside; look.z+=Math.sin(from)*aside;
  return [eye,look];
}

// Every view passes through here: the player stands where the picture is, and
// whoever the picture wants is there too.
const data=Object.getOwnPropertyDescriptor(MessageEvent.prototype,"data")!.get!;
Object.defineProperty(MessageEvent.prototype,"data",{get(this: MessageEvent) {
  const text: unknown=data.call(this);
  if (typeof text!=="string" || !text.startsWith('{"type":"view"')) return text;
  const view=JSON.parse(text) as View;
  studio.seen=JSON.parse(text) as View;
  const shot=studio.shot, at=shot && target(shot), spots=shot && stand(shot);
  if (!shot || !at || !spots) return text;
  // The ground is drawn best round the player, who waits behind the camera.
  const [eye,look]=spots, apart=Math.hypot(look.x-eye.x,look.z-eye.z) || 1;
  view.you.x=eye.x-3*(look.x-eye.x)/apart; view.you.z=eye.z-3*(look.z-eye.z)/apart;
  if (view.you.there) view.you.there.gauge=null;
  // Whoever stands behind the camera has put out their lamp, unless the picture needs it.
  if (!shot.lamp) view.you.gear=view.you.gear?.filter(({id})=>id!=="lamp");
  if (shot.sky!=null) view.sky=shot.sky;
  // A hiker faces the way they last walked, so each of these takes a few steps to their place.
  const back=Math.max(0,1.5-(performance.now()-studio.since)/1000);
  view.hikers=(shot.hikers ?? []).map(([x,z,facing],i)=>({...someone(view,i),
    x:at.x+x-Math.sin(radians(facing))*back,z:at.z+z+Math.cos(radians(facing))*back} as View["hikers"][number]));
  // The game keeps drawing the body it has for an id, so each shot has new ones.
  view.snakes=(shot.snakes ?? []).map((snake,i)=>({id:`wild-${studio.since}-${i}`,facingX:0,facingZ:1,stance:"coil",jumping:false,jumpUntil:0,
    hidden:false,rattled:true,eating:false,...snake,x:at.x+(snake.x ?? 0),z:at.z+(snake.z ?? 0)} as View["snakes"][number]));
  view.food=(shot.prey ?? []).map(([kind,x,z],i)=>({id:`${kind}-${i}`,kind,x:at.x+x,z:at.z+z}));
  view.fish=Array.from({length:shot.trout ?? 0},(_,i)=>({id:i+1,x:at.x+(i%3)*.5-.5,z:at.z+i*.55-1,heading:.2*i-.3,fast:false}));
  view.omen=shot.legend ? {kind:shot.legend,name:"",left:60_000,x:at.x,z:at.z,got:0,need:3,held:0,motes:[],tells:[]} : null;
  view.newborns=[];
  return JSON.stringify(view);
}});

const LOOKS=[
  {body:"Female_Adult_01",height:98,skin:"brown",hair:"black",shirt:"rust",pants:"navy",boots:"slate",pack:"sand"},
  {body:"Female_Adult_01",height:104,skin:"fair",hair:"brown",shirt:"moss",pants:"slate",boots:"clay",pack:"rust"},
];
function someone(view: View,i: number) {
  const {you}=view;
  return {id:"picture-"+i,name:"",stance:"stand",sprinting:false,jumping:false,jumpUntil:0,bites:0,pick:false,miningUntil:0,kit:you.kit,look:LOOKS[i%LOOKS.length]};
}

const Real=WebSocket;
window.WebSocket=class extends Real {
  constructor(url: string | URL,protocols?: string | string[]) { super(url,protocols); socket=this; }
};
const ask=window.fetch.bind(window);
window.fetch=async(...request)=>{
  const answer=await ask(...request);
  if (/\/worlds\/\w+$/.test(answer.url) && answer.ok) answer.clone().json().then((realm: Realm)=>{ studio.realm=realm; }).catch(()=>{});
  if (/\/home$/.test(answer.url) && answer.ok) answer.clone().json().then((all: Home)=>{ home=all; }).catch(()=>{});
  return answer;
};

// The game aims its camera with this, last of all before it draws the world.
const lookAt=THREE.PerspectiveCamera.prototype.lookAt as (this: THREE.Object3D,...to: unknown[]) => void;
THREE.PerspectiveCamera.prototype.lookAt=function(this: THREE.PerspectiveCamera,...to: unknown[]) {
  const spots=this.far>100 && studio.shot && stand(studio.shot);
  if (!spots) return lookAt.apply(this,to);
  studio.frames++;
  this.position.copy(spots[0]);
  this.up.set(0,1,0);
  this.fov=studio.shot!.lens ?? 40;
  this.updateProjectionMatrix();
  lookAt.call(this,spots[1]);
};
