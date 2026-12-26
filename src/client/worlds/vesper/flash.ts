// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What a flare looks like: the sun boils, then everything that sees it goes
// white, and then the whole sky is full of color for two minutes. `flare.ts`
// says when.
//
// The color is what an aurora is: curtains, a hundred kilometers up, that hang
// along lines and drift. A line of sight goes through them from below, so each
// dot of the sky adds up what it meets at several heights: green where a
// curtain begins, and violet where it ends.
import * as THREE from "three";
import { phone, rise } from "../painter.ts";
import type { Light, Now, Stage } from "../painter.ts";
import { grain } from "../props.ts";
import { SHEER } from "../vista.ts";
import { bloom, colors, flare, SIGNS, temper, white, WHITE } from "./flare.ts";

const time={value:0};
/** The lines along which the curtains hang, as GLSL. `at` is a place on the sky seen from below, a few units from edge to edge. */
const CURTAINS=`uniform sampler2D grain;uniform float drifts,bloom;
  // They wave, all in the same way at one place, from their lower edge to the top.
  vec2 waved(vec2 at){return 2.2*vec2(texture2D(grain,at*.031+drifts*vec2(.0011,.0007)).r-.5,texture2D(grain,at*.023-drifts*vec2(.0009,.0013)+.37).r-.5);}
  // How far the next look at it has gone is said, so that nothing finer than that is seen: it would only be dots.
  float curtain(vec2 at,float fine,vec2 gone){
    vec2 side=.25*vec2(-gone.y,gone.x);
    float along=textureGrad(grain,at*vec2(.052,.017)+drifts*.0006,gone*vec2(.052,.017),side*vec2(.052,.017)).r,line=1.-abs(2.*along-1.);
    // Folds: a curtain that is seen along its edge is brighter, and has thin rays in it.
    float rays=textureGrad(grain,vec2(at.x*.71+at.y*.13,at.y*.03+drifts*.004),vec2(gone.x*.71+gone.y*.13,gone.y*.03),vec2(side.x*.71+side.y*.13,side.y*.03)).r;
    return pow(smoothstep(.7,1.,line),3.)*mix(1.,.1+2.9*rays*rays*rays,fine);
  }`;
/** The same for water and ice, which show only the large shapes of it. */
export const AURORA_BELOW=`${CURTAINS}
  vec3 aurora(vec3 way){
    if(bloom<=0.)return vec3(0.);
    vec2 at=way.xz/(max(0.,way.y)+.13)*2.1;
    at+=waved(at);
    return bloom*(vec3(.10,.95,.46)*curtain(at,0.,vec2(.02))+vec3(.50,.16,.92)*curtain(at*1.24+.6,0.,vec2(.02)))*smoothstep(.02,.2,way.y);
  }`;
export const AURORA={grain:{value:null as THREE.Texture | null},drifts:time,bloom};

/** How the light of Vesper changes in a flare, for somebody this many meters on the sunny side. */
export function flared(light: Light,meters: number,still: boolean): Light {
  const since=flare(), much=white(still,since), color=colors(since), restless=temper(since);
  if (!much && !color && !restless) return light;
  const seen=rise(-30,50,meters), tone=(from: number | THREE.Color,to: number,share: number,bright=1)=>new THREE.Color(from).lerp(new THREE.Color(to).multiplyScalar(bright),share);
  // Beyond the line nobody sees the sun, only that the whole west goes off like a lamp.
  const day=much*(.16+.84*seen), glare=much*(.35+.65*rise(-260,-20,meters));
  // Eyes that have just been dazzled see everything else darker, so the colors show by day as well.
  const dim=1-(.8+.12*rise(200,600,meters))*color*rise(-140,40,meters), shift=.5+.5*Math.sin(since*.13), night=1-rise(-90,120,meters);
  const glow=tone(tone(0x2fdc86,0x8a4cf0,.25+.5*shift),0xffffff,.12);
  return {
    ...light,
    sun:tone(light.sun,0xf4f8ff,much),strength:light.strength*(1+7*day+.12*restless*Math.sin(since*11)*Number(!still))*(1-(.35+.42*rise(150,600,meters))*color),
    sky:tone(light.sky,0xdfe9ff,.9*day,1.5).multiplyScalar(dim),
    horizon:tone(light.horizon,0xffffff,.95*glare,2.2).multiplyScalar(dim),
    lee:tone(light.lee ?? light.horizon,0xe4ecff,.8*day,1.3).multiplyScalar(dim),
    glow:tone(light.glow ?? 0,0xffffff,glare,3).multiplyScalar(1-.4*color),
    fill:light.fill*(1+.9*day)*(1-.3*color*(1-night))+1.5*color*night,
    fillColor:tone(light.fillColor ?? light.sky,0xffffff,.7*day).lerp(glow,.72*color),
    // The curtains are overhead.
    fillFrom:light.fillFrom && [light.fillFrom[0]*(1-color),light.fillFrom[1],light.fillFrom[2]],
    bounce:tone(light.bounce,0xffffff,.35*day).lerp(glow.clone().multiplyScalar(.35),.4*color),
    gloom:(light.gloom ?? 0)*(1-.55*color)*(1-.8*day),
  };
}

export function flash({sky,sound}: Stage) {
  AURORA.grain.value=grain();
  const strength={value:0}, steps=phone ? 16 : 24, tall=phone ? 1 : 1.5;
  const dome=new THREE.Mesh(new THREE.SphereGeometry(146,40,14,0,2*Math.PI,0,Math.PI/2),new THREE.ShaderMaterial({
    ...SHEER,side:THREE.BackSide,blending:THREE.AdditiveBlending,uniforms:{...AURORA,strength},
    vertexShader:"varying vec3 at;void main(){at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec3 at;uniform float strength;${CURTAINS}
      void main(){
        vec3 way=normalize(at);
        float up=max(way.y,.004),dots=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec2 under=way.xz/(up+.11);
        vec2 wave=waved(under*2.4);
        vec3 color=vec3(0.);
        for(int i=0;i<${steps};i++){
          float high=(float(i)+${phone ? ".5+.3*(dots-.5)" : "dots"})/${steps}.;
          // From its lower edge up, a curtain thins out.
          float there=curtain(under*(1.7+${tall.toFixed(1)}*high)+wave,1.,under*${((phone ? 1.6 : 1)*tall/steps).toFixed(4)}*(1.+.3*length(under)));
          vec3 tone=mix(mix(vec3(.05,1.,.42),vec3(.12,.72,.72),smoothstep(.08,.4,high)),vec3(.62,.08,.95),smoothstep(.22,.8,high));
          color+=tone*there*(1.25*exp(-3.1*high)+.16);
        }
        color*=${(4.4/steps).toFixed(3)}*strength;
        // A veil of the same light between them, so that no part of the sky is empty.
        color+=strength*.13*mix(vec3(.05,.85,.45),vec3(.5,.14,.85),texture2D(grain,under*.02+drifts*.0009).r);
        // Where many curtains hang behind each other it gets no brighter than this, or all of them together would be white.
        float most=max(color.g,max(color.r,color.b))+1e-4;
        color*=.33*(1.-exp(-2.4*most))/most;
        gl_FragColor=vec4(color*smoothstep(.0,.16,way.y),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  // Behind the sun and the clouds, and in front of the stars.
  dome.renderOrder=-18.5;
  dome.frustumCulled=false;
  dome.visible=false;
  sky.add(dome);
  let was=flare(), hum=0;
  return (now: Now,meters: number)=>{
    const since=flare(), much=colors(since), crossed=(when: number)=>was<when && since>=when && since<when+1.5;
    bloom.value=much;
    // By day there is less of it to see. A bright sky behind it adds to it, and nobody would see a color in white.
    strength.value=much*(now.still ? .8 : 1)*(1-.45*rise(-60,200,meters)-.17*rise(200,600,meters));
    dome.visible=much>.004;
    time.value=now.still ? 400 : now.time;
    // The wind holds its breath. No words: whoever listens will know the next time.
    if (since>-SIGNS && since<0 && (hum-=now.dt)<0) {
      const near=1+since/SIGNS;
      hum=1.9-1.1*near;
      sound.tone(46+18*near,1.6,.05+.07*near,"sine",50+30*near);
      sound.rustle(.09,.012+.03*near,4200+2600*near,.3*near);
    }
    if (crossed(0)) {
      const seen=.35+.65*rise(-160,0,meters);
      sound.hush(9);
      sound.tone(118,5.2,.2*seen,"sine",31);
      sound.tone(2600,3.8,.028*seen,"sine",3900);
      sound.rustle(5.4,.2*seen,900);
      sound.rustle(1.2,.17*seen,5200);
    }
    if (crossed(WHITE)) {
      // It opens like a chord that somebody has waited for.
      [196,293.7,392,493.9,587.3,880].forEach((hz,i)=>sound.tone(hz,7.5-.5*i,.05-.004*i,"sine",hz*1.002,.45*i));
      sound.rustle(4,.03,3000,.2);
    }
    was=since;
  };
}
