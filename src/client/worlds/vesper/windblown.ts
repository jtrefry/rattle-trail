// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The wind of Vesper always goes from the cold to the hot, because cold air is
// heavy and hot air makes room for it. This is what it carries: sand that runs
// over the ground in the west like thin snakes, spindrift in the east, and in
// between the leaves that the sail trees have let go of.
import * as THREE from "three";
import { rework } from "../../rework.ts";
import { phone, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { clad } from "../surfaces.ts";
import { cutOut, EDGES } from "../thin.ts";
import { gustAt, WIND } from "../wind.ts";
import { X } from "./river.ts";

/** How many ribbons and leaves there are, how long each lives, in seconds, and how far round the player, in meters. */
const RIBBONS=phone ? 34 : 90, LEAVES=phone ? 12 : 30, LIVES=2.6, ROUND=30;
/** How many pieces a ribbon has. */
const PIECES=9;
const SAND=new THREE.Color(0xe8a878), DUST=new THREE.Color(0xb08a80), SNOW=new THREE.Color(0xdfeaf8);

/** Something that the wind takes along the ground: where from, and how high the ground is on its way. */
interface Way { born: number; lives: number; x: number; z: number; long: number; off: number; y: [number, number, number, number] }

/** On the tree a leaf is black. One that has come off is dry, and has the color of rust, with its veins still in it. */
const dry=(look: THREE.MeshLambertMaterial)=>rework(look,"dry",shader=>{
  shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
    diffuseColor.rgb=mix(vec3(.30,.10,.05),vec3(.86,.42,.16),smoothstep(.0,.35,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))+.12*sin(vMapUv.y*60.)));`);
});

export function windblown({group,height}: Stage) {
  const ways: Way[]=Array.from({length:RIBBONS+LEAVES},()=>({born:-99,lives:0,x:0,z:0,long:0,off:0,y:[0,0,0,0]}));
  /** Send one off from somewhere upwind. It says whether there is wind enough. */
  function send(way: Way,time: number,{x,z}: THREE.Vector3,i: number,n: number) {
    const {x: east,y: south}=WIND.blows.value, hard=Math.hypot(east,south) || 1, turn=6.283*speck(n,i), out=ROUND*Math.sqrt(speck(n,i+1));
    const px=x+out*Math.sin(turn)-6*east/hard, pz=z+out*Math.cos(turn), gust=gustAt(px,pz);
    way.born=time; way.lives=LIVES*(.6+.7*speck(n,i+2));
    way.long=(3.5+6.5*Math.min(1.6,gust))*way.lives*.62; way.x=px; way.z=pz; way.off=.5*(speck(n,i+3)-.5);
    way.y=[0,1/3,2/3,1].map(t=>height(px+east/hard*way.long*t,pz+south/hard*way.long*t+way.off*way.long*t*t)) as Way["y"];
    return gust>.42+.5*speck(n,i+4);
  }

  // ---- Ribbons ----

  const shape=new THREE.InstancedBufferGeometry(), spots: number[]=[], faces: number[]=[];
  for (let i=0;i<=PIECES;i++) for (const s of [-1,1]) spots.push(i/PIECES,s,0);
  for (let i=0;i<PIECES;i++) faces.push(2*i,2*i+1,2*i+2, 2*i+1,2*i+3,2*i+2);
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setIndex(faces);
  const from=new THREE.InstancedBufferAttribute(new Float32Array(4*RIBBONS),4), high=new THREE.InstancedBufferAttribute(new Float32Array(4*RIBBONS),4), when=new THREE.InstancedBufferAttribute(new Float32Array(4*RIBBONS),4);
  shape.setAttribute("from",from); shape.setAttribute("high",high); shape.setAttribute("when",when);
  shape.instanceCount=RIBBONS;
  const uniforms={time:{value:0},tint:{value:new THREE.Color()},much:{value:0},...WIND}, ribbons=new THREE.Mesh(shape,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms,
    vertexShader:`attribute vec4 from,high,when;uniform float time;uniform vec2 blows;varying float seen;varying vec2 at;
      float lies(float t){ float s=clamp(t,0.,1.)*3.; return s<1. ? mix(high.x,high.y,s) : s<2. ? mix(high.y,high.z,s-1.) : mix(high.z,high.w,s-2.); }
      void main(){
        float age=(time-when.x)/when.y,head=age*1.25,t=head-position.x*.34;
        vec2 way=normalize(blows+vec2(1e-5,0.)),across=vec2(-way.y,way.x);
        // It winds as it goes, as anything does that runs along the ground here.
        float winds=.16*sin(t*from.z*1.5+when.w*40.)+.07*sin(t*from.z*3.7+time*2.);
        vec2 ground=from.xy+way*t*from.z+across*(from.w*t*t*from.z+winds);
        float wide=(.05+.13*when.w)*sin(3.14159*min(1.,position.x*1.1+.05));
        vec3 p=vec3(ground.x,lies(t)+.05+.16*when.w*(1.-position.x),ground.y);
        p.xz+=across*position.y*wide;
        p.y+=position.y*wide*.55;
        at=vec2(position.x,position.y);
        seen=when.z*step(0.,age)*step(age,1.)*smoothstep(0.,.18,age)*smoothstep(1.,.62,age)*step(0.,t);
        vec4 view=viewMatrix*vec4(p,1.);
        seen*=smoothstep(1.2,3.5,-view.z);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`uniform vec3 tint;uniform float much;varying float seen;varying vec2 at;
      void main(){
        gl_FragColor=vec4(tint,much*seen*(1.-at.y*at.y)*sin(3.14159*at.x));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));
  ribbons.frustumCulled=false;
  ribbons.raycast=()=>{};
  group.add(ribbons);

  // ---- Leaves ----

  const leaf=new THREE.PlaneGeometry(.30,.42,2,3), at=leaf.attributes.position!, uv=leaf.attributes.uv!;
  for (let i=0;i<at.count;i++) { at.setZ(i,.9*at.getX(i)**2-.35*at.getY(i)**2); uv.setX(i,(1.03+.94*uv.getX(i))/3); }
  leaf.computeVertexNormals();
  const leaves=new THREE.InstancedMesh(leaf,clad("vesper-sail-cut","blown",map=>cutOut(dry(new THREE.MeshLambertMaterial({map,...EDGES})))),LEAVES);
  leaves.frustumCulled=false;
  leaves.name="blown-leaves";
  leaves.raycast=()=>{};
  leaves.castShadow=!phone;
  group.add(leaves);
  const matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), roll=new THREE.Euler(), spot=new THREE.Vector3(), size=new THREE.Vector3();

  let sent=0;
  return ({time,focus,there,still}: Now)=>{
    const east=focus.x-X, hot=1-rise(-260,-110,east), cold=rise(70,200,east), {x: ex,y: ez}=WIND.blows.value, hard=Math.hypot(ex,ez) || 1;
    ribbons.visible=leaves.visible=!still;
    if (still) return;
    uniforms.time.value=time;
    uniforms.tint.value.copy(DUST).lerp(SAND,hot).lerp(SNOW,cold);
    // In the dark there is less to see it by.
    const day=.35+.65*rise(-70,50,(there.dials[0] ?? 0)-east);
    uniforms.tint.value.multiplyScalar(day*(cold ? .75 : 1));
    uniforms.much.value=.16+.30*hot+.26*cold;
    for (let i=0;i<RIBBONS;i++) {
      const way=ways[i]!;
      if (time-way.born<way.lives && way.born<=time) continue;
      const blows=send(way,time+.6*speck(++sent%9973,5),focus,i,sent%9973);
      from.setXYZW(i,way.x,way.z,way.long,way.off/way.long);
      high.setXYZW(i,...way.y);
      when.setXYZW(i,way.born,way.lives,Number(blows),speck(i,6));
      from.needsUpdate=high.needsUpdate=when.needsUpdate=true;
    }
    // None fall where no tree has ever stood.
    const wood=rise(-330,-190,east)*(1-rise(60,150,east));
    for (let i=0;i<LEAVES;i++) {
      const way=ways[RIBBONS+i]!;
      if (time-way.born>way.lives || way.born>time+2) { send(way,time+1.5*speck(++sent%9973,8),focus,i+50,sent%9973); way.lives*=1.9; way.long*=1.25; }
      const age=Math.max(0,time-way.born)/way.lives, t=Math.min(1,age), part=t*3, k=Math.min(2,Math.floor(part)), ground=way.y[k]!+(way.y[k+1]!-way.y[k]!)*(part-k);
      // Off the ground in long low hops, over and over, and then it lies there and is gone.
      const hops=Math.abs(Math.sin(t*9+i))*(1-t)**.5, show=wood*rise(0,.08,t)*(1-rise(.86,1,t))*Number(time>=way.born);
      spot.set(way.x+ex/hard*way.long*t,ground+.05+(.25+.8*speck(i,9))*hops,way.z+ez/hard*way.long*t+way.off*way.long*t*t+.3*Math.sin(t*7+i));
      roll.set(t*(9+9*speck(i,3))+i,i*2.4+t*4,t*(5+6*speck(i,4)));
      leaves.setMatrixAt(i,matrix.compose(spot,turn.setFromEuler(roll),size.setScalar(show*(.6+.7*speck(i,7)))));
    }
    leaves.instanceMatrix.needsUpdate=true;
  };
}
