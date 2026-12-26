// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What a burn and a chill do to a player's own sight: the light is too much,
// or frost grows in from the corners. Before there is a chill the cold air
// does a little of that already, and each breath fogs the foot of the mask, for
// whoever has no coat. The middle always stays clear enough to see a snake in,
// and the ring around it.
import * as THREE from "three";
import { approach } from "./motion.ts";
import { BREATH } from "./troubles.ts";

/** As much frost as cold air alone puts on a mask. */
const NIPS=.30;

export type Eyesight=ReturnType<typeof createEyesight>;

export function createEyesight(scene: THREE.Scene,still: boolean) {
  const uniforms={burn:{value:0},chill:{value:0},fog:{value:0},time:{value:0},wide:{value:1}};
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,uniforms,
    vertexShader:"varying vec2 at;void main(){at=position.xy;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader:`uniform float burn,chill,fog,time,wide;varying vec2 at;
      float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float lumps(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      // Needles of ice grow away from a corner, and thin out.
      float ferns(vec2 p){
        float turn=atan(p.y,p.x),far=length(p),bend=lumps(p*3.)*1.3;
        float big=1.-abs(2.*lumps(vec2(turn*9.+bend,far*2.2-bend))-1.),small=1.-abs(2.*lumps(vec2(turn*31.+bend*3.,far*7.))-1.);
        return (smoothstep(.72,1.,big)*.75+smoothstep(.70,1.,small)*.5)*smoothstep(.0,.16,far);
      }
      void main(){
        vec2 p=at*vec2(min(wide,1.4),1.);float edge=length(at*vec2(.80,.74)),a=0.;vec3 c=vec3(0.);
        if(burn>0.){
          float glare=burn*(.17+.26*smoothstep(.25,1.05,edge))*(.94+.06*lumps(at*3.+time*.4));
          c=vec3(1.,.93,.80);a=glare;
        }
        if(chill>0.){
          vec2 corner=vec2(min(wide,1.4),1.)-abs(p);
          float grit=lumps(p*70.)*.6+lumps(p*150.)*.4;
          float near=length(corner*vec2(.72,1.))+.20*lumps(p*3.7)+.08*lumps(p*13.)+.035*grit,grown=.22+.42*chill;
          float rime=smoothstep(grown,grown*.30,near),needles=smoothstep(grown*1.35,grown*.5,near)*ferns(corner);
          float ice=clamp(rime*(.42+.32*grit)+needles*.42,0.,.70)*min(1.,chill*2.);
          c=mix(c,vec3(.74,.85,.96)+.2*needles*grit,ice/max(.001,ice+a*(1.-ice)));a=ice+a*(1.-ice);
        }
        if(fog>0.){
          // It comes from the mouth, so it is on the lowest part, and it goes from the edge inward.
          float low=at.y+1.+.55*at.x*at.x+.10*lumps(p*4.+3.)+.03*lumps(p*17.),mist=.34*fog*smoothstep(.52*fog+.10,.0,low);
          c=mix(c,vec3(.70,.80,.90),mist/max(.001,mist+a*(1.-mist)));a=mist+a*(1.-mist);
        }
        if(a<.004)discard;
        gl_FragColor=vec4(c,a);
      }`,
  }));
  glass.frustumCulled=false;
  glass.renderOrder=90;
  glass.visible=false;
  scene.add(glass);
  let nip=0, breath=0;
  return {
    /** How bad each is, from 0 to 1, and how cold the air is on a face that nothing keeps warm. The burn also makes the whole world too bright. */
    show(burn: number,ill: number,cold: number,camera: THREE.PerspectiveCamera,renderer: THREE.WebGLRenderer,time: number,dt: number) {
      nip=approach(nip,cold,dt,1.6);
      if (nip<.01 && !cold) nip=0;
      breath=(breath+dt)%BREATH;
      const chill=Math.max(ill,NIPS*nip), out=still ? .4 : Math.min(1,breath/.7)*(1-Math.min(1,Math.max(0,breath-.8)/2.2));
      uniforms.fog.value=nip*out;
      glass.visible=burn>.004 || chill>.004;
      if (burn>.004) renderer.toneMappingExposure*=1+.65*burn;
      uniforms.burn.value=burn;
      uniforms.chill.value=chill;
      uniforms.wide.value=camera.aspect;
      uniforms.time.value=still ? 0 : time;
    },
  };
}
