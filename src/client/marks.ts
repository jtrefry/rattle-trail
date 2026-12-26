// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What a hiker's own skin and clothes show: frost, a burn, a swollen bite,
// salve, and the light of a tonic in the veins. It is painted by where a spot
// is on a body that stands still, so it stays there however the body moves.
import * as THREE from "three";
import { dotted } from "./dither.ts";
import type { Limbs } from "./limbs.ts";
import { pinned } from "./limbs.ts";

/** Each goes from 0 to 1. */
export function skinMarks() {
  return {
    frost:{value:0}, burn:{value:0}, salve:{value:0},
    /** See `dither.ts`. */
    dots:{value:0},
    /** How swollen the right calf and the left one are. */
    bitten:{value:new THREE.Vector2()},
    /** How bright the veins are, and how far from the heart the light has come, in meters. */
    veins:{value:new THREE.Vector2()},
    veinTones:{value:[new THREE.Color(),new THREE.Color()]},
    /** How high up a coat closes, in meters, or 0 without one. What is under it is drawn a little smaller, so that no shirt comes through. */
    coated:{value:0},
    /** Where a sleeve ends, as the way out along the left arm and how far that is. */
    cuff:{value:new THREE.Vector4(1,0,0,9)},
    /** Between the eyes, and where a snake would bite the right calf. */
    brow:{value:new THREE.Vector3(0,1.65,.06)}, fang:{value:new THREE.Vector3(-.11,.36,0)},
  };
}
export type Marks=ReturnType<typeof skinMarks>;

/** Where the bandage goes, on a body that stands still. The other leg is the mirror of it. */
export const biteSpot=(body: Limbs)=>pinned(body,"R_Calf").lerp(pinned(body,"R_Foot"),.4).add(new THREE.Vector3(-.012,0,-.058));

/** Once a body is learned, its marks know where they belong. */
export function placeMarks(marks: Marks,body: Limbs) {
  marks.brow.value.copy(pinned(body,"LEye")).setX(0);
  marks.fang.value.copy(biteSpot(body));
  const hand=pinned(body,"L_Hand"), way=hand.clone().sub(pinned(body,"L_Forearm")).normalize();
  marks.cuff.value.set(way.x,way.y,way.z,way.dot(hand));
}

const spots=new WeakMap<THREE.BufferGeometry, THREE.BufferAttribute>();

/** Give a shape the places of its points on a body that stands still, in meters from the feet of `model`. */
export function rememberRest(mesh: THREE.Mesh,model: THREE.Object3D,source: THREE.BufferGeometry) {
  let rest=spots.get(source);
  if (!rest) {
    const from=model.matrixWorld.clone().invert().multiply(mesh.matrixWorld), at=new THREE.Vector3(), many=source.attributes.position!.count;
    rest=new THREE.BufferAttribute(new Float32Array(many*3),3);
    for (let i=0;i<many;i++) {
      mesh.getVertexPosition(i,at).applyMatrix4(from);
      rest.setXYZ(i,at.x,at.y,at.z);
    }
    spots.set(source,rest);
  }
  mesh.geometry.setAttribute("rest",rest);
}

const vertexTop=`attribute vec3 rest;varying vec3 vRest;varying float vUp;uniform vec2 bitten;uniform vec3 fang;uniform vec4 cuff;uniform float coated;\n`;
const vertexCode=`
  vRest=rest;
  vUp=normalize(mat3(modelMatrix)*objectNormal).y;
  // A bite swells.
  float swell=bitten.x*smoothstep(.12,.0,distance(rest,fang))+bitten.y*smoothstep(.12,.0,distance(rest,fang*vec3(-1.,1.,1.)));
  // Under a coat: from the hips to the neck, and down to the cuffs.
  float under=smoothstep(.79,.84,rest.y)*smoothstep(coated-.015,coated-.055,rest.y)*smoothstep(-.03,-.08,dot(vec3(abs(rest.x),rest.yz),cuff.xyz)-cuff.w);
  transformed+=normalize(objectNormal)*(.03*swell-.018*under)/length(modelMatrix[0].xyz);
`;
const fragmentTop=`
  varying vec3 vRest;varying float vUp;
  uniform float frost,burn,salve,dots;uniform vec2 bitten,veins;uniform vec3 veinTones[2],brow,fang;
  float hash31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float lumps(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z);
  }
  float stripe(vec2 p,vec2 size){vec2 d=abs(p)-size;return smoothstep(.004,-.002,max(d.x,d.y+.0012*sin(p.x*110.)));}
`;
const paint=`
  float rough=0.;
  if(burn>0.&&bare>0.){
    // Where the light fell: the front, and whatever looks up.
    float red=bare*burn*clamp(.42+.5*smoothstep(-.1,.7,vUp)+.5*lumps(vRest*19.)+.3*smoothstep(.0,.08,vRest.z-brow.z+.05),0.,1.);
    float light=dot(diffuseColor.rgb,vec3(.3,.6,.1));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.115,.07)*(.34+1.35*light),.82*red);
    rough=-.45*red;
  }
  if(bitten.x+bitten.y>0.){
    for(int leg=0;leg<2;leg++){
      vec3 p=vRest-fang*vec3(leg==0?1.:-1.,1.,1.);float how=leg==0?bitten.x:bitten.y;
      float away=length(p),stain=how*smoothstep(.125,.03,away+.05*lumps(vRest*42.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.035,.075),.72*stain);
      float hole=min(length(p.xy-vec2(.019,.005)),length(p.xy-vec2(-.019,-.003)))+step(.09,away);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.004,.006),how*smoothstep(.0125,.0085,hole));
    }
  }
  if(salve>0.&&bare>0.){
    vec3 p=vRest-brow;float side=abs(p.x)-.037;
    // Two stripes on each cheek, and one across the nose.
    float white=max(max(stripe(vec2(side,p.y+.036+.25*side),vec2(.018,.0048)),stripe(vec2(side,p.y+.053+.25*side),vec2(.018,.0048))),stripe(p.xy+vec2(0.,.024),vec2(.017,.0065)));
    white*=salve*smoothstep(-.03,.0,p.z)*(.82+.25*lumps(vRest*210.));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.93,.88),clamp(white,0.,1.));
    rough+=.1*white;
  }
  if(frost>0.){
    float grain=lumps(vRest*46.)*.6+lumps(vRest*133.)*.4;
    // It lies on what looks up first, and goes from there last.
    float rime=smoothstep(.0,.30,.5+.5*vUp+.62*(grain-.5)-mix(1.22,.74,frost));
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.68,.83,1.)+vec3(.0,.012,.04),.75*frost*bare);
    vec3 ice=vec3(.60,.70,.80)+.5*step(.94,hash31(floor(vRest*430.)));
    diffuseColor.rgb=mix(diffuseColor.rgb,ice,rime*(.5+.42*grain));
    rough-=.18*rime;
  }
`;
const glow=`
  if(veins.x>0.){
    vec3 p=vRest*vec3(23.,17.,23.);
    vec3 bend=vec3(lumps(p*.8),lumps(p*.8+7.),lumps(p*.8+13.))*1.5;
    float big=1.-smoothstep(.0,.055,abs(lumps(p*.62+bend)-.5)),small=1.-smoothstep(.0,.06,abs(lumps(p*1.5+bend)-.5));
    float from=distance(vRest,brow-vec3(0.,.32,.06)),come=smoothstep(veins.y,veins.y-.22,from),front=smoothstep(.2,.0,abs(from-veins.y+.1));
    float lit=(big+.55*small)*come*(.75+1.6*front)*veins.x*(bare>.5?1.25:.8);
    totalEmissiveRadiance+=mix(veinTones[0],veinTones[1],smoothstep(.35,.65,lumps(vRest*5.+3.)))*lit;
  }
`;

/** Paint the marks over what the wardrobe has colored. `bare` is code for how much of a pixel is skin. */
export function showMarks(shader: THREE.WebGLProgramParametersWithUniforms,marks: Marks,coloring: string,bare: string) {
  Object.assign(shader.uniforms,marks);
  const swap=(code: string,after: string,more: string)=>{
    if (!code.includes(after)) throw Error("Missing "+after+" in the hiker shader");
    return code.replace(after,after+"\n"+more);
  };
  shader.vertexShader=vertexTop+swap(shader.vertexShader,"#include <skinning_vertex>",vertexCode);
  let code=swap(shader.fragmentShader,"#include <map_fragment>",coloring+"\nfloat bare="+bare+";\n"+paint);
  code=swap(code,"#include <roughnessmap_fragment>","roughnessFactor=clamp(roughnessFactor+rough,.12,1.);");
  shader.fragmentShader=fragmentTop+dotted(swap(code,"#include <emissivemap_fragment>",glow));
}
