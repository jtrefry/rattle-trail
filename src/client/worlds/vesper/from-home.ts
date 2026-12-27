// SPDX-License-Identifier: MIT

// Vesper's flares, seen from the valley. When that sun flashes white, the
// colors over Vesper are so bright that at night a green ripple runs along the
// north of the valley's sky too. Everybody sees it at the same moment, also
// whoever has never heard of Vesper. `flare.ts` says when.
import * as THREE from "three";
import { phone } from "../painter.ts";
import { grain } from "../props.ts";
import { SHEER } from "../vista.ts";
import { colors, flare, WHITE } from "./flare.ts";
import { AURORA, CURTAINS } from "./flash.ts";

/** Seconds that the first of it needs from one end of the sky to the other. */
const RUNS=9;
/** What it does to everything that it shines on. */
const GREEN=new THREE.Color(0x4dffa0);

export function fromHome(scene: THREE.Scene,still: boolean) {
  const strength={value:0}, front={value:0}, drifts={value:400}, steps=phone ? 7 : 14;
  let arch: THREE.Mesh | null=null;
  const build=()=>{
    AURORA.grain.value??=grain();
    // Only the north of the sky, from the hills to halfway up.
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(140,140,190,phone ? 24 : 48,1,true,Math.PI*.5,Math.PI).translate(0,92,0),new THREE.ShaderMaterial({
      ...SHEER,depthTest:true,side:THREE.BackSide,blending:THREE.AdditiveBlending,uniforms:{grain:AURORA.grain,drifts,bloom:strength,front},
      vertexShader:"varying vec3 at;varying vec2 part;void main(){at=position;part=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:`varying vec3 at;varying vec2 part;uniform float front;${CURTAINS}
        void main(){
          vec3 way=normalize(at);
          float up=max(way.y,.004),dots=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          // It is far beyond the hills, so one looks along it and not up into it.
          vec2 under=way.xz/(up+.16)*1.9+vec2(3.1,7.7),wave=waved(under*1.3);
          vec3 color=vec3(0.);
          for(int i=0;i<${steps};i++){
            float high=(float(i)+.5+.3*(dots-.5))/${steps}.;
            float there=curtain(under*(1.5+.9*high)+wave,1.,under*${(.9/steps).toFixed(4)}*(1.+.2*length(under)));
            color+=mix(vec3(.04,1.,.40),vec3(.34,.30,.86),smoothstep(.3,1.,high))*there*(1.2*exp(-2.8*high)+.12);
          }
          color*=${(3.6/steps).toFixed(3)};
          // It comes in from one end, and a brighter wave runs before it.
          float ends=smoothstep(0.,.2,part.x)*smoothstep(1.,.8,part.x),come=smoothstep(front,front-.22,part.x),wave2=exp(-90.*pow(part.x-front+.1,2.));
          // Then more of them, each fainter than a breath, for as long as it lasts.
          float ripples=.72+.28*sin(part.x*17.-drifts*.8+2.*wave.x);
          color=(color+vec3(.004,.045,.022)*(1.-way.y))*ripples*ends*(come+1.4*wave2)*smoothstep(.0,.1,way.y)*smoothstep(.7,.2,way.y);
          float most=max(color.g,max(color.r,color.b))+1e-4;
          color*=(1.-exp(-1.7*most))/most;
          gl_FragColor=vec4(color*bloom,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    mesh.name="ripple";
    mesh.frustumCulled=false;
    mesh.raycast=()=>{};
    // After the sky and the stars, and before anything that stands in front of them.
    mesh.renderOrder=-1;
    scene.add(mesh);
    return mesh;
  };
  /** `dark` is how much night it is in the valley, from 0 to 1. Called for each frame. It answers with how green the night is. */
  return (focus: THREE.Vector3,dark: number,time: number)=>{
    const since=flare(), much=colors(since)*Math.max(0,dark);
    if (much<.004) { if (arch) arch.visible=false; return 0; }
    arch??=build();
    arch.visible=true;
    arch.position.set(focus.x,0,focus.z);
    strength.value=.42*much;
    front.value=still ? 1.4 : 1.4*Math.min(1,(since-WHITE+1)/RUNS);
    drifts.value=still ? 400 : time;
    // The light on the ground comes and goes with it.
    return still ? .8*much : much*(.78+.22*Math.sin(-time*.8+7));
  };
}
/** The color of a night light, with this much of the ripple in it. */
export const greened=(color: THREE.Color,much: number)=>much ? color.lerp(GREEN,much) : color;
