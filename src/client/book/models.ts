// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Who sits for the drawings in the journal. Each is the game's own model, by
// the name that `Life::model` uses in the server's `book.rt`, so that no
// drawing is ever stale.
import * as THREE from "three";
import type { There, View, You } from "../api.ts";
import { preyMesh } from "../forest.ts";
import { companions, stagModel, thunderModel } from "../marvels.ts";
import { trout } from "../scenery.ts";
import { createTrailSnake } from "../snake.ts";
import type { Traits } from "../snake-skin.ts";
import { FAR_COMPANIONS, FINISHES, PAINTERS } from "../worlds/index.ts";
import type { Now, Source } from "../worlds/painter.ts";
import { season } from "../worlds/thaw/seasons.ts";
import { foliage, limb, matte, put } from "../worlds/props.ts";

/** What stands still for its picture, and how to put it away again. */
export interface Sitter {
  object: THREE.Object3D;
  /** Where it is, if its bones are moved on the graphics card. */
  spine?: THREE.Vector3[];
  /** Where to look from, if not from the usual place. */
  eye?: THREE.Vector3;
  /** What has to be so while it is drawn, and only then. */
  during?(draw: () => void): void;
  done?(): void;
}

/** One body does for all of them, because a body takes long to make. Its world's finish makes it one of theirs. */
const SNAKE: Traits={palette:"honey",pattern:"diamond",rattleCount:7,markSeed:41,stage:"adult"};

async function snake(finish: string): Promise<Sitter> {
  const animal=await createTrailSnake({...SNAKE,finish},{quality:"medium",ground:()=>0,water:()=>null,position:new THREE.Vector3(),heading:.5});
  // Wait until it lies as it means to.
  for (let i=0;i<180;i++) animal.update(1/30);
  animal.play("sit");
  for (let i=0;i<60;i++) animal.update(1/30);
  const {px,py,pz}=animal.motion;
  return {object:animal.object,spine:Array.from(px,(x,i)=>new THREE.Vector3(x,py[i],pz[i])),done:()=>animal.dispose()};
}

/** Somebody of an ordinary height, to stand beside whoever is not. */
function hiker(tall: number) {
  const one=new THREE.Group(), shirt=matte(0xb4552d), cloth=matte(0x4a5a48), skin=matte(0xc99a72);
  for (const side of [-1,1]) {
    put(one,limb([[.09*side,.84,0],[.1*side,.42,.03],[.11*side,.04,0]],.075,.05,7),cloth);
    put(one,limb([[.19*side,1.4,0],[.27*side,1.12,.02],[.25*side,.86,.1]],.055,.035,6),shirt);
  }
  put(one,limb([[0,.8,0],[0,1.15,0],[0,1.46,0]],.17,.19,9),shirt);
  put(one,new THREE.SphereGeometry(.115,12,9),skin,0,1.63,0);
  put(one,new THREE.CylinderGeometry(.21,.22,.025,14),cloth,0,1.7,0);
  put(one,new THREE.SphereGeometry(.12,12,7),cloth,0,1.72,0);
  one.scale.setScalar(tall/1.8);
  return one;
}

/** The largest of them, and somebody who thought it was a hill. */
async function giant(finish: string): Promise<Sitter> {
  const {object:beast,spine,done}=await snake(finish), object=new THREE.Group(), all=new THREE.Box3().setFromPoints(spine!), size=all.getSize(new THREE.Vector3());
  const person=hiker(size.x*.24);
  person.position.set(all.max.x+size.x*.1,0,all.max.z-size.z*.05);
  person.rotation.y=-2.1;
  object.add(beast,person);
  return {object,spine:[...spine!,person.position.clone(),person.position.clone().setY(size.x*.26)],done};
}

/** A moment at noon in which nobody is about. */
const NOW={
  there:{dials:[0,.5,.6],phase:.25,scenes:[],marks:[],creatures:[]} as unknown as There,
  you:{x:900,z:900} as You,view:{hikers:[],snakes:[]} as unknown as View,
  focus:new THREE.Vector3(900,0,900),camera:new THREE.PerspectiveCamera(),time:1.35,dt:.016,still:true,
} as unknown as Now;

// ---- The valley, which has no painter of its own ----

function pine() {
  const tree=new THREE.Group(), bark=matte(0xa8643a,{roughness:1});
  put(tree,limb([[0,0,0],[.05,2.4,.02],[-.04,5.2,0],[.02,8.4,0]],.34,.06,9),bark);
  // Bare below, and then one tuft over another.
  for (let i=0;i<11;i++) {
    const up=3.5+.48*i, out=(1.45-.105*i)*(i%2 ? 1 : .82), turn=i*2.4;
    put(tree,limb([[0,up-.2,0],[.5*out*Math.sin(turn),up,.5*out*Math.cos(turn)]],.06,.02,5),bark);
    put(tree,foliage(.52+.4*out,i+3,0x2c4a2c,0x6f8f4a,{flat:.5}),matte(0xffffff,{vertexColors:true,side:THREE.DoubleSide}),.55*out*Math.sin(turn),up+.08,.55*out*Math.cos(turn));
  }
  return tree;
}

function hive() {
  const one=new THREE.Group(), bark=matte(0x7a5638,{roughness:1}), dark=matte(0x24160d);
  const log=put(one,new THREE.CylinderGeometry(.34,.38,1.7,14,1,true),bark,0,.36,0);
  log.rotation.z=Math.PI/2-.04;
  put(one,new THREE.CylinderGeometry(.27,.27,.02,14),dark,.84,.37,0).rotation.z=Math.PI/2;
  put(one,new THREE.TorusGeometry(.31,.045,7,18),matte(0xc99a5f),.85,.37,0).rotation.y=Math.PI/2;
  for (let i=0;i<4;i++) put(one,new THREE.SphereGeometry(.09-.012*i,8,6),matte(0xe0a02e,{roughness:.3}),.88,.2-.07*i,.04*Math.sin(i*2)).scale.y=1.4;
  for (let i=0;i<9;i++) {
    const bee=new THREE.Group();
    for (let k=0;k<4;k++) put(bee,new THREE.SphereGeometry(.035-.004*Math.abs(k-1),7,6),matte(k%2 ? 0x2a1a0e : 0xe8a92c),0,0,.026*k);
    for (const side of [-1,1]) put(bee,new THREE.SphereGeometry(.036,7,5),matte(0xf4ead2),.034*side,.035,.03).scale.set(1.2,.12,.7);
    bee.position.set(.95+.34*Math.cos(i*2.1),.42+.12*i,.42*Math.sin(i*1.7));
    bee.rotation.y=i*1.3;
    one.add(bee);
  }
  return one;
}

function thunder() {
  const {group,neck}=thunderModel();
  neck.rotation.y=.35;
  return group;
}
function stag() {
  const {group}=stagModel();
  // A spirit is only light. Ink needs something to hold on to.
  group.traverse(part=>{ if (part instanceof THREE.Mesh) part.material=matte(0xaebdc4); });
  return group;
}

/** On the trail it is gone before anybody sees its whiskers. */
function mouse() {
  const one=preyMesh({id:"",x:0,z:0,kind:"mouse"}), pink=matte(0xd9a08c), dark=matte(0x17100b,{roughness:.2});
  put(one,new THREE.SphereGeometry(.009,8,6),pink,0,.018,.151);
  for (const side of [-1,1]) {
    put(one,new THREE.SphereGeometry(.0095,8,6),dark,.034*side,.034,.128);
    put(one,new THREE.SphereGeometry(.017,8,6),pink,.036*side,.062,.108).scale.z=.4;
    for (const z of [.075,-.06]) put(one,new THREE.SphereGeometry(.02,7,5),pink,.055*side,-.052,z).scale.set(.8,.45,1.5);
    for (let i=0;i<3;i++) put(one,limb([[.014*side,.012,.14],[.06*side,.012+.016*(i-1),.15-.01*i]],.0016,.0007,3),dark);
  }
  // A longer tail than a trail has room for.
  put(one,limb([[0,.02,-.2],[.03,-.01,-.29],[-.02,-.04,-.37],[.05,-.045,-.44]],.009,.003,5),pink);
  return one;
}

/** Those who are best seen from the side. */
const ASIDE: Record<string, THREE.Vector3>={
  trout:new THREE.Vector3(1,.22,.12).normalize(),mouse:new THREE.Vector3(1,.3,.5).normalize(),drifter:new THREE.Vector3(1,.12,.45).normalize(),
  comb:new THREE.Vector3(.25,.2,1).normalize(),"sail-tree":new THREE.Vector3(1,.12,.35).normalize(),
};

const VALLEY: Record<string, () => THREE.Object3D>={
  mouse,lizard:()=>preyMesh({id:"",x:0,z:0,kind:"lizard"}),
  frog:()=>companions.frog!(new THREE.Texture()).group,trout,pine,honey:hive,thunder,stag,
};

// ---- Everybody else ----

function source({object,show}: Source): Sitter {
  show(true,NOW);
  return {object};
}

/** Thaw keeps its summer to itself, except for a portrait. */
function inBloom(draw: () => void) {
  const was=season.bloom.value;
  season.bloom.value=1;
  draw();
  season.bloom.value=was;
}

/** A snake takes a while to coil. */
export const isSnake=(model: string)=>model==="diamondback" || model==="giant" || Boolean(FINISHES[model]);

/** Whether somebody goes by this name in a world. A test asks for everybody that the server's pages name. */
export function canSit(world: string,model: string): boolean {
  if (world==="valley") return isSnake(model) || model in VALLEY;
  const painter=PAINTERS[world];
  return Boolean(painter && (isSnake(model) || (model==="source" ? painter.source : painter.creatures?.[model] ?? painter.models[model])));
}

/** Whoever goes by this name in a world. Nobody, if the page cannot draw it. */
export async function sitter(world: string,model: string): Promise<Sitter | null> {
  const who=await called(world,model);
  return who && {eye:ASIDE[model],during:world==="thaw" ? inBloom : undefined,...who};
}

async function called(world: string,model: string): Promise<Sitter | null> {
  if (model==="diamondback") return snake("");
  if (world==="valley") return VALLEY[model] ? {object:VALLEY[model]()} : null;
  const painter=PAINTERS[world];
  if (!painter) return null;
  if (model==="giant") return giant(Object.keys(painter.finishes ?? {})[0] ?? "");
  if (FINISHES[model]) return snake(model);
  if (model==="source") return painter.source ? source(painter.source()) : null;
  const creature=painter.creatures?.[model]?.();
  if (creature) {
    // Twice, so that whatever eases into its place has got there.
    for (let i=0;i<2;i++) creature.move?.(NOW,.4);
    creature.object.position.set(0,0,0);
    return {object:creature.object};
  }
  const kind=painter.models[model], one=Array.isArray(kind) ? kind[0] : kind;
  return one ? {object:one()} : null;
}

/** Somebody who walks along with a player. */
export async function companion(pet: string): Promise<Sitter | null> {
  const one=companions[pet]?.(new THREE.Texture()) ?? FAR_COMPANIONS[pet]?.();
  one?.tick(.4,false);
  return one ? {object:one.group} : null;
}
