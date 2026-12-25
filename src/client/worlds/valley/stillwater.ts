// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Water that has never seen the sky. It lies in a mine, as still as anything
// can. It shows the rock around it by the light of whoever brought one, and a
// drop from the roof goes round in it now and then.
import * as THREE from "three";

/** A round pool, `wide` meters from its middle to its edge, lying on y = 0. Give `flow` the time in seconds. */
export function stillWater(wide: number,rock: THREE.Texture) {
  const flow={value:0}, look=new THREE.MeshPhongMaterial({color:0x0a3440,specular:0xb9ad98,shininess:420});
  look.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{flow,rock:{value:rock},wide:{value:wide}});
    shader.vertexShader="varying vec3 vSpot;varying vec2 vPool;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vPool=position.xy; vSpot=(modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader=`uniform float flow,wide;uniform sampler2D rock;varying vec3 vSpot;varying vec2 vPool;
      // How a ring of one drop leans, that fell at a place of its own a while ago.
      vec2 ring(vec2 p,float n){
        float beat=flow/7.3+n*.37, life=fract(beat), once=floor(beat);
        vec2 from=p-(fract(sin(vec2(once*12.9+n*7.1,once*78.2+n*3.3))*437.5)-.5)*wide*1.1;
        float far=length(from), away=far-life*3.4;
        return from/max(far,.02)*sin(away*26.)*exp(-away*away*22.)*(1.-life)*smoothstep(0.,.03,life);
      }
      ${shader.fragmentShader}`
      .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        vec2 lean=.05*(ring(vPool,0.)+ring(vPool,1.))+.006*vec2(sin(vPool.y*3.1+flow*.5),sin(vPool.x*2.7-flow*.4));
        vec3 upright=normalize(vec3(lean.x,1.,-lean.y));
        normal=normalize((viewMatrix*vec4(upright,0.)).xyz);`)
      .replace("#include <opaque_fragment>",`
        // The walls stand about as far beyond the edge as the pool is wide, and the roof lies above.
        vec3 sent=reflect(normalize(vSpot-cameraPosition),upright);
        float reach=max(1.,1.6*wide-dot(vPool,sent.xz*vec2(1.,-1.)))/max(length(sent.xz),.05), high=sent.y*reach;
        vec3 meets=vSpot+sent*(high>5.4 ? 5.4/max(sent.y,.05) : reach);
        vec2 patch1=high>5.4 ? meets.xz*.21 : vec2((meets.x+meets.z)*.2,meets.y*.24);
        vec3 lit=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.004));
        float flat1=1.-max(0.,dot(normalize(vViewPosition),normal)), shows=.06+.8*flat1*flat1*flat1;
        outgoingLight=mix(outgoingLight*(.35+.65*(1.-flat1)),texture2D(rock,patch1).rgb*vec3(.62,.54,.46)*lit*.8,shows);
        #include <opaque_fragment>`);
  };
  const water=new THREE.Mesh(new THREE.CircleGeometry(wide,48),look);
  water.rotation.x=-Math.PI/2;
  return {water,flow};
}
