// SPDX-License-Identifier: MIT

// Skips. On snow in our own mountains there are often thousands of dark dots,
// and each is an animal that jumps: a springtail, smaller than a grain of
// rice. Here they have light in them, so that whoever steps among them sends up
// a shower of sparks. In the Band their cousins live in the straw, and are only
// the color of straw. They land a little way off, and forget about it. Now and
// then, for a whole evening, one row jumps, and then the next, and so a wave of
// small lights runs over the snow from the far dark to where the snow ends.
import * as THREE from "three";
import { phone, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { evening, seconds } from "./evenings.ts";
import type { Passer } from "./passers.ts";

const MOST=phone ? 130 : 320, PULL=7;
/** A wave starts this far east of the middle, runs so many meters each second, and the next one follows so many meters behind. */
const WAVE={from:350,pace:11,gap:85};

export function skips({group,height}: Stage,middle: number) {
  const shape=new THREE.BufferGeometry(), from=new THREE.BufferAttribute(new Float32Array(3*MOST),3), leap=new THREE.BufferAttribute(new Float32Array(4*MOST).fill(-99),4), tone=new THREE.BufferAttribute(new Float32Array(4*MOST),4);
  shape.setAttribute("position",from);
  shape.setAttribute("leap",leap);
  shape.setAttribute("tone",tone);
  const clock={value:0}, high={value:innerHeight};
  const mesh=new THREE.Points(shape,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock,high},
    vertexShader:`attribute vec4 leap,tone;uniform float clock,high;varying vec4 lit;
      void main(){
        float age=clock-leap.w,air=2.*leap.y/${PULL}.,in_=min(age,air);
        vec3 at=position+leap.xyz*in_-vec3(0.,.5*${PULL}.*in_*in_,0.);
        // After it has landed it glows on for a moment, and then nobody can tell where it is.
        lit=vec4(tone.rgb,(1.-smoothstep(air,air+.8,age))*step(0.,age));
        vec4 seen=viewMatrix*vec4(at,1.);
        gl_Position=lit.a>0.?projectionMatrix*seen:vec4(2.,2.,2.,1.);
        gl_PointSize=clamp(high*tone.w/max(.5,-seen.z),1.6,9.);
      }`,
    fragmentShader:`varying vec4 lit;
      void main(){
        float out_=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(lit.rgb,lit.a*smoothstep(1.,.35,out_));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name="skips";
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  group.add(mesh);
  let next=0, rolls=0, idle=0, rows=0;
  const roll=()=>speck(++rolls,17), color=new THREE.Color(), straw=new THREE.Color(0xe8a860), ice=new THREE.Color(0x9fe6ff), rose=new THREE.Color(0xd9b6ff);
  /** One of them goes from here, away from there. */
  function hop(x: number,z: number,away: number,hard: number,cold: number,dark: number,day: number) {
    const turn=away+2.6*(roll()-.5), far=hard*(.5+.9*roll());
    from.setXYZ(next,x,height(x,z)+.03,z);
    leap.setXYZW(next,far*Math.sin(turn),hard*(1.1+.9*roll()),far*Math.cos(turn),clock.value+.06*roll());
    color.copy(straw).multiplyScalar(.25+.75*day).lerp(roll()<.8 ? ice : rose,cold).multiplyScalar(1+1.6*cold*dark);
    tone.setXYZW(next,color.r,color.g,color.b,.014+.012*roll());
    next=(next+1)%MOST;
    from.needsUpdate=leap.needsUpdate=tone.needsUpdate=true;
  }
  return (now: Now,stepped: readonly Passer[],dark: (x: number) => number,empty: (x: number,z: number) => number)=>{
    mesh.visible=!now.still;
    if (now.still) return;
    clock.value+=now.dt;
    high.value=innerHeight;
    const share=(x: number,z: number)=>rise(-215,-170,x-middle)*(1-rise(330,380,x-middle))*(1-empty(x,z));
    for (const one of stepped) {
      if (Math.hypot(one.x-now.focus.x,one.z-now.focus.z)>30) continue;
      const there=share(one.x,one.z), cold=rise(110,190,one.x-middle), night=dark(one.x);
      const many=Math.round(there*(phone ? .6 : 1)*(3+7*cold)*(one.pace>4.6 ? 1.6 : one.low ? .4 : 1));
      for (let i=0;i<many;i++) {
        const turn=6.283*roll(), out=.15+.5*roll(), x=one.x+out*Math.sin(turn)+.08*one.east, z=one.z+out*Math.cos(turn)+.08*one.south;
        hop(x,z,Math.atan2(x-one.x,z-one.z),1.1+.12*one.pace,cold,night,1-night);
      }
    }
    if (evening()==="sparks") {
      const front=middle+WAVE.from-(seconds()*WAVE.pace)%WAVE.gap, k=Math.round((front-now.focus.x)/WAVE.gap);
      for (const line of [front-k*WAVE.gap,front-(k+1)*WAVE.gap]) {
        const off=line-now.focus.x;
        if (Math.abs(off)>30) continue;
        // As many for each meter that it has gone, whatever this page can draw.
        for (rows+=now.dt*(phone ? 60 : 150);rows>1;rows--) {
          const x=line+1.2*roll(), z=now.focus.z+44*(roll()-.5), cold=rise(120,190,x-middle);
          if (roll()<share(x,z)*cold*dark(x)) hop(x,z,-Math.PI/2,.9,1,1.2,0);
        }
      }
    }
    // Now and then one goes for no reason at all.
    if ((idle-=now.dt)<0) {
      idle=.12+.3*roll();
      const turn=6.283*roll(), out=3+11*roll(), x=now.focus.x+out*Math.sin(turn), z=now.focus.z+out*Math.cos(turn), cold=rise(110,190,x-middle);
      if (roll()<share(x,z)*(.35+.65*cold)) hop(x,z,6.283*roll(),1.2,cold,dark(x),1-dark(x));
    }
  };
}
