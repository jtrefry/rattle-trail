// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything alive on Umbra, and the glow in a rattle.
import * as THREE from "three";
import { ringsOf } from "../../../snake-model/rattle.ts";
import type { SkinnedPart, TrailAnimal } from "../../animal.ts";
import { rise, speck, underfoot } from "../painter.ts";
import type { Companion, Creature, Now, Source, Stage } from "../painter.ts";
import { playing } from "../scene.ts";
import { play } from "./band.ts";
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
/** They tap in turn, one on each beat, and leave the fourth beat for somebody. */
const TAPS=.75, ROUND=(HERD+1)*TAPS;
let born=0;

/** A piece of a leg, one meter long along +y, thin at the far end and thick where it bends. */
function shank(thick: number,thin: number,seed: number) {
  const shape=limb([[0,0,0],[.03,.3,.012],[-.018,.68,-.01],[0,1,0]],thick,thin,7,9), at=shape.attributes.position!, shades=new Float32Array(3*at.count), low=new THREE.Color(0x4c3c48), high=new THREE.Color(0xb09078), tint=new THREE.Color();
  // Banded, as anything is that grows a joint at a time.
  for (let i=0;i<at.count;i++) { const y=at.getY(i); tint.copy(low).lerp(high,.25+.45*Math.abs(Math.sin(y*9+seed))+.3*(y>.93 ? 1 : 0)); shades.set([tint.r,tint.g,tint.b],3*i); }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  return shape;
}

interface Foot {
  /** Where it stands, in the world, and where it is on its way to. */
  at: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3;
  /** From 0 to 1 through a step. At 1 it stands. */
  step: number;
}

/** Tall, thin, and gentle. It taps the ground to see where it is, and puts each foot down as if the ground were asleep. */
export function tapper(): Creature {
  const object=new THREE.Group(), body=new THREE.Group(), own=born++%HERD, LEGS=8, UPPER=1.28, LOWER=3.05, HIP=2.42;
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
  object.add(body);
  const many=(shape: THREE.BufferGeometry,look: THREE.Material,count: number)=>{ const mesh=new THREE.InstancedMesh(shape,look,count); mesh.frustumCulled=false; mesh.castShadow=true; object.add(mesh); return mesh; };
  const uppers=many(shank(.052,.036,own),limbs,LEGS), lowers=many(shank(.036,.014,own+2),limbs,LEGS), joints=many(rock(.062,own+5,{color:0xb09880,top:0xe6d2b0,detail:1}),shell,2*LEGS);
  const feet: Foot[]=Array.from({length:LEGS},()=>({at:new THREE.Vector3(NaN),from:new THREE.Vector3(),to:new THREE.Vector3(),step:1}));
  const before=new THREE.Vector3(NaN), went=new THREE.Vector3(), rest=new THREE.Vector3(), hip=new THREE.Vector3(), knee=new THREE.Vector3(), foot=new THREE.Vector3(), way=new THREE.Vector3(), out=new THREE.Vector3(), matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), size=new THREE.Vector3(), goal=new THREE.Vector3();
  const ground=(x: number,z: number)=>underfoot.height?.(x,z) ?? 0;
  const bone=(mesh: THREE.InstancedMesh,i: number,from: THREE.Vector3,to: THREE.Vector3)=>{
    way.subVectors(to,from);
    const long=way.length();
    mesh.setMatrixAt(i,matrix.compose(from,turn.setFromUnitVectors(UP,way.divideScalar(long || 1)),size.set(1,long,1)));
  };
  let tapped=NaN, bow=0;
  return {object,move(now,pace) {
    const {dt,time,focus,still}=now, scene=playing(now,"tapper-3"), beat=clock(now);
    const facing=object.rotation.y, c=Math.cos(facing), s=Math.sin(facing), base=object.position;
    if (Number.isNaN(before.x) || before.distanceTo(base)>4) { before.copy(base); for (const one of feet) one.at.x=NaN; }
    went.subVectors(base,before).divideScalar(Math.max(dt,.004)).clampLength(0,2);
    before.copy(base);
    // One of its two front feet is for tapping. The beat is the same for everybody, and each has its own place in it.
    const round=Math.floor((beat-own*TAPS)/ROUND), into=beat-own*TAPS-round*ROUND, tapping=round%2, lifts=Math.max(1-rise(0,.12,into),rise(ROUND-.55,ROUND-.2,into)*(1-rise(ROUND-.07,ROUND,into)));
    feet.forEach((one,i)=>{
      const side=i%2 ? 1 : -1, row=Math.floor(i/2)-1.5, x=side*(1.62-.1*Math.abs(row)), z=.92*row;
      rest.set(base.x+x*c+z*s,0,base.z+z*c-x*s);
      if (Number.isNaN(one.at.x)) { one.at.copy(rest).setY(ground(rest.x,rest.z)); one.step=1; }
      const behind=Math.hypot(one.at.x-rest.x,one.at.z-rest.z), others=[i-2,i+2,i^1].some(k=>(feet[k]?.step ?? 1)<1);
      // Never two feet that stand side by side, so that it cannot fall over.
      if (one.step>=1 && behind>.34 && (!others || behind>.8)) {
        one.from.copy(one.at);
        one.to.copy(rest).addScaledVector(went,.42).setY(0);
        one.to.y=ground(one.to.x,one.to.z);
        one.step=0;
      }
      if (one.step<1) {
        one.step=Math.min(1,one.step+dt/.52);
        const t=one.step*one.step*(3-2*one.step);
        one.at.lerpVectors(one.from,one.to,t);
        // Up slowly, forward, and down more slowly still.
        one.at.y+=.3*Math.sin(Math.PI*Math.min(1,one.step**.8));
      }
    });
    const tapped_=6+tapping;
    if (round!==tapped) {
      if (!Number.isNaN(tapped)) { const {x,z}=feet[tapped_]!.at; cry(x,z,12,.62,"tap",1.5); }
      tapped=round;
    }
    // Somebody has joined in: all three bow.
    bow+=((scene ? scene.through("thanks",1)*scene.ending(1.5) : 0)-bow)*Math.min(1,dt*3);
    const sink=.045*Math.sin(time*1.1+own)-.62*bow+.03*Math.min(1,pace)*Math.sin(beat*2*Math.PI/TAPS);
    body.position.y=sink;
    body.rotation.x=.2*bow;
    feet.forEach((one,i)=>{
      const side=i%2 ? 1 : -1, row=Math.floor(i/2)-1.5;
      hip.set(side*.22,HIP+sink-.1*row*bow,.3*row);
      const dx=one.at.x-base.x, dz=one.at.z-base.z;
      foot.set(dx*c-dz*s,one.at.y-base.y+(i===tapped_ && !still ? .3*lifts : 0)+.02,dx*s+dz*c);
      // Two bones and one bend, up and outward: the knee stands higher than its back.
      way.subVectors(foot,hip);
      const far=Math.min(way.length(),UPPER+LOWER-.02);
      way.normalize();
      const along=(UPPER*UPPER-LOWER*LOWER+far*far)/(2*far), high=Math.sqrt(Math.max(0,UPPER*UPPER-along*along));
      out.set(foot.x-hip.x,0,foot.z-hip.z).normalize().addScaledVector(UP,.9);
      out.addScaledVector(way,-out.dot(way)).normalize();
      knee.copy(hip).addScaledVector(way,along).addScaledVector(out,high);
      bone(uppers,i,hip,knee);
      bone(lowers,i,knee,foot);
      joints.setMatrixAt(2*i,matrix.compose(knee,turn.identity(),size.setScalar(1.05)));
      joints.setMatrixAt(2*i+1,matrix.compose(foot,turn,size.set(1.1,.55,1.1)));
    });
    for (const mesh of [uppers,lowers,joints]) mesh.instanceMatrix.needsUpdate=true;
    // It listens to whoever is making a noise, and to you when you are the fourth.
    goal.set(focus.x-base.x,0,focus.z-base.z);
    const toward=Math.atan2(goal.x*c-goal.z*s,goal.x*s+goal.z*c);
    ears.forEach((ear,i)=>{ ear.rotation.y=.35*Math.sin(time*.7+i*2+own)*(1-bow)+THREE.MathUtils.clamp(toward,-1.1,1.1)*Math.max(bow,goal.length()<7 ? .6 : 0); });
  }};
}

/** The place in the pattern that they have left: the fourth beat. `index.ts` draws it, for whoever is in the middle of them. */
export function fourthBeat({group,height}: Stage) {
  const spot=new THREE.Mesh(new THREE.RingGeometry(.5,.62,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffcf80,transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:THREE.AdditiveBlending}));
  group.add(spot);
  let last=NaN;
  return (now: Now)=>{
    const scene=playing(now,"tapper-3"), beat=clock(now)-HERD*TAPS, round=Math.floor(beat/ROUND), into=beat-round*ROUND;
    const joins=scene ? scene.through("yours",.4)*scene.ending(1) : 0;
    spot.visible=joins>.01;
    spot.material.opacity=joins*(.25+.75*Math.max(0,1-into/.7));
    spot.scale.setScalar(1+(now.still ? 0 : .5*rise(0,.7,into)));
    if (scene) spot.position.set(now.focus.x,height(now.focus.x,now.focus.z)+.06,now.focus.z);
    // You tap, once, with one finger, where nobody else does.
    if (round!==last && joins>.3) { cry(now.focus.x,now.focus.z,16,1,"echo",1.8); play("knock",86,.25,null,{loud:.12}); }
    last=round;
  };
}

/** As big as a sofa, and covered in fur that eats sound. In the dark it is a hole in the picture. */
export function hush(): Creature {
  const object=new THREE.Group();
  // Plain fur, and not `heard`: sound does not come back from it.
  const folds={side:{value:new THREE.Vector3(0,0,1)},fold:{value:0},warm:{value:0}};
  const fur=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}), body=new THREE.Group();
  fur.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,folds);
    shader.vertexShader="uniform vec3 side;uniform float fold;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      #ifdef USE_INSTANCING
        // On the side where somebody sits, it lays its fur flat.
        float here=smoothstep(.25,.8,dot(normalize(instanceMatrix[3].xyz-vec3(0.,.72,0.)),side))*fold;
        transformed.y*=1.-.86*here;transformed.xz*=1.-.4*here;
      #endif`);
  };
  put(body,rock(.66,81,{color:0x2c2438,top:0x4c4260,cut:0,detail:3}),fur,0,.72,-.15).scale.set(1,.85,1.55);
  put(body,rock(.42,82,{color:0x2c2438,top:0x4c4260,cut:0,detail:2}),fur,0,.8,1.05);
  // Under the fur it is as soft as it looks, and warm, and it glows a little. Nobody was supposed to know.
  const skin=new THREE.MeshStandardMaterial({color:0x120c16,roughness:.7});
  skin.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,folds);
    shader.vertexShader="varying vec3 onSkin;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nonSkin=position;");
    shader.fragmentShader="varying vec3 onSkin;uniform vec3 side;uniform float fold,warm;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      vec3 way=normalize(onSkin);float here=smoothstep(.45,.95,dot(way,side))*fold;
      if (here<.02) discard;
      // Speckled, as a kitten's belly is, and brightest where it is turned to you.
      vec3 cell=onSkin*11.,inside=fract(cell)-.5;float turned=max(0.,dot(normalize(normal),normalize(vViewPosition)));
      float spots=smoothstep(.34,.2,length(inside+.22*sin(floor(cell).yzx*vec3(12.9,78.2,37.7))));
      totalEmissiveRadiance+=mix(vec3(.30,.085,.05),vec3(.62,.30,.13),spots)*here*(.25+.75*turned)*(.6+.4*warm);`);
  };
  put(body,new THREE.SphereGeometry(.79,30,20),skin,0,.72,-.15).scale.set(1,.85,1.5);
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
  hairs.frustumCulled=false;
  body.add(hairs);
  // Four short paws, wide enough to make no sound.
  const paws=([[-.45,.6],[.45,.6],[-.5,-.8],[.5,-.8]] as const).map(([x,z])=>{ const paw=put(body,rock(.2,83,{color:0x2c2438,top:0x5a4e70,cut:.3,detail:1}),fur,x,.1,z); paw.scale.set(1,.7,1.3); return paw; });
  const pale=new THREE.MeshStandardMaterial({color:0xe8d6a0,roughness:.2,emissive:0xffc070,emissiveIntensity:0}), eyes=[-.16,.16].map(x=>put(body,new THREE.SphereGeometry(.035,8,6),pale,x,.9,1.47));
  object.add(body);
  const cue=new Set<string>(), once=(name: string,due: boolean,then: () => void)=>{ if (!due) cue.delete(name); else if (!cue.has(name)) { cue.add(name); then(); } };
  const stays=new THREE.Vector3(NaN), goal=new THREE.Vector3();
  let near=0, purred=0;
  return {object,move(now,pace) {
    const dark=shade(now), {focus,dt,time}=now, beside=playing(now,"beside"), third=playing(now,"hush-3"), first=playing(now,"hush-1");
    // For somebody who sits still it stops, or comes closer, and then it goes on with its evening.
    const scene=beside ?? third;
    if (scene && Number.isNaN(stays.x)) stays.copy(object.position);
    if (!scene) stays.x=NaN;
    const comes=scene ? (third ? scene.through("closer",4.2) : scene.through("feels",1.5))*scene.ending(4) : 0;
    if (scene) {
      goal.copy(focus).sub(stays).setY(0);
      const away=goal.length(), to=Math.max(0,away-(third ? 2.75 : 2.1));
      goal.normalize().multiplyScalar(third ? to : Math.min(to,1.2)).add(stays);
      const x=object.position.x+(goal.x-object.position.x)*comes, z=object.position.z+(goal.z-object.position.z)*comes;
      object.position.set(x,underfoot.height?.(x,z) ?? 0,z);
    }
    const dx=focus.x-object.position.x, dz=focus.z-object.position.z, away=Math.hypot(dx,dz), facing=Math.atan2(dx,dz)+(beside ? 1.25 : 0);
    if (scene) object.rotation.y+=Math.atan2(Math.sin(facing-object.rotation.y),Math.cos(facing-object.rotation.y))*Math.min(1,dt*1.6)*comes;
    const by=Math.atan2(dx,dz)-object.rotation.y;
    folds.side.value.set(Math.sin(by),.22,Math.cos(by)).normalize();
    folds.fold.value=beside ? beside.through("folds",2.2)*beside.ending(2.5) : 0;
    folds.warm.value=Math.sin(time*1.6);
    // It leans on whoever breathes as slowly as it does.
    const leans=third ? third.through("leans",2)*third.ending(2.5) : 0;
    near+=(leans-near)*Math.min(1,dt*3);
    body.rotation.set(.12*near,0,.0);
    body.position.z=.35*near;
    paws.forEach((paw,i)=>{ paw.position.y=.1+.09*Math.min(1,pace*2+(third && comes<1 ? 1 : 0))*Math.max(0,Math.sin(time*3.4+i*Math.PI/2)); });
    if (first) {
      // A stone falls behind it, so that the ring comes from there, and it is what the ring does not show.
      const bx=object.position.x-dx/(away || 1)*6, bz=object.position.z-dz/(away || 1)*6;
      once("stone",first.since("stone")>=0,()=>{ cry(bx,bz,30,1.5); play("knock",55,.3,{x:bx,z:bz},{loud:.25}); play("knock",62,.3,{x:bx+.5,z:bz},{loud:.12,delay:.22}); });
      once("nothing",first.since("nothing")>=0,()=>{ cry(bx+1,bz,30,1.2); play("knock",65,.3,{x:bx+1,z:bz},{loud:.14}); });
    } else cue.clear();
    if (scene && (purred-=dt)<0 && scene.since(third ? "leans" : "folds")>.4 && scene.ending(3)>.5) {
      purred=2.6;
      play("purr",Math.floor(3*speck(Math.floor(time),7)),3,object.position,{loud:.3,reach:16});
      // What it lets out on your side is enough to see by.
      if (beside) cry(focus.x,focus.z,9+3*folds.fold.value,.8,"echo",3.4);
    }
    fur.color.setScalar(1-dark);
    // It shuts its eyes in the dark. They would only give it away. For you it opens them.
    const opens=Math.max(near,beside ? beside.through("sees",1)*beside.ending(2) : 0);
    pale.emissiveIntensity=.9*opens;
    for (const eye of eyes) { eye.visible=dark<.5 || opens>.05; eye.scale.y=dark<.5 ? 1 : Math.max(.12,opens*(Math.sin(time*.9)>.96 ? .1 : 1)); }
    body.scale.y=1+.025*Math.sin(time*1.3);
  }};
}
const UP=new THREE.Vector3(0,1,0);

/** A crack that breathes, and the chorus stones round it, which open just before it does. */
export function vent(): Source {
  const object=new THREE.Group(), still=new THREE.Group(), LIDS=6, rock=heard(0x6b6478), shell=heard(0xe3cfc0), inside=heard(0xd9798a,{emissive:0x8a2f45,emissiveIntensity:.5});
  for (let i=0;i<8;i++) {
    const turn=2*Math.PI*i/8;
    put(still,lump(.3+.12*speck(i,41),i+40,.3,1),rock,.72*Math.sin(turn),.05,.72*Math.cos(turn));
  }
  const throat=put(still,new THREE.CircleGeometry(.5,18),heard(0x020204),0,.09,0);
  throat.rotation.x=-Math.PI/2;
  for (let i=0;i<LIDS;i++) {
    const turn=2*Math.PI*(i+.5)/LIDS, one=new THREE.Group();
    put(one,new THREE.SphereGeometry(.15,10,6,0,Math.PI*2,Math.PI/2,Math.PI/2),shell).scale.y=.6;
    one.position.set(.95*Math.sin(turn),.3,.95*Math.cos(turn));
    one.rotation.y=turn+Math.PI;
    still.add(one);
  }
  // What they are inside shows only while they are open.
  const soft=new THREE.InstancedMesh(new THREE.CircleGeometry(.13,12).rotateX(-Math.PI/2),inside,LIDS);
  for (let i=0;i<LIDS;i++) { const turn=2*Math.PI*(i+.5)/LIDS; soft.setMatrixAt(i,new THREE.Matrix4().makeTranslation(.95*Math.sin(turn),.305,.95*Math.cos(turn))); }
  // All of them hinge at the back, and all of them are one mesh.
  const lids=new THREE.InstancedMesh(new THREE.SphereGeometry(.15,10,6,0,Math.PI*2,0,Math.PI/2).scale(1,.7,1).translate(0,0,.15),shell,LIDS), lid=new THREE.Object3D();
  lid.rotation.order="YXZ";
  lids.castShadow=true;
  const PUFFS=9, breath=new THREE.MeshBasicMaterial({map:SOFT,color:0xbfeee6,transparent:true,depthWrite:false}), puffs=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),breath,PUFFS), puff=new THREE.Object3D();
  // Everything that moves here stays this near.
  lids.boundingSphere=soft.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.4,0),1.6);
  puffs.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.7,0),3);
  object.add(weld(still),lids,soft,puffs);
  let blew=false;
  return {object,show(full,now) {
    const {x,z}=object.position, since=((clock(now)-(x-X)/PACE)%BEAT+BEAT)%BEAT, blowing=since<BLOWS;
    if (blowing && !blew) cry(x,z,13,.6,"vent");
    blew=blowing;
    // They open a few seconds before the breath, and shut when it is over.
    const open=blowing ? 1-rise(BLOWS-1.5,BLOWS,since) : rise(BEAT-4,BEAT-1,since);
    for (let i=0;i<LIDS;i++) {
      const turn=2*Math.PI*(i+.5)/LIDS;
      lid.position.set(1.1*Math.sin(turn),.3,1.1*Math.cos(turn));
      lid.rotation.set(-1.5*open,turn+Math.PI,0);
      lid.updateMatrix();
      lids.setMatrixAt(i,lid.matrix);
    }
    lids.instanceMatrix.needsUpdate=true;
    breath.opacity=(full ? .5 : .1)*rise(0,.6,since)*(1-rise(BLOWS-2,BLOWS,since));
    soft.visible=open>.01;
    puffs.visible=blowing;
    // Each of them turns to whoever looks.
    if (blowing) puff.quaternion.copy(now.camera.quaternion);
    for (let i=0;i<PUFFS && blowing;i++) {
      const up=(i/PUFFS+now.time*.35)%1;
      puff.position.set(.25*Math.sin(i*2.4+up*3),.2+2.9*up,.25*Math.cos(i*2.4+up*3));
      puff.scale.setScalar((.7+1.6*up)*(1-rise(.75,1,up))+.01);
      puff.updateMatrix();
      puffs.setMatrixAt(i,puff.matrix);
    }
    puffs.instanceMatrix.needsUpdate=blowing;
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
