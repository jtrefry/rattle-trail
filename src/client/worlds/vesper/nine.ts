// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The nine old bells in the middle of Bell Hollow. Each stands on a round
// stone with its number on it, and grooves in the ground join it to its
// neighbors. A step on one runs along the grooves, and what it takes in, the
// others let out. `nine.rt` says which are full.
import * as THREE from "three";
import { phone, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { stony } from "../clad.ts";
import { dots } from "../dots.ts";
import { limb, painted, put, rock } from "../props.ts";
import { playing } from "../scene.ts";
import { ferns, glassy, skin, song, tinted } from "./bells.ts";
import { BEAT, chime, key, LONG, lush, tinny, TUNE, waiting } from "./hold.ts";
import type { Samples } from "./hold.ts";
import { sheets } from "../thin.ts";
import { PLANTS } from "./land.ts";

/** The middle of the nine, and how far it is from one to the next. As in `nine.rt`. */
const X=6070, Z=-110, APART=2.6, COUNT=9;
const place=(which: number)=>({x:X+APART*(which%3-1),z:Z+APART*(Math.floor(which/3)-1)});
/** The neighbors of each, in its row and in its line. */
const BESIDE=Array.from({length:COUNT},(_,one)=>Array.from({length:COUNT},(_,other)=>other).filter(other=>Math.abs(one%3-other%3)+Math.abs(Math.floor(one/3)-Math.floor(other/3))===1));
/** How large one is, and how far off it bends away from whoever steps in. */
const WIDE=.52, ROOM=1.05;
const TEAL=new THREE.Color(0x7ff0d8), WARM=new THREE.Color(0xffb35c);

/** How a number lies on a stone: its dots, from the middle of it, for somebody who comes from the south. */
const PIPS: readonly (readonly [x: number, z: number])[][]=(()=>{
  const at=(all: string)=>[...all].map(one=>{ const n=Number(one)-1; return [(n%3-1)*.13,(Math.floor(n/3)-1)*.13] as const; });
  return ["5","19","159","1379","13579","134679","1345679","12346789","123456789"].map(at);
})();

/** A round stone, trodden flat a long time ago. */
export const footStone: Model=()=>{
  const one=new THREE.Group(), flat=rock(1,57,{color:0xc8bcb8,top:0xf4ece6,cut:.2,detail:phone ? 3 : 4}), at=flat.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), z=at.getZ(i), out=Math.hypot(x,z), edge=out>.97 ? .97/out : 1;
    at.setXYZ(i,x*edge,Math.max(-.16,Math.min(.075-.02*rise(.8,.97,out),at.getY(i)*.4)),z*edge);
  }
  flat.computeVertexNormals();
  // The rock here is dark, and these are worn pale.
  const worn=flat.attributes.color!;
  for (let i=0;i<worn.count;i++) worn.setXYZ(i,worn.getX(i)*2.3,worn.getY(i)*2.1,worn.getZ(i)*2.05);
  put(one,flat,stony("vesper-rock",{size:1.7,color:0xe8dcd8,deep:.7,black:.3}));
  one.userData.fixed=true;
  return one;
};

export function nine(stage: Stage) {
  const {group,height,sound}=stage, all=new THREE.Group(), spot=new THREE.Object3D(), tint=new THREE.Color();
  group.add(all);
  const light=(more: THREE.MeshBasicMaterialParameters={})=>new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,...more});
  // The numbers on the stones, which shine while their bell is full.
  const marks=PIPS.flatMap((list,which)=>list.map(([x,z])=>({which,x:place(which).x+x*2.05,z:place(which).z+.62+(z-.13)*.72})));
  // Under the bell nobody would see them, so they are on the side that people come from.
  const pips=new THREE.InstancedMesh(new THREE.CircleGeometry(.034,10).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff}),marks.length);
  marks.forEach(({x,z},i)=>{ spot.position.set(x,height(x,z)+.088,z); spot.updateMatrix(); pips.setMatrixAt(i,spot.matrix); pips.setColorAt(i,tint.setScalar(.1)); });
  // Between two neighbors there is a groove, and what is let go runs along it.
  const pairs=BESIDE.flatMap((list,one)=>list.filter(other=>other>one).map(other=>[one,other] as const));
  const grooves=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,.07).rotateX(-Math.PI/2),light({opacity:.8}),pairs.length);
  pairs.forEach(([one,other],i)=>{
    const a=place(one), b=place(other), x=(a.x+b.x)/2, z=(a.z+b.z)/2;
    spot.position.set(x,height(x,z)+.035,z); spot.rotation.y=a.z===b.z ? 0 : Math.PI/2; spot.scale.set(APART-1.86,1,1);
    spot.updateMatrix(); grooves.setMatrixAt(i,spot.matrix); grooves.setColorAt(i,tint.setScalar(0));
  });
  spot.rotation.y=0;
  const runs=new THREE.InstancedMesh(new THREE.SphereGeometry(.07,8,6),light(),COUNT*4);
  // A ring goes out from under a foot, and stays round the stone for as long as somebody is on it.
  const rings=new THREE.InstancedMesh(new THREE.RingGeometry(.9,1,48).rotateX(-Math.PI/2),light({side:THREE.DoubleSide}),COUNT);
  for (const one of [pips,grooves,runs,rings]) { one.frustumCulled=false; one.castShadow=one.receiveShadow=false; all.add(one); }
  // What stands still about all nine: the fronds, and the stalks.
  const at=PLANTS.fern, high=.3, feet=new THREE.InstancedMesh(sheets({at,tall:.42,wide:2*.42*at[2]/at[3],sheets:phone ? 2 : 3}),ferns(),COUNT);
  const stalks=new THREE.InstancedMesh(tinted(limb([[0,-.03,0],[.03,high*.5,0],[0,high+.03,0]],.05,along=>WIDE*(.1+.17*along**3),phone ? 5 : 7,phone ? 3 : 5),0x6b3a3c),painted({roughness:.7}),COUNT);
  for (const each of [feet,stalks]) { each.frustumCulled=false; each.castShadow=each.receiveShadow=true; all.add(each); }
  const bells=Array.from({length:COUNT},(_,which)=>{
    const {x,z}=place(which), y=height(x,z)+.06, own={value:.1}, one=new THREE.Group();
    one.position.set(x,y,z);
    stalks.setMatrixAt(which,new THREE.Matrix4().makeTranslation(x,y,z));
    feet.setMatrixAt(which,new THREE.Matrix4().makeRotationY(which).setPosition(x,y,z));
    const glass=put(one,skin(phone ? 12 : 20,phone ? 8 : 13),glassy(own),0,high,0);
    glass.scale.setScalar(2*WIDE);
    glass.castShadow=glass.receiveShadow=false;
    all.add(one);
    return {one,glass,own,x,y,z,goal:0,was:-1,swell:0,off:new THREE.Vector2(),nod:0,rang:9,seen:9};
  });
  // What rises out of them while they play.
  const COUNTED=phone ? 90 : 220, seeds=Array.from({length:COUNTED},(_,i)=>({x:X+30*(speck(i,61)-.5),z:Z+26*(speck(i,62)-.5),late:speck(i,63),up:3+5*speck(i,64)}));
  const spots=new Float32Array(3*COUNTED), field=new THREE.BufferGeometry().setAttribute("position",new THREE.BufferAttribute(spots,3));
  const dust=new THREE.Points(field,dots({color:0xffc98a,size:.11,blending:THREE.AdditiveBlending,opacity:0}));
  dust.frustumCulled=false;
  all.add(dust);

  const made=new Map<string, Samples>(), sample=(name: string,make: () => Samples)=>{ let one=made.get(name); if (!one) made.set(name,one=make()); return one; };
  let time=0, hums=0, played=false, again=false, rung=false, quiet=0, asked=false;
  const side=new THREE.Vector3();
  /** How loud it is for whoever plays, and from which side. */
  const hears=({you,camera}: Now,x: number,z: number,near: number,far: number)=>{
    const dx=x-you.x, dz=z-you.z, away=Math.hypot(dx,dz);
    side.set(1,0,0).applyQuaternion(camera.quaternion);
    return {near:1-rise(near,far,away),pan:.7*(dx*side.x+dz*side.z)/Math.max(3,away)};
  };
  return (now: Now)=>{
    const {there,you,view,dt,focus}=now, away=Math.hypot(focus.x-X,focus.z-Z), told=there.marks.find(one=>one.kind==="nine"), scene=playing(now,"nine-bells");
    all.visible=away<120;
    if (!all.visible) { song.value=0; return; }
    time+=dt;
    const feet=[you,...view.hikers], bits=told?.which ?? 0, sings=Boolean(scene) || (told?.value ?? -1)>=0;
    const beats=scene ? scene.since("plays")/BEAT : -1;
    // ---- What is heard ----
    if (away<60 && !asked) { asked=true; setTimeout(()=>{ sample("lush",lush); sample("tinny",()=>tinny(13)); },400); }
    if (!scene) { played=again=rung=false; }
    else {
      const {near,pan}=hears(now,X,Z,16,90), late=scene.since("plays");
      if (scene.age<.5 && !quiet) sound.hush(scene.lasts-scene.age+1);
      quiet=1;
      // Whoever comes in the middle of it hears the rest of it.
      if (!played && late>=0) {
        played=true;
        const tune=sample("lush",lush), from=Math.floor(late*24000);
        if (from<tune.length-24000) sound.play(from>2400 ? tune.slice(from) : tune,.34*near,pan*.4);
      }
      if (!rung && scene.since("chime")>=0) { rung=true; if (scene.since("chime")<1) sound.play(sample("chime",chime),.2*near,pan*.4); }
      if (!again && scene.since("again")>=0) { again=true; if (scene.since("again")<2) sound.play(sample("tinny",()=>tinny(13)),.13*near,pan*.4); }
    }
    if (!scene) quiet=0;
    let stood=false;
    for (const [which,bell] of bells.entries()) {
      const ring=there.marks.find(one=>one.kind==="rung" && one.which===which);
      bell.seen=ring && ring.value<bell.rang-.3 ? 0 : bell.seen+dt;
      if (ring && ring.value<bell.rang-.3) {
        const {near,pan}=hears(now,bell.x,bell.z,5,46);
        sound.play(sample("key"+which,()=>key(which)),(sings ? .06 : .15)*near,pan);
        // It breathes in or out, and so do the others.
        if (!sings) sound.rustle(.5,.02*near,bits>>which&1 ? 1500 : 700,.05);
        bell.nod=1;
        hums=time+9;
      }
      bell.rang=ring?.value ?? 9;
      const full=sings || Boolean(bits>>which&1);
      if (bell.was<0) bell.own.value=Number(full);
      if (bell.was>=0 && Boolean(bell.was)!==full) bell.swell=1;
      bell.was=Number(full);
      // One that was stepped on is first, and its neighbors follow.
      const waits=bell.seen<.4 ? 0 : BESIDE[which]!.some(other=>bells[other]!.seen<.32) ? 1 : 0;
      if (!waits) bell.own.value+=((full ? 1 : .06)-bell.own.value)*Math.min(1,dt*(full ? 3.4 : 2.6));
      bell.swell=Math.max(0,bell.swell-dt*1.4);
      bell.nod=Math.max(0,bell.nod-dt*1.6);
      // Nobody stands inside of one: it leans out of the way.
      let dx=0, dz=0, on=false;
      for (const {x,z} of feet) {
        const far=Math.hypot(bell.x-x,bell.z-z);
        if (far<ROOM) { const push=(ROOM-far)*.92; dx+=(far>.05 ? (bell.x-x)/far : .7)*push; dz+=(far>.05 ? (bell.z-z)/far : -.7)*push; on=on || far<.8; }
      }
      stood||=on;
      bell.off.x+=(dx-bell.off.x)*Math.min(1,dt*9);
      bell.off.y+=(dz-bell.off.y)*Math.min(1,dt*9);
      // Each has its own notes of the tune.
      const note=beats<0 ? 0 : TUNE.reduce((most,[at,high,long],n)=>{ const t=(beats%(LONG/BEAT))-at; return (high+n)%COUNT===which && t>=0 && t<long+.6 ? Math.max(most,Math.exp(-t*1.7)) : most; },0);
      const sway=.05*Math.sin(now.time*1.1+which*1.7), bob=.16*note+.1*Math.sin(bell.nod*Math.PI*3)*bell.nod;
      bell.glass.position.set(bell.off.x*.95,.3-.1*Math.hypot(bell.off.x,bell.off.y)+.35*bob,bell.off.y*.95);
      bell.glass.rotation.set(.9*bell.off.y+sway,0,-.9*bell.off.x+.6*sway);
      bell.glass.scale.set(2*WIDE*(1+.12*note-.05*bob),2*WIDE*(1+.22*bob),2*WIDE*(1+.12*note-.05*bob));
      // The ring round its stone.
      const out=bell.seen<.8 ? rise(0,.8,bell.seen) : 0, shows=Math.max(bell.seen<.8 ? 1-out : 0,on ? .35 : 0,.8*note);
      spot.position.set(bell.x,bell.y+.035,bell.z);
      spot.scale.setScalar(bell.seen<.8 ? 1+.75*out : 1+.25*note);
      spot.updateMatrix();
      rings.setMatrixAt(which,spot.matrix);
      rings.setColorAt(which,tint.copy(full ? WARM : TEAL).multiplyScalar(.9*shows));
      // And what runs from it to each of its neighbors.
      for (let k=0;k<4;k++) {
        const to=BESIDE[which]![k], part=(bell.seen-.05)/.32, goes=to!==undefined && part>0 && part<1 && !sings;
        if (goes) { const a=place(which), b=place(to); spot.position.set(a.x+(b.x-a.x)*part,bell.y+.07+.25*Math.sin(Math.PI*part),a.z+(b.z-a.z)*part); }
        spot.scale.setScalar(goes ? 1.3 : .0001);
        spot.updateMatrix();
        runs.setMatrixAt(which*4+k,spot.matrix);
        runs.setColorAt(which*4+k,tint.copy(TEAL).multiplyScalar(1.2));
      }
    }
    marks.forEach(({which},i)=>pips.setColorAt(i,tint.copy(TEAL).multiplyScalar(.1+1.1*bells[which]!.own.value)));
    pairs.forEach(([a,b],i)=>{ const near=Math.min(bells[a]!.seen,bells[b]!.seen); grooves.setColorAt(i,tint.copy(TEAL).multiplyScalar(.07+.5*(near<.7 ? 1-near/.7 : 0)+(sings ? .22 : 0))); });
    for (const one of [pips,grooves,runs,rings]) { one.instanceColor!.needsUpdate=true; if (one!==pips) one.instanceMatrix.needsUpdate=true; }
    // Nobody has called anybody yet, and it says so, very softly, to whoever stands beside it.
    if (!sings && !stood && away<11 && time>hums) { hums=time+1.5; sound.play(sample("waiting",waiting),.022*(1-rise(3,11,away)),0); }
    // All the Hollow plays along: it is brightest on the beat.
    const lasts=scene ? rise(0,2.5,scene.since("plays"))*(1-.55*scene.through("again",3))*scene.ending(5) : 0, pulse=beats<0 ? 0 : Math.exp(-3*(beats%1));
    song.value=lasts*(.62+.38*pulse);
    dust.visible=lasts>.01;
    if (dust.visible) {
      dust.material.opacity=.85*lasts;
      seeds.forEach(({x,z,late,up},i)=>{ const part=(time*.09+late)%1; spots.set([x+.5*Math.sin(part*9+late*7),height(x,z)+.3+up*part,z+.5*Math.cos(part*8+late*5)],3*i); });
      field.attributes.position!.needsUpdate=true;
    }
  };
}
