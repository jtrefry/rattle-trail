// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Shadelings. They are as dark as a shadow, because they live in one, and they
// run from one to the next as if somebody had shouted. There is a troupe under
// each Pacer. One may move into the shadow of a hiker who keeps still. Then
// that shadow has long ears, two eyes, and an arm that points.
// `server/src/game/worlds/vesper/friends.rt` says who has one, and where it points.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rework } from "../../rework.ts";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { limb } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { starlit } from "../thin.ts";
import { awed, toSun } from "./awe.ts";
import { SIGNS, WHITE } from "./flare.ts";
import { daylight, lightHigh, sunWay } from "./light.ts";

/** The places of the two troupes, and of the Pacers that they live under, in the world's list of creatures. */
const TROUPES=[[3,0],[4,1]] as const;
/** How fast one runs, in meters each second. */
const RUNS=7.5;
/** Seats under a Pacer, seen from its middle: beside its legs, and where its belly hangs lowest. */
const SEATS=[[-.95,1.1],[.9,-.2],[-.35,-1.35],[.5,2.3],[-1.05,-.6],[.25,.4],[1.1,1.5]] as const;

// ---- What one looks like ----

/** A low, long body with a tail that runs out into nothing, two ears nearly as long as it is, and eyes. Its nose is ahead. */
export function shape(fine: boolean) {
  const rows=fine ? 22 : 12, around=fine ? 14 : 8, spots: number[]=[], faces: number[]=[], eye: number[]=[];
  for (let j=0;j<=rows;j++) {
    const t=j/rows, z=-.52+.86*t;
    // Thin behind, a round back, a narrow neck, and a head.
    const wide=.012+.098*rise(.18,.5,t)*(1-.42*rise(.56,.7,t))+.032*Math.exp(-(((t-.84)/.1)**2))-.075*rise(.9,1,t), high=.05+.1*rise(.12,.52,t)+.055*rise(.6,.82,t)-.045*rise(.86,1,t);
    for (let i=0;i<=around;i++) { const turn=2*Math.PI*i/around; spots.push(wide*Math.sin(turn),high+wide*1.05*Math.cos(turn),z); eye.push(0); }
    if (j<rows) for (let i=0;i<around;i++) { const a=j*(around+1)+i, b=a+around+1; faces.push(a,b,a+1, a+1,b,b+1); }
  }
  const body=new THREE.BufferGeometry();
  body.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  body.setAttribute("eye",new THREE.Float32BufferAttribute(eye,1));
  body.setIndex(faces);
  body.computeVertexNormals();
  const parts=[body], mark=(part: THREE.BufferGeometry,value: number)=>{
    const count=part.attributes.position!.count, whole=new THREE.BufferGeometry();
    whole.setAttribute("position",part.attributes.position!); whole.setAttribute("normal",part.attributes.normal!);
    whole.setAttribute("eye",new THREE.BufferAttribute(new Float32Array(count).fill(value),1));
    whole.setIndex(part.index ?? Array.from({length:count},(_,i)=>i));
    parts.push(whole);
  };
  for (const side of [-1,1]) {
    mark(limb([[side*.035,.27,.17],[side*.075,.4,.08],[side*.1,.5,-.05],[side*.09,.53,-.19]],.03,t=>.012+.026*Math.sin(Math.PI*Math.min(1,t*1.05+.12)),fine ? 8 : 5,fine ? 12 : 6).scale(1,1,1),0);
    mark(new THREE.SphereGeometry(.034,fine ? 10 : 6,fine ? 8 : 5).scale(.78,1.15,.6).rotateY(side*.55).translate(side*.052,.23,.258),1);
    // Small feet, that it only has while it runs.
    for (const z of [-.12,.12]) mark(limb([[side*.05,.12,z],[side*.075,.05,z+.03],[side*.07,.004,z+.075]],.02,t=>.022-.012*t,fine ? 6 : 4,fine ? 5 : 3),0);
  }
  const whole=mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return whole;
}
/** Ink that keeps a little violet where one looks along it. `mood` is how fast it runs, how far it has got, and how open its eyes are. */
export function ink() {
  const look=new THREE.MeshStandardMaterial({color:0x120d1c,roughness:.95});
  rework(look,"shadeling",shader=>{
    shader.vertexShader="attribute float eye;attribute vec3 mood;varying float eye_,open_;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      eye_=eye;open_=mood.z;
      // At rest it sits up, as hares do, so that two ears stand over the grass. Running, it goes in one wave from nose to tail.
      float sits=1.-mood.x,head=smoothstep(.0,.2,position.z);
      transformed.y=mix(transformed.y*mix(1.,.62,smoothstep(-.2,-.45,position.z)),transformed.y,mood.x)+sits*1.15*(max(0.,position.z+.16)-max(0.,position.z-.16));
      transformed.z-=sits*.62*(max(0.,position.z+.16)-max(0.,position.z-.16));
      transformed.x*=mix(mix(1.2,1.,head),.85,mood.x);
      transformed.y+=mood.x*(.055*sin(position.z*8.+mood.y)+.05*max(0.,sin(mood.y)));
      transformed.z*=1.+.3*mood.x;
      if (eye>.5) transformed.y=mix(.23+sits*.368,transformed.y,max(.08,mood.z));`);
    shader.fragmentShader="varying float eye_,open_;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      totalEmissiveRadiance+=vec3(.03,.018,.065)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.6);
      if (eye_>.5) totalEmissiveRadiance+=vec3(1.7,1.4,.85);`);
  });
  return starlit(look,.16);
}

// ---- How they live ----

/** Where one sits: somewhere in the world, under a Pacer, or beside somebody. */
interface Seat { on: "ground" | "pacer" | "you"; x: number; z: number }
interface One { troupe: number; k: number; n: number; from: THREE.Vector3; at: THREE.Vector3; seat: Seat; left: number; run: number; beat: number; size: number }

/** From the light to the dark, along the ground. */
const AWAY=(()=>{ const way=sunWay(0); return new THREE.Vector2(-way.x,-way.z).normalize(); })();

/**
 * The shadow of a hiker with long ears, lying on the ground. So near to the
 * line the sun is so weak that nobody can see their own, and there it helps.
 */
function silhouette(stage: Stage) {
  const ROWS=22, HIGH=2.5, shape=new THREE.PlaneGeometry(1.7,1,4,ROWS), at=shape.attributes.position as THREE.BufferAttribute, uv=shape.attributes.uv!;
  /** Its ears, how much it stoops, its own hand, the hand of whoever owns it, and how dark it is. */
  const mood={ears:{value:0},stoop:{value:1},late:{value:0},yours:{value:0},dark:{value:0},breeze:{value:0}};
  const look=rework(new THREE.MeshBasicMaterial({color:0x06030b,side:THREE.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),"long-ears",shader=>{
    Object.assign(shader.uniforms,mood);
    shader.vertexShader="varying vec2 on_;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>\non_=vec2((uv.x-.5)*1.7,uv.y*${HIGH.toFixed(1)});`);
    shader.fragmentShader=`varying vec2 on_;uniform float ears,stoop,late,yours,dark,breeze;
      float bar(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-r;}
      vec2 hand(float up,float beat){return mix(vec2(.31,.84),vec2(.64+.14*sin(beat),1.78),up);}\n`+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 p=vec2(on_.x,on_.y/stoop);float side=p.x<0. ? -1. : 1.;vec2 m=vec2(abs(p.x),p.y);
      float d=min(bar(m,vec2(.10,0.),vec2(.08,.86),.07),bar(m,vec2(0.,.92),vec2(.03,1.32),.19));
      d=min(d,length(p-vec2(0.,1.62))-.125);
      // Two long ears, and one of them is never quite still.
      vec2 tip=vec2(.23+.05*side*sin(breeze*.9),1.74+.62*ears);
      d=min(d,bar(m,vec2(.055,1.70),tip,.025+.055*ears*smoothstep(1.7,1.95,m.y)*smoothstep(2.46,2.2,m.y)));
      float up=side>0. ? late : yours;
      vec2 end=hand(up,breeze*(side>0. ? 7.5 : 8.5));
      d=min(d,min(bar(m,vec2(.2,1.36),end,.055),length(m-end)-.05-.05*up));
      float soft=.015+.012*p.y;
      diffuseColor.a*=dark*(1.-smoothstep(-soft,soft,d))*(1.-.12*smoothstep(0.,2.4,p.y));`);
  });
  const mesh=new THREE.Mesh(shape,look);
  mesh.raycast=()=>{};
  mesh.renderOrder=3;
  mesh.frustumCulled=false;
  mesh.visible=false;
  stage.group.add(mesh);
  return {mood,mesh,
    /** From these feet that way, usually away from the sun. `long` is how many meters of ground lie behind each meter of hiker. */
    lay(x: number,z: number,fx: number,fz: number,long: number,broad: number) {
      for (let i=0;i<at.count;i++) {
        const far=uv.getY(i)*HIGH*long, side=(uv.getX(i)-.5)*1.7*broad, px=x+fx*far+fz*side, pz=z+fz*far-fx*side;
        at.setXYZ(i,px,stage.height(px,pz)+.03,pz);
      }
      at.needsUpdate=true;
    }};
}

export function shadelings(stage: Stage) {
  const {realm,group,height,phone,sound,glance,cast}=stage, each=phone ? 4 : 7, count=2*each+1;
  const crowd=new THREE.InstancedMesh(shape(!phone),ink(),count), mood=new THREE.InstancedBufferAttribute(new Float32Array(3*count),3);
  crowd.geometry.setAttribute("mood",mood);
  crowd.name="shadeling";
  crowd.frustumCulled=false;
  crowd.receiveShadow=true;
  group.add(crowd);
  /** What is large enough to have a shadow that somebody could live in: how far behind its middle that begins. */
  const shady=realm.things.filter(one=>["sail-tree","red-rock","stone","ice","ice-tree"].includes(one.kind)).flatMap(({kind,at})=>at.filter(([,,,size])=>kind!=="stone" || size>.9).map(([x,z,,size])=>({x,z,behind:kind==="sail-tree" ? .45*size : .95*size})));
  const all: One[]=[];
  TROUPES.forEach((_,troupe)=>{ for (let k=0;k<each;k++) all.push({troupe,k,n:Math.floor(99*speck(k,troupe)),from:new THREE.Vector3(),at:new THREE.Vector3(NaN),seat:{on:"pacer",x:SEATS[k]![0],z:SEATS[k]![1]},left:9*speck(k,troupe+5),run:0,beat:0,size:1}); });
  const matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), to=new THREE.Vector3(), size=new THREE.Vector3();
  const faces=new Float32Array(count), you=new THREE.Vector3(NaN), guest=friends(stage);
  let stood=0, wasIn=false, hops=0;

  /** Where a seat is now. */
  const where=(seat: Seat,troupe: number,now: Now,into: THREE.Vector3)=>{
    let {x,z}=seat;
    if (seat.on==="pacer") {
      const [px,pz,way]=now.there.creatures[TROUPES[troupe]![1]] ?? [0,1e5,0], sin=Math.sin(way), cos=Math.cos(way);
      x=px+seat.x*cos+seat.z*sin; z=pz-seat.x*sin+seat.z*cos;
    } else if (seat.on==="you") { x+=you.x; z+=you.z; }
    return into.set(x,height(x,z),z);
  };
  /** Another shadow, for a reason or for none. */
  const next=(one: One,now: Now,hide: boolean): Seat=>{
    one.n++;
    const [px,pz]=now.there.creatures[TROUPES[one.troupe]![1]] ?? [0,1e5];
    if (!hide && speck(one.n,one.k*7+one.troupe)<.55) {
      const near=shady.filter(({x,z})=>Math.hypot(x-px,z-pz)<17 && Math.hypot(x-you.x,z-you.z)>3.5), spot=near[Math.floor(near.length*speck(one.k,one.n))];
      if (spot) { const out=spot.behind+.35+.8*speck(one.n,3), aside=.6*(speck(one.n,8)-.5); return {on:"ground",x:spot.x+AWAY.x*out-AWAY.y*aside,z:spot.z+AWAY.y*out+AWAY.x*aside}; }
    }
    const seat=SEATS[Math.floor(SEATS.length*speck(one.n,one.k+20))]!;
    return {on:"pacer",x:seat[0]+.4*(speck(one.n,1)-.5),z:seat[1]+.5*(speck(one.n,2)-.5)};
  };

  return (now: Now)=>{
    const {there,dt,time,still}=now, moved=Number.isNaN(you.x) ? 0 : Math.hypot(now.you.x-you.x,now.you.z-you.z)/Math.max(.001,dt);
    you.set(now.you.x,0,now.you.z);
    stood=moved>.35 ? 0 : stood+dt;
    const mine=there.marks.find(mark=>mark.kind==="shadeling" && mark.which===1), since=there.dials[3] ?? -999, hide=since>-SIGNS && since<WHITE;
    const awe=awed(now);
    const near=all.some(one=>{ const [x,z]=there.creatures[TROUPES[one.troupe]![1]] ?? [0,1e5]; return Math.hypot(x-you.x,z-you.z)<75; });
    // The one that dares, if somebody keeps still for it: the nearest.
    const brave=!mine && !hide && stood>1.4 && now.you.role==="hiker" ? all.reduce((best,one)=>one.at.distanceTo(you)<best.at.distanceTo(you) ? one : best,all[0]!) : null;
    all.forEach((one,i)=>{
      const {troupe,k}=one, first=Number.isNaN(one.at.x);
      one.left-=dt;
      where(one.seat,troupe,now,to);
      const away=Math.hypot(one.at.x-you.x,one.at.z-you.z);
      if (first) one.at.copy(to);
      // It has had enough of this one, or somebody comes too near, or somebody keeps so still that it comes to look.
      const flees=away<2.7 && moved>.9 && one.run<.2, dares=one===brave && away<14 && one.seat.on!=="you", back=one.seat.on==="you" && (one!==brave || Boolean(mine));
      if (dt>0 && (one.left<0 || flees || dares || back || hide && one.seat.on!=="pacer")) {
        const joins=mine && mine.value<3 && one.seat.on==="you";
        one.seat=dares ? {on:"you",x:AWAY.x*1.5+.5*AWAY.y,z:AWAY.y*1.5-.5*AWAY.x} : joins ? {on:"you",x:AWAY.x*.5,z:AWAY.y*.5} : next(one,now,hide);
        one.left=joins ? 1.2 : hide ? 4+3*speck(one.n,4) : 2.2+7*speck(one.n,6);
        if (joins) one.size=.99;
        if (away<13) sound.rustle(.16,.028*(1-away/13),1900+500*speck(k,one.n));
        where(one.seat,troupe,now,to);
      }
      const gap=Math.hypot(to.x-one.at.x,to.z-one.at.z), step=still ? gap : Math.min(gap,dt*(gap>1.1 || one.run>.5 && gap>.12 ? RUNS*(.75+.4*speck(k,9)) : 1.35));
      if (gap>.02) { one.at.x+=(to.x-one.at.x)*step/gap; one.at.z+=(to.z-one.at.z)*step/gap; }
      const fast=still ? 0 : rise(1.6,5,step/Math.max(dt,.001));
      one.run+=(fast-one.run)*Math.min(1,dt*14);
      one.beat+=dt*(6+24*one.run);
      one.at.y=height(one.at.x,one.at.z)+.004;
      // The one that moves in gets smaller, and then it is a shadow.
      if (one.size<1) { one.size=Math.max(.02,one.size-dt*1.5); if (one.size<=.02 && one.seat.on!=="you") one.size=1; }
      const heads=one.run>.15 && gap>.05 ? Math.atan2(to.x-one.at.x,to.z-one.at.z) : one.seat.on==="you" || away<6 ? Math.atan2(you.x-one.at.x,you.z-one.at.z) : faces[i]!+.4*dt*Math.sin(time*.7+k*2);
      faces[i]!+=Math.atan2(Math.sin(heads-faces[i]!),Math.cos(heads-faces[i]!))*Math.min(1,dt*(one.run>.15 ? 16 : 5));
      const blink=1-rise(.96,1,Math.sin(time*(.8+.3*speck(k,4))+k*3));
      crowd.setMatrixAt(i,matrix.compose(one.at,turn.setFromAxisAngle(up,toSun(faces[i]!,awe)),size.setScalar((1.05+.35*speck(k,troupe+2))*one.size)));
      mood.setXYZ(i,one.run,one.beat,blink);
    });
    // Yours runs ahead for the last few steps, and sits down beside what it means.
    const shows=there.marks.find(mark=>mark.kind==="points"), close=mine && shows && shows.value<9 ? rise(9,7.5,shows.value) : 0;
    hops=close ? hops+dt : 0;
    if (close && shows) {
      const x=shows.x+.75*AWAY.x, z=shows.z+.75*AWAY.y, jump=still ? 0 : Math.max(0,Math.sin(hops*6.5))*rise(.2,.5,Math.sin(hops*1.3));
      crowd.setMatrixAt(count-1,matrix.compose(to.set(x,height(x,z)+.16*jump,z),turn.setFromAxisAngle(up,Math.atan2(you.x-x,you.z-z)),size.setScalar(1.25*close)));
      mood.setXYZ(count-1,.25*jump,hops*8,1);
    } else crowd.setMatrixAt(count-1,matrix.makeScale(0,0,0));
    if (Boolean(mine)!==wasIn) { wasIn=Boolean(mine); if (wasIn) { sound.tone(880,.12,.04,"sine",1240); sound.tone(1320,.2,.03,"sine",1180,.13); } }
    crowd.visible=near || close>0;
    crowd.instanceMatrix.needsUpdate=mood.needsUpdate=true;
    guest(now,close);
  };

  /** The shadow of everybody who has one of them in it. */
  function friends({group,height}: Stage) {
    const MOST=4, unseen=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
    const pale=new THREE.MeshBasicMaterial({color:0xffe9b8,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}), dark=new THREE.MeshBasicMaterial({color:0x08050c,transparent:true,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
    /** An arm on the ground, one meter long, with one finger out. */
    const arm=(()=>{ const at=[[-.055,0],[-.05,.72],[-.085,.76],[-.08,.84],[-.032,.86],[-.022,1.04],[0,1.07],[.022,1.04],[.03,.86],[.075,.82],[.07,.75],[.05,.72],[.055,0]] as const, flat=new THREE.Shape(at.map(([x,z])=>new THREE.Vector2(x,-z))); return new THREE.ShapeGeometry(flat).rotateX(-Math.PI/2); })();
    const bodies=Array.from({length:MOST},()=>{
      const ears=[-1,1].map(side=>{ const ear=new THREE.Mesh(new THREE.SphereGeometry(.05,8,10).scale(1,5.6,1).translate(0,.27,0),unseen); ear.position.set(side*.075,1.7,0); ear.castShadow=true; ear.raycast=()=>{}; return ear; });
      const eyes=[-1,1].map(()=>{ const eye=new THREE.Mesh(new THREE.CircleGeometry(.032,14).rotateX(-Math.PI/2),pale); eye.renderOrder=4; eye.raycast=()=>{}; return eye; });
      const points=new THREE.Mesh(arm,dark), head=new THREE.Group();
      points.renderOrder=3;
      points.raycast=()=>{};
      head.add(...ears);
      group.add(head,points,...eyes);
      return {head,ears,eyes,points,shade:silhouette(stage),at:new THREE.Vector3(NaN),look:0,way:NaN};
    });
    // The other hand, for a wave that comes late: only its shadow can be seen.
    const waves=new THREE.Group(), hand=new THREE.Group();
    const cast_=(shape: THREE.BufferGeometry,parent: THREE.Object3D)=>{ const part=new THREE.Mesh(shape,unseen); part.castShadow=true; part.raycast=()=>{}; parent.add(part); };
    cast_(new THREE.CapsuleGeometry(.05,.62,4,8).translate(0,.33,0),hand);
    cast_(new THREE.SphereGeometry(.085,10,8).scale(1,1,.6).translate(0,.72,0),hand);
    for (let i=0;i<4;i++) cast_(new THREE.CapsuleGeometry(.018,.1,3,6).rotateZ(.32*(1.5-i)).translate(.055*(i-1.5),.83,0),hand);
    hand.position.set(.24,1.38,0);
    waves.add(hand);
    waves.visible=false;
    group.add(waves);
    const cue=cues();
    return (now: Now,close: number)=>{
      const {there,time,dt}=now, all=there.marks.filter(mark=>mark.kind==="shadeling").sort((a,b)=>b.which-a.which);
      const {meters,high: sun}=daylight(now,realm.camp.x), high=lightHigh(sun), lit=rise(-70,-25,meters), shows=there.marks.find(mark=>mark.kind==="points");
      const scene=playing(now,"late-wave");
      bodies.forEach((one,i)=>{
        const mark=all[i], {head,ears,eyes,points,at,shade}=one;
        head.visible=points.visible=shade.mesh.visible=Boolean(mark);
        for (const eye of eyes) eye.visible=Boolean(mark);
        if (!mark) { at.x=one.way=NaN; return; }
        const own=mark.which===1, x=own ? now.you.x : mark.x, z=own ? now.you.z : mark.z;
        if (Number.isNaN(at.x)) at.set(x,0,z);
        at.x+=(x-at.x)*(own ? 1 : Math.min(1,dt*8)); at.z+=(z-at.z)*(own ? 1 : Math.min(1,dt*8));
        const crouch=own && now.you.stance==="crouch" ? .62 : 1, grown=rise(0,1.2,mark.value), floor=height(at.x,at.z);
        head.position.set(at.x,floor-1.7*(1-crouch),at.z);
        head.rotation.y=Math.atan2(AWAY.x,AWAY.y);
        ears.forEach((ear,k)=>{ const side=k ? 1 : -1; ear.scale.setScalar(grown); ear.rotation.set(.12*Math.sin(time*1.1+k),0,-side*(.16+.3*rise(.85,1,Math.sin(time*.9+2*k))*Math.abs(Math.sin(time*9)))); });
        // Where the head of the shadow is. In the dark nobody has one: there it lies close to the feet, and turns to whatever it means.
        const long=THREE.MathUtils.lerp(.62,THREE.MathUtils.lerp(1.9,1/Math.tan(high),rise(40,110,meters)),lit), far=1.62*crouch*long, points_=own && shows && close<.5 ? shows : null;
        const goal=points_ && lit<.4 ? Math.atan2(points_.x-at.x,points_.z-at.z) : Math.atan2(AWAY.x,AWAY.y);
        if (Number.isNaN(one.way)) one.way=goal;
        one.way+=Math.atan2(Math.sin(goal-one.way),Math.cos(goal-one.way))*Math.min(1,dt*3);
        const fx=Math.sin(one.way), fz=Math.cos(one.way), wide=THREE.MathUtils.lerp(1.8,1,rise(40,110,meters)), broad=THREE.MathUtils.lerp(1.6,1,rise(40,110,meters));
        const blink=1-rise(.97,1,Math.sin(time*.83+i)), tall=THREE.MathUtils.lerp(1.2,Math.min(2.6,1/Math.sin(high)*.55),lit);
        eyes.forEach((eye,k)=>{
          const side=(k ? 1 : -1)*.062*broad, ex=at.x+fx*far-fz*side, ez=at.z+fz*far+fx*side;
          eye.position.set(ex,height(ex,ez)+.03,ez);
          eye.rotation.y=Math.atan2(fx,fz);
          eye.scale.set(grown*wide,1,grown*tall*wide*Math.max(.1,blink));
        });
        const seen=1-rise(60,130,meters);
        shade.mesh.visible=seen>.02;
        if (shade.mesh.visible) {
          const waved=scene && (own ? scene.mine : !scene.mine && Math.hypot(scene.x-at.x,scene.z-at.z)<4) ? scene : null, {mood}=shade;
          shade.lay(at.x,at.z,fx,fz,long,broad);
          mood.ears.value=grown; mood.stoop.value=crouch; mood.breeze.value=time;
          mood.dark.value=THREE.MathUtils.lerp(.92,.7,rise(20,90,meters))*seen*Math.max(.35,grown);
          mood.late.value=waved ? waved.through("late",.5)*waved.ending(1.6) : 0;
          mood.yours.value=waved ? rise(0,.35,waved.age)*(1-rise(1.9,2.4,waved.age)) : 0;
        }
        // The arm grows out of the side of the shadow, toward whatever it means, and beckons.
        points.visible=Boolean(points_) && lit>.05 && !scene;
        if (points_) {
          const from=1.18*crouch*long, px=at.x+AWAY.x*from, pz=at.z+AWAY.y*from, toward=Math.atan2(points_.x-px,points_.z-pz);
          one.look+=Math.atan2(Math.sin(toward-one.look),Math.cos(toward-one.look))*Math.min(1,dt*5);
          points.position.set(px,height(px,pz)+.025,pz);
          points.rotation.y=one.look;
          points.scale.set(1.5,1,(1.7+.22*Math.sin(time*3.2))*grown);
          dark.opacity=.62*lit;
        }
      });
      // ---- The wave ----
      waves.visible=Boolean(scene);
      // From behind, somewhat to the side and from above: else their own legs hide the shadow.
      cue(scene,"waves",()=>{ if (!scene?.mine) return; const tall=innerHeight>innerWidth; glance(Math.atan2(-AWAY.x,-AWAY.y)+(tall ? .3 : .6),tall ? -.75 : -.5,.12); },.02);
      cue(scene,"late",()=>{ sound.tone(520,.14,.04,"sine",700); sound.tone(700,.2,.035,"sine",560,.17); });
      if (scene) {
        const who=scene.mine ? now.you : (now.view.hikers ?? []).reduce<{ id: string; x: number; z: number } | null>((best,one)=>!best || Math.hypot(one.x-scene.x,one.z-scene.z)<Math.hypot(best.x-scene.x,best.z-scene.z) ? one : best,null);
        if (!who) { waves.visible=false; return; }
        const yours=rise(0,.35,scene.age)*(1-rise(1.9,2.4,scene.age)), late=scene.through("late",.5)*scene.ending(1.6), sway=.34*Math.sin(time*7.5);
        cast.push({id:who.id,faces:{x:who.x+AWAY.x*9,z:who.z+AWAY.y*9},...(yours>.01 ? {hand:{x:-.44-.16*Math.sin(scene.age*8.5),y:1.86,z:.12},steady:yours} : {})});
        waves.position.set(who.x,height(who.x,who.z),who.z);
        waves.rotation.y=Math.atan2(AWAY.x,AWAY.y);
        // It comes up slowly, on the wrong side, and is proud of itself.
        hand.rotation.z=THREE.MathUtils.lerp(-2.7,-.42+(now.still ? 0 : sway),late);
      }
    };
  }
}
