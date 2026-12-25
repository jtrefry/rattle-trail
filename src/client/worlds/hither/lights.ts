// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Lights that somebody has put on over there, on the other world. Each is a
// lamp in a field, seen from sixty thousand kilometers. A dark edge round each
// keeps it a light, also where it is day.
import * as THREE from "three";
import { SHEER } from "../vista.ts";
import type { Dot } from "./sign.ts";

/** The light of each of the two worlds. */
export const BLUE=0xa9dcff, GOLD=0xffb938;

/** One light: where it is on the page, its color, how large it is, and its turn. */
export interface Lamp { at: Dot; color: number; size?: number; turn: number }

export function fieldOf(lamps: readonly Lamp[],scale: number) {
  const shape=new THREE.BufferGeometry(), color=new THREE.Color();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(lamps.flatMap(({at:[x,y]})=>[scale*x,scale*y,0]),3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(lamps.flatMap(lamp=>color.setHex(lamp.color).toArray()),3));
  shape.setAttribute("how",new THREE.Float32BufferAttribute(lamps.flatMap(({size=1,turn})=>[size,turn]),2));
  const uniforms={tall:{value:900},lit:{value:0},glow:{value:1},time:{value:0}};
  const field=new THREE.Points(shape,new THREE.ShaderMaterial({
    ...SHEER,uniforms,
    vertexShader:`uniform float tall,lit,time;attribute vec3 color;attribute vec2 how;varying vec3 tint;varying float on;
      void main(){
        // It comes on a little too bright, and settles.
        float age=lit-how.y; on=smoothstep(0.,.25,age); float flash=1.+1.3*exp(-3.*max(0.,age))*on;
        tint=color*(.93+.07*sin(time*2.+how.y*2.4));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=tall*.027*how.x*flash*projectionMatrix[1][1]/1.92;
      }`,
    fragmentShader:`uniform float glow;varying vec3 tint;varying float on;
      void main(){
        float d=2.*length(gl_PointCoord-.5); if (d>1. || on<=0.) discard;
        float core=1.-smoothstep(.2,.34,d), halo=pow(1.-d,2.);
        vec3 color=mix(tint*(.4+.6*halo),mix(tint,vec3(1.),.55*(1.-smoothstep(0.,.24,d))),core);
        gl_FragColor=vec4(mix(vec3(.015,.02,.05),color,max(core,.75*halo)),max(core,.62*(1.-smoothstep(.4,1.,d)))*on*glow);
        #include <colorspace_fragment>
      }`,
  }));
  field.renderOrder=-16;
  field.frustumCulled=false;
  field.visible=false;
  field.onBeforeRender=renderer=>{ uniforms.tall.value=renderer.getDrawingBufferSize(size).y; };
  return {object:field,
    /** `lit` is how many turns have come, and `glow` is how bright it all is, from 0 to 1. */
    show(lit: number,glow: number,time: number) {
      field.visible=lit>0 && glow>0;
      uniforms.lit.value=lit; uniforms.glow.value=glow; uniforms.time.value=time;
    }};
}
const size=new THREE.Vector2();

/** One light. Then six. Then a whole field of them, slowly, in rows. How many are on, `age` seconds after the first. */
export function oneThenSix(age: number,all: number,seconds: number) {
  if (age<0) return 0;
  if (age<2.6) return 1;
  if (age<5.4) return 1+5*Math.min(1,(age-2.6)/1.4);
  return 6+(all-6)*Math.min(1,(age-5.4)/(seconds-5.4));
}
