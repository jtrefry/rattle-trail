// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Listening Ice: a lake that is frozen as clear as a window. Far away it is
// a mirror full of stars. Close by, somebody looks into it: cracks that go down
// like curtains, bubbles that froze one above the other on their way up, and
// below them black water, where something carries lights.
import * as THREE from "three";
import { AIR, HEAVEN } from "../haze.ts";
import { noise } from "../painter.ts";
import type { Air, Painter } from "../painter.ts";
import { pool } from "../vista.ts";
import { AURORA, AURORA_BELOW } from "./flash.ts";
import { SKY_AT } from "./stars.ts";
import type { Night } from "./stars.ts";

/** How many lights can be under the ice at once, and how many rings can cross it. */
export const LIGHTS=18, RINGS=8;

export interface Eye { x: number; z: number; /** Meters under the ice. */ deep: number; /** From 0 to 1. */ open: number; /** Which way it looks, east and south, each from -1 to 1. */ east: number; south: number }

export function listeningIce(height: Painter["height"],at: { x: number; z: number },air: Air,night: Night) {
  const wide=47, {mesh}=pool(height,{west:at.x-wide,east:at.x+wide,north:at.z-wide,south:at.z+wide,level:-.02,deep:0,rough:0,air,
    // The river has a bed and ice of its own, and begins where this ends.
    within:(x,z)=>.12*(42.5-Math.hypot(x-at.x,z-at.z)-2*noise(x/6,z/6))});
  const lights=Array.from({length:LIGHTS},()=>new THREE.Vector4(0,0,3,0)), tints=Array.from({length:LIGHTS},()=>new THREE.Vector3(.2,.9,1)), rings=Array.from({length:RINGS},()=>new THREE.Vector4(0,0,99,0));
  const eye=new THREE.Vector4(0,0,2,0), whale=new THREE.Vector4(0,0,4,0), roll={value:0}, gaze=new THREE.Vector2(), time={value:0};
  mesh.material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{...AIR,...AURORA,...night.uniforms,haze:air.haze,time,lights:{value:lights},tints:{value:tints},rings:{value:rings},eye:{value:eye},gaze:{value:gaze},whale:{value:whale},roll},
    vertexShader:"attribute float depth;varying float under;varying vec3 at;void main(){under=depth;vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:`${HEAVEN}${SKY_AT}${AURORA_BELOW}
      uniform vec2 haze,gaze;uniform vec4 whale;uniform float roll;uniform float time;uniform vec4 lights[${LIGHTS}],rings[${RINGS}],eye;uniform vec3 tints[${LIGHTS}];varying float under;varying vec3 at;
      float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec2 hash2(vec2 p){return vec2(hash(p),hash(p+17.3));}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      /** How far it is to the nearest crack, in meters: the edges between cells, bent a little. */
      float crack(vec2 p){
        p+=.5*vec2(soft(p*.9),soft(p*.9+9.))+.12*vec2(soft(p*4.),soft(p*4.+5.));
        vec2 i=floor(p),f=fract(p),near=vec2(0.);float best=9.;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+hash2(i+g)-f;float d=dot(r,r);if(d<best){best=d;near=r;}}
        best=9.;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+hash2(i+g)-f,e=r-near;if(dot(e,e)>1e-4)best=min(best,dot(.5*(near+r),normalize(e)));}
        return best;
      }
      /** Bubbles in one layer. A column stands on the same spot in every layer, and none is as wide as the one below it. */
      float bubbles(vec2 p,float layer,float blur){
        vec2 i=floor(p),f=fract(p);float all=0.;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
          vec2 cell=i+vec2(x,y),mid=hash2(cell+3.7);float kind=hash(cell+8.1);
          if(kind<.45)continue;
          float r=(.07+.25*(kind-.45))*(.35+.65*hash(cell+layer*1.7))*(.6+.16*layer);
          float d=length(vec2(x,y)+mid-f+.05*vec2(hash(cell+layer),hash(cell-layer))-.025);
          all=max(all,smoothstep(r+blur,r-blur,d)*(.35+.65*smoothstep(r*.35,r,d)));
        }
        return all;
      }
      void main(){
        if(under<=0.)discard;
        vec3 look=at-cameraPosition;float away=length(look);look/=away;
        vec2 flat_=at.xz;
        // It froze in still air, but not quite flat.
        vec2 lean=.004*vec2(soft(flat_*.7)-.5,soft(flat_*.7+7.)-.5)+.010*vec2(soft(flat_*3.1)-.5,soft(flat_*3.1+4.)-.5);
        vec3 up=normalize(vec3(lean.x,1.,lean.y)),way=reflect(look,up);way.y=abs(way.y);
        float steep=clamp(dot(-look,up),0.,1.),glance=.03+.97*pow(1.-steep,5.);
        vec3 mirror_=heaven(way)+.115*milky(way)+aurora(way);
        float star=texture2D(starMap,skyAt(way)).r;
        mirror_+=vec3(.75,.86,1.)*star*star*1.5*night*smoothstep(.0,.08,way.y);

        // ---- Into it ----
        vec3 into=refract(look,up,1./1.31);
        vec2 slide=into.xz/max(.25,-into.y);
        float fine=1.-smoothstep(5.,26.,away),px=.0016*away;
        vec3 sky_=.55*airTop+.45*horizon(vec3(look.x,0.,look.z))+.012*vec3(.5,.7,1.);
        // Black water, a little green where any light goes down.
        vec3 color=vec3(.0010,.0052,.0082)+.05*sky_;
        float glow=0.;vec3 lit=vec3(0.);
        for(int i=0;i<${LIGHTS};i++){
          vec4 l=lights[i];if(l.w<=0.)continue;
          vec2 off=flat_+slide*l.z-l.xy;float d=dot(off,off);
          lit+=tints[i]*l.w*(.9*exp(-d*26.)+.10/(1.+d*2.6)+.012/(1.+d*.10));
        }
        // ---- Whoever it belongs to ----
        // Fourteen meters from end to end, a little bent, and thick in front. It turns over as it goes by.
        if(whale.w>0.){
          vec2 b=flat_+slide*whale.z-whale.xy;float part=b.x/7.,thick=1.75*sqrt(max(0.,1.-part*part))*(1.+.22*part)+.001,side=(b.y-.022*b.x*b.x+.5)/thick;
          float body=smoothstep(1.,.86,abs(side))*step(abs(part),1.);
          if(body>0.){
            float round_=sqrt(max(0.,1.-side*side)),turn=asin(clamp(side,-1.,1.))+roll;
            // Grooves along its throat, and old scars and freckles everywhere else.
            float throat=smoothstep(.25,.75,sin(turn))*smoothstep(-.15,.25,part),groove=.5+.5*sin(turn*26.+.5*soft(vec2(b.x*1.3,turn*2.)));
            float skin=.55+.55*soft(vec2(b.x*.9,turn*2.2))+.35*soft(vec2(b.x*4.,turn*7.))-.75*throat*smoothstep(.35,.9,groove);
            float scar=smoothstep(.035,.0,abs(soft(vec2(b.x*.7+3.,turn*1.1))-.52))*.5;
            vec3 hide=(vec3(.010,.050,.056)*skin+vec3(.05,.11,.11)*scar*.35+vec3(.02,.10,.11)*throat*.35)*(.10+.90*round_*round_)+vec3(.0,.035,.045)*pow(1.-round_,3.)*.6;
            // Two rows of lights, which go round with it.
            float step_=.78,bead=(fract(b.x/step_)-.5)*step_,own=hash(vec2(floor(b.x/step_),3.)),beat_=.45+.55*sin(time*1.6-b.x*.75);
            for(int i=0;i<2;i++){
              float row=mod(turn-(i==0?.75:-1.45)+3.14159,6.28318)-3.14159,off=row*thick*.8,d=bead*bead+off*off;
              hide+=smoothstep(.97,.80,abs(part))*mix(vec3(.10,.85,1.),vec3(.30,1.,.70),step(.5,own))*(.35+.65*beat_)*(.75*exp(-d*170.)+.09*exp(-d*9.))*smoothstep(.0,.3,round_);
            }
            color=mix(color,hide*exp(-.10*whale.z),body*whale.w);
          }
        }
        color+=lit;
        float white=0.;
        for(int i=0;i<5;i++){
          float k=float(i),deep=.07+.23*k+.05*k*k;vec2 p=flat_+slide*deep;
          if(fine>.01)white+=fine*.9*exp(-.30*k)*bubbles(p*.95,k,.012+px+.012*k);
          // Where a crack goes down it is a curtain, and catches light on its way.
          float c=crack(p*.21);
          white+=(i==0?1.1:.17*exp(-.33*k))*smoothstep(.0038+.6*px*.21+.010*k,0.,c)*(1.-.75*smoothstep(12.,60.,away));
        }
        // The curtain itself, between one layer and the next.
        {float c=crack((flat_+slide*(.10+.75*hash(gl_FragCoord.xy*.37)))*.21);white+=.34*smoothstep(.024,0.,c)*(1.-.75*smoothstep(12.,60.,away));}
        white+=.28*fine*smoothstep(.010+px,0.,crack(flat_*.83+31.))*smoothstep(.45,.75,soft(flat_*.35));
        vec3 shine=sky_*2.4+lit*2.2+.022*vec3(.55,.8,1.);
        color+=white*shine;

        // ---- An eye ----
        if(eye.w>0.){
          vec2 q=(flat_+slide*eye.z-eye.xy)/.22;float r=length(q);
          float lid=smoothstep(.0,.10,eye.w*.96*sqrt(max(0.,1.-q.x*q.x*.62))-abs(q.y));
          vec2 e=q-.22*gaze;float ir=length(e),turn=atan(e.y,e.x);
          float strands=.5+.5*sin(turn*37.+3.*soft(vec2(turn*6.,ir*5.)))*soft(vec2(turn*11.,ir*3.));
          vec3 iris=mix(vec3(.95,.62,.16),vec3(.10,.62,.62),smoothstep(.22,.62,ir))*(.35+.75*strands)*smoothstep(.76,.62,ir);
          float pupil=smoothstep(.0,.05,length(e*vec2(.62,1.25))-.20);
          vec3 ball=mix(vec3(.04,.09,.11)*(1.25-r),iris,smoothstep(.78,.70,ir))*pupil;
          ball+=vec3(.8,.95,1.)*(smoothstep(.09,.03,length(q-vec2(-.26,-.24)))+.4*smoothstep(.06,.01,length(q-vec2(.2,.22))));
          color=mix(color,ball*.62,lid*smoothstep(1.28,1.18,r));
          color+=vec3(.05,.24,.26)*eye.w*exp(-r*r*.5)*.35*(1.-lid);
        }

        // ---- On it ----
        // What fell on it was blown together in long streaks.
        float dust=smoothstep(.56,.86,soft(flat_*vec2(.09,.42)+3.)*.7+.45*soft(flat_*vec2(.5,1.7)))*.65+smoothstep(.17,.03,under)*.9;
        dust*=.55+.45*soft(flat_*9.)*(.5+.5*fine)+.2;
        color=mix(color,sky_*2.3+lit*.35,clamp(dust,0.,.85));
        for(int i=0;i<${RINGS};i++){
          vec4 r=rings[i];if(r.w<=0.)continue;
          float d=length(flat_-r.xy),front=r.z*7.,band=exp(-pow((d-front)/(.10+.16*r.z),2.));
          color+=vec3(.25,.95,.85)*r.w*(band*exp(-1.7*r.z)*(.55+1.4*white)+.35*exp(-d*d*9.)*exp(-5.*r.z));
        }
        color=mix(color,mirror_,clamp(glance*(1.-.8*dust),0.,1.));
        color=mix(color,heaven(normalize(vec3(look.x,.02,look.z))),smoothstep(haze.x,haze.y,away));
        gl_FragColor=vec4(color,smoothstep(0.,.05,under));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
      }`,
  });
  let next=0;
  return {
    mesh,
    /** One of the lights below: where it is, how deep, how bright, and its color. */
    light(i: number,x: number,z: number,deep: number,much: number,tint?: THREE.Color) { lights[i]?.set(x,z,deep,much); if (tint) tints[i]?.set(tint.r,tint.g,tint.b); },
    /** A ring runs out over the ice from here. */
    ring(x: number,z: number,much=1) { rings[next]!.set(x,z,0,much); next=(next+1)%RINGS; },
    watch({x,z,deep,open,east,south}: Eye) { eye.set(x,z,deep,open); gaze.set(east,south); },
    /** Whoever the eye belongs to: where the middle of it is, how deep, how much of it there is to see, and how far it has rolled over. */
    pass(x: number,z: number,deep: number,much: number,turned: number) { whale.set(x,z,deep,much); roll.value=turned; },
    flow(seconds: number,dt: number) {
      time.value=seconds;
      for (const one of rings) if (one.w>0) { one.z+=dt; if (one.z>5) one.w=0; }
    },
  };
}
export type Ice=ReturnType<typeof listeningIce>;
