// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Two things that are heard before they are seen: the frogs of the south pond,
// who stop all at once, and a bell in the Old mine that is answered.
import * as THREE from "three";
import type { Animal } from "procedural-animals";
import { mineAt } from "../../../mines.ts";
import { rise, speck } from "../painter.ts";
import { playing } from "../scene.ts";
import type { Build } from "./setting.ts";
import { visitor } from "./visitor.ts";

/**
 * The woods draw the bullfrogs, on their stones. Here is what they do in the
 * third part of their page. All of that hangs on the first of them.
 */
export const bullfrog: Build=(at,setting)=>{
  const {home,forest,sound}=setting, object=new THREE.Group();
  const [x,z]=home.things.find(({kind})=>kind==="bullfrog")!.at[0]!;
  if (Math.hypot(x!-at.x,z!-at.z)>.1) return {object};
  const all=forest.frogs.filter(frog=>Math.hypot(frog.x-20,frog.z-58)<9), told=new WeakSet<Animal>();
  // The snake that they have all noticed. It goes along the bank and is not proud of it.
  const snake=visitor(setting,{markSeed:88,build:"heavy"},{size:.95,floor:setting.ground});
  // Ripples from each frog as it calls, and none when it does not.
  const rings=all.flatMap((frog,i)=>[0,1].map(k=>{
    const ring=new THREE.Mesh(new THREE.RingGeometry(.93,1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xd6e8e4,transparent:true,depthWrite:false}));
    ring.position.set(frog.x-at.x,frog.y-at.y-.035,frog.z-at.z);
    object.add(ring);
    return {ring,frog:i,k};
  }));
  let next=[0,.5], croaked=0;
  return {object,reach:34,leave:()=>snake.hide(),move(now) {
    const scene=playing(now,"frog-3"), calling=scene!==null && scene.since("hush")<0;
    if (now.away<26 && (now.view.sky ?? 0)>.68) snake.ready();
    for (const {ring,frog,k} of rings) {
      const t=((scene?.age ?? 0)*.8+k*.5+frog*.3)%1;
      ring.visible=calling && !now.still;
      ring.scale.setScalar(.35+1.1*t);
      (ring.material as THREE.MeshBasicMaterial).opacity=.4*(1-t);
    }
    if (calling) all.forEach(({animal},i)=>{
      if (animal && !told.has(animal)) { told.add(animal); void animal.play("croak",{loop:true}); }
      if ((next[i]!-=now.dt)>0) return;
      // Jug-o-rum, a third apart from the one across the water.
      next[i]=1.15+.25*speck(croaked++,i);
      const low=i ? 104 : 87, loud=.075*Math.max(.15,1-now.away/30);
      for (const [when,long,up] of [[0,.16,1],[.2,.13,.94],[.36,.42,.84]] as const) { sound.tone(low*up,long,loud,"sawtooth",low*up*.86,when); sound.tone(low*2*up,long,loud*.5,"square",low*1.8*up,when); }
    });
    else if (scene) all.forEach(({animal})=>{ if (animal && told.has(animal)) { animal.stopAction("croak"); told.delete(animal); } });
    if (!scene || scene.since("snake")<0) return snake.hide();
    // Round the north of the water, from the reeds to the log.
    const t=scene.since("snake")/11.5, turn=-2.25+2.7*t, out=6.6+.35*Math.sin(t*22);
    snake.show(20+out*Math.sin(turn),58-out*Math.cos(turn),Math.PI/2-turn+Math.PI/2+.4*Math.cos(t*22),now,{rattling:t>.42 && t<.62});
  }};
};

const RAYS=60, TOGETHER=11, GLINTS=RAYS*TOGETHER;
/** The bell in the tower. The mine draws it, and it swings here. */
export const bell: Build=(at,{scene: world,forest,sound})=>{
  const object=new THREE.Group(), spots=new Float32Array(3*GLINTS), begins=new Float32Array(GLINTS), tints=new Float32Array(3*GLINTS);
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.BufferAttribute(spots,3));
  shape.setAttribute("begins",new THREE.BufferAttribute(begins,1));
  shape.setAttribute("tint",new THREE.BufferAttribute(tints,3));
  const look=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{age:{value:0},fade:{value:1},tall:{value:900}},
    vertexShader:`attribute float begins;attribute vec3 tint;uniform float age,fade,tall;varying vec4 shine;
      void main(){float t=age-begins;float on=t<0.?0.:min(t/.04,1.)*fade*(exp(-t*1.7)+.42*exp(-t*.1)*(.62+.38*sin(t*5.+begins*40.)));shine=vec4(tint,on);
        vec4 seen=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*seen;gl_PointSize=min(90.,tall*(.09+.34*on)/-seen.z);}`,
    fragmentShader:`varying vec4 shine;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);
        float star=exp(-r*r*14.)+.55*exp(-abs(p.x)*26.-p.y*p.y*3.)+.55*exp(-abs(p.y)*26.-p.x*p.x*3.);
        gl_FragColor=vec4(shine.rgb*star*shine.a*1.7*(1.-smoothstep(.8,1.,r)),1.);}`});
  const glints=new THREE.Points(shape,look);
  glints.frustumCulled=false;
  glints.visible=false;
  world.add(glints);
  // D minor, high up, as glass is. Few at first, then all of them, then few.
  const NOTES=[1174.7,1396.9,1568,1760,2093,2349.3,2793.8,3136,3520,4186];
  const notes=Array.from({length:GLINTS},(_,i)=>{ const u=(i+.5)/GLINTS; begins[i]=4+17.5*(u<.5 ? .5*(2*u)**.62 : 1-.5*(2-2*u)**.62); return NOTES[Math.floor(speck(i,3)*NOTES.length)]!; });
  const ray=new THREE.Raycaster(), from=new THREE.Vector3(at.x,at.y+3.2,at.z+2.6), way=new THREE.Vector3(), aside=new THREE.Vector3(), spot=new THREE.Vector3(), color=new THREE.Color(), warm=new THREE.Color(0xffe2a6);
  let laid=0, wait=0, played=GLINTS, rung=false;
  /** To find the rock takes long, so it is done once for each few of them, and long before anybody rings. */
  const lay=()=>{
    // Most of them are down the stair, where whoever pulls the rope looks. The others are all round.
    const down=laid%3>0, turn=down ? Math.PI+.85*(speck(laid,6)-.5) : laid*2.39996, high=down ? .62*speck(laid,1)-.3 : 1.5*speck(laid,1)-.42;
    way.set(Math.sin(turn),high,Math.cos(turn)).normalize();
    ray.set(from,way); ray.far=60;
    const far=(ray.intersectObject(forest.pickTarget,true)[0]?.distance ?? 24+20*speck(laid,2))*.97;
    aside.set(Math.cos(turn),0,-Math.sin(turn));
    for (let k=0;k<TOGETHER;k++) {
      // Every ring of them is spread over the whole time, so no one place goes first.
      const i=k*RAYS+laid;
      spot.copy(from).addScaledVector(way,far*(1-.4*speck(i,7)**2)).addScaledVector(aside,far*.1*(speck(i,8)-.5)).setY(spot.y+far*.08*(speck(i,9)-.5)).toArray(spots,3*i);
      color.setHSL(.5+.14*speck(i,4),.75,.72).lerp(warm,speck(i,5)<.2 ? .8 : 0).toArray(tints,3*i);
    }
    shape.attributes.position!.needsUpdate=shape.attributes.tint!.needsUpdate=true;
    laid++;
  };
  return {object,reach:80,leave() { glints.visible=false; },move(now) {
    // By day it is only a bell.
    const midnight=playing(now,"midnight"), scene=midnight ?? playing(now,"bell"), hung=forest.pickTarget.getObjectByName("bell");
    const age=scene?.age ?? 99;
    if (hung) { hung.rotation.x=.3*Math.sin(age*2.35+.4)*Math.exp(-age*.2)*(age<20 ? 1 : 0); }
    glints.visible=midnight!==null && mineAt(now.you.x)!==null;
    if (laid<RAYS && now.away<30 && --wait<0) { wait=scene ? 0 : 5; lay(); }
    if (!scene) { rung=false; played=GLINTS; return; }
    if (!rung) {
      rung=true;
      played=begins.findIndex(begin=>begin>age);
      if (played<0) played=GLINTS;
      if (age<2) for (const [i,hz] of [164,329,394,498,693,927].entries()) for (const delay of [0,2.6]) sound.tone(hz,5.2-i*.5,(delay ? .025 : .085)/(1+i),"sine",hz,delay);
    }
    if (!midnight) return;
    look.uniforms.age!.value=age;
    look.uniforms.fade!.value=1-rise(20,27,age);
    // The rock itself shimmers while they ring.
    now.lamp(from.x,from.y,from.z-9,0xa9dcff,9*rise(4,11,age)*(1-rise(18,24,age))*(now.still ? 1 : .85+.15*Math.sin(age*9)*Math.sin(age*5.3)));
    // All of them can be seen, and one in three can be heard: together they are hundreds.
    while (played<GLINTS && begins[played]!<=age) {
      if (played%3) { played++; continue; }
      const far=.35+.65*rise(4,13,age), hz=notes[played]!;
      sound.tone(hz,1.1,.011*far*(.5+speck(played,6)),"sine",hz);
      if (played%9===0) sound.tone(hz*2.76,.5,.0035*far,"sine",hz*2.76);
      played++;
    }
  }};
};
