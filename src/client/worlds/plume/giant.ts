// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The snake that has not moved for so long that it is mostly garden. What
// grows on it grows on its own skin, wherever that goes. Somewhere on its back
// is a very small camp, and it breathes carefully.
import * as THREE from "three";
import type { TrailAnimal } from "../../animal.ts";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { tinted } from "../leaf.ts";
import { lump, matte, painted, put, stoneRing, swarm, tent, weld } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { clad } from "../surfaces.ts";
import { cutOut, EDGES, letThrough, sheets } from "../thin.ts";
import { X } from "./ground.ts";
import { deckchair } from "./story.ts";

const V=THREE.Vector3, GIANT={x:X+222,z:118};
/** How many bones at each end stay bare: the neck, and what comes before the rattle. */
const NECK=3, TAIL=.84;

/** What grows here, by where it is in the picture, and how wide it is for its height. See `tools/surfaces/plume.mjs`. */
const KINDS={
  fern:[[0,.5,.25,.5],1.15],blue:[[.25,.5,.25,.5],1.1],broad:[[.5,.5,.25,.5],1],
  lily:[[0,0,.25,.5],.95],star:[[.25,0,.25,.5],1],sun:[[.5,0,.25,.5],1],tall:[[.75,0,.25,.5],.9],
} as const, MOSSY=[.75,.5,.25,.5] as const;
const MOSS=[0xd8e8a8,0xffffff,0xb4cc90,0xf4eaa0], TINTS=[0xffffff,0xe4f0b8,0xc8e4c0];
const garden=()=>clad("plume-plants-cut","garden",map=>letThrough(cutOut(new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.85,...EDGES})),{color:0xe8ff9a,much:.55,both:.1}));

/** A cushion of moss, one meter to each side. */
function cushion(seed: number,color: number) {
  const shape=lump(1,seed,.3,1), at=shape.attributes.position!, places=new Float32Array(2*at.count), [x,y,w,h]=MOSSY;
  for (let i=0;i<at.count;i++) { places[2*i]=x+w*(.5+.4*Math.max(-1,Math.min(1,.5*at.getX(i)+.55*at.getY(i)))); places[2*i+1]=y+h*(.5+.4*Math.max(-1,Math.min(1,.5*at.getZ(i)-.55*at.getY(i)))); }
  shape.setAttribute("uv",new THREE.BufferAttribute(places,2));
  return tinted(shape,color);
}
/** A small mushroom with a pale rim and gills, `tall` meters high. */
function mushroom(tall: number,look: THREE.Material) {
  const one=new THREE.Group(), line=[[0,1],[.2,.97],[.36,.86],[.46,.68],[.44,.63],[.3,.68],[.09,.7]] as const, top=new THREE.Color(0xd8642c), rim=new THREE.Color(0xf6d9a4), shade=new THREE.Color();
  const cap=new THREE.LatheGeometry(line.map(([x,y])=>new THREE.Vector2(x*tall,y*tall)),11), at=cap.attributes.position!, shades=new Float32Array(3*at.count);
  for (let i=0;i<at.count;i++) { const k=i%line.length; shade.copy(top).lerp(rim,k>3 ? 1 : k===3 ? .7 : .18*k); shades.set([shade.r,shade.g,shade.b],3*i); }
  cap.setAttribute("color",new THREE.BufferAttribute(shades,3));
  const stem=new THREE.CylinderGeometry(.075*tall,.11*tall,.72*tall,7,1,true).translate(0,.36*tall,0);

  put(one,cap,look); put(one,tinted(stem,0xeadfc4),look);
  return one;
}

/** Everybody of its kind that has been built, and how deep the breath is that they all take. */
const old=new Set<TrailAnimal>();
let breath=0;

/** A garden, in one shape, that is held by the bones of whoever it grows on. */
export function gardened(animal: TrailAnimal) {
  const {spine,hwMax:half,bodyLen}=animal.motion, count=spine.length, each=bodyLen/count, plants=new THREE.Group();
  const bones: number[]=[], green=garden(), pale=painted({roughness:.55});
  // Every bone has a bed. It is planted on the bone's own back, which is toward its z.
  for (let i=NECK;i<count*TAIL;i++) {
    const wide=half*Math.min(1,.45+1.1*rise(NECK,count*.4,i))*(1-.45*rise(count*.6,count,i)), bed=new THREE.Group();
    // Moss, thick on top, and hanging down on both sides.
    for (let k=1;k<6;k++) {
      const turn=(k-3)*.44+.2*(speck(i,k)-.5), low=Math.abs(k-3)/3;
      if (speck(i,k+60)<.8*low*low) continue;
      const clump=put(bed,cushion(i*7+k,MOSS[Math.floor(4*speck(i,k+4))]!),green,.93*wide*Math.sin(turn),each*(1.1*speck(i,k+7)-.05),.86*wide*Math.cos(turn));
      clump.scale.set((.36-.1*low)*wide,(.66-.2*low)*each,(.2-.07*low)*wide);
      clump.rotation.y=turn;
    }
    const plant=(kind: keyof typeof KINDS,tall: number,side: number,along: number)=>{
      const [cell,share]=KINDS[kind], one=put(bed,tinted(sheets({at:cell,wide:tall*share*wide,tall:tall*wide,sunk:.05*wide,bend:.16,parts:[2,2]}),TINTS[Math.floor(3*speck(i,side*90))]!),green,Math.sin(side)*wide*.92,each*along,wide*.84*Math.cos(side));
      one.rotation.set(Math.PI/2,0,0);
      one.rotation.order="YXZ";
      one.rotation.y=side*.7;
    };
    if (i%3===0) plant("fern",1.15+.4*speck(i,13),.7*(speck(i,11)-.5),.4);
    if (i%3===1) plant(i%2 ? "broad" : "blue",.95+.3*speck(i,14),1.1*(speck(i,12)-.5),.5);
    if (i%2) plant(i%4===1 ? "star" : "lily",.8+.3*speck(i,15),1.3*(speck(i,16)-.5),.2);
    if (i%5===2) plant("sun",.85,1.2*(speck(i,17)-.5),.75);
    if (i%7===4) plant("tall",1.2,.8*(speck(i,18)-.5),.1);
    if (i%4===2) for (let k=0;k<3;k++) {
      const side=1.1*(speck(i,k+40)-.5), one=mushroom(wide*(.26+.26*speck(i,k+48)),pale);
      one.position.set(Math.sin(side)*wide*.92,each*speck(i,k+44),wide*.84*Math.cos(side));
      one.rotation.set(Math.PI/2+.2*(speck(k,i)-.5),side*.6,0,"YXZ");
      bed.add(one);
    }
    const before=plants.children.length;
    plants.add(...[...bed.children]);
    for (let k=before;k<plants.children.length;k++) bones[k]=i;
  }
  // `weld` keeps the order within each kind, and these are all of two kinds: so each bed is welded by itself, and marked.
  const parts: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]=[], byBone=new Map<number, THREE.Group>();
  [...plants.children].forEach((child,k)=>{ const own=byBone.get(bones[k]!) ?? new THREE.Group(); byBone.set(bones[k]!,own); own.add(child); });
  for (const [bone,bed] of byBone) for (const part of weld(bed).children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
    const total=part.geometry.attributes.position!.count, index=new Uint16Array(4*total), weight=new Float32Array(4*total);
    for (let k=0;k<total;k++) { index[4*k]=bone; weight[4*k]=1; }
    part.geometry.setAttribute("skinIndex",new THREE.BufferAttribute(index,4));
    part.geometry.setAttribute("skinWeight",new THREE.BufferAttribute(weight,4));
    parts.push(part);
  }
  const together=new THREE.Group();
  together.add(...parts);
  const skeleton=new THREE.Skeleton(spine,spine.map(()=>new THREE.Matrix4()));
  for (const {geometry,material} of joined(parts)) {
    const mesh=new THREE.SkinnedMesh(geometry,material);
    mesh.bind(skeleton,new THREE.Matrix4());
    mesh.frustumCulled=false;
    mesh.castShadow=mesh.receiveShadow=true;
    animal.object.add(mesh);
  }

  // It breathes: every bone is as wide as the breath is deep, and the ground stays where it is.
  const rig=animal.motion as typeof animal.motion & { solveBody(): void }, solve=rig.solveBody.bind(rig), wider=new V();
  rig.solveBody=()=>{
    solve();
    if (!breath) return;
    spine.forEach((bone,i)=>{
      const much=breath*rise(1,count*.35,i)*(1-rise(count*.6,count*.95,i));
      bone.matrixWorld.scale(wider.set(1+much,1,1+much));
      bone.matrixWorld.elements[13]!+=.62*half*much;
    });
  };
  old.add(animal);
  const dispose=animal.dispose.bind(animal);
  animal.dispose=()=>{ old.delete(animal); dispose(); };
}

/** Shapes that share a material become one. */
function joined(parts: readonly THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
  const kinds=new Map<string, { material: THREE.Material; all: THREE.BufferGeometry[] }>();
  for (const {geometry,material} of parts) {
    const kind=kinds.get(material.uuid) ?? {material,all:[]};
    kind.all.push(geometry);
    kinds.set(material.uuid,kind);
  }
  return [...kinds.values()].map(({material,all})=>{
    const geometry=new THREE.BufferGeometry();
    for (const name of Object.keys(all[0]!.attributes)) {
      const size=all[0]!.getAttribute(name).itemSize, arrays=all.map(one=>one.getAttribute(name).array), whole=name==="skinIndex" ? new Uint16Array(arrays.reduce((sum,one)=>sum+one.length,0)) : new Float32Array(arrays.reduce((sum,one)=>sum+one.length,0));
      let at=0;
      for (const one of arrays) { whole.set(one,at); at+=one.length; }
      geometry.setAttribute(name,new THREE.BufferAttribute(whole,size));
    }
    const index: number[]=[];
    let first=0;
    for (const one of all) { for (const k of one.index!.array) index.push(k+first); first+=one.getAttribute("position").count; }
    geometry.setIndex(index);
    return {geometry,material};
  });
}

/** Where it has lain for so long: a hollow with a rim of moss, and ferns that have grown up round it. */
export function bed() {
  const one=new THREE.Group(), green=garden(), pale=painted({roughness:.55}), names=["fern","blue","fern","broad","star","fern","lily","tall"] as const;
  for (let i=0;i<34;i++) {
    const turn=6.283*(i+.6*speck(i,1))/34, out=3.05+.6*speck(i,2), size=.36+.42*speck(i,3), x=Math.sin(turn), z=Math.cos(turn);
    put(one,cushion(i+300,MOSS[i%4]!),green,out*x,.02,out*z).scale.set(size*(.8+.5*speck(i,8)),size*(.3+.35*speck(i,9)),size);
    if (i%4!==3) {
      const [cell,share]=KINDS[names[i%8]!], tall=.6+.5*speck(i,4);
      put(one,tinted(sheets({at:cell,wide:tall*share,tall,sunk:.05,bend:.16}),TINTS[i%3]!),green,(out+.35)*x,.06,(out+.35)*z).rotation.y=i*1.7;
    }
    if (i%5===0) for (let k=0;k<4;k++) {
      const cap=mushroom(.16+.16*speck(i,k+6),pale);
      cap.position.set((out+.5+.3*speck(i,k))*Math.sin(turn+.06*k),0,(out+.5+.3*speck(k,i))*Math.cos(turn+.06*k));
      cap.rotation.set(.2*(speck(k,i)-.5),i,.2*(speck(i,k)-.5));
      one.add(cap);
    }
  }
  return weld(one);
}

/** A camp like the one at the root, for somebody as tall as a thumb. */
function tinyCamp() {
  const one=new THREE.Group(), own=tent(0xe08a38), ring=stoneRing().object, chair=deckchair(1), glow=new THREE.MeshBasicMaterial({color:0xffd890,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
  put(one,new THREE.CircleGeometry(2.9,28).rotateX(-Math.PI/2),matte(0xb8a060),.5,.03,.3).castShadow=false;
  own.position.set(-1.1,0,-.55); own.rotation.y=.7;
  ring.position.set(1.7,.02,-.5); ring.scale.setScalar(.42);
  chair.position.set(.15,.02,1.25); chair.rotation.y=-.6;
  one.add(own,ring,chair);
  // Level ground, which is not easy to find here.
  put(one,cushion(61,0xf4eaa0),garden(),.4,-.74,.25).scale.set(3.05,.71,2.95);
  for (let i=0;i<14;i++) {
    const turn=i*.45, out=2.75+.3*speck(i,2), [cell,share]=KINDS[(["star","fern","lily"] as const)[i%3]!], tall=.9+.6*speck(i,3);
    put(one,tinted(sheets({at:cell,wide:tall*share,tall}),0xffffff),garden(),.4+out*Math.sin(turn),-.02,.25+out*Math.cos(turn)).castShadow=false;
  }
  for (let i=0;i<6;i++) put(one,lump(.1,i+40,.3,1),matte(0x8a8478),.15+.24*Math.sin(i*1.05),.05,-.05+.24*Math.cos(i*1.05));
  const fire=put(one,new THREE.ConeGeometry(.12,.34,7),new THREE.MeshBasicMaterial({color:0xffb040,toneMapped:false}),.15,.2,-.05);
  const light=put(one,new THREE.SphereGeometry(.5,14,10),glow,-1.1,.42,-.55);
  fire.castShadow=light.castShadow=false;
  // A boot, by the tent. It is not clear whose.
  put(one,new THREE.BoxGeometry(.1,.2,.1),matte(0x7a4a2a),-.15,.1,-.95);
  put(one,new THREE.BoxGeometry(.1,.08,.2),matte(0x7a4a2a),-.15,.04,-.9);
  return {object:one,fire,glow};
}

export function giant(stage: Stage) {
  const {group,sound,phone}=stage, cue=cues(), camp=tinyCamp();
  const smoke=swarm(group,new THREE.SphereGeometry(.012,6,5),new THREE.MeshBasicMaterial({color:0xe8e4d8,transparent:true,opacity:.5,depthWrite:false}),7);
  const at=new V(), up=new V(), one=new V(), eye=new V(), turn=new THREE.Quaternion(), place=new THREE.Matrix4();
  let on: { animal: TrailAnimal; bone: number } | null=null, deep=0;
  camp.object.matrixAutoUpdate=false;
  camp.object.visible=smoke.mesh.visible=false;
  group.add(camp.object);
  /** The part of its back that lies highest, on the side where somebody would come from. */
  function choose(animal: TrailAnimal,from: { x: number; z: number }) {
    let best=-Infinity, bone=0;
    animal.motion.spine.forEach((each,i,{length})=>{
      if (i<length*.2 || i>length*.72) return;
      at.setFromMatrixPosition(each.matrixWorld);
      const worth=1.4*at.y-Math.hypot(at.x-from.x,at.z-from.z);
      if (worth>best) { best=worth; bone=i; }
    });
    return {animal,bone};
  }
  return (now: Now)=>{
    const {x,z}=now.focus, away=Math.hypot(x-GIANT.x,z-GIANT.z), scene=playing(now,"tiny-camp");
    // In, and a rest, and out. But it holds its breath while somebody looks, so as not to wake them.
    const beat=(now.time/6.4)%1, rests=rise(0,.38,beat)-rise(.5,.95,beat);
    const takes=scene ? rise(0,2.6,scene.since("breathes"))*(1-scene.through("sinks",2.8)) : 0;
    deep+=((scene && scene.age<11 ? 1 : 0)-deep)*Math.min(1,now.dt*2);
    breath=now.still ? .13*takes : .045*rests*(1-deep)+.14*takes;
    let nearest: TrailAnimal | null=null;
    if (away<45) for (const animal of old) {
      at.setFromMatrixPosition(animal.motion.spine[0]!.matrixWorld);
      if (animal.object.parent && animal.object.visible && Math.hypot(at.x-GIANT.x,at.z-GIANT.z)<30) nearest=animal;
    }
    camp.object.visible=smoke.mesh.visible=Boolean(nearest);
    if (!nearest) { on=null; cue(null,"",()=>{}); return; }
    // Once pitched, a camp stays where it is.
    if (on?.animal!==nearest) on=nearest.motion.px[0] ? choose(nearest,{x:GIANT.x+4,z:GIANT.z-9}) : null;
    if (!on) return;
    const bone=nearest.motion.spine[on.bone]!, half=nearest.motion.hwMax;
    bone.matrixWorld.extractBasis(one,eye,up);
    up.normalize();
    at.setFromMatrixPosition(bone.matrixWorld).addScaledVector(up,1.02*half);
    // Upright, more or less, as everybody pitches a tent, and with its front to whoever looks.
    up.lerp(one.set(0,1,0),.8).normalize();
    turn.setFromUnitVectors(one.set(0,1,0),up).multiply(new THREE.Quaternion().setFromAxisAngle(one,Math.atan2(GIANT.x+4-at.x,GIANT.z-9-at.z)));
    camp.object.matrix.copy(place.compose(at,turn,eye.setScalar(half*.27)));
    camp.object.matrixWorldNeedsUpdate=true;
    const night=scene ? .55+.45*Math.sin(now.time*9)*(now.still ? 0 : .3) : .3;
    camp.fire.scale.set(1,1+(now.still ? 0 : .3*Math.sin(now.time*13)+.2*Math.sin(now.time*21)),1);
    camp.glow.opacity=.35*night*(scene ? rise(.6,1.6,scene.age)*(1-rise(5.6,6,scene.age))+.35 : .4);
    for (let i=0;i<7;i++) { const age=(now.time*.22+i/7)%1; smoke.place(i,at.x+.02*Math.sin(now.time+i)+.09*age,at.y+.05+.5*age,at.z+.02*Math.cos(now.time*1.3+i),(.5+1.6*age)*(1-age)); }

    if (!scene) { cue(null,"",()=>{}); return; }
    if (scene.mine) {
      // Very closely.
      const comes=rise(.1,2.6,scene.age)*(1-rise(10.6,13,scene.age));
      const from=Math.atan2(now.focus.x-at.x,now.focus.z-at.z)+.35-.05*scene.age, far=half*(phone ? 3.3 : 2.5)*(1+.5*takes);
      stage.close(eye.copy(at).setY(at.y+.1*half),one.set(at.x+far*Math.sin(from),at.y+.62*far,at.z+far*Math.cos(from)),comes);
    }
    const near=1-Math.min(1,away/40);
    cue(scene,"look",()=>[1046.5,1318.5,1568].forEach((hz,i)=>sound.tone(hz,.5,.018,"sine",hz,1.2+.16*i)));
    cue(scene,"breathes",()=>{ sound.rustle(2.6,.12*near,170); sound.tone(55,2.8,.1*near,"sine",68); for (let i=0;i<6;i++) sound.tone(2093+140*i,.06,.012,"triangle",2093,.35*i+.5); });
    cue(scene,"sinks",()=>{ sound.rustle(3.2,.13*near,130); sound.tone(68,3.2,.1*near,"sine",46); });
  };
}
