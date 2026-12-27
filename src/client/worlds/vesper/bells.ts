// SPDX-License-Identifier: MIT

// Breath-bells. The skin of one is as thin as a soap bubble, with a small light
// inside. When the edge of the day passes over it, it swells with air, and all
// its folds come out. After that it breathes out slowly, sinks, and hangs in
// folds, until the light comes by again. After a flare, when the sky is full of
// color, all of them fill at once.
import * as THREE from "three";
import { rework } from "../../rework.ts";
import { phone, speck } from "../painter.ts";
import type { Source } from "../painter.ts";
import { limb, painted, put } from "../props.ts";
import { clad } from "../surfaces.ts";
import { cutOut, EDGES, letThrough, sheets } from "../thin.ts";
import { WIND, WINDY } from "../wind.ts";
import { COLORS } from "./chimes.ts";
import { bloom } from "./flare.ts";
import { EMBER, PLANTS } from "./land.ts";

/** What time it is on Vesper, from 0 to 1, for all the bells that nobody has drunk from. */
export const hour={value:0};
/** From 0 to 1, how much of a tune the Hollow plays just now. All that grow by themselves take part in it. */
export const song={value:0};
/** The middle of the world, and how far from it the edge of the day goes. */
const MIDDLE=6000, REACH=240;

/** The skin, one meter across, with its foot at 0. `RIBS` is how many seams it has, and how many folds when it is slack. */
const RIBS=9;
export function skin(around: number,up: number) {
  const profile=Array.from({length:up+1},(_,i)=>{
    const v=i/up, turn=Math.PI*(.03+.97*v);
    // Round below, and drawn up to a small mouth.
    return new THREE.Vector2(.5*Math.sin(turn)**.86*(1-.16*v*v)+.02,.46-.46*Math.cos(turn)+.09*Math.max(0,v-.86)/.14);
  });
  return new THREE.LatheGeometry(profile,around);
}

/** `own` is how full this one is, from 0 to 1. Without it, a bell goes by the light: it is full just after the edge of the day has passed, and slack a long time later. */
export function glassy(own?: { value: number }) {
  const look=new THREE.MeshStandardMaterial({color:0x8fd8cc,roughness:.16,transparent:true,depthWrite:false,side:THREE.DoubleSide,premultipliedAlpha:true});
  look.forceSinglePass=true;
  // Its shape is worked out from where its own middle is.
  look.userData.alone=true;
  return rework(look,"bell"+(own ? "-own" : ""),shader=>{
    Object.assign(shader.uniforms,WIND,{bloom},own ? {own} : {hour,song});
    shader.vertexShader=`uniform float bloom,${own ? "own" : "hour,song"};varying float full,size,sighs,hue;varying vec3 core;varying vec2 seam;${WINDY}
      vec3 folded(vec3 p,float air,float mood){
        float turn=atan(p.x,p.z),up=clamp(p.y/.95,0.,1.),slack=1.-air;
        // Slack, it is a bag with nothing in it: narrow at the top, deep folds, and it leans on itself.
        float ridge=.5+.5*cos(turn*${RIBS}.+mood*6.),wide=mix(1.,.44-.24*up+.36*ridge*sin(up*3.),slack)*(1.-.035*pow(ridge,6.)*air);
        p.xz*=wide;
        p.y*=1.-.5*slack-.07*slack*sin(turn*3.+mood*9.);
        p.xz+=slack*up*up*vec2(sin(mood*6.28),cos(mood*6.28))*.42;
        // The top hangs over.
        p.y-=slack*.3*up*up*up;
        // Under a sky full of color its mouth opens, as wide as a cup.
        float mouth=bloom*air*smoothstep(.72,1.,up);
        p.xz+=.17*mouth*normalize(p.xz+vec2(1e-4));
        p.y-=.07*mouth;
        return p;
      }
      `+shader.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
        vec3 root=modelMatrix[3].xyz;
        #ifdef USE_INSTANCING
          root=(modelMatrix*instanceMatrix[3]).xyz;
        #endif
        float mood=fract(root.x*.317+root.z*.713);
        ${own ? "full=own;" : `
        float first=asin(clamp((root.x-${MIDDLE}.)/${REACH}.,-1.,1.))/6.2832,since=min(min(fract(hour-first),fract(hour-.5+first)),min(fract(hour-${COLORS[0]}),fract(hour-${COLORS[1]})));
        full=smoothstep(0.,.006,since)*(1.-.92*smoothstep(.05,.36+.1*mood,since));
        full=max(full,song*step(length(root.xz-vec2(${MIDDLE+70}.,-110.)),34.));`}
        // No two are quite as full, nor quite of one color. In the dark something goes round among them, as if they talked in their sleep.
        full*=(.82+.18*fract(mood*5.7))*(1.+.03*sin(breeze*1.6+mood*20.));
        hue=fract(mood*7.3);
        sighs=pow(.5+.5*sin(dot(root.xz,vec2(.23,.17))-breeze*.55+2.4*sin(root.z*.09+breeze*.06)),9.);
        full=max(full,smoothstep(0.,1.,1.5*bloom-.5*mood));
        vec3 shape=folded(position,full,mood),side=folded(position+vec3(normal.z,0.,-normal.x)*.03,full,mood),over=folded(position+cross(normal,vec3(normal.z,0.,-normal.x))*.03,full,mood);
        vec2 nods=push(root.xz)*.05*shape.y;
        seam=vec2(uv.x*${RIBS}.+mood,position.y);
        vec4 center=vec4(nods.x,.4*(.6+.4*full),nods.y,1.),across=vec4(.5,0.,0.,0.);
        #ifdef USE_INSTANCING
          center=instanceMatrix*center;across=instanceMatrix*across;
        #endif
        core=(modelViewMatrix*center).xyz;size=length((modelViewMatrix*across).xyz);`)
      .replace("#include <beginnormal_vertex>","vec3 objectNormal=normalize(cross(side-shape,over-shape)+normal*1e-4);\nif (dot(objectNormal,normal)<0.) objectNormal=-objectNormal;")
      .replace("#include <begin_vertex>","vec3 transformed=shape+vec3(nods.x,0.,nods.y);");
    shader.fragmentShader=`uniform float bloom;varying float full,size,sighs,hue;varying vec3 core;varying vec2 seam;vec3 burning;\n`+shader.fragmentShader
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        {
          vec3 toward=normalize(vViewPosition);
          float edge=1.-abs(dot(normal,toward)),line=abs(fract(seam.x)-.5)*2.,rib=smoothstep(.86,1.,line)*(.4+.6*smoothstep(.9,.2,seam.y));
          // Thin glass is clear in the middle, and bright round the rim, where one looks along it.
          diffuseColor.a=mix(.3,.11,full)+.62*pow(edge,2.6)+.3*rib+.22*(1.-full)*smoothstep(.3,.9,edge);
          diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.5,.52,.6),diffuseColor.rgb,full);
          // The light in it, by how near to it this line of sight goes.
          vec3 way=-toward;
          float past=length(cross(way,core))/size;
          burning=mix(vec3(1.,.60,.22),vec3(1.,.40,.30),hue)*(.02+1.02*full*full+.16*sighs)*exp(-past*past*mix(7.,11.,full));
          burning+=mix(vec3(.13,.62,.52),vec3(.30,.40,.72),smoothstep(.3,1.,hue))*(.05+.5*full+.30*sighs)*(pow(edge,1.7)*.7+.6*rib+.12);
          burning+=bloom*full*(vec3(.12,.95,.5)*(.25+edge)+vec3(.5,.2,.95)*rib*.8)*exp(-past*past*2.);
        }`)
      .replace("#include <premultiplied_alpha_fragment>",`#include <premultiplied_alpha_fragment>
        #ifdef USE_FOG
          burning*=(1.-fogFactor)*(1.-veiled(vFogWay));
        #endif
        gl_FragColor.rgb+=.62*burning;`);
  });
}

export const ferns=()=>clad("vesper-plants-cut","bell",map=>letThrough(cutOut(new THREE.MeshLambertMaterial({map,...EDGES})),EMBER));
type Parts=[around: number, up: number];
/** Into how many parts its skin is divided, round it and up it. */
const ROUND: readonly [low: Parts, middle: Parts, high: Parts]=phone ? [[8,5],[12,7],[18,9]] : [[10,6],[18,10],[36,16]];
/** One plant: dark fronds, a short stalk, and the bell on it. `detail` is 2 for one right in front of somebody, and 0 for one far away. */
function bell(radius: number,seed: number,material: THREE.Material,detail: 0 | 1 | 2) {
  const fine=detail===2;
  const one=new THREE.Group(), high=radius*.62, at=PLANTS.fern, tall=radius*1.1;
  const foot=put(one,sheets({at,tall,wide:2*tall*at[2]/at[3],sheets:fine || phone ? 3 : 2}),ferns());
  foot.rotation.y=seed;
  foot.castShadow=fine;
  put(one,tinted(limb([[0,-.03,0],[.05*radius,high*.5,0],[0,high+.06*radius,0]],radius*.1,along=>radius*(.1+.17*along**3),fine ? 7 : 3,fine ? 5 : 3),0x6b3a3c),painted({roughness:.7}));
  const glass=put(one,skin(...ROUND[detail]),material,0,high,0);
  glass.scale.setScalar(2*radius);
  glass.castShadow=glass.receiveShadow=false;
  glass.name="glass";
  return one;
}
export function tinted(shape: THREE.BufferGeometry,color: number) {
  const shades=new Float32Array(3*shape.attributes.position!.count), tint=new THREE.Color(color);
  for (let i=0;i<shades.length;i+=3) shades.set([tint.r,tint.g,tint.b],i);
  return shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
}

let shared: THREE.Material | undefined;
/** One that grows by itself. */
export function wildBell() {
  // The one before went with its world.
  shared=glassy();
  const one=bell(.26,3,shared,2);
  Object.assign(one.userData,{far:bell(.26,3,shared,1),farther:bell(.26,3,shared,0),plainFrom:phone ? 4.5 : 7,faintFrom:phone ? 16 : 26});
  return one;
}

/** The parts of a large one, as one shape for each thing it is made of, for whoever draws many of them in a way of their own. `radius` is in meters. */
export const bellParts=(radius: number,fine: boolean)=>bell(radius,3,glassy(),fine ? 2 : 1);

/** One that somebody can breathe from. It fills when the light passes, and sinks once it is empty. */
export function breathBell(): Source {
  const own={value:.08}, seed=Math.floor(60*speck(count++,3)), object=bell(.42,seed,glassy(own),2), stalk=object.children[1]!;
  let was: boolean | null=null;
  return {object,show(full,{dt,focus}) {
    // From here on it is a dot, and a phone has better things to draw.
    stalk.visible=Math.hypot(object.position.x-focus.x,object.position.z-focus.z)<40;
    if (was===null) own.value=full ? 1 : .08;
    was=full;
    own.value+=((full ? 1 : .08)-own.value)*Math.min(1,dt*(full ? 1.6 : .9));
  }};
}
let count=0;
