// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the great events of the far worlds share.
import * as THREE from "three";
import type { Omen } from "../api.ts";
import { speck, underfoot } from "../worlds/painter.ts";
import type { Now, Stage } from "../worlds/painter.ts";
import { swarm } from "../worlds/props.ts";

/** One event on the page. `strong` goes from 0 to 1 as it begins, and back to 0 at its end. */
export type Show=(event: Omen,now: Now,strong: number)=>void;
export type Maker=(stage: Stage)=>Show;

export type Mote=Omen["motes"][number];

/** The nearest copy of a place, in a world that comes round to itself. */
export const nearest=(x: number,by: number)=>underfoot.loops ? x+underfoot.loops*Math.round((by-x)/underfoot.loops) : x;

/** How loud something is from this far away, if it can be heard for `reach` meters. */
export const loudness=(away: number,reach: number)=>Math.max(0,1-away/reach)**2;

export interface One<T> {
  thing: T;
  x: number;
  z: number;
  up: number;
  /** Milliseconds until it lands. */
  wait: number;
  /** Seconds on the page. */
  age: number;
  mote: Mote;
}

/**
 * The moving things of an event. The server says where they are a few times a
 * second, and here they keep going in between.
 */
export function flock<T extends THREE.Object3D>(parent: THREE.Object3D,make: (id: number)=>T) {
  type Moving=One<T> & { vx: number; vz: number; vup: number; since: number };
  const all=new Map<number, Moving>();
  /** Bring them up to date. Returns those that have gone since the last time. */
  return (motes: Mote[],{focus,dt}: Now): { all: One<T>[]; gone: One<T>[] }=>{
    for (const mote of motes) {
      const [id,x0,z,wait,up]=mote, x=nearest(x0,focus.x);
      let one=all.get(id);
      if (!one) {
        const thing=make(id);
        parent.add(thing);
        all.set(id,one={thing,x,z,up,wait,mote,age:0,vx:0,vz:0,vup:0,since:0});
      }
      one.age+=dt;
      one.since+=dt;
      if (one.mote!==mote) {
        const [,,oldZ,,oldUp]=one.mote, oldX=nearest(one.mote[1],focus.x), gap=Math.max(.05,one.since);
        one.vx=(x-oldX)/gap; one.vz=(z-oldZ)/gap; one.vup=(up-oldUp)/gap;
        one.wait=wait;
        one.mote=mote;
        one.since=0;
      }
      const ahead=Math.min(.4,one.since), share=1-Math.exp(-dt*9);
      one.x+=(x+one.vx*ahead-one.x)*share+one.vx*dt*(1-share);
      one.z+=(z+one.vz*ahead-one.z)*share+one.vz*dt*(1-share);
      one.up+=(up+one.vup*ahead-one.up)*share+one.vup*dt*(1-share);
      one.wait-=dt*1000;
    }
    const kept=new Set(motes.map(([id])=>id)), gone: One<T>[]=[];
    for (const [id,one] of all) if (!kept.has(id)) {
      all.delete(id);
      parent.remove(one.thing);
      gone.push(one);
    }
    return {all:[...all.values()],gone};
  };
}

/** Whether this player has done a part of it since the last time. */
export function counter() {
  let was=NaN;
  return ({got,held}: Omen)=>{
    const now=got*100+held, more=now>was;
    was=now;
    return more;
  };
}

const MOST=40;
/** A small burst, where something was caught. */
export function sparks(parent: THREE.Object3D,color: number) {
  const all=swarm(parent,new THREE.OctahedronGeometry(.05),new THREE.MeshBasicMaterial({color,fog:false}),MOST);
  const flying=Array.from({length:MOST},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,left:0}));
  let next=0;
  for (let i=0;i<MOST;i++) all.place(i,0,-90,0,0);
  return {
    burst(x: number,y: number,z: number,many=14) {
      for (let i=0;i<many;i++) {
        const turn=2.4*i, out=1.2+1.6*Math.random();
        flying[next]={x,y,z,vx:out*Math.sin(turn),vy:1.4+2*Math.random(),vz:out*Math.cos(turn),left:.9};
        next=(next+1)%MOST;
      }
    },
    fly(dt: number) {
      flying.forEach((one,i)=>{
        if (one.left<=0) return;
        one.left-=dt;
        one.vy-=4*dt;
        one.x+=one.vx*dt; one.y+=one.vy*dt; one.z+=one.vz*dt;
        all.place(i,one.x,one.y,one.z,Math.max(0,one.left/.9));
      });
    },
  };
}

/** Hundreds of flecks around the player, all going one way for ever. They stand still for anyone who asked for less motion. */
export function flecks(parent: THREE.Object3D,{many,color,size,going,wide,high,wander=.6}: { many: number; color: number; size: number; going: [x: number, y: number, z: number]; wide: number; high: number; wander?: number }) {
  const spots=new Float32Array(3*many);
  for (let i=0;i<many;i++) spots.set([speck(i,1),speck(i,2),speck(i,3)],3*i);
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.BufferAttribute(spots,3));
  const look=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,fog:true,
    uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),time:{value:0},around:{value:new THREE.Vector3()},strong:{value:0},color:{value:new THREE.Color(color)}},
    vertexShader:`uniform float time; uniform vec3 around; varying float clear;
      #include <fog_pars_vertex>
      void main(){
        vec3 box=vec3(${wide.toFixed(1)},${high.toFixed(1)},${wide.toFixed(1)}), went=position+vec3(${going.map(one=>one.toFixed(2)).join()})*time*(.7+.6*fract(position.x*91.))/box;
        went.xz+=${(wander/wide).toFixed(4)}*vec2(sin(time*1.3+position.y*60.),cos(time*1.1+position.x*60.));
        // The box comes along with the player, and what leaves one side comes in at the other.
        vec3 at=vec3(fract(went.x-around.x/box.x)-.5,fract(went.y),fract(went.z-around.z/box.z)-.5);
        clear=smoothstep(.5,.4,max(abs(at.x),abs(at.z)))*smoothstep(0.,.06,at.y)*smoothstep(1.,.8,at.y);
        vec4 mvPosition=viewMatrix*vec4(at*box+vec3(around.x,around.y,around.z),1.);
        gl_Position=projectionMatrix*mvPosition;
        gl_PointSize=clamp(${(size*900).toFixed(1)}/-mvPosition.z,1.5,14.);
        #include <fog_vertex>
      }`,
    fragmentShader:`uniform vec3 color; uniform float strong; varying float clear;
      #include <fog_pars_fragment>
      void main(){
        float off=length(gl_PointCoord-.5);
        gl_FragColor=vec4(color,strong*clear*smoothstep(.5,.2,off));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const points=new THREE.Points(shape,look);
  points.frustumCulled=false;
  parent.add(points);
  return ({focus,time}: Now,ground: number,strong: number)=>{
    look.uniforms.time!.value=time;
    look.uniforms.strong!.value=strong;
    (look.uniforms.around!.value as THREE.Vector3).set(focus.x,ground,focus.z);
  };
}

/** Light that stands on the ground, to be seen from far away. It is brightest below, and has no edges. `top` is how wide it is there. */
export function pillar(color: number,wide: number,high: number,top=wide) {
  const look=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{color:{value:new THREE.Color(color)},strong:{value:0}},
    vertexShader:`varying vec3 side,seen; varying float up;
      void main(){
        vec4 at=modelViewMatrix*vec4(position,1.);
        side=normalMatrix*normal; seen=-at.xyz; up=uv.y;
        gl_Position=projectionMatrix*at;
      }`,
    fragmentShader:`uniform vec3 color; uniform float strong; varying vec3 side,seen; varying float up;
      void main(){
        gl_FragColor=vec4(color,strong*pow(1.-up,1.7)*pow(max(0.,dot(normalize(side),normalize(seen))),1.6));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(top,wide,high,28,1,true).translate(0,high/2,0),look);
  return {mesh,shine(strong: number) { look.uniforms.strong!.value=strong; mesh.visible=strong>.01; },tint(to: number) { (look.uniforms.color!.value as THREE.Color).set(to); }};
}

/** A flat round that lies on uneven ground, in rings of points. `shade` colors a point: how far out it is from 0 to 1, and how clear. */
export function patch(height: Stage["height"],wide: number,shade: (out: number,turn: number)=>[color: THREE.Color, clear: number],lift=.05) {
  const RINGS=14, ROUND=44, shape=new THREE.BufferGeometry(), shades: number[]=[], faces: number[]=[];
  for (let i=0;i<=RINGS;i++) for (let k=0;k<=ROUND;k++) {
    const [color,clear]=shade(i/RINGS,2*Math.PI*k/ROUND);
    shades.push(color.r,color.g,color.b,clear);
    if (i<RINGS && k<ROUND) { const a=i*(ROUND+1)+k, b=a+ROUND+1; faces.push(a,b,a+1, b,b+1,a+1); }
  }
  shape.setAttribute("position",new THREE.BufferAttribute(new Float32Array(3*(RINGS+1)*(ROUND+1)),3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,4));
  shape.setIndex(faces);
  const mesh=new THREE.Mesh(shape,new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.95,polygonOffset:true,polygonOffsetFactor:-2}));
  mesh.frustumCulled=false;
  mesh.receiveShadow=true;
  return {mesh,lay(x: number,z: number) {
    const spots=shape.attributes.position as THREE.BufferAttribute;
    for (let i=0;i<=RINGS;i++) for (let k=0;k<=ROUND;k++) {
      const turn=2*Math.PI*k/ROUND, out=wide*i/RINGS, px=x+out*Math.sin(turn), pz=z+out*Math.cos(turn);
      spots.setXYZ(i*(ROUND+1)+k,px,height(px,pz)+lift,pz);
    }
    spots.needsUpdate=true;
    shape.computeVertexNormals();
  }};
}
