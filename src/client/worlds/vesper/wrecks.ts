// SPDX-License-Identifier: MIT

// Old sails, on the way into the desert. The wind took each of them from a tree
// in Sail Wood, carried it toward the sun until it was too heavy, and has been
// putting sand behind it ever since. They stand there like waves that never
// break, and whoever comes from the dark side sees the sun through them.
import * as THREE from "three";
import { rework } from "../../rework.ts";
import { stony } from "../clad.ts";
import { hills, noise, phone, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { limb, put } from "../props.ts";
import { clad, surface } from "../surfaces.ts";
import { cutOut, EDGES, letThrough } from "../thin.ts";
import { WIND, WINDY } from "../wind.ts";
import { bentSail } from "./sails.ts";

/** Where they lie, as in `vesper.rt`: how far east of the middle, how far south, and how large each is. */
const LIE=[[-159,-4.5,1],[-181,23,1.15],[-197,-8,1.2],[-217,19.5,.9],[-243,14,1.1]] as const;
/** How much sand has gathered round them, from 0 to 1. The wind comes from the east, so most of it lies there. */
export const sanded=(east: number,z: number)=>LIE.reduce((most,[x,south,size])=>Math.max(most,1-rise(.45,1.05,Math.hypot((east-x-1.6*size)/(6.5*size),(z-south)/(7*size))+.22*noise(east/2.3,z/2.3))),0);

type Spot=[x: number, y: number, z: number];
interface Wreck { long: number; high: number; curl: number; lean: number; seed: number; which: number }
const WRECKS: Wreck[]=[
  {long:8.6,high:4.3,curl:2.05,lean:.2,seed:3,which:0},
  {long:7.2,high:3.3,curl:2.5,lean:-.15,seed:8,which:2},
  {long:6.2,high:4,curl:1.6,lean:.4,seed:13,which:1},
];

/** Years of sun have taken the black out of it, and years of wind have torn the edge that is free. */
const weathered=()=>clad("vesper-sail-cut","wreck",map=>{
  const leaf=rework(letThrough(cutOut(new THREE.MeshStandardMaterial({map,normalMap:surface("vesper-sail-bump"),normalScale:new THREE.Vector2(1.3,1.3),roughness:.82,...EDGES})),{color:0xff5a22,much:.95,both:.03,round:.35,narrow:4,share:"vesper-sail-share"}),"wreck",shader=>{
  Object.assign(shader.uniforms,WIND,{veins:{value:surface("vesper-sail-share")}});
  shader.vertexShader=`attribute float loose;varying float edge;${WINDY}\n`+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
    edge=loose;
    {
      mat4 stands=modelMatrix;
      #ifdef USE_INSTANCING
        stands=modelMatrix*instanceMatrix;
      #endif
      vec2 root=stands[3].xz,blown=push(root+vec2(0.,position.z));
      float free=loose*loose,shiver=sin(breeze*9.+position.z*3.1)*.5+sin(breeze*13.7+position.z*5.3)*.3;
      transformed.x-=free*(.09*length(blown)+.028*length(blown)*shiver);
      transformed.y+=free*.03*length(blown)*shiver;
    }`);
  shader.fragmentShader="varying float edge;uniform sampler2D veins;\n"+shader.fragmentShader
    .replace("#include <map_fragment>",`#include <map_fragment>
      {
        float vein=texture2D(veins,vMapUv).r,grain=dot(sampledDiffuseColor.rgb,vec3(.4))/max(.05,sampledDiffuseColor.a);
        // Bleached where the sand has rubbed it, and still nearly black along the crest.
        float worn_=.5+.5*sin(vMapUv.y*9.+3.*sin(vMapUv.x*21.)),dark_=smoothstep(.2,.9,edge+.25*worn_);
        diffuseColor.rgb=mix(mix(vec3(.105,.060,.048),vec3(.050,.030,.034),dark_),vec3(.46,.31,.21),clamp(2.4*grain+1.1*vein*vein-.12,0.,1.)*(.5+.5*worn_))*sampledDiffuseColor.a;
        // Tears, from the free edge down along the veins.
        float at_=vMapUv.y*37.,tear=pow(.5+.5*sin(at_+2.*sin(at_*.37)),14.)*(.35+.3*sin(at_*.21)),frayed=.035+.03*sin(vMapUv.y*211.)+.02*sin(vMapUv.y*97.);
        diffuseColor.a*=smoothstep(-.012,.012,1.-frayed-tear-edge);
      }`);
});
  // Its loose edge would be lost if it were made one with the rest.
  leaf.userData.alone=true;
  return leaf;
});

/** It stands across the wind, bent over toward the sun like the crest of a wave. The sand has come as far as its middle. */
export const wreck=(kind: number): Model=>()=>{
  const {long,high,curl,lean,seed,which}=WRECKS[kind]!, one=new THREE.Group();
  /** `out` is from its buried edge to its free one, and `v` from its foot to its tip. */
  const at=(out: number,v: number): Spot=>{
    // From under the sand up its back, over the crest, and down again toward the sun.
    const up=out+.5, ends=1-.5*Math.abs(v-.42)**1.3, turn=curl*rise(.12,1.05,up)*(.75+.25*ends), tall=high*ends, foot=1.25*Math.min(1,up/.3);
    const sag=.16*noise(v*3+seed,up*2)+.05*noise(v*11,up*7+seed), r=tall*.62;
    return [lean*(v-.5)*long*.5+.35*foot-r*(1-Math.cos(turn))+sag,-.55+.42*tall*rise(0,.45,up)+r*Math.sin(turn)+.4*sag,(v-.47)*long+.3*(1-Math.cos(turn))*(v-.5)];
  };
  const across=phone ? 7 : 12, along=phone ? 9 : 16, shape=bentSail(across,along,which,at), loose=new Float32Array(shape.attributes.position!.count);
  for (let i=0;i<loose.length;i++) loose[i]=Math.min(1,shape.attributes.uv!.getX(i)*3-which<.5 ? rise(.5,.0,shape.attributes.uv!.getX(i)*3-which)*1 : 0);
  shape.setAttribute("loose",new THREE.BufferAttribute(loose,1));
  put(one,shape,weathered()).castShadow=true;
  // Its rib, and what is left of the stalk that it broke off from.
  const rib=Array.from({length:7},(_,i): Spot=>{ const [x,y,z]=at(.02,.0+i*.16); return [x+.03,y,z]; }), wood=stony("vesper-bark",{size:.9,color:0xb9aca4});
  put(one,limb([[rib[0]![0]+.25,rib[0]![1]+.12,rib[0]![2]-.75],...rib],.085,.02,phone ? 5 : 8,phone ? 8 : 16),wood);
  // Sand, blown up against its back and running out on both sides.
  const drift=new THREE.PlaneGeometry(1,1,phone ? 10 : 18,phone ? 8 : 14), spots=drift.attributes.position!, uv=drift.attributes.uv!;
  for (let i=0;i<spots.count;i++) {
    const a=2*spots.getX(i), b=2*spots.getY(i), x=a*3+1.25, z=b*long*.7, away=Math.hypot(a*.9,b);
    // Steep where the leaf holds it, and long on the side the wind comes from.
    const y=.36*high*rise(-.5,-.05,a)*(1-rise(.0,1,a))**1.3*(1-rise(.35,1,Math.abs(b)))+.05*hills(x*1.3+seed,z*1.3,2)*(1-rise(.6,1,away));
    spots.setXYZ(i,x,y-.09-.12*rise(.75,1.05,away),z);
    uv.setXY(i,x/2.6+seed*.3,z/2.6);
  }
  drift.computeVertexNormals();
  // A plane faces the camera, and the ground faces up.
  const faces=drift.index!;
  if (drift.attributes.normal!.getY(0)<0) { for (let i=0;i<faces.count;i+=3) { const first=faces.getX(i); faces.setX(i,faces.getX(i+1)); faces.setX(i+1,first); } drift.computeVertexNormals(); }
  put(one,drift,stony("vesper-sand",{size:2.6,roughness:1}));
  return one;
};

/** What the wind does with the edges of them, for whoever stands near: a slow flapping, and a creak. */
export function creaking({realm,sound}: Stage) {
  const all=realm.things.filter(one=>one.kind==="wreck").flatMap(one=>one.at);
  let wait=0, count=0;
  return (now: Now)=>{
    if ((wait-=now.dt)>0) return;
    wait=.12+.5*speck(++count,1);
    let near=99;
    for (const [x,z] of all) near=Math.min(near,Math.hypot(x-now.focus.x,z-now.focus.z));
    if (near>16) return;
    const loud=(1-near/16)**1.5, gust=.5+.5*Math.sin(now.time*.8+count*.1);
    sound.rustle(.09+.1*speck(count,2),.05*loud*gust,480+260*speck(count,3));
    if (speck(count,4)<.06) sound.tone(190+80*speck(count,5),.5,.018*loud,"sawtooth",150);
  };
}
