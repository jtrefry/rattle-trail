// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Hither: a mailbag has burst, halfway between two worlds.
import * as THREE from "three";
import { rise } from "../worlds/painter.ts";
import { limb, lump, matte, put } from "../worlds/props.ts";
import { counter, flock, pillar, sparks } from "./stage.ts";
import type { Maker } from "./stage.ts";
import { oneSided } from "../worlds/ink.ts";
import { drawOn } from "../draw-on.ts";

/** How high the bag hangs, and how long a letter takes from there, in milliseconds. */
const HIGH=30, FALLS=5000;

let front: THREE.CanvasTexture | null=null;
/** Striped round the edge, for the post that goes by air. All of it does. */
function envelope() {
  if (!front) {
    const canvas=document.createElement("canvas"), pen=drawOn(canvas);
    canvas.width=256; canvas.height=168;
    pen.fillStyle="#f6eeda"; pen.fillRect(0,0,256,168);
    for (let i=0;i<40;i++) {
      pen.fillStyle=["#3f6fb8","#f6eeda","#d9952f","#f6eeda"][i%4]!;
      for (const y of [0,156]) { pen.beginPath(); pen.moveTo(i*16-12,y); pen.lineTo(i*16+2,y); pen.lineTo(i*16-4,y+12); pen.lineTo(i*16-18,y+12); pen.fill(); }
    }
    pen.fillStyle="#4a5a7a";
    for (const [y,wide] of [[70,110],[90,86],[110,98]] as const) pen.fillRect(34,y,wide,6);
    // A stamp, with a planet on it, and an arrow for which way is up.
    pen.fillStyle="#3f6fb8"; pen.fillRect(188,26,44,52);
    pen.fillStyle="#f0c46a"; pen.beginPath(); pen.arc(210,52,14,0,7); pen.fill();
    pen.fillStyle="#b0402f"; pen.beginPath(); pen.moveTo(210,92); pen.lineTo(226,112); pen.lineTo(194,112); pen.fill(); pen.fillRect(205,110,10,20);
    front=new THREE.CanvasTexture(canvas);
    front.colorSpace=THREE.SRGBColorSpace;
  }
  return front;
}
function letter(wide=.62) {
  const one=new THREE.Group(), paper=oneSided(new THREE.MeshStandardMaterial({map:envelope(),roughness:.8,emissive:0xfff2d8,emissiveMap:envelope(),emissiveIntensity:.35}));
  const sheet=put(one,new THREE.PlaneGeometry(wide,wide*.66,4,1),paper), at=sheet.geometry.attributes.position!;
  // A little bent, as a letter that has fallen this far would be.
  for (let i=0;i<at.count;i++) at.setZ(i,.09*wide*Math.cos(at.getX(i)*5/wide));
  sheet.geometry.computeVertexNormals();
  return one;
}

/** A box on a post, with a slot in front for this world, and one on top for the other. */
function postBox() {
  const one=new THREE.Group(), wood=matte(0x6a4d36), blue=matte(0x2f62a8,{roughness:.45}), gold=matte(0xe2a73c,{roughness:.4,metalness:.3}), dark=matte(0x14181f);
  put(one,limb([[0,-.3,0],[.03,.5,0],[0,1.05,0]],.09,.07,7),wood);
  put(one,new THREE.BoxGeometry(.7,.5,.52),blue,0,1.3,0);
  const lid=put(one,new THREE.CylinderGeometry(.26,.26,.7,18,1,false,0,Math.PI),blue,0,1.55,0);
  lid.rotation.set(0,0,Math.PI/2);
  put(one,new THREE.BoxGeometry(.74,.05,.56),gold,0,1.53,0);
  put(one,new THREE.BoxGeometry(.4,.05,.02),dark,0,1.42,.262);
  put(one,new THREE.BoxGeometry(.4,.03,.09),dark,0,1.815,0);
  put(one,new THREE.ConeGeometry(.07,.13,3),gold,0,1.2,.26).rotation.x=0;
  const flag=new THREE.Group();
  put(flag,new THREE.BoxGeometry(.03,.42,.03),gold,0,.21,0);
  put(flag,new THREE.BoxGeometry(.03,.14,.22),matte(0xc8402c),0,.36,.11);
  flag.position.set(.38,1.35,-.05);
  one.add(flag);
  return {one,flag};
}

/** The bag, hung by nothing, with its mouth down. */
function mailbag() {
  const bag=new THREE.Group(), cloth=matte(0xb89a6a,{side:THREE.DoubleSide});
  put(bag,lump(2.2,12,.2),cloth,0,2,0).scale.set(1,1.25,.9);
  const mouth=put(bag,new THREE.CylinderGeometry(1.1,1.7,1.5,18,2,true),cloth,0,-.6,0);
  mouth.rotation.z=.08;
  put(bag,new THREE.TorusGeometry(1.15,.09,6,20),matte(0x7a5b34),0,.15,0).rotation.x=Math.PI/2;
  for (const side of [-1,1]) put(bag,limb([[.9*side,.2,0],[1.9*side,-.9,.3],[1.6*side,-2.4,.1]],.06,.04,5),matte(0x7a5b34));
  return bag;
}

export const letters: Maker=({group,height,sound})=>{
  const box=postBox(), bag=mailbag(), light=pillar(0xffd890,1,26), follow=flock(group,()=>letter()), caught=sparks(group,0xffe6b0), more=counter();
  const sent=Array.from({length:4},()=>{ const one=letter(.5); one.visible=false; group.add(one); return {one,age:9}; });
  group.add(box.one,bag,light.mesh);
  let held=0, got=0, flag=0, flap=0;
  return (event,now,strong)=>{
    const {focus,dt,time}=now, x=event.x, z=event.z, ground=height(x,z), {all,gone}=follow(event.motes,now), done=more(event);
    box.one.position.set(x,ground-1.6*(1-strong),z);
    box.one.rotation.y=.3;
    bag.position.set(x+3,ground+HIGH+.6*Math.sin(time*.7),z-2);
    bag.rotation.set(.12*Math.sin(time*.9),time*.15,.1*Math.sin(time*1.1));
    bag.scale.setScalar(.01+strong);
    light.mesh.position.set(x,ground+1.9,z);
    light.shine(.5*strong);
    for (const {thing,x: lx,z: lz,wait,mote,age} of all) {
      // From the bag to its own place, side to side, as paper does.
      const part=Math.max(0,Math.min(1,wait/FALLS)), sway=time*2.2+mote[0], loose=rise(0,.14,part);
      thing.position.set(lx+(x+3-lx)*part**1.4+1.1*loose*Math.sin(sway),height(lx,lz)+.38+HIGH*part**1.15,lz+(z-2-lz)*part**1.4+1.1*loose*Math.cos(sway*.8));
      thing.rotation.set(-Math.PI/2+loose*(.75+.6*Math.sin(sway*1.3)),.55*loose*Math.cos(sway),mote[0]*1.7+loose*sway*.3);
      thing.scale.setScalar(rise(0,.4,age));
    }
    if (done && event.held>held) for (const {x: lx,z: lz} of gone) if (Math.hypot(lx-focus.x,lz-focus.z)<4) {
      caught.burst(lx,height(lx,lz)+.8,lz);
      sound.rustle(.14,.09,3200);
      sound.tone(659,.18,.03,"triangle",784);
    }
    if (event.got>got && got+event.got>0) {
      // The flag goes up, and so does the post.
      flag=4;
      for (let i=0;i<Math.min(4,event.got-got);i++) sent[i]!.age=-.18*i;
      sound.tone(175,.12,.07,"square",150);
      [523,659,784].forEach((hz,i)=>sound.tone(hz,.35,.03,"triangle",hz,.12+.09*i));
    }
    held=event.held; got=event.got;
    flag-=dt;
    box.flag.rotation.x+=((flag>0 ? 0 : 1.5)-box.flag.rotation.x)*Math.min(1,dt*7);
    for (const post of sent) {
      post.age+=dt;
      post.one.visible=post.age>0 && post.age<2.2;
      if (!post.one.visible) continue;
      post.one.position.set(x+.2*Math.sin(post.age*6),ground+1.9+9*post.age*post.age,z);
      post.one.rotation.set(0,post.age*5,0);
    }
    caught.fly(dt);
    flap-=dt;
    if (flap<=0) { flap=1.1+Math.random(); sound.rustle(.18,.012*strong,2600); }
  };
};
