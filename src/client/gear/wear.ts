// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything a hiker carries, drawn on them. What hangs on the body is one
// shape for each hiker, tied to the same bones as the body, so it costs one
// thing to draw however full the pack is. What is in a hand is apart from it.
// `server/src/game/kit.rt` says who has what, and what is lit or open.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Actor } from "../actor.ts";
import type { Adrift, Carried, Climb, There } from "../api.ts";
import { gripAt } from "../bushcraft.ts";
import { hang, lean, reach } from "../limbs.ts";
import type { Limbs } from "../limbs.ts";
import { trailTime } from "../clock.ts";
import { underfoot } from "../worlds/painter.ts";
import { coat, cutOf, follows, measure, tied } from "./coat.ts";
import type { Body, Pull } from "./coat.ts";
import { alone } from "./alone.ts";
import { backpack } from "./pack.ts";
import { at, glass, LEATHER, made, METAL, RUBBER, stuff } from "./stuff.ts";
import type { Piece } from "./stuff.ts";
import { bent, canteen, coil, folded, headstraps, jar, lamp, mask, medicine, rolled, rounder, satchel, strap, sunshade, tank } from "./things.ts";
import type { Thing } from "./things.ts";

const V=THREE.Vector3;
const {smoothstep}=THREE.MathUtils;

/** What an actor has on. */
export interface Worn {
  body: Body;
  skeleton: THREE.Skeleton;
  model: THREE.Object3D;
  color: string;
  pack: THREE.Object3D;
  /** What the pack is like: over a coat, or quilted. */
  packed: string;
  /** What is drawn now, in one word. */
  key: string;
  parts: THREE.Object3D[];
  shade: THREE.Object3D | null;
  lamp: THREE.Object3D | null;
  /** Where the flame is, while there is one. */
  wick: THREE.Object3D | null;
  /** Whether it is drawn for somebody far off. */
  afar: boolean;
  /** How long somebody has been on the rope, in seconds. */
  hung: number;
  swing: number;
}
/** Whom it draws, whether that is the player or somebody else. */
export interface Wearer { gear?: Carried[] | null; climb?: Climb | null; heavedAt?: number | null; self?: boolean; stance?: string }
interface Shapes { solid: THREE.BufferGeometry; panes: THREE.BufferGeometry | null; used: number }

/** The strengths of a lamp: how bright, and how far it reaches. */
const LIGHT={"":[7,12],"lamp-lighthouse":[11,19],"lamp-brass":[7.5,12.5]} as Record<string, [number, number]>;
/** From here on, in meters, nobody can see how round a thing is. */
const AFAR=13;
/** How many shapes are kept for hikers who look the same, or who look away and back. */
const KEPT=48;

const bodies=new Map<string, Body | null>(), shapes=new Map<string, Shapes>();

/** Get a new hiker ready to carry things. Call it once its bones are known, and before it moves. */
export function fit(limbs: Limbs,model: THREE.Object3D,name: string,color: string): Worn | null {
  if (!limbs.pins || !limbs.bones) return null;
  let body=bodies.get(name);
  if (body===undefined) bodies.set(name,body=measure(model,limbs.pins,name.startsWith("Female")));
  if (!body) return null;
  const skeleton=new THREE.Skeleton(body.names.map(one=>limbs.bones!.get(one) as THREE.Bone),body.names.map(one=>limbs.pins!.get(one)!.clone().invert()));
  const pack=backpack(color,body.female);
  hang(limbs,"Spine2",pack);
  return {body,skeleton,model,color,pack,packed:"",key:"",parts:[],shade:null,lamp:null,wick:null,afar:false,hung:0,swing:0};
}

// ---- Where each thing goes ----

/** Where things are on this body, in meters from its feet: left is +x, and ahead is +z. */
const placesOn=(female: boolean)=>female
  ? {mouth:[0,1.548,.052] as const,shoulder:1.47,chest:.105,hip:.176,front:.1}
  : {mouth:[0,1.616,.117] as const,shoulder:1.546,chest:.145,hip:.205,front:.165};
const headMiddle=(body: Body)=>new V().setFromMatrixPosition(body.pins.get("Head")!).z-.01;
const ray=new THREE.Ray(), hit=new V();
/** How far out the head or the hair is, that way from its middle and that high up. */
function roundHead({head}: Body,middle: number,turn: number,y: number) {
  let far=.06;
  ray.origin.set(.4*Math.sin(turn),y,middle+.4*Math.cos(turn));
  ray.direction.set(-Math.sin(turn),0,-Math.cos(turn));
  for (let i=0;i<head.length;i+=3) {
    const a=head[i]!, b=head[i+1]!, c=head[i+2]!;
    if (Math.min(a.y,b.y,c.y)>y || Math.max(a.y,b.y,c.y)<y) continue;
    if (ray.intersectTriangle(a,b,c,false,hit)) far=Math.max(far,.4-hit.distanceTo(ray.origin));
  }
  // Under a ponytail, and not round it.
  return Math.min(far,.125);
}
const straps=new Map<string, Piece[]>();
/** The straps of a mask, laid round this head. They are worked out once. */
function strapped(body: Body,look: string,mouth: number,z: number) {
  const key=look+body.female, middle=headMiddle(body);
  let all=straps.get(key);
  if (!all) straps.set(key,all=headstraps(look,(turn,up)=>roundHead(body,middle,turn,mouth+up),middle-z));
  return all.map(one=>({...one,shape:one.shape.clone()}));
}
/** Up to five tanks, seen from above: across, and out from the pack. */
const TANKS=[[-.052,0],[.052,0],[0,-.088],[-.104,-.088],[.104,-.088]] as const;

/** Everything on a body, as one shape, and its glass as another. */
function dressed(body: Body,rows: readonly Carried[],where: Where): Shapes {
  const solid: THREE.BufferGeometry[]=[], panes: THREE.BufferGeometry[]=[], spot=placesOn(body.female), more=where.coat ? .02 : 0;
  const back=follows(body,["Spine2",1]), hips=follows(body,["Pelvis",1]), head=follows(body,["Head",1]);
  const put=(thing: Thing | Piece[],pull: Pull | ((at: THREE.Vector3) => Pull),x=0,y=0,z=0,turn: [number, number, number]=[0,0,0])=>{
    // Over a coat, all that is on the back is farther out.
    if (pull===back && z<-.15) z-=more;
    const {pieces,glass: clear}=Array.isArray(thing) ? {pieces:thing,glass:undefined} : thing, of=typeof pull==="function" ? pull : ()=>pull;
    solid.push(tied(at(made(pieces),x,y,z,turn),of));
    if (clear?.length) panes.push(tied(at(made(clear),x,y,z,turn),of));
  };
  for (const {id,look: worn,much,on,holds} of rows) {
    const look=worn ?? "", many=much ?? 1;
    if (id==="mask") {
      const [x,y,z]=spot.mouth, face=[...mask(look).pieces,...strapped(body,look,y,z)];
      if (on) put(face,head,x,y,z);
      else {
        // It hangs under the chin, and waits.
        put(mask(look),back,.0,spot.shoulder-.155,spot.front+more-.004,[-.42,0,0]);
        put([{shape:bent([[-.045,-.145,spot.front+more-.02],[-.088,-.06,spot.front*.55+more],[-.085,.012,-.03],[0,.02,-.1+cutOf(body).back+.02],[.085,.012,-.03],[.088,-.06,spot.front*.55+more],[.045,-.145,spot.front+more-.02]],.0055,{steps:30,round:4}),of:LEATHER,color:0x39443f,size:.08}],back,0,spot.shoulder,0);
      }
    } else if (id==="tank") {
      const shown=TANKS.slice(0,many), low=1.205;
      shown.forEach(([tx,tz],i)=>put(tank(look,i),back,tx,low,-.336+tz,[0,i*1.7,0]));
      const deep=many>2 ? .1 : .052, wide=many>3 ? .155 : .1;
      put([...strap(wide,deep,.075,0x5a3b2a,-1),...strap(wide,deep,-.105,0x5a3b2a,-1)],back,0,low,-.334-(deep-.052));
      // One pipe between the first two, with a gauge on it.
      const top=low+.192;
      put([{shape:bent([[-.052,top,-.336],[-.03,top+.012,-.35],[.03,top+.012,-.35],[.052,top,-.336]],.0055,{steps:9}),of:METAL,color:0xd0a660,size:.08},{shape:at(new THREE.CylinderGeometry(.017,.017,.01,14),0,top+.014,-.36,[Math.PI/2+.5,0,0]),of:METAL,color:0xd9ae63,size:.08},{shape:at(new THREE.CylinderGeometry(.0135,.0135,.003,14),0,top+.0175,-.3655,[Math.PI/2+.5,0,0]),of:0,color:0xf4eedd},{shape:at(new THREE.BoxGeometry(.0018,.0005,.011),.002,top+.019,-.367,[Math.PI/2+.5,.5,0]),of:0,color:0xb0402f}],back);
      const wearsMask=rows.find(one=>one.id==="mask");
      if (wearsMask) {
        // The hose goes over the left shoulder, and gives a little when the head turns.
        const [,y,z]=spot.mouth, s=spot.shoulder, chin: [number, number, number]=wearsMask.on ? [.03,y-.03,z+.026] : [.03,s-.18,spot.front+more+.01];
        const line=bent([chin,[.07,(chin[1]+s)/2-.02,chin[2]-.004],[.118,s-.03+more,spot.front*.45+more],[.128,s+.018+more,-.03],[.12,1.545,-.13],[.1,1.552,-.21],[.07,1.47,-.292],[.052,top-.005,-.336]],.0105,{steps:34,round:7});
        put([{shape:line,of:RUBBER,color:0x2f3a3d,wrap:[1,3.4]}],spotAt=>{ const much=wearsMask.on ? smoothstep(spotAt.y,s-.03,y-.03)*smoothstep(spotAt.z,-.02,z*.8) : 0; return follows(body,["Head",much],["Spine2",1-much]); });
      }
    } else if (id==="canteen") {
      put(canteen(look),hips,spot.hip+.034+more,.885,-.035,[0,Math.PI/2+.12,-.06]);
      put([{shape:bent([[0,.095,0],[-.018,.13,.002],[-.028,.075,.004]],.0065,{steps:8,round:4}),of:LEATHER,color:0x59402c,size:.08}],hips,spot.hip+.03+more,.885,-.035);
    } else if (id==="coat" && !where.coat) put(rolled(look),back,0,.925,-.19);
    else if (id==="sunshade" && !where.shade) put(folded(look),back,-.232,1.235,-.255,[.1,.4,.13]);
    else if (id==="sunshade" && where.shade==="pack") {
      // Both hands are busy, so the pack holds it up.
      const open=sunshade(look);
      put({pieces:[...open.pieces,...open.cloth]},back,-.05,1.2,-.07,[.06,0,-.02]);
    } else if (id==="lamp" && where.lamp!=="hand") {
      if (where.lamp==="chest") put(lamp(look,true),back,.12,spot.shoulder-.18,spot.front+more+.052);
      else put(lamp(look,where.lamp==="lit"),back,-.166,1.14,-.318,[0,.5,0]);
    } else if (id==="rope" && !on) put(coil(look),back,.262,1.36,-.185,[0,.06,.06]);
    else if (id==="case") put(medicine(look),back,.165,1.09,-.322,[0,Math.PI+.12,0]);
    else if (id==="jar") for (let i=0;i<Math.min(3,many);i++) put(jar(look,holds?.[i] ?? ""),back,(i-(Math.min(3,many)-1)/2)*.075,1.018,-.312,[0,i,0]);
    else if (id==="satchel" && many) {
      const fat=.034+.012*Math.min(5,many), x=-(spot.hip+fat-.004+more);
      put(satchel(look,many),hips,x,.985,-.02,[0,Math.PI,0]);
      const c=spot.chest+more, s=spot.shoulder+more;
      const over=bent([[.09,s-.03,-.09],[.088,s+.004,-.03],[.062,s-.045,c*.72],[.02,1.31,c+.006],[-.05,1.18,spot.front+more+.008],[-.12,1.08,spot.front*.72+more+.006],[-spot.hip-more*.8,1.0,.045],[x,.975,.07]],.0085,{steps:30,round:4}), flat=over.attributes.position!;
      for (let i=0;i<flat.count;i++) flat.setZ(i,flat.getZ(i)+.0015);
      put([{shape:over,of:LEATHER,color:look ? 0x70485a : 0x6b452c,size:.09}],spotAt=>{ const much=smoothstep(spotAt.y,.98,1.24); return follows(body,["Spine2",much],["Pelvis",1-much]); });
    }
  }
  if (where.coat) solid.push(coat(body,rows.find(one=>one.id==="coat")?.look ?? ""));
  return {solid:mergeGeometries(solid),panes:panes.length ? mergeGeometries(panes) : null,used:0};
}
/** Where the things are that can be in more than one place. */
interface Where { coat: boolean; shade: "" | "hand" | "pack"; lamp: "" | "hand" | "chest" | "pack" | "lit" }

const free=(object: THREE.Object3D | null)=>object?.traverse(one=>{ if ((one as THREE.Mesh).isMesh) (one as THREE.Mesh).geometry.dispose(); });

/** A soft light round a flame, so that it can be seen from afar. */
let halo: THREE.SpriteMaterial | undefined;
function glow() {
  if (!halo) {
    const canvas=document.createElement("canvas"), pen=canvas.getContext("2d")!, fade=pen.createRadialGradient(64,64,2,64,64,64);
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
/** Which way somebody on a rope looks: at the wall. */
export function atTheWall({climb}: Wearer): number | null {
  const ledge=climb?.how ? underfoot.ledges.find(one=>one.id===climb.ledge) : null;
  if (!ledge) return null;
  const by=ledge.high>0 ? 1 : -1;
  return Math.atan2(by*(ledge.shelf.x-ledge.foot.x),by*(ledge.shelf.z-ledge.foot.z));
}

// ---- Hands and feet ----

/** Hand over hand, with both feet on the wall. A hand that holds stays where it is while its hiker goes by. `top` is how far above the feet the rope goes over the edge. */
function climbs(actor: Actor,how: string,throwing: boolean,since: number,top: number) {
  const up=actor.up ?? 0, tall=(actor.mixer?.getRoot() as THREE.Object3D | undefined)?.scale.x ?? 1;
  if (throwing) {
    // Round once, and up.
    const t=Math.min(1,since/1.05), round=smoothstep(t,0,.45), go=smoothstep(t,.45,.72);
    reach(actor,"R",new V(-.3-.05*Math.sin(round*6.28),(1.02+.24*round-.1*Math.sin(round*6.28)+.62*go)*tall,(-.12*Math.sin(round*6.28)+.12+.36*go)*tall),{along:[.1,.7,.7],palm:[.5,-.2,.8],curl:1-go});
    reach(actor,"L",new V(.22,1.12*tall,.3),{along:[-.6,.2,.7],palm:[-.4,.8,.2],curl:.8});
    lean(actor,"Spine",-.1+.24*go);
    return;
  }
  // Near the edge the rope lies flat, so they bend over it and put a knee up.
  const over=1-smoothstep(top,.1,1.35);
  /** A place on the rope, this high above the feet, or on the edge if that is lower. */
  const rope=(out: number,high: number,ahead: number)=>{ const cut=Math.max(0,high*tall-top); return new V(out*.035,high*tall-cut,ahead*tall+Math.min(.5,cut*.55)); };
  const holds=(side: "L" | "R",out: number,at: THREE.Vector3,curl: number)=>reach(actor,side,at,{along:[-.2*out,.42-.5*over,.88],palm:[-out,-.4*over,.15],curl,elbow:[out,-1+.8*over,-.1]});
  if (how==="rope") {
    lean(actor,"Spine",.02+.85*over);
    for (const [side,out,late] of [["L",1,0],["R",-1,.5]] as const) {
      const part=((up/1.1+late)%1+1)%1, still=part<.78, high=still ? 1-part/.78 : (part-.78)/.22;
      const step=.5+.5*Math.sin((up/1.1+late)*2*Math.PI);
      lean(actor,side+"_Thigh",-.62-.62*step-.35*over,0,out*.16);
      lean(actor,side+"_Calf",.75+.55*step+.3*over);
      lean(actor,side+"_Foot",-.1);
      holds(side,out,rope(out,1.24+.62*smoothstep(high,0,1),still ? .165 : .24),still ? 1 : .45);
    }
    lean(actor,"Head",-.22-.4*over);
  } else if (how==="slide") {
    lean(actor,"Spine",.7*over);
    for (const [side,out,high] of [["L",1,1.72],["R",-1,1.52]] as const) {
      lean(actor,side+"_Thigh",-.5-.7*over,0,-out*.05);
      lean(actor,side+"_Calf",.85+.5*over);
      holds(side,out,rope(out,high,.165),1);
    }
    lean(actor,"Head",.3-.5*over);
  } else {
    // There is nothing to hold, and no hurry.
    for (const [side,out] of [["L",1],["R",-1]] as const) {
      reach(actor,side,new V(out*.56,1.42*tall,.12),{along:[out,.25,.2],palm:[0,-1,0],curl:.1,elbow:[out*.6,-.6,-.6]});
      lean(actor,side+"_Thigh",-.32-.08*out,0,out*.07);
      lean(actor,side+"_Calf",.5);
    }
    lean(actor,"Head",.22);
  }
}

export type Gear=ReturnType<typeof createGear>;

export function createGear(scene: THREE.Scene,still: boolean,phone: boolean) {
  // Everybody's lamps, the nearest first. How many there are never changes on one trip, because each change makes every material new.
  const lights=Array.from({length:phone ? 1 : 3},()=>{ const one=new THREE.PointLight(0xffbe74,0,12,1.5); one.visible=false; scene.add(one); return one; });
  const near=new THREE.Group(), loose=new Map<number, { object: THREE.Object3D; began: number; spin: number }>();
  let inEyes={key:"",shade:null as THREE.Object3D | null,lamp:null as THREE.Object3D | null}, wind=new V(), eye=new V(), lagged=0;
  scene.add(near);
  /** Lamps that burn in this picture. */
  const burning: { at: THREE.Vector3; look: string; self: boolean }[]=[];

  function shaped(worn: Worn,rows: readonly Carried[],where: Where,round: number) {
    const key=JSON.stringify([worn.body.female,round,where,rows.map(({id,look,much,on,holds})=>[id,look,much,on && id!=="lamp" && id!=="sunshade",holds])]);
    if (key===worn.key) return;
    worn.key=key;
    for (const part of worn.parts) part.removeFromParent();
    worn.parts=[];
    let shape=shapes.get(key);
    if (!shape && (rows.length || where.coat)) {
      rounder(round);
      shapes.set(key,shape=dressed(worn.body,rows,where));
      if (shapes.size>KEPT) {
        const [old,{solid,panes}]=[...shapes].reduce((a,b)=>b[1].used<a[1].used ? b : a);
        if (old!==key) { solid.dispose(); panes?.dispose(); shapes.delete(old); }
      }
      rounder(phone ? .6 : 1);
    }
    if (!shape) return;
    shape.used=trailTime();
    for (const [geometry,material] of [[shape.solid,stuff()],[shape.panes,glass()]] as const) if (geometry) {
      const mesh=new THREE.SkinnedMesh(geometry,material);
      mesh.castShadow=mesh.receiveShadow=material===stuff();
      // It never leaves its hiker, so there is no need to measure it at each step.
      mesh.boundingSphere=new THREE.Sphere(new V(0,1.1,0),1.8);
      worn.model.add(mesh);
      mesh.bind(worn.skeleton,new THREE.Matrix4());
      worn.parts.push(mesh);
    }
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
    /** The start of a picture: where it is seen from, and which way the wind blows on whoever holds something up. */
    begin(there: There | null | undefined,camera: THREE.Camera) { burning.length=0; eye.copy(camera.position); wind.set(there?.wind?.[0] ?? 0,0,there?.wind?.[1] ?? 0); },

    /** Put on a hiker what they carry, and give their hands something to do. `busy` is whether both have something better to do. */
    wear(actor: Actor,person: Wearer,busy: boolean,swims: boolean,dt: number,time: number) {
      const worn=actor.worn;
      if (!worn) return;
      const rows=person.gear ?? [], has=(id: string)=>rows.find(one=>one.id===id), climb=person.climb, how=climb?.how, hands=!busy && !how && !actor.fallen && !swims;
      const shade=has("sunshade"), light=has("lamp"), coats=Boolean(has("coat")?.on), open=Boolean(shade?.on);
      const where: Where={coat:coats,shade:open ? hands ? "hand" : "pack" : "",lamp:!light ? "" : !light.on ? "pack" : hands && !open ? "hand" : actor.fallen ? "lit" : "chest"};
      const quilted=has("satchel")?.look==="pack-quilted", packed=(coats ? "coat " : "")+(quilted ? "quilted" : "");
      if (worn.packed!==packed) {
        worn.pack.removeFromParent();
        free(worn.pack);
        worn.pack=backpack(worn.color,worn.body.female,{thick:coats ? .02 : 0,quilted});
        worn.packed=packed;
        hang(actor,"Spine2",worn.pack);
      }
      const group=actor.group, far=group.position.distanceTo(eye);
      // A little more than it takes to come near, so that nobody flickers between the two.
      worn.afar=far>AFAR+(worn.afar ? -1 : 1);
      shaped(worn,rows,where,worn.afar ? .35 : phone ? .6 : 1);

      const low=.36*(actor.crouch || 0), drive=actor.armDrive || 0, run=(actor.stride || 0)*(actor.sprint || 0);
      const canopy=held(worn,"shade",where.shade==="hand" ? shade!.look ?? "" : null,look=>alone(sunshade(look)),group);
      if (canopy) {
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

      if (how) climbs(actor,how,Boolean(climb!.throws),worn.hung+=dt,Math.max(0,underfoot.ledges.find(one=>one.id===climb!.ledge)?.high ?? 0)-(actor.up ?? 0)+.08);
      else {
        worn.hung=0;
        const since=person.heavedAt ? trailTime()-person.heavedAt : Infinity;
        if (since>=0 && since<620 && !actor.fallen) {
          const t=since/620, back=smoothstep(t,0,.6)*(1-.4*smoothstep(t,.75,1)), tall=worn.model.scale.x;
          for (const [side,out,late] of [["L",1,.0],["R",-1,.12]] as const) reach(actor,side,new V(out*.05,(.92+.14*back)*tall,.56-.4*back+late),{along:[-.3*out,.2,.9],palm:[-out,.1,0],curl:1});
          lean(actor,"Spine",.3-.5*back);
          for (const side of ["L","R"]) { lean(actor,side+"_Thigh",-.42); lean(actor,side+"_Calf",.6); }
        }
      }
      if (worn.wick) { group.updateWorldMatrix(true,false); burning.push({at:worn.wick.getWorldPosition(new V()),look:lit ?? "",self:Boolean(person.self)}); }
    },

    /**
     * The end of a picture: the light of the nearest lamps, what is in front of the player's own eyes, and what the
     * wind has taken. `bright` is how bright the day is. A lamp hardly shows in a bright one.
     */
    finish({you,there,adrift,eyes,camera,bright,pace,dt,time}: { you: Wearer; there: boolean; adrift: readonly Adrift[]; eyes: boolean; camera: THREE.Camera; bright: number; pace: number; dt: number; time: number }) {
      const rows=eyes ? you.gear ?? [] : [], shade=rows.find(one=>one.id==="sunshade" && one.on && !you.climb?.how), light=rows.find(one=>one.id==="lamp" && one.on && !you.climb?.how);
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
      }
      if (inEyes.lamp) {
        // Below the middle of the picture, whichever way it looks.
        inEyes.lamp.position.set(shade ? .36 : -.38,-.06-.03*Math.abs(lagged)+.55*Math.min(0,heading.x),-.66);
        inEyes.lamp.rotation.set(still ? 0 : .16*lagged,.4,still ? 0 : .02*Math.sin(time*2.3));
        near.updateMatrixWorld(true);
        const own=burning.find(one=>one.self);
        if (own) own.at.setFromMatrixPosition(inEyes.lamp.matrixWorld).add(new V(0,-.1,0));
      }

      burning.sort((a,b)=>a.at.distanceToSquared(camera.position)-b.at.distanceToSquared(camera.position));
      const lamps=there || burning.length>0, share=1/(1+1.8*bright);
      halo?.color.setScalar(share);
      lights.forEach((one,i)=>{
        const from=burning[i], [strong,reaches]=LIGHT[from?.look ?? ""] ?? LIGHT[""]!;
        one.visible=lamps;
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
