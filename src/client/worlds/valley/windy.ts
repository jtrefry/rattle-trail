// SPDX-License-Identifier: MIT

// The windy corner. Somebody has carved a rattlesnake, and put it on a post
// for the wind to play with. It looks into the wind, its rattle goes in every
// gust, and the same few leaves run round and round it all day.
import * as THREE from "three";
import { standardSurface } from "../../maps.ts";
import { picture } from "../ink.ts";
import { clearest } from "../inview.ts";
import { loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { rise, speck } from "../painter.ts";
import { matte, put, swarm, weld } from "../props.ts";
import { playing } from "../scene.ts";
import { beginner, rest } from "./setting.ts";
import type { Build } from "./setting.ts";

/** The snake is as high as the eyes of somebody who sits, below the branches all round. */
const TOP=1.42, LEAVES=30, BUTTONS=7;
/** The wind, from nearly nothing to 1. It never quite goes home. */
const gust=(t: number)=>.18+.82*Math.max(0,.5+.32*Math.sin(t*.61)+.24*Math.sin(t*1.37+1)+.12*Math.sin(t*3.1))**1.6;

/** Paint that somebody was proud of, a good many summers ago. */
const paint=()=>picture(256,512,pen=>{
  pen.fillStyle="#b9894f"; pen.fillRect(0,0,256,512);
  for (let i=0;i<12;i++) {
    const y=i*42+8;
    pen.fillStyle="#5b3a22"; pen.beginPath(); pen.moveTo(0,y); pen.lineTo(64,y+17); pen.lineTo(128,y); pen.lineTo(192,y+17); pen.lineTo(256,y); pen.lineTo(256,y+13); pen.lineTo(192,y+30); pen.lineTo(128,y+13); pen.lineTo(64,y+30); pen.lineTo(0,y+13); pen.fill();
    pen.fillStyle="#e8d3a4"; for (const x of [64,192]) { pen.beginPath(); pen.arc(x,y+4,5,0,7); pen.fill(); }
  }
  // Where the weather has had it, the wood is gray again.
  for (let i=0;i<260;i++) { pen.fillStyle=`rgba(158,146,128,${(.12+.3*speck(i,4)).toFixed(2)})`; pen.fillRect(256*speck(i,1),512*speck(i,2),2+3*speck(i,3),14+46*speck(i,5)); }
});

/** It faces z. Its body goes up and down, so that it can be read from the side, and its tail stands up behind it. */
function carved() {
  const object=new THREE.Group(), wood=matte(0xffffff,{map:paint(),roughness:.86}), path: Ring[]=[];
  for (let i=0;i<=36;i++) {
    const s=i/36, tail=rise(.74,1,s), wide=.062*(1-.62*tail)*(.72+.28*rise(0,.16,s));
    path.push({at:[0,.13+.085*Math.sin(s*15.2+.5)*(1-tail)+.3*tail,.56-1.16*s+.1*tail],wide:wide*.82,high:wide});
  }
  const body=loft(path,{around:16,up:[1,0,0]}), uv=body.attributes.uv!;
  for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*3.2,uv.getY(i)*1.1);
  put(object,body,wood);
  const head=put(object,loft([[.0,.034,.034],[.05,.05,.043],[.11,.083,.052],[.17,.078,.05],[.23,.055,.037],[.265,.03,.022]].map(([z,wide,high]): Ring=>({at:[0,0,z!],wide:wide!,high:high!,square:1.25}))),wood,0,.17,.53);
  head.rotation.x=-.08;
  const brass=new THREE.MeshStandardMaterial({color:0xd9a441,metalness:.75,roughness:.32}), dark=matte(0x17120d,{roughness:.4}), tin=new THREE.MeshStandardMaterial({color:0xa9b2b2,metalness:.6,roughness:.45});
  for (const side of [-1,1]) {
    put(object,new THREE.SphereGeometry(.017,12,10),brass,side*.066,.205,.7);
    put(object,new THREE.BoxGeometry(.006,.022,.008),dark,side*.082,.205,.704);
    // A tongue cut out of a tin, and bent.
    put(object,new THREE.BoxGeometry(.006,.003,.06),tin,side*.012,.158,.875).rotation.y=side*.35;
  }
  put(object,new THREE.BoxGeometry(.01,.003,.08),tin,0,.158,.815);
  return object;
}

export const windSnake: Build=(at,{forest,sound})=>{
  const object=new THREE.Group(), old=standardSurface(forest.maps.bark,{color:0xb7a68c,bumpScale:.2}), tin=new THREE.MeshStandardMaterial({color:0xaab3b3,metalness:.6,roughness:.42,side:THREE.DoubleSide});
  const post=put(object,loft([[0,.085],[.25,.074],[.8,.066],[1.2,.056],[TOP-.02,.052]].map(([y,wide],i): Ring=>({at:[.012*Math.sin(i*2),y!,.01*i],wide:wide!,high:wide!,square:1.7})),{up:[0,0,1]}),old);
  post.rotation.z=.025;
  rest(object,.5);
  const vane=new THREE.Group(), rattle=new THREE.Group(), pin=matte(0x4b4238,{roughness:.5});
  vane.position.y=TOP;
  put(vane,new THREE.CylinderGeometry(.012,.012,.16,8),pin,0,.02,0);
  vane.add(weld(carved()),rattle);
  object.add(vane);
  // Each button of the rattle was a bottle top once. They hang loose on one wire.
  rattle.position.set(0,.42,-.5);
  rattle.rotation.x=-.32;
  put(rattle,new THREE.CylinderGeometry(.005,.005,.36,6),pin,0,.17,0);
  const button=new THREE.LatheGeometry([[.012,0],[.052,.004],[.056,.016],[.046,.032],[.014,.036]].map(([x,y])=>new THREE.Vector2(x,y)),18), buttons=Array.from({length:BUTTONS},(_,i)=>{
    const one=put(rattle,button,i%3===1 ? new THREE.MeshStandardMaterial({color:0xb5452f,metalness:.35,roughness:.5,side:THREE.DoubleSide}) : tin,0,.02+.043*i,0);
    one.scale.setScalar(1-.06*i);
    return one;
  });
  // Four old ladles go round lower down, and tell everybody how fast.
  const cups=new THREE.Group(), cross=new THREE.Group();
  cups.position.y=.84;
  for (let i=0;i<4;i++) {
    const arm=new THREE.Group();
    put(arm,new THREE.CylinderGeometry(.007,.007,.42,6).rotateZ(Math.PI/2),tin,.21,0,0);
    put(arm,new THREE.SphereGeometry(.062,14,8,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2),tin,.45,0,0);
    arm.rotation.y=i*Math.PI/2;
    cross.add(arm);
  }
  put(cross,new THREE.CylinderGeometry(.078,.078,.05,14),tin);
  cups.add(weld(cross));
  object.add(cups);

  // The leaves are the same ones all day.
  const leaf=new THREE.CircleGeometry(.075,7).scale(1,1.7,1), bend=leaf.attributes.position!;
  for (let i=0;i<bend.count;i++) bend.setZ(i,3.2*bend.getX(i)**2);
  leaf.computeVertexNormals();
  const leaves=swarm(object,leaf,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85,side:THREE.DoubleSide}),LEAVES), one=new THREE.Object3D(), color=new THREE.Color(), COLORS=[0xc9782f,0xa9502a,0xd8a546,0x8a6a35];
  for (let i=0;i<LEAVES;i++) leaves.mesh.setColorAt(i,color.setHex(COLORS[i%4]!));
  leaves.mesh.castShadow=true;

  /** The snake itself, and from where to look it in the eyes. */
  const face=new THREE.Vector3(at.x,at.y+TOP+.16,at.z);
  let eye: THREE.Vector3 | null=null;
  let spin=0, round=0, turn=.6, shaken=0, blew="", force=0, lifted=0;
  return {object,reach:60,move(now) {
    const scene=playing(now,"windy"), {time,still}=now, dt=still ? 0 : now.dt;
    // Somebody blew back. It has never had to think about that before.
    const quiet=scene ? rise(0,.7,scene.since("hush"))*(1-rise(0,.5,scene.since("gust"))) : 0, fierce=scene ? rise(0,.5,scene.since("gust"))*scene.ending(2) : 0;
    const wants=still ? 0 : gust(time+at.x)*(1-quiet)*(1+.9*fierce);
    force+=(wants-force)*Math.min(1,dt*2.6);
    const who=scene && quiet>.5 ? beginner(now,scene) : null;
    // It turns round to whoever did that, so they see it do so from there. A narrow screen needs more room.
    if (!scene) eye=null;
    const back=1.75*THREE.MathUtils.clamp(.75/now.camera.aspect,1,1.6);
    if (who && scene?.mine) eye??=clearest(now,at,[.5,-.5,.9,-.9].map(aside=>{ const way=Math.atan2(who.x-at.x,who.z-at.z)+aside; return new THREE.Vector3(at.x+back*Math.sin(way),face.y+.3,at.z+back*Math.cos(way)); }));
    if (eye && scene?.mine) now.close(face,eye,rise(.7,1.9,scene.age)*scene.ending(1.6));
    let to=2.2+.7*Math.sin(time*.23)+.3*Math.sin(time*1.1)*force;
    if (who) to=Math.atan2(who.x-at.x,who.z-at.z);
    turn+=Math.atan2(Math.sin(to-turn),Math.cos(to-turn))*(still ? 1 : Math.min(1,dt*(who ? 1.6 : 2.2)));
    vane.rotation.set(still ? 0 : .03*Math.sin(time*5)*force,turn-object.rotation.y,still ? 0 : .025*Math.sin(time*6.3)*force);
    spin+=dt*(.4+11*force)*(1-.96*quiet);
    cups.rotation.y=spin;
    const buzz=rise(.55,.85,force);
    buttons.forEach((each,i)=>{ each.rotation.set(buzz*.16*Math.sin(time*61+i*2),0,buzz*.16*Math.sin(time*53+i*1.7)); each.position.x=buzz*.006*Math.sin(time*70+i*2.4); });

    // Round and round, a little higher in every gust. When it stops, they all sit down.
    round+=dt*(.25+2.3*force)*(1-quiet);
    lifted+=((still ? 0 : (1-quiet)*(.25+.75*force))-lifted)*Math.min(1,dt*(quiet>.5 ? 1.5 : .9));
    for (let i=0;i<LEAVES;i++) {
      const far=.75+2.1*speck(i,1), a=round*(1.25-.24*far)+i*2.4, bob=still ? 0 : Math.sin(time*(1.3+speck(i,6))+i), up=lifted*(.12+1.5*speck(i,2)**1.6*(.6+.4*bob)), lies=1-Math.min(1,up*6);
      const x=Math.cos(a)*far, z=Math.sin(a)*far;
      one.position.set(x,.035+up,z);
      one.rotation.set(-Math.PI/2*lies+(1-lies)*(time*2.1*(speck(i,3)-.5)*3+i),a+i,(1-lies)*Math.sin(time*2.6+i)*1.2);
      one.scale.setScalar(.7+.6*speck(i,4));
      one.updateMatrix();
      leaves.mesh.setMatrixAt(i,one.matrix);
    }
    leaves.mesh.instanceMatrix.needsUpdate=true;

    const near=Math.max(0,1-now.away/26);
    if (!still && buzz>.35 && near && time-shaken>.075) { shaken=time; sound.shake(.1*near*near*buzz,0,1.3); }
    const part=!scene ? "" : fierce>.3 ? "gust" : quiet>.2 ? "hush" : "";
    if (part && part!==blew) { if (part==="gust") sound.rustle(1.6,.16,700); else sound.rustle(.5,.1,1700); }
    blew=part;
  }};
};
