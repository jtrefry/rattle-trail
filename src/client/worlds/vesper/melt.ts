// SPDX-License-Identifier: MIT

// Where a snake of the dark side lies, the frost has gone: a round of wet, dark
// ground with the sky in it, a rim where the water froze again, and a little
// steam. It leaves one wherever it has rested, so whoever sees a row of them
// knows that somebody warm came this way, and which way it went.
import * as THREE from "three";
import { AIR, HEAVEN } from "../haze.ts";
import { speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";

const RINGS=5, ROUND=26;
/** How wide a thaw gets, in meters, how many seconds that takes, and how long it takes to freeze over again. */
const WIDE=1.55, THAWS=7, FREEZES=75;
/** Puffs of steam over one thaw, and how high they go, in meters. */
const PUFFS=5, HIGH=1.5;

interface Thaw { x: number; z: number; /** From 0 to 1. */ open: number; seed: number; size: number; warm: boolean }

function round(sun: { value: number }) {
  const shape=new THREE.BufferGeometry(), at=new THREE.BufferAttribute(new Float32Array(3*(RINGS*ROUND+1)),3), flat=new Float32Array(2*(RINGS*ROUND+1)), faces: number[]=[];
  for (let r=0;r<RINGS;r++) for (let i=0;i<ROUND;i++) {
    const k=1+r*ROUND+i, next=1+r*ROUND+(i+1)%ROUND, turn=2*Math.PI*i/ROUND, out=((r+1)/RINGS)**.8;
    flat.set([out*Math.sin(turn),out*Math.cos(turn)],2*k);
    if (r) faces.push(k-ROUND,k,next-ROUND, next-ROUND,k,next); else faces.push(0,k,next);
  }
  shape.setAttribute("position",at);
  shape.setAttribute("flat_",new THREE.BufferAttribute(flat,2));
  shape.setIndex(faces);
  const open={value:0}, seed={value:0};
  const mesh=new THREE.Mesh(shape,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    uniforms:{...AIR,open,seed,sun},
    vertexShader:"attribute vec2 flat_; varying vec2 v; varying vec3 ray; void main(){ v=flat_; vec4 w=modelMatrix*vec4(position,1.); ray=w.xyz-cameraPosition; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader:`uniform float open,seed,sun; varying vec2 v; varying vec3 ray; ${HEAVEN}
      float chance(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float cloudy(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(chance(i),chance(i+vec2(1.,0.)),f.x),mix(chance(i+vec2(0.,1.)),chance(i+1.),f.x),f.y); }
      void main(){
        float far=length(ray), wavy=cloudy(v*3.1+seed)*.6+cloudy(v*8.+seed)*.4, r=length(v)/(.74+.3*wavy)/max(.05,open);
        float wet=1.-smoothstep(.82,.9,r), rim=smoothstep(.8,.9,r)*(1.-smoothstep(.98,1.18,r));
        // Ground that drinks: some of it is a puddle, and some is only dark.
        float puddle=wet*smoothstep(.42,.56,cloudy(v*4.3+seed*3.)+.25*(1.-r)), grain=cloudy(v*34.+seed);
        vec3 way=normalize(ray), up=normalize(vec3(.05*(cloudy(v*13.)-.5),1.,.05*(cloudy(v.yx*13.)-.5))), back=reflect(way,up);
        back.y=abs(back.y);
        float skim=.06+.94*pow(1.-max(0.,-way.y),4.);
        vec3 earth=vec3(.022,.019,.024)*(.6+.9*grain)*(.35+sun), sky=heaven(normalize(back));
        vec3 color=mix(earth,sky,puddle*min(1.,skim*1.5+.05));
        // The frost has some light of its own from the stars, so that the ring shows in the dark too.
        float needles=smoothstep(.45,.9,cloudy(vec2(atan(v.x,v.y)*26.,r*9.)+seed));
        color=mix(color,vec3(.62,.76,.95)*(.16+.6*sun)*(.7+.7*needles)+.25*airTop,rim);
        float much=max(wet*(.82+.12*puddle),rim*(.45+.5*needles));
        gl_FragColor=vec4(color,much*(1.-smoothstep(34.,52.,far)));
        if (gl_FragColor.a<.01) discard;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name="thaw";
  mesh.frustumCulled=false;
  mesh.renderOrder=1;
  mesh.raycast=()=>{};
  return {mesh,open,seed,lay(one: Thaw,height: Stage["height"]) {
    mesh.position.set(one.x,0,one.z);
    for (let k=0;k<at.count;k++) {
      const x=flat[2*k]!*WIDE*one.size*1.25, z=flat[2*k+1]!*WIDE*one.size*1.25;
      at.setXYZ(k,x,height(one.x+x,one.z+z)+.028,z);
    }
    at.needsUpdate=true;
    seed.value=one.seed;
  }};
}

/** Steam: soft puffs that rise, and lean with the wind. The card moves them. */
function steam(count: number,sun: { value: number }) {
  const shape=new THREE.InstancedBufferGeometry(), numbers=new THREE.InstancedBufferAttribute(new Float32Array(4*count*PUFFS),4).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute("position",new THREE.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));
  shape.setIndex([0,1,2, 0,2,3]);
  shape.setAttribute("puff",numbers);
  shape.instanceCount=0;
  const time={value:0};
  const mesh=new THREE.Mesh(shape,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{...AIR,time,sun},
    vertexShader:`attribute vec4 puff; uniform float time; varying vec2 v; varying float much;
      void main(){
        float part=fract(time*.16+puff.w), size=.16+.42*part;
        vec3 at=vec3(puff.x-.55*part*part+.09*sin(puff.w*40.+time),puff.y+.12+${HIGH.toFixed(1)}*part,puff.z+.09*cos(puff.w*31.+time*.8));
        v=position.xy; much=smoothstep(0.,.14,part)*(1.-smoothstep(.35,1.,part));
        vec4 seen=viewMatrix*vec4(at,1.);
        much*=(1.-smoothstep(26.,40.,-seen.z))*smoothstep(.6,1.6,-seen.z);
        seen.xy+=position.xy*size; gl_Position=projectionMatrix*seen;
      }`,
    fragmentShader:`uniform float sun; varying vec2 v; varying float much; ${HEAVEN}
      void main(){ float soft=max(0.,1.-dot(v,v)); gl_FragColor=vec4(mix(airLow,vec3(.55,.62,.75),.5)*(.35+.65*sun)+.05,soft*soft*much*.3);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name="steam";
  mesh.frustumCulled=false;
  mesh.renderOrder=4;
  mesh.raycast=()=>{};
  return {mesh,time,over(thaws: readonly Thaw[],height: Stage["height"]) {
    let k=0;
    for (const one of thaws) if (one.warm && one.open>.3) for (let i=0;i<PUFFS && k<count*PUFFS;i++) {
      const turn=2*Math.PI*speck(i,one.seed), out=.75*one.size*speck(i+5,one.seed);
      const x=one.x+out*Math.sin(turn), z=one.z+out*Math.cos(turn);
      numbers.setXYZW(k++,x,height(x,z),z,.001+.99*speck(i+9,one.seed));
    }
    shape.instanceCount=k;
    numbers.needsUpdate=true;
  }};
}

export function melting({group,height,phone}: Stage) {
  const most=phone ? 5 : 10, sun={value:0}, rounds=Array.from({length:most},()=>round(sun)), thaws: (Thaw | null)[]=Array(most).fill(null), mist=steam(phone ? 2 : 4,sun);
  /** Which thaw each snake lies in, by its id. */
  const lies=new Map<string, Thaw>();
  for (const one of rounds) group.add(one.mesh);
  group.add(mist.mesh);
  /** `day` is from 0 in the dark to 1 in the sun. */
  return ({view,dt,time}: Now,day: number)=>{
    sun.value=day;
    for (const one of thaws) if (one) one.warm=false;
    const here=new Set<string>();
    for (const {id,x,z,stance,finish,carriedBy,size} of view.snakes) {
      if (finish!=="vesper-dark" || carriedBy || stance!=="coil") continue;
      here.add(id);
      let one=lies.get(id);
      if (one && Math.hypot(one.x-x,one.z-z)>.7) { lies.delete(id); one=undefined; }
      if (!one) {
        // One that nobody has seen lie down has lain there all along.
        const old=!thaws.some(other=>other && Math.hypot(other.x-x,other.z-z)<45);
        const seed=1+Math.floor(97*speck(Math.round(x*10),Math.round(z*10)));
        one={x,z,open:old ? 1 : 0,seed,size:Math.min(2.4,Math.sqrt(size ?? 1)),warm:true};
        lies.set(id,one);
        const free=thaws.indexOf(null), slot=free>=0 ? free : thaws.reduce((least,other,i)=>(other!.open<thaws[least]!.open ? i : least),0);
        thaws[slot]=one;
        rounds[slot]!.lay(one,height);
      }
      one.warm=true;
      one.open=Math.min(1,one.open+dt/THAWS);
    }
    for (const id of lies.keys()) if (!here.has(id)) lies.delete(id);
    thaws.forEach((one,i)=>{
      if (one && !one.warm) one.open-=dt/FREEZES;
      if (one && one.open<=0) thaws[i]=null;
      rounds[i]!.mesh.visible=Boolean(thaws[i]);
      rounds[i]!.open.value=one?.open ?? 0;
    });
    mist.time.value=time;
    mist.over(thaws.filter((one): one is Thaw=>one!==null),height);
  };
}
