// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The five whistle vines that give a note each, and wait. Whoever whistles all
// five back, one after another, while the forest breathes in, has it breathe
// out by mistake: for a minute everything that sinks, rises.
// `server/src/game/worlds/plume/tune.rt` counts the notes.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { parade, stranger, through } from "../parade.ts";
import { limb, matte, put, swarm, weld } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { blade, fallenLeaf, leafy, smallLeaf } from "../leaf.ts";
import { VINES, height } from "./ground.ts";

const V=THREE.Vector3;
/** Down, as they sing it while the forest breathes in: C, A, G, F, D. */
export const NOTES=[523.3,440,392,349.2,293.7];
/** Where each of the five stands, and how tall it is: in an open half circle, toward the trail. The low ones are long. */
const MIDDLE={x:VINES.x+1.5,z:VINES.z+7.5};
const PIPES=NOTES.map((_,i)=>{ const turn=Math.PI+(i-2)*.42; return {x:MIDDLE.x+4.4*Math.sin(turn),z:MIDDLE.z+4.4*Math.cos(turn),tall:2.3+.55*i}; });
/** The longest that anything rises before it is above the leaves. */
const HIGH=34;

/** A flower to sing through: a narrow throat, and a wide lip in five waves. */
function trumpet() {
  const shape=new THREE.LatheGeometry([[.1,0],[.115,.1],[.14,.2],[.19,.3],[.29,.38],[.41,.41],[.44,.39]].map(([x,y])=>new THREE.Vector2(x!,y!)),30), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), out=rise(.15,.42,Math.hypot(x,z)), wave=Math.cos(5*Math.atan2(x,z));
    at.setXYZ(i,x*(1+.13*out*wave),y-.07*out*(1-wave),z*(1+.13*out*wave));
  }
  shape.computeVertexNormals();
  return shape;
}

function pipe(tall: number,i: number) {
  const one=new THREE.Group(), green=matte(i%2 ? 0x8fae5a : 0x7a9a4c,{roughness:.45}), dark=matte(0x55683a), lean=(i-2)*.09;
  put(one,limb([[0,-.2,0],[lean*.4,tall*.35,.05],[lean*1.2,tall*.72,-.03],[lean*1.6,tall,.1]],.17,.12,12,18),green);
  for (let k=1;k<5;k++) { const ring=put(one,new THREE.TorusGeometry(.165-.008*k,.022,6,18),dark,lean*(.3*k),tall*k/5,.03); ring.rotation.x=Math.PI/2; }
  // Three holes, as a flute has.
  for (let k=0;k<3;k++) put(one,new THREE.SphereGeometry(.036,8,6),matte(0x1c2412),lean*(.95+.13*k),tall*(.6+.08*k),.13).castShadow=false;
  // Two leaves hang from it, and tremble when it sings.
  for (const side of [-1,1]) put(one,blade({wide:.3,long:1,up:.5,arch:1.7,fold:.3,color:0xb8dc88}),leafy(),lean*.8+side*.1,tall*.5,0).rotation.y=side*1.25;
  return {one:weld(one),mouth:new V(lean*1.6,tall,.1)};
}

export function tune(stage: Stage) {
  const {group,sound,phone}=stage, cue=cues(), all=new THREE.Group(), line=new V();
  const pipes=PIPES.map(({x,z,tall},i)=>{
    const {one,mouth}=pipe(tall,i), own=new THREE.Group(), lit=matte(0xffe9a8,{emissive:0xffc850,emissiveIntensity:.2,roughness:.4,side:THREE.DoubleSide});
    own.position.set(x,height(x,z),z);
    own.rotation.y=Math.atan2(MIDDLE.x-x,MIDDLE.z-z);
    // A bell at the top. It is dark until it sings.
    const bell=put(own,trumpet(),lit,mouth.x,mouth.y-.04,mouth.z);
    bell.rotation.x=.45;
    own.add(one);
    all.add(own);
    const rings=[0,1,2].map(()=>{ const ring=new THREE.Mesh(new THREE.RingGeometry(.9,1,40),new THREE.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})); all.add(ring); return ring; });
    return {own,bell,lit,rings,mouth:own.localToWorld(mouth.clone().add(new V(0,.35,.15))),sang:-9};
  });
  group.add(all);
  const answer=new THREE.Mesh(new THREE.RingGeometry(.86,1,36),new THREE.MeshBasicMaterial({color:0xbfe8ff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
  group.add(answer);

  // What goes home: leaves large and small, snow, and a few snakes who had been looking forward to landing.
  const many=phone ? 90 : 190, big=fallenLeaf().children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[], leaves=big.map(({geometry,material})=>swarm(group,geometry,material,phone ? 9 : 16));
  const small=swarm(group,smallLeaf(.62).rotateX(.5),leafy(),many), flakes=swarm(group,new THREE.SphereGeometry(.035,6,5),matte(0xfaf4e4,{emissive:0x9a9484,emissiveIntensity:.5}),many);
  const light=swarm(group,new THREE.SphereGeometry(.05,6,5),new THREE.MeshBasicMaterial({color:0xffe9a0,fog:false}),60);
  let snakes: ReturnType<typeof parade> | null=null;
  const show=(on: boolean)=>{ for (const {mesh} of [...leaves,small,flakes,light]) mesh.visible=on; };
  show(false);

  let was=-1, at=0;
  function sing(i: number,now: Now,loud=1) {
    const one=pipes[i], away=one ? one.mouth.distanceTo(now.focus) : 99;
    if (!one || away>40) return;
    one.sang=now.time || at;
    sound.tone(NOTES[i]!,1.1,.075*loud*(1-away/44),"sine",NOTES[i]!*.997);
    sound.tone(NOTES[i]!*2,.7,.018*loud*(1-away/44),"sine",NOTES[i]!*2);
    sound.rustle(.5,.02*loud*(1-away/44),NOTES[i]!*3);
  }
  let clock=0, told=0;
  return (now: Now)=>{
    const near=Math.hypot(now.focus.x-VINES.x,now.focus.z-VINES.z), scene=playing(now,"wrong-breath");
    all.visible=near<90;
    clock+=now.dt;
    if (!all.visible) { show(false); answer.visible=false; was=-1; return; }
    // How many have been whistled back so far, by this player or by somebody who can be heard.
    const act=now.there.acts?.find(one=>one.what==="whistle"), mark=now.there.marks.find(one=>one.kind==="tune"), notes=scene ? -1 : mark ? mark.which : act ? 0 : -1;
    if (notes!==was) {
      if (notes>was && was>=0 && mark) {
        // They give it back, a little less in tune.
        sound.tone(NOTES[notes-1]!*2.004,.62,.06*(1-near/90),"sine",NOTES[notes-1]!*1.99);
        told=clock;
        answer.position.set(mark.x,height(mark.x,mark.z)+1.6,mark.z);
      }
      was=notes;
      at=clock+(notes>0 ? 1 : .2);
    }
    if (notes>=0 && notes<5 && clock>=at) { sing(notes,now); pipes[notes]!.sang=clock; at=clock+3.8; }
    const heard=clock-told;
    answer.visible=told>0 && heard<1.1;
    answer.quaternion.copy(now.camera.quaternion);
    answer.scale.setScalar(.2+1.5*heard);
    (answer.material as THREE.MeshBasicMaterial).opacity=.8*(1-rise(0,1.1,heard));

    if (scene) {
      // Backward, and so up.
      for (let i=0;i<5;i++) cue(scene,"tune",()=>{ sing(4-i,now,1.4); pipes[4-i]!.sang=clock; },.05+.5*i);
      cue(scene,"tune",()=>{ for (let i=0;i<5;i++) { sing(i,now); pipes[i]!.sang=clock; } },2.8);
      // It stops. It has lost its place.
      cue(scene,"turns",()=>{ sound.hush(9); sound.rustle(1.4,.09,300); sound.tone(98,2.6,.09,"sine",62); });
      cue(scene,"rises",()=>{ sound.rustle(7,.09,420); [73.4,110,146.8,220,293.7].forEach((hz,i)=>sound.tone(hz,7-.6*i,.07-.01*i,"sine",hz*1.5,.45*i)); });
      for (let i=0;i<9;i++) cue(scene,"rises",()=>{ sound.rustle(3.4,.03,600+120*(i%3)); sing((i*2)%5,now,.45); pipes[(i*2)%5]!.sang=clock; },6+5.4*i);
      cue(scene,"falls",()=>{ sound.rustle(5,.08,500); [293.7,220,146.8,110].forEach((hz,i)=>sound.tone(hz,4,.05,"sine",hz*.66,.35*i)); });
    } else cue(null,"",()=>{});
    pipes.forEach(({bell,lit,rings,mouth,sang,own},i)=>{
      const age=clock-sang, much=age<1.4 ? 1-rise(.5,1.4,age) : 0, waits=notes===i ? .35+.25*Math.sin(clock*4) : notes>i ? .5 : .08, all_=scene ? .9*(1-rise(64,69,scene.age)) : 0;
      lit.emissiveIntensity=.1+Math.max(1.5*much,waits,all_);
      bell.scale.setScalar(1+.16*much*Math.abs(Math.sin(age*21))*(now.still ? 0 : 1)+.05*much);
      own.rotation.z=now.still ? 0 : .012*much*Math.sin(age*34);
      rings.forEach((ring,k)=>{
        const since=age-.28*k, out=rise(0,1.2,since);
        ring.visible=since>0 && since<1.2;
        ring.position.copy(mouth);
        ring.quaternion.copy(now.camera.quaternion);
        ring.scale.setScalar(.3+1.3*out);
        (ring.material as THREE.MeshBasicMaterial).opacity=.75*(1-out);
      });
    });

    show(Boolean(scene));
    if (!scene) return;
    snakes ??= parade(stage,Array.from({length:6},(_,i)=>stranger(610+i,"plume-glider")),{middle:VINES,size:2.4});
    const t=scene.since("rises"), falls=Math.max(0,scene.since("falls")), left=scene.ending(1.6), ground=height(VINES.x,VINES.z);
    /** How far everything has come since it turned round, and back again. */
    const gone=t<=0 ? 0 : 1.7*(t-1.6*(1-Math.exp(-t/1.6)))-2.9*(falls-.8*(1-Math.exp(-falls/.8)));
    /** One of them starts from the ground after a while, and goes round again. */
    const lift=(i: number,seed: number,quick=1)=>{ const first=HIGH*speck(i,seed)*1.15-HIGH*1.15, y=first+gone*quick*(.75+.5*speck(i,seed+1)); return y<=0 ? 0 : y%HIGH; };
    const fades=(y: number)=>(1-rise(HIGH-5,HIGH,y))*left;
    for (const {place} of leaves) for (let i=0;i<leaves[0]!.mesh.count;i++) {
      const way=2.4*i+.4, out=4.5+15*Math.sqrt(speck(i,3)), y=lift(i,41,.85), x=VINES.x+out*Math.sin(way+y*.05), z=VINES.z+out*Math.cos(way+y*.05);
      place(i,x,height(x,z)+y+.05+.25*Math.sin(clock*.9+i)*Math.min(1,y),z,(.55+.35*speck(i,4))*fades(y),i+clock*.14*Math.min(1,y)*(now.still ? 0 : 1));
    }
    for (let i=0;i<many;i++) {
      const way=6.283*speck(i,5), out=1.2+21*Math.sqrt(speck(i,6)), y=lift(i,43,1.25), x=VINES.x+out*Math.sin(way+y*.09), z=VINES.z+out*Math.cos(way+y*.09);
      small.place(i,x,height(x,z)+.08+y,z,(.5+.7*speck(i,7))*fades(y),i+y*.8);
      const w2=6.283*speck(i,15), o2=1+17*Math.sqrt(speck(i,16)), y2=lift(i,47,1.1), x2=VINES.x+o2*Math.sin(w2), z2=VINES.z+o2*Math.cos(w2);
      flakes.place(i,x2+.3*Math.sin(clock+i),height(x2,z2)+.04+y2,z2,(.5+speck(i,17))*fades(y2));
    }
    // The tune goes up the tree, round and round.
    for (let i=0;i<60;i++) {
      const age=scene.age-2.4-.055*i, y=age*11, turn=i*.35+age*2.2, out=2+1.4*Math.sin(i);
      light.place(i,VINES.x+out*Math.sin(turn),ground+3+y,VINES.z-4+out*Math.cos(turn),age>0 && y<60 ? 1.4*rise(0,.5,age) : 0);
    }
    for (let i=0;i<6;i++) {
      const y=Math.max(0,Math.min(29,(t-1.2-2.2*i)*(1.15+.3*speck(i,8)))-Math.max(0,falls-.3*i)*2.6), way=1.1+i*1.047, out=5.4+4.2*speck(i,9), turn=clock*(.32+.2*speck(i,10))*(i%2 ? 1 : -1)*(now.still ? 0 : 1)+i;
      if (y<=0) continue;
      // Half curled, turning slowly, and not at all sure about it.
      const cx=VINES.x+out*Math.sin(way), cz=VINES.z+out*Math.cos(way), points=Array.from({length:9},(_,k)=>{ const a=turn+k*.62, r=.95-.05*k; return new V(cx+r*Math.sin(a),height(cx,cz)+y+.18*Math.sin(k*1.1+clock*1.4),cz+r*Math.cos(a)); });
      const path=through(points,.5);
      snakes.put(i,{way:path,at:path.long,neck:.18,tail:.2,looks:Math.sin(clock*.7+i*2)>.2 ? line.set(cx,ground-4,cz) : line.copy(now.focus),flat:.5,gape:t-2.2*i<4 ? .4 : 0,rattles:now.still ? 0 : .35+.35*Math.sin(clock*2+i)});
    }
    snakes.draw(now);
  };
}
