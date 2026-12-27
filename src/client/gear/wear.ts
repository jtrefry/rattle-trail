// SPDX-License-Identifier: MIT

// Everything a hiker carries, drawn on them. What hangs on the body is one
// shape for each hiker, tied to the same bones as the body, so it costs one
// thing to draw however full the pack is. What is in a hand is apart from it.
// `server/src/game/kit.rt` says who has what, and what is lit or open.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Actor } from "../actor.ts";
import type { Adrift, Carried, Climb, Ledge, Slipped, There } from "../api.ts";
import { gripAt } from "../bushcraft.ts";
import { hang, lean, reach } from "../limbs.ts";
import type { Limbs } from "../limbs.ts";
import { trailTime } from "../clock.ts";
import { dotsOf, whole } from "../hiker-level.ts";
import type { Change, Level } from "../hiker-level.ts";
import type { Marks } from "../marks.ts";
import { phone, underfoot } from "../worlds/painter.ts";
import { frighten } from "../worlds/shy.ts";
import { coat, cutOf, follows, measure, tied } from "./coat.ts";
import type { Body, Pull } from "./coat.ts";
import { alone } from "./alone.ts";
import { jarRest, RESTS, TANK_LOW, tankRest } from "./rests.ts";
import type { Rest } from "./rests.ts";
import { cupped, fades, fading } from "./fading.ts";
import type { Fading } from "./fading.ts";
import { backpack, packPieces } from "./pack.ts";
import { at, blending, glass, LEATHER, made, METAL, RUBBER, stuff, WOOD } from "./stuff.ts";
import type { Piece } from "./stuff.ts";
import { BELT, belted, waist } from "./vials.ts";
import { bent, canteen, coil, folded, headstraps, jar, lamp, mask, medicine, rolled, rounder, satchel, strap, sunshade, tank } from "./things.ts";
import type { Thing } from "./things.ts";
import { drawOn } from "../draw-on.ts";
import { several } from "./thin.ts";
import type { Several, Thinner } from "./thin.ts";

const V=THREE.Vector3;
const {smoothstep}=THREE.MathUtils;

/** What an actor has on. */
export interface Worn {
  body: Body;
  skeleton: THREE.Skeleton;
  model: THREE.Object3D;
  color: string;
  marks: Marks;
  pack: THREE.Object3D;
  /** What the pack is like: over a coat, or quilted. */
  packed: string;
  /** What is drawn now, in one word. */
  key: string;
  /** What hangs on the body: the version that is there, the one that goes, and the glass. */
  kit: Kit | null;
  parts: THREE.Object3D[];
  /** The stuff of both while one takes over from the other. */
  blends: (ReturnType<typeof blending> | undefined)[];
  shade: THREE.Object3D | null;
  lamp: THREE.Object3D | null;
  /** Where the flame is, while there is one. */
  wick: THREE.Object3D | null;
  /** How long somebody has been on the rope, in seconds. */
  hung: number;
  swing: number;
  /** How finely all of it is drawn. */
  levels: Change | null;
  /** How much their hands are on a rope that they pull, and how far they lean back with it, from 0 to 1. */
  grip: number;
  heave: number;
  /** What goes out in their hand. */
  fade: Fading | null;
}
interface Kit { now: THREE.SkinnedMesh; old: THREE.SkinnedMesh; panes: THREE.SkinnedMesh | null; ranges: Range[]; 
  /** Whether somebody stands in the shadow of it. */
  shades: boolean;
  settled: Level | null;
  sheer: boolean;
}
/** From the first face, and how many corners of faces. */
type Range=readonly [from: number, many: number];
/** Whom it draws, whether that is the player or somebody else. */
export interface Wearer { gear?: Carried[] | null; climb?: Climb | null; heavedAt?: number | null; slipped?: Slipped | null; self?: boolean; stance?: string }
/** Either may be nothing: a lamp in a hand is not on the body, and neither is an empty bag. */
interface Shapes { solid: THREE.BufferGeometry; ranges: Range[]; panes: THREE.BufferGeometry | null; used: number }
/** What one row of a pack looks like on a body, in every version. */
interface Row extends Several {
  panes: THREE.BufferGeometry | null;
  /** From near, a computer draws this by itself. */
  apart: boolean;
}

/** The strengths of a lamp: how bright, and how far it reaches. A nicer one is no more use than the plain one. */
const LIGHT={"":[7,12],torch:[7.8,14],"lamp-lighthouse":[8,12.5],"lamp-brass":[7.5,12.5]} as Record<string, [number, number]>;
/** What is left of each thing from near, from some meters away, and from far. A computer draws all of it from near. */
const THINNER: readonly Thinner[]=[[phone ? 620 : Infinity,phone ? .006 : 0],[125,.03],[16,.1]];
/** What is in a hand is always seen from the side. */
const HELD: readonly Thinner[]=[[420,.006],[110,.03],[14,.1]];
/** A coat, the pack itself, and the tanks on it are most of what there is to see. */
const LARGE: Record<string, readonly Thinner[]>={coat:[[phone ? 1300 : Infinity,0],[320,.03],[70,.07]],tank:[[phone ? 620 : Infinity,phone ? .006 : 0],[280,.02],[34,.1]],pack:[[1100,0],[210,.03],[40,.1]]};
/** How many shapes are kept for hikers who look the same, or who look away and back. */
const KEPT=48, KEPT_ROWS=200;

const bodies=new Map<string, Body | null>(), shapes=new Map<string, Shapes>(), known=new Map<string, Row>();

/** What an empty hand holds: all of it is in one point. */
const NOTHING=new THREE.Bone();
NOTHING.matrixWorld.makeScale(0,0,0);

/** Get a new hiker ready to carry things. Call it once its bones are known, and before it moves. */
export function fit(limbs: Limbs,model: THREE.Object3D,name: string,color: string,marks: Marks): Worn | null {
  if (!limbs.pins || !limbs.bones) return null;
  let body=bodies.get(name);
  if (body===undefined) bodies.set(name,body=measure(model,limbs.pins,name.startsWith("Female")));
  if (!body) return null;
  // After the bones comes what is in a hand: see `finely`.
  const skeleton=new THREE.Skeleton([...body.names.map(one=>limbs.bones!.get(one) as THREE.Bone),NOTHING,NOTHING,NOTHING],[...body.names.map(one=>limbs.pins!.get(one)!.clone().invert()),...[0,1,2].map(()=>new THREE.Matrix4())]);
  const pack=backpack(color,body.female,{dots:marks.dots});
  hang(limbs,"Spine2",pack);
  return {body,skeleton,model,color,marks,pack,packed:"",key:"",kit:null,parts:[],blends:[],shade:null,lamp:null,wick:null,hung:0,swing:0,levels:null,grip:0,heave:0,fade:null};
}

/**
 * Draw what somebody carries as finely as their body. The light shadow of the
 * body has a pack on it too, so only somebody drawn in full throws one of their
 * own, and a sunshade, because it is there for its shadow.
 *
 * What is in a hand is an object of its own, which others move about. Unless it
 * is drawn in full, its shape is a part of the kit, and it is the bone for that.
 */
export function finely(worn: Worn,levels: Change | null,tool: THREE.Object3D | null) {
  worn.levels=levels;
  const {kit,body,skeleton}=worn, {shown,before}=levels ?? {shown:0 as const,before:null}, full=!kit || !whole(shown) || (before!==null && !whole(before));
  worn.pack.visible=full;
  [tool,worn.lamp,worn.shade].forEach((thing,i)=>{
    skeleton.bones[body.names.length+i]=thing?.visible ? thing as THREE.Bone : NOTHING;
    if (thing && thing.userData.full!==full) {
      thing.userData.full=full;
      thing.traverse(one=>{ if ((one as THREE.Mesh).isMesh) one.layers.mask=full ? 1 : 0; });
    }
  });
  if (!kit || (before===null && kit.settled===shown)) return;
  kit.settled=before===null ? shown : null;
  const show=(mesh: THREE.SkinnedMesh,version: Level,which: 0 | 1)=>{
    const dots=levels && before!==null ? dotsOf(levels,version) : 0, range=kit.ranges[version]!, shade=whole(shown) ? kit.ranges[1]! : range;
    if (dots) {
      const blend=worn.blends[which+(kit.sheer ? 2 : 0)] ??= blending(kit.sheer);
      blend.dots.value=dots;
      mesh.material=blend.material;
    } else mesh.material=stuff(kit.sheer);
    mesh.visible=range[1]>0;
    mesh.castShadow=which===0 && (!whole(shown) || kit.shades);
    mesh.onBeforeRender=()=>mesh.geometry.setDrawRange(...range);
    mesh.onBeforeShadow=()=>mesh.geometry.setDrawRange(...shade);
  };
  show(kit.now,shown,0);
  if (before===null) kit.old.visible=false;
  else show(kit.old,before,1);
  // Glass is too thin to be seen from farther away. The light in it is not.
  if (kit.panes) kit.panes.visible=shown===0;
}

/** Take everything off again but the pack, so that somebody can still be seen. The next `wear` begins anew. */
export function strip(worn: Worn) {
  for (const one of [...worn.parts,worn.shade,worn.lamp,worn.wick]) one?.removeFromParent();
  worn.pack.visible=true;
  Object.assign(worn,{key:"",kit:null,parts:[],shade:null,lamp:null,wick:null});
}

// ---- Where each thing goes ----

/** Where things are on this body, in meters from its feet: left is +x, and ahead is +z. */
export const placesOn=(female: boolean)=>female
  ? {mouth:[0,1.548,.052] as const,shoulder:1.47,chest:.105,hip:.176,front:.1}
  : {mouth:[0,1.616,.117] as const,shoulder:1.546,chest:.145,hip:.205,front:.165};
export const headMiddle=(body: Body)=>new V().setFromMatrixPosition(body.pins.get("Head")!).z-.01;
const ray=new THREE.Ray(), hit=new V();
/** A ponytail hangs at least this far from the head, in meters, and a strap goes between the two. */
const TAIL=.02;
/** How far out the head or the hair is, that way from its middle and that high up. */
function surface({head}: Body,middle: number,turn: number,y: number) {
  const outer: number[]=[], inner: number[]=[];
  ray.origin.set(.4*Math.sin(turn),y,middle+.4*Math.cos(turn));
  ray.direction.set(-Math.sin(turn),0,-Math.cos(turn));
  for (let i=0;i<head.length;i+=3) {
    const a=head[i]!, b=head[i+1]!, c=head[i+2]!;
    if (Math.min(a.y,b.y,c.y)>y || Math.max(a.y,b.y,c.y)<y) continue;
    if (ray.intersectTriangle(a,b,c,true,hit)) outer.push(.4-hit.distanceTo(ray.origin));
    else if (ray.intersectTriangle(c,b,a,true,hit)) inner.push(.4-hit.distanceTo(ray.origin));
  }
  // Behind the head, whatever has air between it and the rest is a ponytail.
  const under=outer.filter(far=>far>.03 && Math.cos(turn)<0 && inner.some(other=>other>far+TAIL && !outer.some(one=>one>far+.001 && one<other)));
  return Math.min(under.length ? Math.min(...under) : Math.max(.04,...outer),.125);
}
/** The same for a strap, which is tight: where hair stands out in one spot, it goes in between. */
export const roundHead=(body: Body,middle: number,turn: number,y: number)=>Math.min(...[-.3,-.15,0,.15,.3].map(by=>surface(body,middle,turn+by,y)+.08*Math.abs(by)));
const straps=new Map<string, Piece[]>();
/** The straps of a mask, laid round this head. They are worked out once. */
function strapped(body: Body,look: string,mouth: number,z: number) {
  const key=look+body.female, middle=headMiddle(body);
  let all=straps.get(key);
  if (!all) straps.set(key,all=headstraps(look,(turn,up)=>roundHead(body,middle,turn,mouth+up),middle-z));
  return all.map(one=>({...one,shape:one.shape.clone()}));
}
/** Everything on a body, as one shape with all its versions, and its glass as another. */
function dressed({body,color}: Worn,rows: readonly Carried[],where: Where,tool: THREE.Object3D | null): Shapes {
  const mask=rows.find(one=>one.id==="mask"), quilted=rows.some(one=>one.id==="satchel" && one.look==="pack-quilted"), look=(id: string)=>rows.find(one=>one.id===id)?.look ?? "";
  const all: Row[]=[], row=(versions: readonly Thinner[],make: () => Hung,...key: unknown[])=>{
    const name=JSON.stringify([body.female,where.coat,...key]);
    let one=known.get(name);
    if (!one) {
      const {solid,panes}=make();
      one={...solid.length ? several(mergeGeometries(solid)!,versions) : {shape:new THREE.BufferGeometry(),faces:[]},panes:panes.length ? mergeGeometries(panes) : null,apart:versions===LARGE.pack || versions===HELD};
      if (known.size>=KEPT_ROWS) known.delete(known.keys().next().value!);
    }
    // The one that was asked for last is the last to go.
    known.delete(name);
    known.set(name,one);
    all.push(one);
  };
  const inHand=({pieces,cloth=[],glass: clear}: Thing & { cloth?: Piece[] },which: number): Hung=>{
    const pull=()=>({bones:[body.names.length+which,0,0,0],shares:[1,0,0,0]});
    return {solid:[tied(made([...pieces,...cloth]),pull)],panes:clear?.length ? [tied(made(clear),pull)] : []};
  };
  row(LARGE.pack!,()=>({solid:[tied(made(packPieces(color,body.female,{thick:where.coat ? .02 : 0,quilted})),()=>follows(body,["Spine2",1]))],panes:[]}),"pack",color,quilted);
  if (where.coat) row(LARGE.coat!,()=>({solid:[coat(body,look("coat"))],panes:[]}),"coat",look("coat"));
  for (const one of rows) row(one.id==="tank" ? LARGE.tank! : THINNER,()=>hung(body,one,where,mask),one.id,one.look,one.much,one.on && one.id!=="lamp" && one.id!=="sunshade",one.holds,one.id==="sunshade" && where.shade,one.id==="lamp" && where.lamp,one.id==="tank" && mask && [mask.on]);
  if (tool && (tool as THREE.Mesh).isMesh) row(HELD,()=>inHand({pieces:[{shape:(tool as THREE.Mesh).geometry.clone(),of:WOOD,color:0xffffff}]},0),"tool",tool.userData.made);
  if (where.lamp==="hand") row(HELD,()=>inHand(lamp(look("lamp"),true),1),"held lamp",look("lamp"));
  if (where.shade==="hand") row(HELD,()=>inHand(sunshade(look("sunshade")),2),"held shade",look("sunshade"));

  const own=all.filter(one=>one.faces.length), solid=mergeGeometries(own.map(one=>one.shape))!, ranges: Range[]=[], faces: number[]=[], panes=all.flatMap(one=>one.panes && (phone || !one.apart) ? [one.panes] : []);
  THINNER.forEach((_,version)=>{
    const from=faces.length;
    let first=0;
    for (const one of own) {
      if (phone || version || !one.apart) for (const corner of one.faces[version]!) faces.push(first+corner);
      first+=one.shape.attributes.position!.count;
    }
    ranges.push([from,faces.length-from]);
  });
  return {solid:solid.setIndex(faces),ranges,panes:panes.length ? mergeGeometries(panes) : null,used:0};
}
interface Hung { solid: THREE.BufferGeometry[]; panes: THREE.BufferGeometry[] }
/** One thing on a body. `mask` is what the hose of a tank goes to. */
function hung(body: Body,row: Carried,where: Where,wearsMask?: Carried): Hung {
  const solid: THREE.BufferGeometry[]=[], panes: THREE.BufferGeometry[]=[], spot=placesOn(body.female), more=where.coat ? .02 : 0;
  const back=follows(body,["Spine2",1]), hips=follows(body,["Pelvis",1]), head=follows(body,["Head",1]);
  const put=(thing: Thing | Piece[],pull: Pull | ((at: THREE.Vector3) => Pull),x=0,y=0,z=0,turn: [number, number, number]=[0,0,0])=>{
    // Over a coat, all that is on the back is farther out.
    if (pull===back && z<-.15) z-=more;
    const {pieces,glass: clear}=Array.isArray(thing) ? {pieces:thing,glass:undefined} : thing, of=typeof pull==="function" ? pull : ()=>pull;
    solid.push(tied(at(made(pieces),x,y,z,turn),of));
    if (clear?.length) panes.push(tied(at(made(clear),x,y,z,turn),of));
  };
  const rest=(thing: Thing | Piece[],[[x,y,z],[a,b,c]]: Rest)=>put(thing,back,x,y,z,[a,b,c]);
  {
    const {id,much,on,holds}=row, look=row.look ?? "", many=much ?? 1;
    if (id==="mask") {
      const [x,y,z]=spot.mouth, face=[...mask(look).pieces,...strapped(body,look,y,z)];
      if (on) put(face,head,x,y,z);
      else {
        // It hangs under the chin, and waits.
        put(mask(look),back,.0,spot.shoulder-.155,spot.front+more-.004,[-.42,0,0]);
        put([{shape:bent([[-.045,-.145,spot.front+more-.02],[-.088,-.06,spot.front*.55+more],[-.085,.012,-.03],[0,.02,-.1+cutOf(body).back+.02],[.085,.012,-.03],[.088,-.06,spot.front*.55+more],[.045,-.145,spot.front+more-.02]],.0055,{steps:30,round:4}),of:LEATHER,color:0x39443f,size:.08}],back,0,spot.shoulder,0);
      }
    } else if (id==="tank") {
      // Somebody who left one for a stranger has the other in the middle.
      const lone=many===1, low=TANK_LOW;
      for (let i=0;i<Math.min(5,many);i++) rest(tank(look,i),tankRest(i,many));
      const deep=many>2 ? .1 : .052, wide=many>3 ? .155 : .1;
      put([...strap(wide,deep,.075,0x5a3b2a,-1),...strap(wide,deep,-.105,0x5a3b2a,-1)],back,0,low,-.334-(deep-.052));
      // One pipe between the first two, with a gauge on it. On one alone, the gauge sits on top.
      const top=low+.192;
      put([{shape:bent(lone ? [[0,top-.012,-.336],[0,top+.004,-.346],[0,top+.014,-.358]] : [[-.052,top,-.336],[-.03,top+.012,-.35],[.03,top+.012,-.35],[.052,top,-.336]],.0055,{steps:9}),of:METAL,color:0xd0a660,size:.08},{shape:at(new THREE.CylinderGeometry(.017,.017,.01,14),0,top+.014,-.36,[Math.PI/2+.5,0,0]),of:METAL,color:0xd9ae63,size:.08},{shape:at(new THREE.CylinderGeometry(.0135,.0135,.003,14),0,top+.0175,-.3655,[Math.PI/2+.5,0,0]),of:0,color:0xf4eedd},{shape:at(new THREE.BoxGeometry(.0018,.0005,.011),.002,top+.019,-.367,[Math.PI/2+.5,.5,0]),of:0,color:0xb0402f}],back);
      if (wearsMask) {
        // The hose goes over the left shoulder, and gives a little when the head turns.
        const [,y,z]=spot.mouth, s=spot.shoulder, chin: [number, number, number]=wearsMask.on ? [.03,y-.03,z+.026] : [.03,s-.18,spot.front+more+.01];
        const line=bent([chin,[.07,(chin[1]+s)/2-.02,chin[2]-.004],[.118,s-.03+more,spot.front*.45+more],[.128,s+.018+more,-.03],[.12,1.545,-.13],[.1,1.552,-.21],[.07,1.47,-.292],[lone ? .004 : .052,top-.005,-.336]],.0105,{steps:34,round:7});
        put([{shape:line,of:RUBBER,color:0x2f3a3d,wrap:[1,3.4]}],spotAt=>{ const much=wearsMask.on ? smoothstep(spotAt.y,s-.03,y-.03)*smoothstep(spotAt.z,-.02,z*.8) : 0; return follows(body,["Head",much],["Spine2",1-much]); });
      }
    } else if (id==="canteen") {
      put(canteen(look),hips,spot.hip+.034+more,.885,-.035,[0,Math.PI/2+.12,-.06]);
      put([{shape:bent([[0,.095,0],[-.018,.13,.002],[-.028,.075,.004]],.0065,{steps:8,round:4}),of:LEATHER,color:0x59402c,size:.08}],hips,spot.hip+.03+more,.885,-.035);
    } else if (id==="coat" && !where.coat) rest(rolled(look),RESTS.coat);
    else if (id==="sunshade" && !where.shade) rest(folded(look),RESTS.sunshade);
    else if (id==="sunshade" && where.shade==="pack") {
      // Both hands are busy, so the pack holds it up.
      const open=sunshade(look);
      put({pieces:[...open.pieces,...open.cloth]},back,-.05,1.2,-.07,[.06,0,-.02]);
    } else if (id==="spare") {
      // A friend's sunshade, tied across the top of the pack until they are found.
      put(folded(look),back,.03,1.455,-.33,[.06,0,Math.PI/2+.12]);
    } else if (id==="lamp" && where.lamp!=="hand") {
      if (where.lamp==="chest") put(lamp(look,true),back,.12,spot.shoulder-.18,spot.front+more+.052);
      else rest(lamp(look,where.lamp==="lit"),RESTS.lamp);
    } else if (id==="rope" && !on) rest(coil(look),RESTS.rope);
    else if (id==="case") rest(medicine(look),RESTS.case);
    else if (id==="vials") put(belted(holds ?? [],waist(body),more),hips,0,BELT.y,BELT.z);
    else if (id==="jar") for (let i=0;i<Math.min(3,many);i++) rest(jar(look,holds?.[i] ?? ""),jarRest(i,Math.min(3,many)));
    else if (id==="satchel" && many) {
      const fat=.034+.012*Math.min(5,many), x=-(spot.hip+fat-.004+more);
      put(satchel(look,many),hips,x,.985,-.02,[0,Math.PI,0]);
      const c=spot.chest+more, s=spot.shoulder+more;
      const over=bent([[.09,s-.03,-.09],[.088,s+.004,-.03],[.062,s-.045,c*.72],[.02,1.31,c+.006],[-.05,1.18,spot.front+more+.008],[-.12,1.08,spot.front*.72+more+.006],[-spot.hip-more*.8,1.0,.045],[x,.975,.07]],.0085,{steps:30,round:4}), flat=over.attributes.position!;
      for (let i=0;i<flat.count;i++) flat.setZ(i,flat.getZ(i)+.0015);
      put([{shape:over,of:LEATHER,color:look ? 0x70485a : 0x6b452c,size:.09}],spotAt=>{ const much=smoothstep(spotAt.y,.98,1.24); return follows(body,["Spine2",much],["Pelvis",1-much]); });
    }
  }
  return {solid,panes};
}
/** Where the things are that can be in more than one place. */
interface Where { coat: boolean; shade: "" | "hand" | "pack"; lamp: "" | "hand" | "chest" | "pack" | "lit" }

const free=(object: THREE.Object3D | null)=>object?.traverse(one=>{ if ((one as THREE.Mesh).isMesh) (one as THREE.Mesh).geometry.dispose(); });

/** A soft light round a flame, so that it can be seen from afar. */
let halo: THREE.SpriteMaterial | undefined;
function glow() {
  if (!halo) {
    const canvas=document.createElement("canvas"), pen=drawOn(canvas), fade=pen.createRadialGradient(64,64,2,64,64,64);
    canvas.width=canvas.height=128;
    for (const [part,much] of [[0,.5],[.1,.3],[.35,.1],[1,0]] as const) fade.addColorStop(part,`rgba(255,206,128,${much})`);
    pen.fillStyle=fade;
    pen.fillRect(0,0,128,128);
    halo=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false});
  }
  const one=new THREE.Sprite(halo);
  one.scale.setScalar(.7);
  return one;
}
/** What goes out for somebody now, if anything does: the one from before, or a new one. */
function goingOut(old: Fading | null,slipped: Slipped | null | undefined,time: number,still: boolean): Fading | null {
  const part=fades(slipped);
  if (old && (part===null || old.id!==slipped!.id)) { old.free(); old=null; }
  if (part===null) return null;
  const one=old ?? fading(slipped!.id);
  one.show(part,time,still);
  return one;
}
/** How long hands stay on a rope after a pull, in milliseconds. Another one comes before that. */
const HANGS_ON=1100;
/** How far past the edge a rope hangs. */
const HANGS=.38;
/** Where a rope goes over the edge, and which way it goes from there. */
function edgeOf({shelf,foot,wide,high}: Ledge) {
  const far=Math.hypot(foot.x-shelf.x,foot.z-shelf.z), x=(foot.x-shelf.x)/far, z=(foot.z-shelf.z)/far, by=high>0 ? 1 : -1;
  return {at:new V(shelf.x+x*(wide+.2),0,shelf.z+z*(wide+.2)),x:x*by,z:z*by};
}
/** The ledge where somebody pulls up a friend now. */
function hauls({heavedAt,climb}: Wearer,at: THREE.Vector3): Ledge | null {
  if (!heavedAt || climb?.how || trailTime()-heavedAt>HANGS_ON) return null;
  return underfoot.ledges.find(one=>climb ? one.id===climb.ledge : one.high<0 && Math.hypot(one.shelf.x-at.x,one.shelf.z-at.z)<one.wide+5) ?? null;
}
/** Whether somebody pulls at a rope, so that their knees bend. */
export const pulling=(person: Wearer,at: THREE.Vector3)=>Boolean(hauls(person,at));
/** Which way somebody looks who climbs a rope, or pulls one: at the wall, or over the edge. */
export function atTheRope(person: Wearer,at: THREE.Vector3): number | null {
  const ledge=hauls(person,at);
  if (!ledge) return atTheWall(person,at);
  const edge=edgeOf(ledge), x=edge.at.x-at.x, z=edge.at.z-at.z;
  // Close to it, or with it behind them, they look the way the rope goes.
  return x*edge.x+z*edge.z<.7 ? Math.atan2(edge.x,edge.z) : Math.atan2(x,z);
}
/** Which way somebody on a rope looks: at the wall. With a sunshade they look out, away from it. */
export function atTheWall({climb}: Wearer,at: { x: number; z: number }): number | null {
  const ledge=climb?.how ? underfoot.ledges.find(one=>one.id===climb.ledge) : null;
  if (!ledge) return null;
  if (climb!.how==="float") return Math.atan2(at.x-ledge.shelf.x,at.z-ledge.shelf.z);
  // Whoever throws one down a hole looks into it, and turns round to climb.
  const by=ledge.high>0 || climb!.throws ? 1 : -1;
  return Math.atan2(by*(ledge.shelf.x-ledge.foot.x),by*(ledge.shelf.z-ledge.foot.z));
}

// ---- Hands and feet ----

/** How high the hands are that somebody hangs from. */
const FLOATS=1.86;

/** Both hands on a rope, and back with it. `much` is how far they have got hold of it, and `heave` how far back they lean. */
function heaves(actor: Actor,ledge: Ledge | null,much: number,heave: number,tall: number) {
  lean(actor,"Spine",(.3-.62*heave)*much);
  lean(actor,"Head",(-.1+.35*heave)*much);
  // One foot goes ahead, against the edge.
  lean(actor,"L_Thigh",-.42*much);
  lean(actor,"R_Thigh",.3*much);
  lean(actor,"R_Calf",.3*much);
  const front=new V(.05,(.92+.1*heave)*tall,(.58-.27*heave)*tall), rear=new V(-.04,(.98+.1*heave)*tall,(.3-.22*heave)*tall);
  reach(actor,"L",front,{along:[-.35,-.25,.9],palm:[-.9,.25,-.2],curl:1,elbow:[.9,-.7,-.3]},much);
  reach(actor,"R",rear,{along:[.35,-.25,.9],palm:[.9,.25,.2],curl:1,elbow:[-.9,-.7,-.3]},much);
  if (!ledge || much<.6) return;
  actor.group.updateWorldMatrix(true,false);
  // The rope goes through the closed fingers, a little in front of each wrist.
  underfoot.hauled.set(ledge.id,[front,rear].map(hand=>actor.group.localToWorld(hand.add(new V(0,-.03,.075)))));
}
/** Hand over hand, with both feet on the wall. A hand that holds stays where it is while its hiker goes by. `top` is how far above the feet the rope goes over the edge, and `out` how far they are from where it hangs. */
function climbs(actor: Actor,how: string,throws: number,since: number,top: number,off: number) {
  const up=actor.up ?? 0, tall=(actor.mixer?.getRoot() as THREE.Object3D | undefined)?.scale.x ?? 1;
  if (throws) {
    // Round once, and up, or down.
    const t=Math.min(1,since/1.05), round=smoothstep(t,0,.45), go=smoothstep(t,.45,.72);
    reach(actor,"R",new V(-.3-.05*Math.sin(round*6.28),(1.02+.24*round-.1*Math.sin(round*6.28)+(throws>0 ? .62 : -.3)*go)*tall,(-.12*Math.sin(round*6.28)+.12+.36*go)*tall),{along:[.1,.7,.7],palm:[.5,-.2,.8],curl:1-go});
    reach(actor,"L",new V(.22,1.12*tall,.3),{along:[-.6,.2,.7],palm:[-.4,.8,.2],curl:.8});
    lean(actor,"Spine",-.1+.24*go);
    return;
  }
  // Near the edge the rope lies flat, so they bend over it and put a knee up.
  const kneels=smoothstep(top,.1,.5), over=(1-smoothstep(top,.55,1.35))*kneels;
  /** A place on the rope, this high above the feet, or on the edge if that is lower. */
  const rope=(out: number,high: number,ahead: number)=>{
    const cut=Math.max(0,high*tall-top), hangs=Math.max(-.1,off-.03+(ahead-.165))*tall;
    return new V(out*.035,high*tall-cut+.05*over,cut ? Math.max(hangs+Math.min(.5,cut*.55),.36*over) : hangs);
  };
  // Once they stand, they let go of it.
  const lets=smoothstep(top,.12,.4);
  const holds=(side: "L" | "R",out: number,at: THREE.Vector3,curl: number)=>reach(actor,side,at,{along:[-.2*out,.42-.5*over,.88],palm:[-out,-.4*over,.15],curl,elbow:[out,-1+.8*over,-.1]},lets);
  if (how==="rope") {
    lean(actor,"Spine",.02+.85*over);
    for (const [side,out,late] of [["L",1,0],["R",-1,.5]] as const) {
      const part=((up/1.1+late)%1+1)%1, still=part<.78, high=still ? 1-part/.78 : (part-.78)/.22;
      const step=.5+.5*Math.sin((up/1.1+late)*2*Math.PI);
      lean(actor,side+"_Thigh",(-.62-.62*step-.35*over)*kneels,0,out*.16*kneels);
      lean(actor,side+"_Calf",(.75+.55*step+.45*over)*kneels);
      lean(actor,side+"_Foot",-.1*kneels);
      holds(side,out,rope(out,1.24+.62*smoothstep(high,0,1),still ? .165 : .24),still ? 1 : .45);
    }
    lean(actor,"Head",-.22*lets-.4*over);
  } else if (how==="slide") {
    lean(actor,"Spine",.7*over);
    for (const [side,out,high] of [["L",1,1.72],["R",-1,1.52]] as const) {
      lean(actor,side+"_Thigh",(-.5-.7*over)*kneels,0,-out*.05*kneels);
      lean(actor,side+"_Calf",(.85+.5*over)*kneels);
      holds(side,out,rope(out,high,.165),1);
    }
    lean(actor,"Head",.3*lets-.5*over);
  } else {
    // Both hands on the handle, and no hurry.
    for (const [side,out] of [["L",1],["R",-1]] as const) {
      reach(actor,side,new V(out*.03,FLOATS+(out>0 ? 0 : -.12),.12),{along:[-.5*out,.5,.7],palm:[-out,-.1,.2],curl:1,elbow:[out,-.2,.3]});
      lean(actor,side+"_Thigh",-.32-.08*out,0,out*.07);
      lean(actor,side+"_Calf",.5);
    }
    lean(actor,"Head",.22);
  }
}

/** Hold an arm this far out from the body, in radians, with the hand turned in again. */
function clears(actor: Actor,side: "L" | "R",much: number) {
  const out=side==="L" ? 1 : -1;
  lean(actor,side+"_UpperArm",0,0,out*much);
  lean(actor,side+"_Forearm",0,0,-out*much*.7);
}

export type Gear=ReturnType<typeof createGear>;

export function createGear(scene: THREE.Scene,still: boolean) {
  rounder(phone ? .6 : 1);
  // Everybody's lamps, the nearest first. They always shine, with no light if nobody has one: each change of their number makes every material new.
  const lights=Array.from({length:phone ? 1 : 3},()=>{ const one=new THREE.PointLight(0xffbe74,0,12,1.5); scene.add(one); return one; });
  const near=new THREE.Group(), loose=new Map<number, { object: THREE.Object3D; began: number; spin: number }>();
  let inEyes={key:"",shade:null as THREE.Object3D | null,lamp:null as THREE.Object3D | null}, fadesNear: Fading | null=null, wind=new V(), lagged=0;
  scene.add(near);
  /** Lamps that burn in this picture. */
  const burning: { at: THREE.Vector3; look: string; self: boolean }[]=[];

  function shaped(worn: Worn,rows: readonly Carried[],where: Where,tool: THREE.Object3D | null) {
    const key=JSON.stringify([worn.body.female,worn.color,where,tool?.userData.made,rows.map(({id,look,much,on,holds})=>[id,look,much,on && id!=="lamp" && id!=="sunshade",holds])]);
    if (key===worn.key) return;
    worn.key=key;
    for (const part of worn.parts) part.removeFromParent();
    let shape=shapes.get(key);
    if (!shape) {
      shapes.set(key,shape=dressed(worn,rows,where,tool));
      if (shapes.size>KEPT) {
        const [old,{solid,panes}]=[...shapes].reduce((a,b)=>b[1].used<a[1].used ? b : a);
        if (old!==key) { solid.dispose(); panes?.dispose(); shapes.delete(old); }
      }
    }
    shape.used=trailTime();
    const hangs=(geometry: THREE.BufferGeometry,material: THREE.Material)=>{
      const mesh=new THREE.SkinnedMesh(geometry,material);
      mesh.receiveShadow=material!==glass();
      // It never leaves its hiker, so there is no need to measure it at each step.
      mesh.boundingSphere=new THREE.Sphere(new V(0,1.1,0),1.8);
      worn.model.add(mesh);
      mesh.bind(worn.skeleton,new THREE.Matrix4());
      return mesh;
    };
    // Nothing changes hands in the middle of a change: whatever is put on is there at once.
    worn.kit={now:hangs(shape.solid,stuff()),old:hangs(shape.solid,stuff()),panes:shape.panes && hangs(shape.panes,glass()),ranges:shape.ranges,shades:where.shade==="pack" || where.shade==="hand",sheer:where.shade==="hand",settled:null};
    worn.kit.old.visible=false;
    worn.parts=[worn.kit.now,worn.kit.old,...worn.kit.panes ? [worn.kit.panes] : []];
    finely(worn,worn.levels,tool);
  }
  /** Give a hand something, or take it away. */
  function held(worn: Worn,what: "shade" | "lamp",look: string | null,build: (look: string) => THREE.Object3D,to: THREE.Object3D) {
    const old=worn[what];
    if (old?.name===look) return old;
    old?.removeFromParent();
    free(old);
    if (look===null) return worn[what]=null;
    const object=build(look);
    object.name=look;
    to.add(object);
    return worn[what]=object;
  }

  return {
    /** The start of a picture: which way the wind blows on whoever holds something up. */
    begin(there: There | null | undefined) { burning.length=0; underfoot.hauled.clear(); wind.set(there?.wind?.[0] ?? 0,0,there?.wind?.[1] ?? 0); },

    /** Put on a hiker what they carry, and give their hands something to do. `busy` is whether both have something better to do. */
    wear(actor: Actor,person: Wearer,busy: boolean,swims: boolean,dt: number,time: number) {
      const worn=actor.worn;
      if (!worn) return;
      const rows=person.gear ?? [], has=(id: string)=>rows.find(one=>one.id===id), climb=person.climb, how=climb?.how, haul=actor.fallen || swims ? null : hauls(person,actor.group.position), hands=!busy && !how && !haul && !actor.fallen && !swims;
      const shade=has("sunshade"), light=has("lamp"), coats=Boolean(has("coat")?.on), open=Boolean(shade?.on);
      const where: Where={coat:coats,shade:open ? hands || how==="float" ? "hand" : "pack" : "",lamp:!light ? "" : !light.on ? "pack" : hands && !open ? "hand" : actor.fallen ? "lit" : "chest"};
      const quilted=has("satchel")?.look==="pack-quilted", packed=(coats ? "coat " : "")+(quilted ? "quilted" : "");
      if (worn.packed!==packed) {
        worn.pack.removeFromParent();
        free(worn.pack);
        worn.pack=backpack(worn.color,worn.body.female,{thick:coats ? .02 : 0,quilted,dots:worn.marks.dots});
        worn.packed=packed;
        worn.marks.coated.value=coats ? cutOf(worn.body).neck : 0;
        hang(actor,"Spine2",worn.pack);
      }
      const group=actor.group;
      shaped(worn,rows,where,actor.tool ?? null);

      // An arm goes past what hangs from the hips, and not through it.
      if (!how && !haul && !actor.fallen) {
        const bag=has("satchel")?.much ?? 0;
        if (has("canteen")) clears(actor,"L",.16);
        if (bag) clears(actor,"R",.19+.02*Math.min(5,bag));
      }

      const low=.36*(actor.crouch || 0), drive=actor.armDrive || 0, run=(actor.stride || 0)*(actor.sprint || 0);
      const canopy=held(worn,"shade",where.shade==="hand" ? shade!.look ?? "" : null,look=>alone(sunshade(look)),group);
      if (canopy && how==="float") {
        canopy.position.set(0,FLOATS-.02,.17);
        canopy.rotation.set(-.06,0,still ? 0 : .05*Math.sin(time*1.9));
      } else if (canopy) {
        // It leans over the head and a little into the wind, and shakes when the wind has nearly got it.
        const pull=shade!.pull ?? 0, blows=group.worldToLocal(wind.clone().add(group.position)).multiplyScalar(.1), shake=still ? 0 : pull*pull*.11;
        const grip=gripAt(actor,"L",new V(.27+blows.x*pull*.3,1.2-low+.02*run-.018*drive+.05*pull,.3+blows.z*pull*.3-.03*drive));
        canopy.position.copy(grip);
        canopy.rotation.set(-.2+blows.z*(.5*pull-.12)+shake*Math.sin(time*31),0,.2-blows.x*(.5*pull-.12)+shake*Math.sin(time*23+1),"XZY");
        canopy.rotation.y=still ? 0 : .06*Math.sin(time*.7);
      }
      const lantern=held(worn,"lamp",where.lamp==="hand" ? light!.look ?? "" : null,look=>alone(lamp(look,true)),group);
      if (lantern) {
        const grip=gripAt(actor,"L",new V(.36,1.13-low+.02*run-.03*drive,.3-.07*drive));
        lantern.position.copy(grip);
        // It swings on its handle, a little behind the arm.
        worn.swing+=(drive-worn.swing)*Math.min(1,dt*7);
        lantern.rotation.set(still ? 0 : .3*(worn.swing-drive*.4),.4,still ? 0 : .02*Math.sin(time*2.3));
      }
      // What goes out in the palm of a free hand, far enough to the side that they see it past their own back. If there is none, it is over in the air before them.
      worn.fade=goingOut(worn.fade,person.slipped,time,still);
      if (worn.fade) {
        const {object}=worn.fade, tall=worn.model.scale.x, palm=new V(.5*tall,(1.4-low)*tall,.36*tall), much=hands && !canopy && !lantern ? cupped(fades(person.slipped)!) : 0;
        reach(actor,"L",palm.clone().add(new V(-.02,-.045,-.1)),{along:[.25,.05,.95],palm:[0,1,.1],curl:.28,elbow:[.5,-1,-.2]},much);
        lean(actor,"Head",.2*much);
        object.position.copy(palm);
        if (object.parent!==group) group.add(object);
      }
      // Where the flame is, wherever the lamp hangs.
      const lit=light?.on ? light.look ?? "" : null, place=lit===null ? "" : where.lamp;
      if ((worn.wick?.name ?? "")!==place) {
        worn.wick?.removeFromParent();
        worn.wick=null;
        if (place) {
          const spot=placesOn(worn.body.female);
          worn.wick=glow();
          worn.wick.name=place;
          if (place==="hand") lantern!.add(worn.wick);
          else { worn.wick.position.set(...(place==="chest" ? [.12,spot.shoulder-.36,spot.front+.06] : [-.166,.96,-.33]) as [number, number, number]); hang(actor,"Spine2",worn.wick); }
        }
      }
      if (worn.wick && place==="hand") {
        if (worn.wick.parent!==lantern) lantern!.add(worn.wick);
        worn.wick.position.set(0,-.17,0);
      }

      if (how) {
        const ledge=underfoot.ledges.find(one=>one.id===climb!.ledge), edge=ledge && edgeOf(ledge), off=edge ? (group.position.x-edge.at.x)*edge.x+(group.position.z-edge.at.z)*edge.z-HANGS : .2;
        climbs(actor,how,climb!.throws ? Math.sign(ledge?.high ?? 1) : 0,worn.hung+=dt,Math.max(0,ledge?.high ?? 0)-(actor.up ?? 0)+.08,off);
      }
      else {
        worn.hung=0;
        worn.grip+=((haul ? 1 : 0)-worn.grip)*Math.min(1,dt*10);
        worn.heave+=((haul && trailTime()-person.heavedAt!<430 ? 1 : 0)-worn.heave)*Math.min(1,dt*7);
        if (worn.grip>.02) heaves(actor,haul,worn.grip,worn.heave,worn.model.scale.x);
      }
      if (worn.wick) { group.updateWorldMatrix(true,false); burning.push({at:worn.wick.getWorldPosition(new V()),look:lit ?? "",self:Boolean(person.self)}); }
    },

    /**
     * The end of a picture: the light of the nearest lamps, what is in front of the player's own eyes, and what the
     * wind has taken. `bright` is how bright the day is. A lamp hardly shows in a bright one.
     */
    finish({you,adrift,eyes,camera,bright,pace,dt,time}: { you: Wearer; adrift: readonly Adrift[]; eyes: boolean; camera: THREE.Camera; bright: number; pace: number; dt: number; time: number }) {
      const floats=you.climb?.how==="float", rows=eyes ? you.gear ?? [] : [], shade=rows.find(one=>one.id==="sunshade" && one.on && (floats || !you.climb?.how)), light=rows.find(one=>one.id==="lamp" && one.on && !you.climb?.how);
      const key=JSON.stringify([shade?.look ?? (shade && ""),light?.look ?? (light && "")]);
      if (key!==inEyes.key) {
        for (const one of [inEyes.shade,inEyes.lamp]) { one?.removeFromParent(); free(one); }
        inEyes={key,shade:shade ? alone(sunshade(shade.look ?? "")) : null,lamp:light ? alone(lamp(light.look ?? "",true)) : null};
        for (const one of [inEyes.shade,inEyes.lamp]) if (one) { one.traverse(part=>{ part.castShadow=false; }); near.add(one); }
        if (inEyes.lamp) { const shine=glow(); shine.position.y=-.17; inEyes.lamp.add(shine); }
      }
      near.position.copy(camera.position);
      const heading=new THREE.Euler().setFromQuaternion(camera.quaternion,"YXZ");
      near.rotation.set(0,heading.y,0);
      lagged+=(pace-lagged)*Math.min(1,dt*6);
      if (inEyes.shade) {
        const pull=shade!.pull ?? 0, shake=still ? 0 : pull*pull*.09;
        // High and a little back, so that only its rim is in sight.
        inEyes.shade.position.set(-.36,-.34+.02*lagged,-.28);
        inEyes.shade.rotation.set(.2-.25*pull+shake*Math.sin(time*31),0,-.2+shake*Math.sin(time*23+1));
        // The air under it has it now.
        if (floats && !still) { inEyes.shade.rotation.x+=.05*Math.sin(time*1.9); inEyes.shade.rotation.z+=.06*Math.sin(time*1.3); }
      }
      if (inEyes.lamp) {
        // Below the middle of the picture, whichever way it looks.
        inEyes.lamp.position.set(shade ? .36 : -.38,-.06-.03*Math.abs(lagged)+.55*Math.min(0,heading.x),-.66);
        inEyes.lamp.rotation.set(still ? 0 : .16*lagged,.4,still ? 0 : .02*Math.sin(time*2.3));
        near.updateMatrixWorld(true);
        const own=burning.find(one=>one.self);
        if (own) own.at.setFromMatrixPosition(inEyes.lamp.matrixWorld).add(new V(0,-.1,0));
      }

      // With their own eyes they see it go out below the middle of the picture.
      fadesNear=goingOut(fadesNear,eyes ? you.slipped : null,time,still);
      if (fadesNear) {
        fadesNear.object.position.set(.02,-.2+.55*Math.min(0,heading.x),-.6);
        if (fadesNear.object.parent!==near) near.add(fadesNear.object);
      }

      burning.sort((a,b)=>a.at.distanceToSquared(camera.position)-b.at.distanceToSquared(camera.position));
      frighten(burning.map(one=>one.at),camera,dt);
      const share=1/(1+1.8*bright);
      halo?.color.setScalar(share);
      lights.forEach((one,i)=>{
        const from=burning[i], [strong,reaches]=LIGHT[from?.look ?? ""] ?? LIGHT[""]!;
        one.intensity=from ? share*strong*(still ? 1 : 1+.045*Math.sin(time*13+i*2)+.03*Math.sin(time*29+i)) : 0;
        one.distance=reaches;
        if (from) one.position.copy(from.at);
      });

      for (const [id,one] of loose) if (!adrift.some(other=>other.id===id)) { one.object.removeFromParent(); free(one.object); loose.delete(id); }
      for (const {id,from,to,age,lasts,look} of adrift) {
        let one=loose.get(id);
        if (!one) {
          one={object:alone(sunshade(look ?? "")),began:time-age,spin:(id*2.4)%6.28};
          one.object.rotation.order="YXZ";
          scene.add(one.object);
          loose.set(id,one);
        }
        const t=Math.min(1,(time-one.began)/Math.max(.1,lasts)), go=1-(1-t)**1.7, x=from.x+(to.x-from.x)*go, z=from.z+(to.z-from.z)*go, away=Math.atan2(to.x-from.x,to.z-from.z);
        // It goes over and over, lower each time, and ends on its side.
        const hops=still ? 0 : Math.abs(Math.sin(go*13))*1.5*(1-t)**1.3, rolls=still ? 1 : go, rocks=still || t<1 ? 0 : .05*Math.sin(time*1.7+one.spin);
        one.object.rotation.set(0,away+Math.PI/2+one.spin*(1-rolls)*.3,-.8-(1-rolls)*6*Math.PI*.7+rocks);
        one.object.position.set(x,(underfoot.height?.(x,z) ?? 0)+.15+hops+(1-t)*.5,z);
      }
    },
    /** Lamps that burn now, for whatever is shy of them. */
    burning,
  };
}
