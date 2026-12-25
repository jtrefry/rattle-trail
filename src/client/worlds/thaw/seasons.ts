// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The year on Thaw. Nothing is built twice: the snow, the lake, and every
// leaf read a few shared numbers, and grow or go by themselves.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { hills, noise, rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";

/** The server's middle of Thaw. */
export const X=12000;
export const LAKE={x:X+148,z:-16}, STAIR={x:X-290,z:-40}, SPRING={x:X-136,z:36};
/** The minute of the year when the ice goes, and when it is back. `frozen` in thaw.rt has the same two. */
const YEAR=47, BREAK=23, FREEZE=45;

/** The hour of the year. All but `minute` and `light` run from 0 to 1, and are shared by every material below. */
export const season={
  minute:0,
  /** How strong the sun is. On Earth it is 1. */
  light:1,
  snow:{value:0},
  bloom:{value:0},
  /** 1 is solid. Below that, floes with water between them. */
  ice:{value:1},
  /** The lake cracks more and more before it breaks. */
  strain:{value:0},
  /** The first flower is out. */
  first:{value:0},
  time:{value:0},
};

export function follow({there,time}: Now) {
  const minute=season.minute=there.phase*YEAR;
  season.snow.value=there.dials[0] ?? 0;
  season.bloom.value=there.dials[1] ?? 0;
  season.light=there.dials[2] ?? 1;
  const solid=minute<BREAK || minute>=FREEZE;
  season.ice.value=solid ? 1 : Math.max(.94-rise(BREAK,BREAK+4,minute),.94*rise(FREEZE-2.5,FREEZE,minute));
  season.strain.value=minute<BREAK ? rise(BREAK-4,BREAK,minute) : 0;
  season.first.value=rise(BREAK,BREAK+.3,minute)*(1-rise(BREAK+3,BREAK+3.4,minute));
  season.time.value=time;
}

/** Seconds until the ice goes, while it holds. */
export const untilBreak=()=>season.minute<BREAK ? (BREAK-season.minute)*60 : Infinity;
export const isFrozen=()=>season.ice.value===1;

/** How far out in the lake a point is: 0 in the middle, 1 at the shore. */
export const lakeward=(x: number,z: number)=>Math.hypot((x-LAKE.x)/46,(z-LAKE.z)/84);

/** A material for things that grow from nothing to full size with one of the season's numbers. `thin` is how much light shines through it. */
export function grows(by: { value: number },look: THREE.MeshStandardMaterialParameters,thin=0): THREE.MeshStandardMaterial {
  const material=new THREE.MeshStandardMaterial({roughness:.9,...look});
  // Each piece grows from its own root, so none may be joined to another.
  material.userData.alone=true;
  material.onBeforeCompile=shader=>{
    shader.uniforms.grown=by;
    shader.vertexShader="uniform float grown;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed*=grown;");
    shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*${thin.toFixed(2)};`);
  };
  // Two that differ only here must not share a program.
  material.customProgramCacheKey=()=>"grows"+thin;
  return material;
}

/** Many shapes, each with its own color, as one. A meadow of these is drawn in one go. */
export function bunch(parts: [shape: THREE.BufferGeometry, color: number][]): THREE.BufferGeometry {
  return mergeGeometries(parts.map(([shape,color])=>{
    const plain=shape.index ? shape.toNonIndexed() : shape, {r,g,b}=new THREE.Color(color);
    const shades=new Float32Array(plain.attributes.position!.count*3);
    for (let i=0;i<shades.length;i+=3) shades.set([r,g,b],i);
    plain.setAttribute("color",new THREE.BufferAttribute(shades,3));
    return plain;
  }));
}

/** Let a shader know where on Thaw it is, in meters from the middle. */
function located(material: THREE.MeshStandardMaterial,uniforms: Record<string, { value: unknown }>,head: string,color: string,vertexHead="",vertex="") {
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader="varying vec3 spot;\n"+head+vertexHead+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nspot=position;\n"+vertex);
    shader.fragmentShader="varying vec3 spot;\n"+head+shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n"+color);
  };
  material.customProgramCacheKey=()=>color;
  return material;
}

// ---- The snow ----

/** The same squares as the ground in `far.ts`, so that the two fit exactly. */
const REACH=102, CELL=1.5, STEP=12;

/** One blanket of snow that lies wherever the player is. In spring it goes from the lake outward. */
export function snowfield({group,height,realm}: Stage) {
  const across=2*REACH/CELL, shape=new THREE.PlaneGeometry(2*REACH,2*REACH,across,across);
  shape.rotateX(-Math.PI/2);
  const at=shape.attributes.position as THREE.BufferAttribute, flat=at.clone();
  const lasts=new THREE.BufferAttribute(new Float32Array(at.count),1);
  shape.setAttribute("lasts",lasts);
  const trails=realm.trails.map(([a,b,c,d])=>new THREE.Vector4(a-X,b,c-X,d));
  const head=`uniform float snow; uniform vec4 trails[${trails.length}]; varying float late;
    float beaten(vec2 p) {
      float away=99.;
      for (int i=0;i<${trails.length};i++) { vec2 a=trails[i].xy, b=trails[i].zw-a; away=min(away,length(p-a-b*clamp(dot(p-a,b)/dot(b,b),0.,1.))); }
      return 1.-smoothstep(.6,1.5,away+.16*sin(p.x*2.6+p.y));
    }\n`;
  const material=located(new THREE.MeshStandardMaterial({roughness:.82,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),{snow:season.snow,trails:{value:trails}},head,`
    float ragged=late+.05*sin(spot.x*1.9+2.*sin(spot.z*1.3))*sin(spot.z*2.3);
    float left=snow-ragged;
    if (left<=0.) discard;
    float path=beaten(spot.xz);
    // The wind draws small waves across it.
    float wave=sin(spot.x*1.1+spot.z*2.4+3.*sin(spot.z*.23)+2.*sin(spot.x*.31));
    diffuseColor.rgb=mix(vec3(.90,.94,.99),vec3(1.,1.,1.),.5+.5*wave);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.62,.74),.75*path);
    // Wet at the edge.
    diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,.05,left));`,"attribute float lasts;\n","late=lasts;");
  const mesh=new THREE.Mesh(shape,material);
  mesh.receiveShadow=true;
  mesh.frustumCulled=false;
  // Thin as paper: whatever lies on the ground, and a warning most of all, must never be under it.
  mesh.position.set(X,.01,0);
  group.add(mesh);
  let cx=NaN, cz=NaN;
  function lay(x: number,z: number) {
    cx=x; cz=z;
    for (let i=0;i<at.count;i++) {
      const px=flat.getX(i)+cx, pz=flat.getZ(i)+cz;
      at.setXYZ(i,px-X,height(px,pz),pz);
      lasts.setX(i,melts(px,pz));
    }
    at.needsUpdate=lasts.needsUpdate=true;
    shape.computeVertexNormals();
  }
  return (focus: THREE.Vector3)=>{
    mesh.visible=season.snow.value>.01;
    if (!mesh.visible) return;
    // It moves in whole steps, so that no point of it ever slides.
    if (!(Math.hypot(focus.x-cx,focus.z-cz)<STEP)) lay(STEP*Math.round(focus.x/STEP),STEP*Math.round(focus.z/STEP));
  };
}

/** How little snow is left on the day a place comes clear. Above 1, none ever lies there. */
function melts(x: number,z: number) {
  const spring=Math.min(1,Math.hypot(x-LAKE.x,z-LAKE.z)/340);
  const day=THREE.MathUtils.clamp(.78-.5*spring+.42*hills(x/8,z/8,3),.04,.93);
  // The wind keeps the ice clear, and the spring keeps its bank green.
  const bare=Math.max(1-rise(1,1.1,lakeward(x,z)),1-rise(13.5,15.5,Math.hypot(x-STAIR.x,z-STAIR.z)),1-rise(11,19,Math.hypot(x-SPRING.x,z-SPRING.z)+4*noise(x/5,z/5)));
  return day+(2.2-day)*bare;
}

// ---- The lake ----

/** One sheet that is ice, then floes, then water. */
export function lakeSheet({group}: Stage) {
  const shape=new THREE.CircleGeometry(1,96);
  shape.rotateX(-Math.PI/2);
  shape.scale(56,1,96);
  shape.translate(LAKE.x-X,0,LAKE.z);
  const head="uniform float ice, strain, time;\n";
  const material=located(new THREE.MeshStandardMaterial({roughness:.16,transparent:true,depthWrite:false}),{ice:season.ice,strain:season.strain,time:season.time},head,`
    vec2 p=spot.xz/5.5, cell=floor(p), off=p-cell;
    float near=9., next=9.;
    for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++) {
      vec2 g=vec2(i,j), k=cell+g, r=fract(sin(vec2(dot(k,vec2(127.1,311.7)),dot(k,vec2(269.5,183.3))))*43758.5453);
      float d=length(g+r-off);
      if (d<near) { next=near; near=d; } else next=min(next,d);
    }
    float edge=next-near, gap=ice>.999 ? -1. : 1.15*(1.-ice);
    float floe=smoothstep(gap-.015,gap+.015,edge);
    float crack=(1.-smoothstep(0.,.02+.07*strain,edge))*(.35+.65*strain);
    // The one long crack. It ends in a flourish.
    float z=spot.z, line=148.+3.*sin(z/9.)+4.*sin(z*.9)*(1.-smoothstep(-76.,-68.,z));
    float slope=length(vec2(1.,dFdx(line)/max(1e-4,fwidth(z))));
    crack=max(crack,(1.-smoothstep(.05,.16,abs(spot.x-line)/slope))*step(-84.,z)*step(z,36.));
    float bubble=smoothstep(.93,1.,sin(spot.x*3.1+sin(z*1.7))*sin(z*2.9+sin(spot.x*2.3)));
    vec3 frost=mix(vec3(.42,.72,.90),vec3(.70,.90,1.),.5+.5*sin(spot.x*.13+2.*sin(z*.09)));
    frost=mix(frost,vec3(.95,.98,1.),clamp(crack+.35*bubble,0.,1.));
    float ripple=sin(spot.x*1.7+time*.9+sin(z*.8))*sin(z*1.3-time*.7);
    vec3 water=mix(vec3(.05,.20,.27),vec3(.10,.32,.38),.5+.5*ripple);
    float glint=sin(spot.x*5.3+time*1.3+2.*sin(z*1.9))*sin(z*6.1-time*1.1+2.*sin(spot.x*1.3));
    water=mix(water,vec3(.75,.88,.92),.22*smoothstep(.86,1.,glint));
    diffuseColor=vec4(mix(water,frost,floe),mix(.68,.78+.2*crack,floe));`);
  const mesh=new THREE.Mesh(shape,material);
  mesh.position.x=X;
  mesh.receiveShadow=true;
  mesh.renderOrder=1;
  group.add(mesh);
  // The melt raises it, so summer hides the shallows under a little water.
  return ()=>{ mesh.position.y=.015+.12*(1-season.ice.value); };
}
