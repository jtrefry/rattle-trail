// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A block of old ice with air in it, where a hiker can breathe in winter. The
// air lies in strings, because it was on its way up when the ice shut it in.
// Each bubble is pressed flat by the snow of all the years on top of it, looks
// like silver at its edge, and has a small round crack about it.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rise, speck } from "../painter.ts";
import type { Source } from "../painter.ts";
import { matte, put } from "../props.ts";
import { isFrozen, phone, season } from "./seasons.ts";

/** Noise for ice, the same in every shader that has it. */
export const CLOUD=`
  float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float cloud(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

/** A piece that broke off along flat faces. It goes down to `floor`. */
function chunk(floor: number,seed: number,wide: number,tall: number,x: number,z: number): THREE.BufferGeometry {
  const shape=new THREE.IcosahedronGeometry(1,phone ? 3 : 8), at=shape.attributes.position!, way=new THREE.Vector3(), FACES=13;
  const faces=Array.from({length:FACES},(_,i)=>{ const up=1-2*(i+.5)/FACES, turn=i*2.4+seed+.7*speck(i,seed), out=Math.sqrt(1-up*up); return {way:new THREE.Vector3(out*Math.sin(turn),up,out*Math.cos(turn)),far:.8+.24*speck(i,seed+1)}; });
  for (let i=0;i<at.count;i++) {
    way.fromBufferAttribute(at,i).normalize();
    let far=1.3;
    for (const face of faces) { const facing=way.dot(face.way); if (facing>.05) far=Math.min(far,face.far/facing); }
    at.setXYZ(i,x+wide*way.x*far,Math.max(floor,tall*(.82+way.y*far)),z+wide*way.z*far);
  }
  shape.deleteAttribute("uv");
  shape.computeVertexNormals();
  return shape;
}

/** Ice that one looks into. `behind` is its far side, which one sees through the near one. `spent` is 1 when its air is gone: then it is white and dull. */
function clearIce(behind: boolean,spent: { value: number }) {
  const look=new THREE.MeshStandardMaterial({color:0x1d3c52,roughness:.12,transparent:!behind,depthWrite:behind,side:behind ? THREE.BackSide : THREE.FrontSide});
  look.onBeforeCompile=shader=>{
    shader.uniforms.spent=spent;
    shader.vertexShader="varying vec3 spot, eye;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nspot=position; eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;");
    shader.fragmentShader="uniform float spent; varying vec3 spot, eye;\n"+CLOUD+"\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      vec3 look=normalize(spot-eye), out_=normalize(cross(dFdx(spot),dFdy(spot))); if (dot(look,out_)>0.) out_=-out_;
      vec3 blue=mix(vec3(.05,.30,.62),vec3(.36,.76,.94),smoothstep(-.1,1.35,spot.y));
      // Old cracks: bent sheets, which are lines where one looks along them.
      vec3 ray=refract(look,out_,.76); float lines=0.;
      for (int i=0;i<${phone || behind ? 2 : 3};i++) {
        vec3 p=spot+ray*(.03+.19*float(i)); float bent=.5*cloud(p*1.9+5.);
        vec2 sheet=abs(fract(vec2(dot(p,vec3(.80,.28,.57))+bent,dot(p,vec3(-.46,.41,.83))+bent*.7)/vec2(.62,.83))-.5)*vec2(.62,.83);
        lines+=(1.-.28*float(i))*((1.-smoothstep(0.,.006+.007*float(i),sheet.x))*smoothstep(.40,.62,cloud(p*3.1+11.))+(1.-smoothstep(0.,.005+.007*float(i),sheet.y))*smoothstep(.44,.66,cloud(p*2.7+23.)));
      }
      float rim_=pow(1.-abs(dot(look,out_)),2.4), frost=smoothstep(.55,.95,cloud(spot*vec3(5.,3.,5.))+.55*smoothstep(1.,1.5,spot.y)+.85*(1.-smoothstep(.02,.3,spot.y)));
      ${behind
        ? "totalEmissiveRadiance+=blue*(.42+.3*cloud(spot*2.4))+vec3(.5,.8,.95)*.4*lines;"
        : `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.90,.97),max(.75*frost,.7*spent));
      totalEmissiveRadiance+=mix(blue*(.25+.75*rim_),vec3(.45,.58,.66),.6*spent)*.62+vec3(.72,.92,1.)*.55*min(1.,lines);
      diffuseColor.a=clamp(.13+.75*rim_+.75*lines+.62*frost+.55*spent,0.,.96);`}`);
  };
  look.customProgramCacheKey=()=>"old air"+behind;
  return look;
}

/** One bubble, pressed flat, with a round crack about it that is not quite level. */
function bubbleShape(): THREE.BufferGeometry {
  const lens=new THREE.SphereGeometry(1,phone ? 7 : 12,phone ? 5 : 8).toNonIndexed(), spots=[...lens.attributes.position!.array], ways=[...lens.attributes.normal!.array], halo: number[]=Array<number>(spots.length/3).fill(0), ROUND=phone ? 9 : 14;
  for (let i=0;i<spots.length;i+=3) spots[i+1]!*=.46;
  const edge=(i: number)=>{ const turn=2*Math.PI*(i%ROUND)/ROUND, far=2.1+1.1*speck(i%ROUND,6); return [far*Math.sin(turn),.2*far*Math.sin(turn+1),far*Math.cos(turn)] as const; };
  for (let i=0;i<ROUND;i++) { spots.push(0,0,0,...edge(i),...edge(i+1)); for (let k=0;k<3;k++) ways.push(0,1,0); halo.push(.001,1,1); }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("halo",new THREE.Float32BufferAttribute(halo,1));
  return shape;
}
function silver() {
  const look=new THREE.MeshStandardMaterial({color:0xdcecf4,roughness:.18,metalness:.25,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  look.onBeforeCompile=shader=>{
    shader.vertexShader="attribute float halo; varying float haloed; varying vec3 own;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nhaloed=halo; own=position;");
    shader.fragmentShader="varying float haloed; varying vec3 own;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      float turn_=atan(own.x,own.z), facing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
      if (haloed>0.) {
        // The crack: thin lines that run out from the bubble, and a brighter edge.
        float ray_=pow(.5+.5*sin(turn_*11.+2.*sin(turn_*3.)),6.); diffuseColor.a=((.08+.5*ray_)*(1.-haloed*.8)+.34*smoothstep(.86,.99,haloed)*ray_)*smoothstep(1.02,1.12,length(own.xz));
        totalEmissiveRadiance+=vec3(.55,.75,.85);
      } else {
        // Light does not get out through the edge of a bubble, so that is where it shines, and one sees through the middle.
        float shine=pow(1.-facing,1.6); diffuseColor.a=.26+.74*shine; totalEmissiveRadiance+=vec3(.72,.86,.94)*(.16+.95*shine)+vec3(.8)*smoothstep(.965,.99,dot(normalize(vNormal),normalize(vec3(-.4,.75,.52))));
      }`);
  };
  look.customProgramCacheKey=()=>"silver";
  return look;
}

/** The strings: where each begins, how it leans, and how many there are in it. The last ones are on their way out. */
const STRINGS=phone ? 5 : 7, LONG=phone ? 5 : 7, FIZZ=6;

// No picture on the website yet: thaw-old-air. See NOT_YET in tools/pictures/shots.mjs.
/** A block of old ice. While it has air for this player it has bubbles, and it fizzes. In summer it is a puddle. */
export function airBlock(): Source {
  const object=new THREE.Group(), ice=new THREE.Group(), spent={value:0};
  // Two pieces. The far side of them has a floor over the ground, so that one looks into ice and not at snow.
  const pieces=(floor: number)=>mergeGeometries([chunk(floor,27,.62,.74,0,0),chunk(floor,31,.36,.4,.66,.24)]);
  const behind=put(ice,pieces(.13),clearIce(true,spent));
  behind.receiveShadow=false;
  const near=put(ice,pieces(-.1),clearIce(false,spent));
  near.castShadow=false;
  near.renderOrder=4;
  object.add(ice);
  const puddle=put(object,new THREE.CircleGeometry(.8,20),matte(0x3f7f94,{roughness:.05}),0,.07,0);
  puddle.rotation.x=-Math.PI/2;
  const bubbles=new THREE.InstancedMesh(bubbleShape(),silver(),STRINGS*LONG+FIZZ), place=new THREE.Matrix4(), turned=new THREE.Quaternion(), tilt=new THREE.Euler(), at=new THREE.Vector3(), size=new THREE.Vector3();
  bubbles.renderOrder=3;
  bubbles.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),1.6);
  const stands=new THREE.Vector3();
  for (let i=0;i<STRINGS*LONG;i++) {
    const string=Math.floor(i/LONG), n=i%LONG, up=.16+.15*n+.05*speck(i,1), turn=string*2.4+.5, out=string ? .24+.16*speck(string,2) : .05, wide=(.046-.0046*n)*(.55+.7*speck(i,3));
    // They wander a little on the way, and get smaller.
    at.set(out*Math.sin(turn)+.035*Math.sin(n*.9+string)+.014*speck(i,4),up,out*Math.cos(turn)+.035*Math.cos(n*.8+string*2));
    bubbles.setMatrixAt(i,place.compose(at,turned.setFromEuler(tilt.set(.35*(speck(i,5)-.5),6.3*speck(i,6),.35*(speck(i,7)-.5))),size.set(wide,wide*(.8+.4*speck(i,8)),wide)));
  }
  turned.identity();
  object.add(bubbles);
  return {object,show(full,{time,focus}) {
    ice.visible=isFrozen();
    puddle.visible=!ice.visible && season.bloom.value<.9;
    // Once its air is gone it slumps, and one cannot see into it.
    ice.scale.y=full ? 1 : .55;
    spent.value=full ? 0 : 1;
    // From far away it is a blue block, and nobody can see into it.
    object.getWorldPosition(stands);
    const near=Math.hypot(stands.x-focus.x,stands.z-focus.z);
    bubbles.visible=full && ice.visible && near<(phone ? 12 : 24);
    behind.visible=near<(phone ? 24 : 60);
    if (!bubbles.visible) return;
    for (let i=0;i<FIZZ;i++) {
      const up=(speck(i,4)+time*(.12+.1*speck(i,5)))%1, wide=(.012+.012*speck(i,1))*rise(0,.1,up)*(1-rise(.85,1,up));
      bubbles.setMatrixAt(STRINGS*LONG+i,place.compose(at.set(.42*Math.sin(i*2.4)*(1-.4*up),.3+1.7*up,.42*Math.cos(i*2.4)*(1-.4*up)),turned,size.setScalar(wide)));
    }
    bubbles.instanceMatrix.needsUpdate=true;
  }};
}
