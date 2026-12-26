// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What goes out in a hand, because there was no jar for it: first its light,
// then its color, and then it is dust. Everybody near can see it go.
import * as THREE from "three";
import { trailTime } from "../clock.ts";
import { drawOn } from "../draw-on.ts";
import { bitsOf } from "./things.ts";

const {smoothstep}=THREE.MathUtils;
/** How long it takes, in milliseconds. */
const LASTS=4200;
const ASH=new THREE.Color(0x57534f);

/** A round light with a soft edge, in any color. */
let light: THREE.Texture | undefined;
function softLight() {
  if (light) return light;
  const canvas=document.createElement("canvas"), pen=drawOn(canvas);
  canvas.width=canvas.height=64;
  const fade=pen.createRadialGradient(32,32,1,32,32,32);
  for (const [part,much] of [[0,.8],[.15,.4],[.45,.1],[1,0]] as const) fade.addColorStop(part,`rgba(255,255,255,${much})`);
  pen.fillStyle=fade;
  pen.fillRect(0,0,64,64);
  return light=new THREE.CanvasTexture(canvas);
}

export interface Fading { id: string; object: THREE.Object3D; show(part: number,time: number,still: boolean): void; free(): void }

/** How much of it is over for somebody, from 0 to 1, or nothing. */
export function fades(slipped: { at: number } | null | undefined): number | null {
  const part=slipped ? (trailTime()-slipped.at)/LASTS : 1;
  return part>=0 && part<1 ? part : null;
}
/** How far a hand is raised to hold it. */
export const cupped=(part: number)=>smoothstep(part,0,.1)*(1-smoothstep(part,.88,1));

/** A few bits of it, for a palm that is at 0. */
export function fading(id: string): Fading {
  const object=new THREE.Group(), {shapes,color}=bitsOf(id), bright=new THREE.Color(color);
  const skin=new THREE.MeshStandardMaterial({color,emissive:color,roughness:.9,side:THREE.DoubleSide});
  const bits=shapes.map(shape=>{ const one=new THREE.Mesh(shape,skin); object.add(one); return one; });
  const round=new THREE.Sprite(new THREE.SpriteMaterial({map:softLight(),color,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));
  round.scale.setScalar(.7);
  round.position.y=.03;
  object.add(round);
  return {id,object,
    show(part,time,still) {
      const flickers=still ? 1 : 1-.4*smoothstep(part,.1,.4)*Math.abs(Math.sin(time*17)*Math.sin(time*7.3));
      const shines=(1-smoothstep(part,.15,.6))*flickers, cold=smoothstep(part,.35,.7), falls=smoothstep(part,.62,1);
      skin.color.lerpColors(bright,ASH,cold);
      skin.emissiveIntensity=1.15*shines;
      round.material.opacity=shines;
      bits.forEach((bit,i)=>{
        // It runs through the fingers, one bit after the other.
        const goes=smoothstep(falls,.12*i/bits.length,.6+.4*i/bits.length);
        bit.position.set(still ? 0 : .03*goes*Math.sin(i*2.4+4*goes),-(still ? 0 : .34)*goes*goes,still ? 0 : .03*goes*Math.cos(i*2.4));
        bit.scale.setScalar(1-goes);
      });
    },
    free() { object.removeFromParent(); for (const {geometry} of bits) geometry.dispose(); skin.dispose(); round.material.dispose(); }};
}
