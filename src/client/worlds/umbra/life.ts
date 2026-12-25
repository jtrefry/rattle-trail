// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything alive on Umbra, and the glow in a rattle.
import * as THREE from "three";
import { ringsOf } from "../../../snake-model/rattle.ts";
import type { SkinnedPart, TrailAnimal } from "../../animal.ts";
import { rise, speck } from "../painter.ts";
import type { Companion, Creature, Now, Source } from "../painter.ts";
import { limb, lump, put, rock, weld } from "../props.ts";
import { blades } from "../cover.ts";
import { dish, paint } from "./land.ts";
import { clock, cry, heard, shade, X } from "./waves.ts";

/** A vent blows once in each beat, for this long. The breath runs east at a walk. As on the server. */
const BEAT=26, BLOWS=9, PACE=5;

/** A round spot with a soft edge, for breath and for light. */
function softSpot() {
  const wide=32, dots=new Uint8Array(wide*wide*4);
  for (let v=0;v<wide;v++) for (let u=0;u<wide;u++) {
    const away=Math.hypot(u-(wide-1)/2,v-(wide-1)/2)/(wide/2);
    dots.set([255,255,255,255*Math.max(0,1-away)**1.6],4*(v*wide+u));
  }
  const spot=new THREE.DataTexture(dots,wide,wide);
  spot.magFilter=spot.minFilter=THREE.LinearFilter;
  spot.needsUpdate=true;
  return spot;
}
const SOFT=softSpot();

const HERD=3;
let born=0;
/** Tall, thin, and gentle. It taps the ground to see where it is. */
export function tapper(): Creature {
  const object=new THREE.Group(), body=new THREE.Group(), own=born++%HERD, LEGS=8;
  const shell=paint({roughness:.55}), limbs=paint({roughness:.7}), skin=heard(0x5d4c57);
  const trunk=new THREE.Group();
  put(trunk,rock(.42,71+own,{color:0x8a7468,top:0xd8c4a4,cut:.2,detail:3}),shell,0,2.5,0).scale.set(.78,.62,1.5);
  // Plates down its back, each one over the next, and a fringe that hangs and feels the air.
  for (let i=0;i<7;i++) {
    const along=-.52+.17*i, wide=.37*Math.sqrt(1-(along/.72)**2);
    const plate=put(trunk,dish(wide,.42,i,0xe6d2b0,0x8f6f62),paint({side:THREE.DoubleSide,roughness:.5}),0,2.78+.1*(1-(along/.6)**2),along);
    plate.rotation.x=Math.PI-.35;
    for (const side of [-1,1]) put(trunk,blades({count:3,tall:.24+.12*speck(i,own),wide:.016,spread:.05,lean:.2,root:0x7a6058,tip:0xe0a890,seed:i+3}).rotateX(Math.PI),limbs,side*wide*.8,2.42,along);
  }
  body.add(weld(trunk));
  // No eyes: two wide dishes that turn, to hear with.
  const ears=[-1,1].map(side=>{
    const ear=new THREE.Group();
    put(ear,dish(.34,.55,own+side+3,0x8a4a50,0xf0cdb0),paint({side:THREE.DoubleSide,roughness:.5},1.3)).rotation.x=1.15;
    put(ear,new THREE.SphereGeometry(.05,8,6),skin,0,.05,.1);
    ear.position.set(side*.25,2.76,.6);
    body.add(ear);
    return ear;
  });
  const legs=Array.from({length:LEGS},(_,i)=>{
    const side=i%2 ? 1 : -1, row=Math.floor(i/2)-1.5, leg=new THREE.Group(), whole=new THREE.Group();
    leg.position.set(side*.22,2.45,.3*row);
    leg.rotation.y=side*-.38*row;
    // Up to a knee higher than its back, and down to a small hard foot.
    put(whole,limb([[0,0,0],[side*.5,.42,0],[side*1.02,.72,0]],.05,.034,6,5),skin);
    put(whole,limb([[side*1.02,.72,0],[side*1.24,-.4,0],[side*1.38,-1.5,0],[side*1.5,-2.42,0]],.034,.014,6,8),skin);
    for (const [x,y,wide] of [[1.02,.72,.062],[1.31,-.95,.036],[1.5,-2.42,.05]] as const) put(whole,rock(wide,i+5,{color:0xb09880,top:0xe6d2b0,detail:1}),shell,side*x,y,0);
    leg.add(weld(whole));
    object.add(leg);
    return leg;
  });
  object.add(body);
  let tapped=-1;
  return {object,move(now,pace) {
    // They take turns, one second each, so that no two ever tap at once.
    const turn=Math.floor(clock(now)-own), {time}=now;
    if (turn%HERD===0 && turn!==tapped) {
      tapped=turn;
      cry(object.position.x,object.position.z,17,.75,"tap");
    }
    const stride=Math.min(1,pace/.5);
    legs.forEach((leg,i)=>{
      const step=time*1.5+i*2.4;
      leg.rotation.x=.1*stride*Math.sin(step);
      leg.position.y=2.45+.12*stride*Math.max(0,Math.cos(step));
    });
    body.position.y=.05*Math.sin(time*1.1+own);
    ears.forEach((ear,i)=>{ ear.rotation.y=.35*Math.sin(time*.7+i*2+own); });
  }};
}

/** As big as a sofa, and covered in fur that eats sound. In the dark it is a hole in the picture. */
export function hush(): Creature {
  const object=new THREE.Group();
  // Plain fur, and not `heard`: sound does not come back from it.
  const fur=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1}), body=new THREE.Group();
  put(body,rock(.75,81,{color:0x2c2438,top:0x4c4260,cut:0,detail:3}),fur,0,.72,-.15).scale.set(1,.85,1.55);
  put(body,rock(.42,82,{color:0x2c2438,top:0x4c4260,cut:0,detail:2}),fur,0,.8,1.05);
  const many=700, hairs=new THREE.InstancedMesh(blades({count:5,tall:.42,wide:.05,spread:.1,lean:.25,root:0x2c2438,tip:0x9c8cb4,seed:4}),fur,many), hair=new THREE.Object3D(), out=new THREE.Vector3();
  for (let i=0;i<many;i++) {
    const up=1-1.5*speck(i,31), turn=i*2.4, wide=Math.sqrt(Math.max(0,1-up*up));
    out.set(wide*Math.sin(turn),up,wide*Math.cos(turn));
    const front=i%6===0;
    hair.position.set(out.x*(front ? .42 : .76),(front ? .8 : .72)+out.y*(front ? .42 : .64),(front ? 1.05 : -.15)+out.z*(front ? .42 : 1.15));
    // It all lies back a little.
    hair.quaternion.setFromUnitVectors(UP,out.add(new THREE.Vector3(0,.15,-.7)).normalize());
    hair.scale.setScalar(front ? .6 : .8+.6*speck(i,33));
    hair.updateMatrix();
    hairs.setMatrixAt(i,hair.matrix);
  }
  body.add(hairs);
  // Four short paws, wide enough to make no sound.
  for (const [x,z] of [[-.45,.6],[.45,.6],[-.5,-.8],[.5,-.8]] as const) put(body,rock(.2,83,{color:0x2c2438,top:0x5a4e70,cut:.3,detail:1}),fur,x,.1,z).scale.set(1,.7,1.3);
  const eyes=[-.16,.16].map(x=>put(body,new THREE.SphereGeometry(.035,8,6),new THREE.MeshStandardMaterial({color:0xe8d6a0,roughness:.2}),x,.9,1.47));
  object.add(body);
  return {object,move(now) {
    const dark=shade(now);
    fur.color.setScalar(1-dark);
    // It shuts its eyes in the dark. They would only give it away.
    for (const eye of eyes) eye.visible=dark<.5;
    body.scale.y=1+.025*Math.sin(now.time*1.3);
  }};
}
const UP=new THREE.Vector3(0,1,0);

/** A crack that breathes, and the chorus stones round it, which open just before it does. */
export function vent(): Source {
  const object=new THREE.Group(), rock=heard(0x6b6478), shell=heard(0xe3cfc0,{roughness:.45}), inside=heard(0xd9798a,{emissive:0x8a2f45,emissiveIntensity:.5});
  for (let i=0;i<8;i++) {
    const turn=2*Math.PI*i/8;
    put(object,lump(.3+.12*speck(i,41),i+40,.3,1),rock,.72*Math.sin(turn),.05,.72*Math.cos(turn));
  }
  const throat=put(object,new THREE.CircleGeometry(.5,18),new THREE.MeshBasicMaterial({color:0x05040a}),0,.09,0);
  throat.rotation.x=-Math.PI/2;
  const lids=Array.from({length:6},(_,i)=>{
    const turn=2*Math.PI*(i+.5)/6, one=new THREE.Group();
    put(one,new THREE.SphereGeometry(.15,10,6,0,Math.PI*2,Math.PI/2,Math.PI/2),shell).scale.y=.6;
    put(one,new THREE.CircleGeometry(.13,12),inside,0,.005,0).rotation.x=-Math.PI/2;
    const hinge=new THREE.Group();
    hinge.position.z=-.15;
    put(hinge,new THREE.SphereGeometry(.15,10,6,0,Math.PI*2,0,Math.PI/2),shell,0,0,.15).scale.y=.7;
    one.add(hinge);
    one.position.set(.95*Math.sin(turn),.3,.95*Math.cos(turn));
    one.rotation.y=turn+Math.PI;
    object.add(one);
    return hinge;
  });
  const PUFFS=9, breath=new THREE.SpriteMaterial({map:SOFT,color:0xbfeee6,transparent:true,depthWrite:false});
  const puffs=Array.from({length:PUFFS},()=>{
    const puff=new THREE.Sprite(breath);
    object.add(puff);
    return puff;
  });
  let blew=false;
  return {object,show(full,now) {
    const {x,z}=object.position, since=((clock(now)-(x-X)/PACE)%BEAT+BEAT)%BEAT, blowing=since<BLOWS;
    if (blowing && !blew) cry(x,z,13,.6,"vent");
    blew=blowing;
    // They open a few seconds before the breath, and shut when it is over.
    const open=blowing ? 1-rise(BLOWS-1.5,BLOWS,since) : rise(BEAT-4,BEAT-1,since);
    for (const lid of lids) lid.rotation.x=-1.5*open;
    breath.opacity=(full ? .5 : .1)*rise(0,.6,since)*(1-rise(BLOWS-2,BLOWS,since));
    puffs.forEach((puff,i)=>{
      const up=(i/PUFFS+now.time*.35)%1;
      puff.visible=blowing;
      puff.position.set(.25*Math.sin(i*2.4+up*3),.2+2.9*up,.25*Math.cos(i*2.4+up*3));
      puff.scale.setScalar((.7+1.6*up)*(1-rise(.75,1,up))+.01);
    });
  }};
}

/** It repeats what it hears, a little wrong. */
export function mock(): Companion {
  const group=new THREE.Group(), coat=heard(0x6f7fc0,{roughness:.7}), pale=heard(0xe9d9b8), dark=heard(0x23203a);
  put(group,new THREE.SphereGeometry(.13,14,10),coat).scale.set(1,.95,1.15);
  // Mostly mouth.
  const beak=[1,-1].map(side=>{
    const half=put(group,new THREE.SphereGeometry(.1,12,6,0,Math.PI*2,0,Math.PI/2),pale,0,-.015,.1);
    half.scale.set(1,.55,1.3);
    if (side<0) half.rotation.x=Math.PI;
    return half;
  });
  for (const x of [-.07,.07]) put(group,new THREE.SphereGeometry(.024,8,6),dark,x,.075,.1);
  const wings=[-1,1].map(side=>{
    const wing=new THREE.Group();
    const skin=put(wing,new THREE.CircleGeometry(.17,10),heard(0x4a5696,{side:THREE.DoubleSide}),side*.17,0,-.03);
    skin.rotation.x=-Math.PI/2;
    skin.scale.set(1.15,.7,1);
    wing.position.x=side*.09;
    group.add(wing);
    return {wing,side};
  });
  return {group,fly:1.7,side:-.7,tick(t,moving) {
    for (const {wing,side} of wings) wing.rotation.z=side*(.25+.6*Math.sin(t*(moving ? 17 : 11)));
    const says=Math.max(0,Math.sin(t*2.1))*Math.max(0,Math.sin(t*.37));
    beak[0]!.rotation.x=-.7*says;
    beak[1]!.rotation.x=Math.PI+.5*says;
  }};
}

// ---- The light in a rattle ----

/** Every rattle here shines by the same light, on the same beat. */
const shine=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const halo=new THREE.PointsMaterial({map:SOFT,color:0x2dffb4,size:1.3,toneMapped:false,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending});

export function beatRattles(now: Now) {
  const dark=shade(now), beat=now.still ? .5 : 1-(clock(now)/.75)%1;
  // Never quite out, by day or by night.
  shine.opacity=.4+.55*dark;
  shine.color.setScalar(.75+.25*beat+.25*dark);
  halo.opacity=(.1+.75*dark)*(.75+.25*beat);
}

/** Light the rattle that this snake has: its own shape, and every ring of it. */
export function lightRattle(animal: TrailAnimal) {
  let skin: SkinnedPart | undefined;
  animal.object.traverse(part=>{ if (part.name==="base") skin=part as SkinnedPart; });
  if (!skin) return;
  const spots=skin.geometry.getAttribute("position"), kind=skin.geometry.getAttribute("aTint"), faces=skin.geometry.index;
  if (!faces) return;
  // Horn is both the fangs and the rattle. The rattle is the half behind the neck.
  const horn=(i: number)=>Math.round(kind.getW(i))===5 && spots.getZ(i)<animal.motion.v0b.z;
  const bones=animal.render.skeleton.bones, last=bones.findLastIndex(bone=>/^spine\d+$/.test(bone.name));
  // The library keeps these beside its skeleton, under a shorter name.
  const {inverses}=animal.render.skeleton as unknown as { inverses: THREE.Matrix4[] };
  const tail=bones[last], bind=inverses[last];
  if (!tail || !bind) return;
  const points: number[]=[], ends: number[]=[], at=new THREE.Vector3(), box=new THREE.Box3();
  for (let i=0;i<faces.count;i+=3) {
    const three=[faces.getX(i),faces.getX(i+1),faces.getX(i+2)];
    if (!three.every(horn)) continue;
    for (const corner of three) {
      at.fromBufferAttribute(spots,corner);
      box.expandByPoint(at);
      ends.push(at.z);
      at.applyMatrix4(bind);
      points.push(at.x,at.y,at.z);
    }
  }
  if (!points.length) return;
  // Dark in each groove and bright on each ring, so that you can count them.
  const {starts}=ringsOf(Number(animal.params.rattleSegs) || 1), long=starts.at(-1)!, shades: number[]=[];
  for (const z of ends) {
    const along=(box.max.z-z)/(box.max.z-box.min.z)*long, ring=Math.max(0,starts.findLastIndex(start=>start<=along));
    const into=(along-starts[ring]!)/((starts[ring+1] ?? long+1)-starts[ring]!), bright=.12+.88*Math.sin(Math.PI*Math.min(1,Math.max(0,into)));
    shades.push(.25*bright,bright,.72*bright);
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  const middle=new THREE.BufferGeometry().setFromPoints([box.getCenter(new THREE.Vector3()).applyMatrix4(bind)]);
  for (const glow of [new THREE.Mesh(shape,shine),new THREE.Points(middle,halo)]) {
    // The bones are not in the scene, so the glow borrows the place of the last one.
    glow.matrixAutoUpdate=glow.matrixWorldAutoUpdate=false;
    glow.matrixWorld=tail.matrixWorld;
    glow.frustumCulled=false;
    glow.renderOrder=2;
    animal.object.add(glow);
  }
}
