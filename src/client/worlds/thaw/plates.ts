// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Ice that has been pushed up and broken: along the edge of the Blue Stair, and
// all round it, wherever the ground had no more room.
import * as THREE from "three";
import { speck } from "../painter.ts";
import { put, weld } from "../props.ts";
import { CLOUD } from "./oldair.ts";
import { phone, season, X } from "./seasons.ts";

/** Its cracks go right through it, and whatever faces the sky has snow on it. */
export const plateIce=(()=>{
  const look=new THREE.MeshStandardMaterial({roughness:.2});
  look.userData.alone=true;
  look.onBeforeCompile=shader=>{
    shader.uniforms.snow=season.snow;
    shader.vertexShader="varying vec3 spot; varying float high_;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      { vec4 lies=vec4(position,1.);
        #ifdef USE_INSTANCING
          lies=instanceMatrix*lies;
        #endif
        spot=(modelMatrix*lies).xyz-vec3(${X}.,0.,0.); high_=position.y; }`);
    shader.fragmentShader="uniform float snow; varying vec3 spot; varying float high_;\n"+CLOUD+"\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec3 look_=normalize(spot-(cameraPosition-vec3(${X}.,0.,0.))), out_=normalize(cross(dFdx(spot),dFdy(spot))); if (dot(look_,out_)>0.) out_=-out_;
      vec3 p=spot+refract(look_,out_,.76)*.16;
      float low=smoothstep(1.5,-.1,high_), rim_=pow(1.-abs(dot(look_,out_)),2.);
      // It froze in layers.
      float layer=fract((p.y+.35*p.x)*3.1+.8*cloud(p*.9)), dust=smoothstep(.0,.08,layer)*(1.-smoothstep(.08,.3,layer)), bent=.7*cloud(p*1.6);
      vec2 sheet=abs(fract(vec2(dot(p,vec3(.80,.28,.57))+bent,dot(p,vec3(-.46,.41,.83))+bent)/vec2(.9,1.2))-.5)*vec2(.9,1.2);
      float lines=(1.-smoothstep(0.,.018,sheet.x))*smoothstep(.35,.6,cloud(p*2.3+7.))+(1.-smoothstep(0.,.014,sheet.y))*smoothstep(.4,.62,cloud(p*2.1+19.));
      float milk=smoothstep(.45,.8,cloud(p*vec3(2.4,3.6,2.4))), rough_=smoothstep(.35,.75,cloud(spot*7.)*.5+cloud(spot*19.)*.5);
      vec3 ice_=mix(vec3(.30,.63,.80),vec3(.05,.27,.48),low);
      ice_=mix(ice_,vec3(.62,.85,.93),clamp(.55*milk+.5*rim_,0.,1.)); ice_=mix(ice_,ice_*vec3(.72,.70,.62),.5*dust); ice_=mix(ice_,vec3(.93,.98,1.),clamp(clamp(lines,0.,1.)*.8+.22*rough_,0.,1.));
      float lying=snow*smoothstep(.42,.62,out_.y+.35*(cloud(spot*3.3)-.5));
      diffuseColor.rgb=mix(ice_,vec3(.90,.94,.985),lying);`)
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ice_*vec3(.16,.24,.30)*(1.-lying);");
  };
  look.customProgramCacheKey=()=>"plates";
  return look;
})();

/** One plate with six corners, as it broke. It stands on its edge, and its middle is at 0. */
export function slab(wide: number,thick: number,seed: number) {
  const plate=new THREE.Shape(), CORNERS=6;
  for (let k=0;k<CORNERS;k++) { const turn=2*Math.PI*(k+.7*speck(k,seed))/CORNERS, out=wide*(.72+.5*speck(k,seed+17)); plate[k ? "lineTo" : "moveTo"](out*Math.sin(turn),out*Math.cos(turn)*1.15); }
  const shape=new THREE.ExtrudeGeometry(plate,{depth:thick,bevelEnabled:!phone,bevelSize:.035,bevelThickness:.035,bevelSegments:1,steps:1});
  shape.deleteAttribute("uv");
  return shape;
}

/** A heap of plates as wide as a door. The first one stands highest. */
export function broken(seed: number,wide: number) {
  const parts=new THREE.Group();
  for (let i=0;i<4;i++) {
    const size=(i ? .61 : 1)*wide*(.75+.5*speck(i,seed)), shape=slab(size,.15+.13*speck(i,seed+6),seed*3+i);
    const piece=put(parts,shape,plateIce,(i ? .76*wide : 0)*Math.sin(i*2.1+seed),(i ? .22 : .62)*size,(i ? .67*wide : 0)*Math.cos(i*2.1+seed));
    // Most of them stand steeply. A few have lain down on the others.
    piece.rotation.set((i===3 ? -1.15 : -.12-.5*speck(i,seed))*(i%2 ? -1 : 1),i*1.9+seed*1.3,.5*(speck(i,seed+3)-.5));
  }
  return weld(parts);
}
