// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where Vesper ends. In the west there is only light, and in the east the
// ground falls away behind a rise into so much dark that there are stars below
// it. In the north and the south stands a scarp: red in the sun, black at the
// line, and the front of a glacier where it is always night.
//
// That is what everybody sees who has to turn round. Whoever may walk on sees
// the other side of the world behind the rise: see `lets` in `../../far.ts`.
import * as THREE from "three";
import { stony } from "../clad.ts";
import { ragged, SIDES } from "../ends.ts";
import type { Ends, Side } from "../ends.ts";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { icy } from "../front.ts";
import { grain } from "../props.ts";
import { over } from "../../brink.ts";
import { SHEER } from "../vista.ts";

/** The server's middle of Vesper. */
const X=6000;
const GRAY=new THREE.Color(), BURNT=new THREE.Color();
/** How high the scarp stands here. It goes down toward both ends of the world, so that nothing hides the stars, and so that the two fit together. */
const scarp=(side: Side,x: number)=>10*ragged(x,side==="north" ? 3 : 9)*(1-.9*rise(500,600,x-X))*(1-.9*rise(500,610,X-x));
const hot=(x: number)=>1-rise(-210,-120,x-X), cold=(x: number)=>rise(170,240,x-X);

export const ends: Ends={
  rise(side,out,along) {
    // Down over the edge of the world, more steeply with every step.
    if (side==="east") return -Math.min(120,.3*out+out**2/26);
    if (side==="west") return 2.4*rise(0,34,out)*ragged(along,2);
    return scarp(side,along)*rise(15.6,18.6,out);
  },
  rows:[
    // What fell from the scarp lies at its foot.
    {kind:"red-rock",sides:["north","south"],out:5.5,wander:1.8,apart:6.5,sizes:[.5,1.5],wide:1.3,where:x=>.8*(1-cold(x))},
    {kind:"ice",sides:["north","south"],out:5,wander:1.6,apart:6,sizes:[.5,1.3],wide:.9,where:x=>.8*cold(x)*(1-rise(500,570,x-X))},
    // Between two of the sheets of light, or each would cut its shape out of them.
    // Beyond the Furnace Gate there is only light.
    {kind:"red-rock",sides:["west"],out:14,wander:.6,apart:17,sizes:[1.4,2.3],wide:1.5,where:z=>Number(Math.abs(z)>60)},
    {kind:"ice",sides:["east"],out:5,wander:4,apart:8,sizes:[.8,2.1],wide:.9},
  ],
  faces:SIDES.filter(side=>side==="north" || side==="south").flatMap(side=>[
    {
      side,from:X-640,to:X+290,out:9,leans:3.4,high:(x: number)=>scarp(side,x)*(1-cold(x)),cracks:7.5,deep:3.2,beds:5,
      colors:[0xa87868,0xd09880,0xb07c6c,0xf0c0a0,0xc89080],inside:0x4a3034,top:0xffdcc0,seed:side==="north" ? 5 : 12,
      // Red where the sun is on it, and gray where it has never been.
      tone:(x: number,color: THREE.Color)=>{ color.multiply(BURNT.setRGB(1+.5*hot(x),1-.12*hot(x),1-.3*hot(x))).lerp(GRAY.setScalar((color.r+color.g+color.b)/3),.75*(1-hot(x))); },
      look:()=>stony("vesper-rock",{size:3.4,deep:1.4}),
    },
    {
      side,from:X+160,to:X+620,out:8.5,leans:3,high:(x: number)=>1.15*scarp(side,x)*cold(x),cracks:6,deep:4,beds:4,
      colors:[0x3f74b4,0x5c94d0,0x86b6e4,0xb8dcf6],inside:0x1c4a8c,top:0xf2faff,seed:side==="north" ? 7 : 16,
      look:()=>icy(0x3f7d92,.75),
    },
  ]),
  grows:.35,
};

/** The light in the west, and the stars under the east. */
export function brinks({realm,group,sky}: Stage) {
  const [west,east,north,south]=realm.ground as [number, number, number, number];
  // Sheets of light, one behind the other. From far away they are a bright bank, and from near there is nothing else.
  const time={value:0}, glare={value:1}, HIGH=52, long=south-north+4, bank=new THREE.Group();
  const light=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{time,glare,grain:{value:grain()}},
    vertexShader:"varying vec3 at;varying float up;void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;up=uv.y;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:`uniform sampler2D grain;uniform float time,glare;varying vec3 at;varying float up;
      void main(){
        // It boils a little, as air does over a hot stone.
        float boils=texture2D(grain,vec2(at.z*.006+at.x*.13,at.y*.011-time*.006)).r;
        float side=1.-smoothstep(${(long/2-95).toFixed(1)},${(long/2).toFixed(1)},abs(at.z)),away=distance(at,cameraPosition),near=smoothstep(1.,14.,away)*(1.-smoothstep(95.,190.,away));
        // Whoever looks along the sheets would see them all end at one line, so they are thin from there. And the camera draws nothing beyond 199 m here.
        near*=smoothstep(.02,.62,abs(normalize(at-cameraPosition).x));
        gl_FragColor=vec4(1.,.985,.95,glare*near*side*pow(1.-up,1.6)*(.42+.34*boils));
        #include <colorspace_fragment>
      }`,
  });
  for (const out of phone ? [4,9.5,24] : [4,9.5,19,30]) {
    const sheet=new THREE.Mesh(new THREE.PlaneGeometry(long,HIGH).rotateY(Math.PI/2),light);
    sheet.position.set(west-out,HIGH/2-3,(north+south)/2);
    sheet.renderOrder=6;
    bank.add(sheet);
  }
  group.add(bank);

  // Below the edge of the world the sky goes on.
  const MANY=1100, spots=new Float32Array(3*MANY), shades=new Float32Array(3*MANY);
  for (let i=0;i<MANY;i++) {
    // Most of them lie along one band, which goes under.
    const turn=Math.PI/2+2.6*(speck(i,1)-.5), band=.12*(speck(i,6)+speck(i,7)-1)-.55*(turn-Math.PI/2)-.16, y=i%3 && band>-.95 && band<.2 ? band : .06-speck(i,2), wide=Math.sqrt(1-y*y), glow=.25+.75*speck(i,3)**3;
    spots.set([141*wide*Math.sin(turn),141*y,-141*wide*Math.cos(turn)],3*i);
    shades.set([glow*(.82+.18*speck(i,4)),glow*(.88+.1*speck(i,4)),glow*(.86+.14*speck(i,5))],3*i);
  }
  const field=new THREE.BufferGeometry();
  field.setAttribute("position",new THREE.BufferAttribute(spots,3));
  field.setAttribute("color",new THREE.BufferAttribute(shades,3));
  const stars=new THREE.Points(field,new THREE.PointsMaterial({size:1.8,sizeAttenuation:false,vertexColors:true,...SHEER}));
  stars.renderOrder=-16;
  stars.frustumCulled=false;
  sky.add(stars);
  return ({focus,time: seconds,there}: Now,starry: number,day: number)=>{
    time.value=seconds;
    // Whoever has just come over sees it only once the sun has. For whoever may walk back, it opens.
    glare.value=day*(over(there.marks)?.open ? rise(6,36,focus.x-west) : 1);
    bank.visible=focus.x<west+330 && glare.value>.01;
    const near=rise(east-190,east-60,focus.x)*starry;
    stars.visible=near>.01;
    stars.material.opacity=near;
  };
}
/** How much of the far land there is: none of it, where one looks out under it. */
export const landLeft=(x: number)=>1-rise(430,560,x-X);
/** How much of it the glare hides. */
export const landLost=(x: number)=>rise(330,520,X-x);
export const bleached=(x: number,z: number)=>rise(548,640,X-x+8*noise(x/9,z/9));
