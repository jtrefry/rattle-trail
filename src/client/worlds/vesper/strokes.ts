// SPDX-License-Identifier: MIT

// The tracks of the snakes of the sun side: a row of slanted strokes that do
// not touch, each as long as the snake, with a hook where its head came down.
// `sidewind.ts` says where each new one is, and they stay for some minutes.
// Between two shades there are always some of those that went before, so
// whoever knows how to read sand knows who lives here before they meet them.
import * as THREE from "three";
import { speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { AIR } from "../haze.ts";
import { strokes } from "./sidewind.ts";
import type { Stroke } from "./sidewind.ts";

/** Pieces along one stroke, and points across it: the edges of the heap, and the middle. */
const ALONG=12, ACROSS=3;
/** A stroke begins to go after this many seconds, and is gone after this many more. */
const STAYS=240, GOES=120;
/** The heap reaches this many times as far as the snake is wide. */
const HEAP=1.15;
/** How far the hook turns, and over how many meters. */
const HOOK=1.1, BENDS=.5;

type Laid=Pick<Stroke,"x" | "z" | "dx" | "dz" | "long" | "wide"> & { age: number };

/** Strips of ground, each with its own stroke in it. */
function strips(most: number,height: Stage["height"],middle: number,sun: { value: THREE.Vector3 }) {
  const points=most*(ALONG+1)*ACROSS, numbers=(size: number)=>new THREE.BufferAttribute(new Float32Array(points*size),size).setUsage(THREE.DynamicDrawUsage);
  const shape=new THREE.BufferGeometry(), spots=numbers(3), marks=numbers(4), sides=numbers(3), faces: number[]=[];
  for (let s=0;s<most;s++) for (let i=0;i<ALONG;i++) for (let j=0;j<ACROSS-1;j++) {
    const a=(s*(ALONG+1)+i)*ACROSS+j, b=a+ACROSS;
    faces.push(a,b,a+1, a+1,b,b+1);
  }
  shape.setAttribute("position",spots);
  // How far along it and across it, how much of it is laid, and how old it is.
  shape.setAttribute("mark",marks);
  shape.setAttribute("side",sides);
  shape.setIndex(faces);
  shape.setDrawRange(0,0);
  const mesh=new THREE.Mesh(shape,look(sun));
  mesh.position.x=middle;
  mesh.name="strokes";
  mesh.frustumCulled=false;
  mesh.renderOrder=2;
  mesh.raycast=()=>{};
  /** Lay one in a slot. `side` is where its hook turns to. */
  function lay(slot: number,one: Laid,laid: number,hook: number) {
    let x=one.x, z=one.z, far=0;
    const yaw=Math.atan2(one.dx,one.dz), first=slot*(ALONG+1)*ACROSS;
    // The hook comes before the line, where the neck came down and turned.
    const bend=(at: number)=>hook*HOOK*(1-THREE.MathUtils.smoothstep(at,0,BENDS));
    for (let i=0;i<=ALONG;i++) {
      const at=one.long*(i/ALONG)**1.35, way=yaw+bend((at+far)/2);
      x+=Math.sin(way)*(at-far); z+=Math.cos(way)*(at-far); far=at;
      const turn=yaw+bend(at), sx=Math.cos(turn), sz=-Math.sin(turn), half=one.wide*HEAP;
      for (let j=0;j<ACROSS;j++) {
        const across=j-1, px=x+sx*across*half, pz=z+sz*across*half, k=first+i*ACROSS+j;
        spots.setXYZ(k,px-middle,height(px,pz)+.022,pz);
        marks.setXYZW(k,at,across,laid,one.age);
        sides.setXYZ(k,sx,sz,one.long);
      }
    }
  }
  return {mesh,lay,
    /** Only what changes from frame to frame: how much of it is laid, and its age. */
    grow(slot: number,laid: number,age: number) {
      const first=slot*(ALONG+1)*ACROSS;
      for (let k=first;k<first+(ALONG+1)*ACROSS;k++) { marks.setZ(k,laid); marks.setW(k,age); }
    },
    /** Send what changed to the card. */
    sent(count: number,all: boolean) {
      marks.needsUpdate=true;
      if (all) spots.needsUpdate=sides.needsUpdate=true;
      shape.setDrawRange(0,count*ALONG*(ACROSS-1)*6);
    }};
}

/** It makes the ground under it darker or lighter, whatever that is and however little light there is: half gray leaves it as it was. */
function look(sun: { value: THREE.Vector3 }) {
  return new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.DstColorFactor,blendDst:THREE.SrcColorFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
    uniforms:{sun},
    vertexShader:`attribute vec4 mark; attribute vec3 side; varying vec4 at; varying vec3 aside; varying float far;
      void main(){ at=mark; aside=side; vec4 seen=modelViewMatrix*vec4(position,1.); far=length(seen.xyz); gl_Position=projectionMatrix*seen; }`,
    fragmentShader:`uniform vec3 sun; varying vec4 at; varying vec3 aside; varying float far;
      float chance(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float cloudy(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(chance(i),chance(i+vec2(1.,0.)),f.x),mix(chance(i+vec2(0.,1.)),chance(i+1.),f.x),f.y); }
      void main(){
        float grain=cloudy(vec2(at.x*26.,at.y*5.)), r=abs(at.y)+.10*(cloudy(vec2(at.x*5.,at.y*2.+7.))-.5);
        // The furrow, the scales of its belly across it, and the sand that was pushed up beside it.
        float furrow=1.-smoothstep(.42,.62,r), heap=smoothstep(.5,.68,r)*(1.-smoothstep(.74,1.,r)), scales=.5+.5*sin(at.x*120.);
        // Each side leans, so one is in the light and one is in the dark, and they change places in the heap.
        float leans=sign(at.y)*(heap*clamp((r-.68)*8.,-1.,1.)-1.1*smoothstep(.12,.5,r)*furrow), lit=leans*dot(normalize(sun.xz+1e-4),aside.xy);
        float shade=-.27*furrow-.06*furrow*scales+.12*heap+.24*lit+.09*(grain-.5)*(furrow+heap);
        float ends=smoothstep(0.,.12,at.x)*(1.-smoothstep(aside.z-.5,aside.z,at.x)), laid=1.-smoothstep(at.z-.12,at.z,at.x);
        shade*=ends*laid*(1.-smoothstep(${STAYS}.,${STAYS+GOES}.,at.w))*(1.-smoothstep(40.,62.,far));
        gl_FragColor=vec4(vec3(clamp(.5+shade,.12,.9)),1.);
      }`,
  });
}

/** Old strokes across the trail, from one shade to the other. The server says how far apart they are, and which way. */
function before(ways: readonly (readonly number[])[]) {
  const out: Laid[]=[];
  for (const [k,[x=0,z=0,,long=0,turn=0]] of ways.entries()) for (const [n,side] of [-1,1].entries()) {
    const sin=Math.sin(turn), cos=Math.cos(turn), aside=(n ? 1 : -1)*(.8+speck(k,n+3)), slant=turn+side*.96;
    for (let far=1.4+speck(k,n);far<long-1;far+=1.75) {
      // The wind has taken some of them.
      if (speck(k*31+n,Math.round(far*9))<.16) continue;
      const along=far-long/2;
      out.push({x:x+sin*along+cos*aside-side*1.2*cos,z:z+cos*along-sin*aside+side*1.2*sin,dx:Math.sin(slant),dz:Math.cos(slant),long:2.7,wide:.15,age:STAYS+GOES*(.2+.45*speck(k,Math.round(far*7)))});
    }
  }
  return out;
}

export function tracks({group,realm,height,phone}: Stage) {
  const middle=realm.camp.x, most=phone ? 28 : 64, old=before(realm.things.filter(one=>one.kind==="snake-way").flatMap(one=>one.at));
  const worn=strips(old.length,height,middle,AIR.airSun), fresh=strips(most,height,middle,AIR.airSun);
  old.forEach((one,i)=>worn.lay(i,one,one.long,speck(i,2)<.5 ? 1 : -1));
  worn.sent(old.length,true);
  group.add(worn.mesh,fresh.mesh);
  /** Every new stroke gets the slot of the oldest. */
  const slots: (Stroke | null)[]=Array(most).fill(null);
  let done=strokes.count, clock=0;
  const born=new Map<Stroke, number>();
  return ({dt}: Now)=>{
    clock+=dt;
    const first=Math.max(done,strokes.count-strokes.list.length), news=first<strokes.count;
    for (let n=first;n<strokes.count;n++) {
      const one=strokes.list[n-(strokes.count-strokes.list.length)]!, slot=n%most, before=slots[slot];
      if (before) born.delete(before);
      slots[slot]=one;
      born.set(one,clock);
      // The hook turns toward where the snake was going.
      fresh.lay(slot,{...one,age:0},0,one.hook);
    }
    done=strokes.count;
    if (!born.size) return;
    slots.forEach((one,slot)=>{ if (one) fresh.grow(slot,one.laid,clock-born.get(one)!); });
    fresh.sent(most,news);
  };
}
